import type { IngestConfig } from "./config";
import { partitionFeeds } from "./rthk";
import { feedKey, type FeedStore } from "./store";

/**
 * A source is verified only when every feed we are willing to poll
 * was fetched successfully. No feed, a skipped feed, or a failed feed
 * leaves the source unverified, so absence is not labelled 未見.
 */
export function verifiedSourceIds(config: IngestConfig, store: FeedStore): Set<string> {
  const ids = new Set<string>();
  for (const source of config.sources) {
    const plan = partitionFeeds(source);
    if (plan.poll.length === 0) continue;
    const ok = plan.poll.every((url) => {
      const record = store.feeds[feedKey(source.id, url)];
      return !!record && !record.skipped && record.consecutiveFailures === 0 && !!record.lastSuccessAt;
    });
    if (ok) ids.add(source.id);
  }
  return ids;
}
