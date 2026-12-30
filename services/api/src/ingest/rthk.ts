/**
 * Default rule for 香港電台 / RTHK when an operator configures it.
 * This is not a source roster. No RTHK feed is fetched unless it is listed in sources.yaml.
 * Local Chinese and English news RSS paths use "clocal" and "elocal".
 * Other language and regional feeds are not polled.
 */
const SKIP_REASON = "skipped: default RTHK ingest keeps only local Chinese and English RSS";

export type FeedPlan = {
  poll: string[];
  skipped: { url: string; reason: string }[];
};

export function partitionFeeds(source: { homepage: string; feeds: string[]; pages?: string[] }): FeedPlan {
  const pages = source.pages ?? [];
  const touchesRthk = [source.homepage, ...source.feeds].some(isRthkHost);
  if (!touchesRthk) return { poll: [...source.feeds, ...pages], skipped: [] };
  const poll: string[] = [];
  const skipped: { url: string; reason: string }[] = [];
  for (const url of source.feeds) {
    if (isLocalRthkNewsFeed(url)) poll.push(url);
    else skipped.push({ url, reason: SKIP_REASON });
  }
  return { poll, skipped };
}

export function isRthkHost(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "rthk.hk" || host.endsWith(".rthk.hk");
  } catch {
    return false;
  }
}

export function isLocalRthkNewsFeed(value: string): boolean {
  if (!isRthkHost(value)) return false;
  try {
    const path = new URL(value).pathname.toLowerCase();
    return path.includes("clocal") || path.includes("elocal");
  } catch {
    return false;
  }
}
