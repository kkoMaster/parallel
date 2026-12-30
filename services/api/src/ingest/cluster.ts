import { createHash } from "node:crypto";
import { sameStadiumDisplayIncident, titleOverlap } from "./text";
import { canonicalUrl } from "./url";

export type FeedItem = {
  sourceId: string;
  guid: string;
  url: string;
  title: string;
  excerpt: string;
  /** Cleaned description, summary, or content snippet. Empty when the feed had none. */
  summary: string;
  publishedAt: string;
  /** True when the public page gave a date and no clock time. */
  dateOnly?: boolean;
  category?: string;
  /** When this instance first stored the item. */
  receivedAt?: string;
};

export type StoryDraft = {
  id: string;
  news: FeedItem[];
  ads: FeedItem[];
};

/**
 * Group items whose titles share distinctive words, inside a time window.
 * This misses paraphrases that do not share those words. It is not a model.
 * Same-source reprints collapse to the earliest item so they cannot add a second heat count.
 */
export function buildStoryDrafts(
  news: FeedItem[],
  ads: FeedItem[],
  windowHours: number,
): StoryDraft[] {
  const dedupedNews = dedupeSameSource(news, windowHours);
  const dedupedAds = dedupeSameSource(ads, windowHours);
  const groups = clusterItems(dedupedNews, windowHours).map((items) => ({
    news: earliestPerSource(items),
    ads: [] as FeedItem[],
  }));
  attachAdvertorials(groups, dedupedAds, windowHours);
  const drafts: StoryDraft[] = [];
  const used = new Set<string>();
  for (const group of groups) {
    if (group.news.length === 0 && group.ads.length === 0) continue;
    const id = uniqueId(storyId(group), used);
    drafts.push({ id, news: group.news, ads: group.ads });
  }
  return drafts;
}

export function dedupeSameSource(items: FeedItem[], windowHours: number): FeedItem[] {
  const windowMs = windowHours * 60 * 60 * 1000;
  const sorted = sortItems(items);
  const kept: FeedItem[] = [];
  for (const item of sorted) {
    const duplicate = kept.some((existing) => sameSourceDuplicate(existing, item, windowMs));
    if (!duplicate) kept.push(item);
  }
  return kept;
}

function sameSourceDuplicate(existing: FeedItem, item: FeedItem, windowMs: number): boolean {
  if (existing.sourceId !== item.sourceId) return false;
  if (sameCanonical(existing.url, item.url)) return true;
  if (existing.guid && existing.guid === item.guid) return true;
  const delta = Math.abs(Date.parse(existing.publishedAt) - Date.parse(item.publishedAt));
  if (Number.isNaN(delta) || delta > windowMs) return false;
  return titleOverlap(existing.title, item.title) > 0;
}

function clusterItems(items: FeedItem[], windowHours: number): FeedItem[][] {
  const windowMs = windowHours * 60 * 60 * 1000;
  const groups: FeedItem[][] = [];
  for (const item of sortItems(items)) {
    let bestIndex = -1;
    let bestScore = 0;
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index];
      if (!group || !withinWindow(group, item, windowMs)) continue;
      let score = 0;
      for (const member of group) {
        score = Math.max(score, titleOverlap(member.title, item.title), sameStadiumDisplayIncident(member.title, item.title) ? 3 : 0);
      }
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }
    if (bestIndex >= 0) groups[bestIndex]?.push(item);
    else groups.push([item]);
  }
  return groups;
}

function attachAdvertorials(
  groups: Array<{ news: FeedItem[]; ads: FeedItem[] }>,
  ads: FeedItem[],
  windowHours: number,
): void {
  const windowMs = windowHours * 60 * 60 * 1000;
  for (const ad of sortItems(ads)) {
    let bestIndex = -1;
    let bestScore = 0;
    for (let index = 0; index < groups.length; index += 1) {
      const news = groups[index]?.news ?? [];
      if (news.length === 0 || !withinWindow(news, ad, windowMs)) continue;
      let score = 0;
      for (const member of news) {
        score = Math.max(score, titleOverlap(member.title, ad.title));
      }
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }
    if (bestIndex >= 0) {
      const group = groups[bestIndex];
      if (!group) continue;
      if (group.news.some((item) => item.sourceId === ad.sourceId)) continue;
      if (group.ads.some((item) => item.sourceId === ad.sourceId)) continue;
      group.ads.push(ad);
      continue;
    }
    const adGroup = groups.find(
      (group) =>
        group.news.length === 0 &&
        group.ads.length > 0 &&
        withinWindow(group.ads, ad, windowMs) &&
        group.ads.some((member) => titleOverlap(member.title, ad.title) > 0),
    );
    if (adGroup) {
      if (adGroup.ads.some((item) => item.sourceId === ad.sourceId)) continue;
      adGroup.ads.push(ad);
    } else {
      groups.push({ news: [], ads: [ad] });
    }
  }
}

function earliestPerSource(items: FeedItem[]): FeedItem[] {
  const kept: FeedItem[] = [];
  for (const item of sortItems(items)) {
    if (kept.some((existing) => existing.sourceId === item.sourceId)) continue;
    kept.push(item);
  }
  return kept;
}

function withinWindow(group: FeedItem[], item: FeedItem, windowMs: number): boolean {
  const itemTime = Date.parse(item.publishedAt);
  if (Number.isNaN(itemTime)) return false;
  return group.some((member) => {
    const memberTime = Date.parse(member.publishedAt);
    return !Number.isNaN(memberTime) && Math.abs(memberTime - itemTime) <= windowMs;
  });
}

function sortItems(items: FeedItem[]): FeedItem[] {
  return [...items].sort(
    (a, b) => a.publishedAt.localeCompare(b.publishedAt) || a.url.localeCompare(b.url),
  );
}

function sameCanonical(left: string, right: string): boolean {
  try {
    return canonicalUrl(left) === canonicalUrl(right);
  } catch {
    return left === right;
  }
}

function storyId(group: { news: FeedItem[]; ads: FeedItem[] }): string {
  const anchor = sortItems([...group.news, ...group.ads])[0];
  const key = anchor ? safeCanonical(anchor.url) : "empty";
  const hash = createHash("sha256").update(key).digest("hex").slice(0, 12);
  return `feed-${hash}`;
}

function uniqueId(id: string, used: Set<string>): string {
  if (!used.has(id)) {
    used.add(id);
    return id;
  }
  let suffix = 2;
  while (used.has(`${id}-${suffix}`)) suffix += 1;
  const next = `${id}-${suffix}`;
  used.add(next);
  return next;
}

function safeCanonical(url: string): string {
  try {
    return canonicalUrl(url);
  } catch {
    return url;
  }
}
