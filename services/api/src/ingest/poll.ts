import type { IngestConfig } from "./config";
import { parseFeedXml } from "./feed-xml";
import { looksLikeChallenge, parseListing } from "./listings";
import { partitionFeeds } from "./rthk";
import { failureDelayMs, successDelayMs } from "./schedule";
import { cleanSummary, plainFragment, truncateChars } from "./text";
import {
  emptyRecord,
  feedKey,
  mergeFeedItems,
  type FeedRecord,
  type FeedStore,
  type StoredItem,
} from "./store";

const MAX_BYTES = 1_500_000;
const TITLE_MAX = 300;

export type PollResult = {
  store: FeedStore;
  polled: string[];
  skipped: string[];
};

/**
 * Fetch configured public feeds and recorded public listing pages.
 * One failure is recorded and skipped. A listing is read only when that
 * URL is recorded for the source. HTTP 403 and challenge pages are not bypassed.
 */
export async function pollFeeds(input: {
  config: IngestConfig;
  store: FeedStore;
  now: Date;
  fetchImpl?: typeof fetch;
  onStore?: (store: FeedStore) => Promise<void> | void;
}): Promise<PollResult> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const store = input.store;
  const polled: string[] = [];
  const skipped: string[] = [];
  const jobs: Array<() => Promise<void>> = [];
  let writes = Promise.resolve();
  const writeStore = async (): Promise<void> => {
    if (!input.onStore) return;
    writes = writes.then(() => input.onStore?.(store));
    await writes;
  };
  for (const source of input.config.sources) {
    const plan = partitionFeeds(source);
    for (const skip of plan.skipped) {
      const key = feedKey(source.id, skip.url);
      store.feeds[key] = skippedRecord(store.feeds[key], skip.reason, input.now, input.config);
      skipped.push(source.id);
    }
    for (const url of plan.poll) {
      jobs.push(async () => {
        const key = feedKey(source.id, url);
        const record = store.feeds[key] ?? emptyRecord();
        if (record.nextAttemptAt && Date.parse(record.nextAttemptAt) > input.now.getTime()) {
          skipped.push(source.id);
          store.feeds[key] = record;
          return;
        }
        const listing = (source.pages ?? []).includes(url);
        store.feeds[key] = await pollOne(url, record, input.config, input.now, fetchImpl, listing ? source.id : undefined);
        polled.push(source.id);
        await writeStore();
      });
    }
  }
  await runPool(jobs, 4);
  return { store, polled, skipped };
}

async function runPool(jobs: Array<() => Promise<void>>, limit: number): Promise<void> {
  let next = 0;
  async function worker(): Promise<void> {
    while (next < jobs.length) {
      const index = next;
      next += 1;
      const job = jobs[index];
      if (job) await job();
    }
  }
  const workers = Array.from({ length: Math.min(limit, jobs.length) }, () => worker());
  await Promise.all(workers);
}

function skippedRecord(
  previous: FeedRecord | undefined,
  reason: string,
  now: Date,
  config: IngestConfig,
): FeedRecord {
  return {
    consecutiveFailures: 0,
    items: [],
    skipped: true,
    lastError: reason,
    lastAttemptAt: now.toISOString(),
    nextAttemptAt: new Date(now.getTime() + successDelayMs(now, config.poll)).toISOString(),
    etag: previous?.etag,
    lastModified: previous?.lastModified,
  };
}

async function pollOne(
  url: string,
  record: FeedRecord,
  config: IngestConfig,
  now: Date,
  fetchImpl: typeof fetch,
  listingSourceId?: string,
): Promise<FeedRecord> {
  const next: FeedRecord = {
    ...record,
    items: record.items,
    lastAttemptAt: now.toISOString(),
    skipped: false,
  };
  try {
    const headers: Record<string, string> = {
      Accept: listingSourceId
        ? "text/html, application/json, application/atom+xml, application/rss+xml, application/xml, text/xml;q=0.9"
        : "application/atom+xml, application/rss+xml, application/xml, text/xml;q=0.9",
      "User-Agent": config.poll.userAgent,
    };
    if (record.etag) headers["If-None-Match"] = record.etag;
    if (record.lastModified) headers["If-Modified-Since"] = record.lastModified;
    const response = await fetchImpl(url, {
      method: "GET",
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(config.poll.timeoutMs),
    });
    const retryAfter = retryAfterSeconds(response.headers.get("retry-after"), now);
    if (!isHttp(response.url || url)) {
      return fail(next, now, config, "redirected to a non-http URL", retryAfter);
    }
    rememberValidators(next, response);
    if (response.status === 304) return succeed(next, now, config, 304);
    if (response.status !== 200) {
      return fail(next, now, config, `HTTP ${response.status}`, retryAfter, response.status);
    }
    const body = await readCapped(response, MAX_BYTES);
    const contentType = response.headers.get("content-type") ?? "";
    if (listingSourceId) {
      if (looksLikeChallenge(response.status, body)) {
        return fail(next, now, config, `HTTP ${response.status}`, retryAfter, response.status);
      }
      const incoming = parseListing(listingSourceId, body, response.url || url, now)
        .filter((item) => item.publishedAt && isHttp(item.url))
        .map((item) => ({
          guid: item.guid.slice(0, 500),
          url: item.url,
          title: truncateChars(plainFragment(item.title, TITLE_MAX), TITLE_MAX),
          excerpt: "",
          summary: "",
          publishedAt: item.publishedAt,
          dateOnly: item.dateOnly,
          receivedAt: now.toISOString(),
        }));
      if (incoming.length === 0) {
        return fail(next, now, config, "listing page had no readable headlines with a usable time", retryAfter, response.status);
      }
      next.items = mergeFeedItems(record.items, incoming, config.poll.retainDays, now);
      return succeed(next, now, config, 200);
    }
    if (!looksLikeFeed(contentType, body)) {
      return fail(
        next,
        now,
        config,
        "response was not RSS or Atom; the poller does not scrape HTML",
        retryAfter,
        response.status,
      );
    }
    const parsed = parseFeedXml(body, response.url || url);
    if (parsed.kind === "unknown") {
      return fail(
        next,
        now,
        config,
        "response was not RSS or Atom; the poller does not scrape HTML",
        retryAfter,
        response.status,
      );
    }
    const incoming = parsed.items
      .filter((item) => item.publishedAt)
      .map((item) => sealItem(item, now))
      .filter((item) => isHttp(item.url));
    next.items = mergeFeedItems(record.items, incoming, config.poll.retainDays, now);
    return succeed(next, now, config, 200);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return fail(next, now, config, timedOut ? "request timed out" : errorText(error));
  }
}

function succeed(record: FeedRecord, now: Date, config: IngestConfig, status: number): FeedRecord {
  return {
    ...record,
    consecutiveFailures: 0,
    lastError: undefined,
    lastStatus: status,
    lastSuccessAt: now.toISOString(),
    nextAttemptAt: new Date(now.getTime() + successDelayMs(now, config.poll)).toISOString(),
  };
}

function fail(
  record: FeedRecord,
  now: Date,
  config: IngestConfig,
  message: string,
  retryAfterSeconds?: number,
  status?: number,
): FeedRecord {
  const consecutiveFailures = record.consecutiveFailures + 1;
  return {
    ...record,
    consecutiveFailures,
    lastError: message.slice(0, 300),
    lastStatus: status,
    nextAttemptAt: new Date(
      now.getTime() + failureDelayMs(consecutiveFailures, now, config.poll, retryAfterSeconds),
    ).toISOString(),
  };
}

function rememberValidators(record: FeedRecord, response: Response): void {
  const etag = response.headers.get("etag");
  const lastModified = response.headers.get("last-modified");
  if (etag) record.etag = etag;
  if (lastModified) record.lastModified = lastModified;
}

function sealItem(
  item: {
    guid: string;
    url: string;
    title: string;
    excerpt: string;
    summary: string;
    publishedAt: string | null;
    category?: string;
  },
  now: Date,
): StoredItem {
  return {
    guid: item.guid.slice(0, 500),
    url: item.url.trim(),
    title: truncateChars(plainFragment(item.title, TITLE_MAX), TITLE_MAX),
    excerpt: plainFragment(item.excerpt),
    summary: cleanSummary(item.summary),
    publishedAt: item.publishedAt ?? "",
    category: item.category,
    receivedAt: now.toISOString(),
  };
}

function looksLikeFeed(contentType: string, body: string): boolean {
  const type = contentType.toLowerCase();
  if (type.includes("html")) return false;
  const head = body.slice(0, 500).toLowerCase();
  if (type.includes("xml") || type.includes("rss") || type.includes("atom")) {
    if (head.includes("<html") || head.includes("<!doctype html")) return false;
    return true;
  }
  if (head.includes("<html") || head.includes("<!doctype html")) return false;
  return head.includes("<rss") || head.includes("<feed") || head.includes("<rdf:rdf");
}

async function readCapped(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error(`feed is larger than ${maxBytes} bytes`);
  }
  if (!response.body) {
    const text = await response.text();
    if (text.length > maxBytes) throw new Error(`feed is larger than ${maxBytes} bytes`);
    return text;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    if (!step.value) continue;
    total += step.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`feed is larger than ${maxBytes} bytes`);
    }
    chunks.push(step.value);
  }
  const all = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(all);
}

function retryAfterSeconds(header: string | null, now: Date): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds;
  const when = Date.parse(header);
  if (Number.isNaN(when)) return undefined;
  return Math.max(0, (when - now.getTime()) / 1000);
}

function isHttp(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message || "fetch failed";
  return "fetch failed";
}
