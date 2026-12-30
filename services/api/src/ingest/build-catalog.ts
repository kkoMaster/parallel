import {
  TITLE_MAX_CHARS,
  type Catalog,
  type CoverageItem,
  type FilteredItem,
  type LocaleText,
  type Source,
} from "@parallel/shared";
import { isAdvertorial } from "./advertorial";
import { isLivelihoodReport } from "./livelihood";
import { buildStoryDrafts, type FeedItem } from "./cluster";
import type { FeedSourceConfig, IngestConfig } from "./config";
import { sharedSummary } from "../claims";
import { cleanSummary, truncateChars } from "./text";

export function buildCatalog(config: IngestConfig, items: FeedItem[]): Catalog {
  const sources = config.sources.map(toSource);
  const typeById = new Map(config.sources.map((source) => [source.id, source.type]));
  const news: FeedItem[] = [];
  const ads: FeedItem[] = [];
  for (const item of items) {
    if (!item.title.trim() || Number.isNaN(Date.parse(item.publishedAt))) continue;
    if (typeById.get(item.sourceId) === "international_media" && !isLivelihoodReport(item)) continue;
    if (isAdvertorial(item, config.advertorial)) ads.push(item);
    else news.push(item);
  }
  const drafts = buildStoryDrafts(news, ads, config.poll.clusterWindowHours);
  const clusters = drafts
    .map((draft) => {
      const anchor = [...draft.news, ...draft.ads].sort(byTime)[0];
      if (!anchor) return null;
      const updatedAt = [...draft.news, ...draft.ads].map((item) => item.publishedAt).sort().at(-1);
      if (!updatedAt) return null;
      const news = draft.news.sort(byTime);
      return {
        id: draft.id,
        title: both(truncateChars(anchor.title, TITLE_MAX_CHARS)),
        summary: sharedSummary(news.map((item) => cleanSummary(item.summary))),
        updatedAt,
        items: news.map(toCoverage),
        filtered: draft.ads.sort(byTime).map(toFiltered),
      };
    })
    .filter((cluster): cluster is NonNullable<typeof cluster> => cluster !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { origin: "feeds", sources, clusters };
}

function toCoverage(item: FeedItem): CoverageItem {
  return {
    sourceId: item.sourceId,
    headline: both(item.title),
    excerpt: excerptText(item.excerpt),
    url: item.url,
    publishedAt: item.publishedAt,
    publishedDateOnly: item.dateOnly,
    receivedAt: item.receivedAt,
  };
}

function toFiltered(item: FeedItem): FilteredItem {
  return {
    sourceId: item.sourceId,
    reason: "advertorial",
    headline: both(item.title),
    url: item.url,
    publishedAt: item.publishedAt,
  };
}

function excerptText(excerpt: string): LocaleText {
  if (!excerpt.trim()) {
    return {
      zhHant: "（這個 feed 項目沒有短摘。）",
      en: "(This feed item did not include an excerpt.)",
    };
  }
  return both(excerpt);
}

function both(value: string): LocaleText {
  return { zhHant: value, en: value };
}

function toSource(source: FeedSourceConfig): Source {
  return {
    id: source.id,
    name: source.name,
    type: source.type,
    language: source.language,
    homepage: source.homepage,
    group: source.group,
    countSeparately: source.countSeparately || undefined,
    countInHeat: source.countInHeat ?? source.type !== "aggregator",
  };
}

function byTime(a: FeedItem, b: FeedItem): number {
  return a.publishedAt.localeCompare(b.publishedAt) || a.url.localeCompare(b.url);
}
