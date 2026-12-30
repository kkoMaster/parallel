import type { Catalog } from "@parallel/shared";
import { assertCatalog } from "../invariants";
import { presentCatalog } from "../present";
import type { OperatorFeed, OperatorView, ServingAdapter } from "../serving";
import { buildCatalog } from "./build-catalog";
import type { FeedSourceConfig, IngestConfig } from "./config";
import type { FeedItem } from "./cluster";
import { pollFeeds } from "./poll";
import { partitionFeeds } from "./rthk";
import { feedKey, readStore, writeStore, type FeedRecord, type FeedStore } from "./store";
import { verifiedSourceIds } from "./verified";

export class FeedCatalogAdapter implements ServingAdapter {
  private full: Catalog;
  private store: FeedStore;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private running = false;
  private buildError: string | undefined;
  private firstPoll: Promise<void> | null = null;

  constructor(
    private readonly config: IngestConfig,
    private readonly storePath: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.store = readStore(storePath);
    this.full = buildCatalog(config, []);
    this.rebuild();
  }

  async load(): Promise<Catalog> {
    await this.ensureFirstPoll();
    return this.publish("public");
  }

  async review(): Promise<Catalog> {
    await this.ensureFirstPoll();
    return this.publish("review");
  }

  operatorView(): OperatorView {
    return {
      mode: "feeds",
      sources: this.config.sources.map((source) => ({
        id: source.id,
        name: source.name,
        type: source.type,
        homepage: source.homepage,
        group: source.group,
        countSeparately: source.countSeparately,
        feeds: source.feeds,
      })),
      feeds: this.health(),
    };
  }

  error(): string | undefined {
    return this.buildError;
  }

  start(): void {
    this.stopped = false;
    const run = (): void => {
      if (this.stopped) return;
      void this.tick().finally(() => {
        if (this.stopped) return;
        this.timer = setTimeout(run, this.config.poll.tickMs);
      });
    };
    this.firstPoll = this.tick().finally(() => {
      if (this.stopped) return;
      this.timer = setTimeout(run, this.config.poll.tickMs);
    });
  }

  private async ensureFirstPoll(): Promise<void> {
    if (this.firstPoll) await this.firstPoll;
  }

  stop(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const result = await pollFeeds({
        config: this.config,
        store: this.store,
        now: new Date(),
        fetchImpl: this.fetchImpl,
        onStore: (store) => writeStore(this.storePath, store),
      });
      this.store = result.store;
      this.rebuild();
      await writeStore(this.storePath, this.store);
    } catch (error) {
      const message = error instanceof Error ? error.message : "feed poll failed";
      console.error(`feed poll failed: ${message}`);
    } finally {
      this.running = false;
    }
  }

  private rebuild(): void {
    try {
      const next = buildCatalog(this.config, itemsFromStore(this.store, this.config.sources));
      assertCatalog(next);
      this.full = next;
      this.buildError = undefined;
    } catch (error) {
      this.buildError = error instanceof Error ? error.message : "catalog build failed";
      console.error(`feed catalog was not updated: ${this.buildError}`);
    }
  }

  private publish(visibility: "public" | "review"): Catalog {
    return presentCatalog(this.full, verifiedSourceIds(this.config, this.store), visibility);
  }

  private health(): OperatorFeed[] {
    const rows: OperatorFeed[] = [];
    for (const source of this.config.sources) {
      const plan = partitionFeeds(source);
      for (const skip of plan.skipped) {
        rows.push(toHealth(source.id, skip.url, this.store.feeds[feedKey(source.id, skip.url)]));
      }
      for (const url of plan.poll) {
        rows.push(toHealth(source.id, url, this.store.feeds[feedKey(source.id, url)]));
      }
    }
    return rows;
  }
}

function itemsFromStore(store: FeedStore, sources: readonly FeedSourceConfig[]): FeedItem[] {
  const items: FeedItem[] = [];
  for (const source of sources) {
    for (const url of partitionFeeds(source).poll) {
      const record = store.feeds[feedKey(source.id, url)];
      if (!record || record.skipped) continue;
      for (const item of record.items) {
        items.push({
          sourceId: source.id,
          guid: item.guid,
          url: item.url,
          title: item.title,
          excerpt: item.excerpt,
          summary: item.summary ?? "",
          publishedAt: item.publishedAt,
          dateOnly: item.dateOnly,
          category: item.category,
          receivedAt: item.receivedAt,
        });
      }
    }
  }
  return items;
}

function toHealth(sourceId: string, feed: string, record: FeedRecord | undefined): OperatorFeed {
  return {
    sourceId,
    feed,
    skipped: record?.skipped ?? false,
    lastStatus: record?.lastStatus,
    lastError: record?.lastError,
    lastSuccessAt: record?.lastSuccessAt,
    lastAttemptAt: record?.lastAttemptAt,
    nextAttemptAt: record?.nextAttemptAt,
    consecutiveFailures: record?.consecutiveFailures ?? 0,
  };
}
