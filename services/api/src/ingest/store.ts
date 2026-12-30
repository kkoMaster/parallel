import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";

export const MAX_ITEMS_PER_FEED = 200;

export type StoredItem = {
  guid: string;
  url: string;
  title: string;
  excerpt: string;
  /** Cleaned feed summary. Missing on stores written before summaries existed. */
  summary?: string;
  publishedAt: string;
  /** True when the public page gave a date and no clock time. */
  dateOnly?: boolean;
  /** Feed category. Missing when the feed had none. */
  category?: string;
  /** When this instance first stored the item. Missing on older stores. */
  receivedAt?: string;
};

export type FeedRecord = {
  etag?: string;
  lastModified?: string;
  consecutiveFailures: number;
  nextAttemptAt?: string;
  lastError?: string;
  lastSuccessAt?: string;
  lastAttemptAt?: string;
  lastStatus?: number;
  /** True when the default rules told the poller not to fetch this URL. */
  skipped?: boolean;
  items: StoredItem[];
};

export function feedKey(sourceId: string, feedUrl: string): string {
  return `${sourceId}\n${feedUrl}`;
}

export type FeedStore = {
  version: 1;
  feeds: Record<string, FeedRecord>;
};

export function emptyStore(): FeedStore {
  return { version: 1, feeds: {} };
}

export function emptyRecord(): FeedRecord {
  return { consecutiveFailures: 0, items: [] };
}

export function readStore(path: string): FeedStore {
  if (!existsSync(path)) return emptyStore();
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (!isStore(parsed)) return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}

export async function writeStore(path: string, store: FeedStore): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  await writeFile(temp, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  await rename(temp, path);
}

export function mergeFeedItems(
  previous: readonly StoredItem[],
  incoming: readonly StoredItem[],
  retainDays: number,
  now: Date,
): StoredItem[] {
  const byKey = new Map<string, StoredItem>();
  for (const item of previous) byKey.set(itemKey(item), item);
  for (const item of incoming) {
    const key = itemKey(item);
    const previousItem = byKey.get(key);
    if (!previousItem) {
      byKey.set(key, item);
      continue;
    }
    byKey.set(key, {
      ...item,
      receivedAt: previousItem.receivedAt ?? item.receivedAt,
    });
  }
  const cutoff = now.getTime() - retainDays * 86_400_000;
  return [...byKey.values()]
    .filter((item) => {
      const time = Date.parse(item.publishedAt);
      return !Number.isNaN(time) && time >= cutoff;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, MAX_ITEMS_PER_FEED);
}

function itemKey(item: StoredItem): string {
  return item.guid || item.url;
}

function isStore(value: unknown): value is FeedStore {
  if (!value || typeof value !== "object") return false;
  const record = value as { version?: unknown; feeds?: unknown };
  return record.version === 1 && !!record.feeds && typeof record.feeds === "object";
}

export async function readStoreAsync(path: string): Promise<FeedStore> {
  try {
    const text = await readFile(path, "utf8");
    const parsed: unknown = JSON.parse(text);
    if (!isStore(parsed)) return emptyStore();
    return parsed;
  } catch {
    return emptyStore();
  }
}
