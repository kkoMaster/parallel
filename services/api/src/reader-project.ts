import {
  READER_PREVIEW_HEADLINE_LIMIT,
  SOURCE_TYPES,
  coverageStates,
  headlineLanguage,
  originalText,
  reliableTraditionalSummary,
  type Catalog,
  type ReaderCoverageCounts,
  type ReaderCoverageRow,
  type ReaderEventDetail,
  type ReaderEventSummary,
  type ReaderFilteredItem,
  type ReaderHeadline,
  type ReaderSource,
  type Source,
  type SourceType,
  type StoryCluster,
} from "@parallel/shared";
import type { ReaderDraft } from "./reader-draft";
import type { SourceOverrideMap } from "./source-settings-store";
import { readerBrief } from "./brief";
import { differingPhrases, isClaimPhrase } from "./highlight";
import { readerClaims } from "./claims";
import type { OperatorFeed } from "./serving";

export function buildReaderSources(
  sources: readonly Source[],
  draft: ReaderDraft,
  overrides: SourceOverrideMap = {},
  feeds: readonly OperatorFeed[] = [],
): ReaderSource[] {
  const feedBacked = new Set(feeds.map((feed) => feed.sourceId));
  return sources.map((source) => {
    const extra = draft.sources[source.id];
    const override = overrides[source.id];
    const recorded = feedTimes(source.id, feeds);
    const useFeed = feedBacked.has(source.id);
    return {
      id: source.id,
      name: override?.name ?? source.name,
      type: override?.type ?? source.type,
      language: source.language,
      group: source.group,
      countSeparately: source.countSeparately,
      homepage: source.homepage,
      enabled: override?.enabled ?? true,
      last_fetch_success_at: useFeed ? recorded.success : (extra?.last_fetch_success_at ?? null),
      last_fetch_failure_at: useFeed ? recorded.failure : (extra?.last_fetch_failure_at ?? null),
    };
  });
}

export function projectEventList(
  catalog: Catalog,
  review: Catalog,
  sources: readonly ReaderSource[],
  draft: ReaderDraft,
): ReaderEventSummary[] {
  const filtered = filteredIdsByEvent(review);
  return catalog.clusters
    .filter((cluster) => cluster.items.length > 0)
    .map((cluster) => {
      const detail = projectEventDetail(
        cluster,
        sources,
        filtered.get(cluster.id) ?? new Set<string>(),
        draft.discovered_at[cluster.id] ?? {},
      );
      const headlines = previewHeadlines(detail.headlines);
      return {
        id: detail.id,
        latest_published_at: detail.latest_published_at,
        seen: detail.seen,
        total: detail.total,
        independent_seen: detail.independent_seen,
        media_outlets: detail.media_outlets,
        by_type: detail.by_type,
        headline_count: detail.headlines.length,
        headlines: headlines.map((item) => ({
          source_id: item.source_id,
          source_type: item.source_type,
          name: item.name,
          title: item.title,
          language: item.language,
          zh_summary: item.zh_summary,
          zh_translation: item.zh_translation,
          highlights: item.highlights,
          url: item.url,
          published_at: item.published_at,
        })),
        brief: detail.brief,
      };
    })
    .sort((a, b) => {
      const aTime = a.latest_published_at ? Date.parse(a.latest_published_at) : 0;
      const bTime = b.latest_published_at ? Date.parse(b.latest_published_at) : 0;
      if (aTime !== bTime) return bTime - aTime;
      return a.id.localeCompare(b.id);
    });
}

export function projectEventDetail(
  cluster: StoryCluster,
  sources: readonly ReaderSource[],
  filteredSourceIds: ReadonlySet<string>,
  discovered: Record<string, string>,
): ReaderEventDetail {
  const denominator = sources.filter((source) => source.enabled && !filteredSourceIds.has(source.id));
  const byId = new Map(denominator.map((source) => [source.id, source]));
  const states = new Map(
    (cluster.coverage ?? coverageStates(cluster, denominator, new Set(denominator.map((source) => source.id)))).map(
      (entry) => [entry.sourceId, entry.state],
    ),
  );

  const headlines: ReaderHeadline[] = cluster.items
    .flatMap((item) => {
      const source = byId.get(item.sourceId);
      if (!source) return [];
      const title = originalText(source.language, item.headline);
      const language = headlineLanguage(source.language, title);
      return [
        {
          source_id: source.id,
          source_type: source.type,
          name: source.name,
          title,
          language,
          zh_summary:
            language === "en" ? reliableTraditionalSummary(item.excerpt.zhHant) : null,
          zh_translation: null,
          highlights: [],
          url: item.url,
          published_at: item.publishedAt,
          published_date_only: item.publishedDateOnly === true,
          discovered_at: item.receivedAt ?? discovered[item.sourceId] ?? null,
        },
      ];
    })
    .sort((a, b) => Date.parse(a.published_at) - Date.parse(b.published_at));

  const headlineMarks = differingPhrases(headlines.map((item) => item.title));
  headlines.forEach((item, index) => {
    item.highlights = headlineMarks[index] ?? [];
  });

  const coverage: ReaderCoverageRow[] = [];
  for (const type of SOURCE_TYPES) {
    for (const source of denominator) {
      if (source.type !== type) continue;
      const item = headlines.find((headline) => headline.source_id === source.id);
      coverage.push({
        source_id: source.id,
        source_type: source.type,
        name: source.name,
        status: item ? "seen" : (states.get(source.id) ?? "unverified"),
        published_at: item?.published_at ?? null,
        discovered_at: item?.discovered_at ?? null,
      });
    }
  }

  const counts = countCoverage(coverage);
  const latest = headlines.reduce<string | null>((current, item) => {
    if (!current) return item.published_at;
    return Date.parse(item.published_at) > Date.parse(current) ? item.published_at : current;
  }, null);

  const claimSources = headlines.flatMap((headline) => {
    const item = cluster.items.find((candidate) => candidate.sourceId === headline.source_id);
    if (!item) return [];
    return [{ sourceId: item.sourceId, headline: item.headline, excerpt: item.excerpt }];
  });

  const brief = readerBrief(
    headlines.flatMap((headline) => {
      const item = cluster.items.find((candidate) => candidate.sourceId === headline.source_id);
      if (!item) return [];
      return [
        {
          sourceId: headline.source_id,
          name: headline.name,
          url: headline.url,
          language: headlineLanguage(headline.language, originalText(headline.language ?? "zh-Hant", item.excerpt) || headline.title) ?? "zh-Hant",
          headline: headline.title,
          excerpt: originalText(headline.language ?? "zh-Hant", item.excerpt),
        },
      ];
    }),
  );

  return {
    id: cluster.id,
    latest_published_at: latest,
    summary: cluster.summary,
    summary_zh_translation: null,
    brief: markBrief(brief, headlines),
    claims: markClaims(
      readerClaims(claimSources).map((claim) => ({ ...claim, zh_translation: null, highlights: [] })),
      headlines,
    ),
    headlines,
    coverage,
    ...counts,
    media_outlets: mediaOutletCount(headlines, sources),
  };
}

function markBrief(
  brief: ReaderEventDetail["brief"],
  headlines: readonly { source_id: string; title: string; highlights: string[] }[],
): ReaderEventDetail["brief"] {
  const marks = differingPhrases(brief.accounts.map((account) => account.text));
  brief.accounts.forEach((account, index) => {
    const headline = headlines.find((item) => item.source_id === account.source_id);
    const fromAccount = (marks[index] ?? []).filter((phrase) => claimMark(phrase, account.text, headline));
    const fromHeadline = (headline?.highlights ?? []).filter(
      (phrase) => isClaimPhrase(phrase) && account.text.includes(phrase),
    );
    account.highlights = preferAccountMarks([...fromHeadline, ...fromAccount]);
  });
  return brief;
}

function claimMark(
  phrase: string,
  text: string,
  headline: { title: string; highlights: string[] } | undefined,
): boolean {
  if (!isClaimPhrase(phrase)) return false;
  if (/^[\u4e00-\u9fff]{1,2}$/.test(phrase) && !headline?.highlights.includes(phrase)) return false;
  if (/[\d%]/.test(phrase)) return true;
  if (/^(?:one|two|three|four|five|six|seven|eight|nine|ten|most)$/i.test(phrase)) return true;
  if (text.includes(`「${phrase}」`) || text.includes(`"${phrase}"`)) return true;
  const marks = headline?.highlights ?? [];
  return marks.some((mark) => phrase.includes(mark) || mark.includes(phrase));
}

function preferAccountMarks(phrases: readonly string[]): string[] {
  const ordered = [...new Set(phrases)].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const kept: string[] = [];
  for (const phrase of ordered) {
    if (kept.some((item) => item.includes(phrase))) continue;
    kept.push(phrase);
  }
  return kept;
}

function markClaims(
  claims: ReaderEventDetail["claims"],
  headlines: readonly { source_id: string; title: string; highlights: string[] }[],
): ReaderEventDetail["claims"] {
  const marks = differingPhrases(claims.map((claim) => claim.text.zhHant || claim.text.en));
  claims.forEach((claim, index) => {
    const text = claim.text.zhHant || claim.text.en;
    const headline = headlines.find((item) => claim.source_ids.includes(item.source_id));
    const fromClaim = (marks[index] ?? []).filter((phrase) => claimMark(phrase, text, headline));
    const fromHeadline = (headline?.highlights ?? []).filter(
      (phrase) => isClaimPhrase(phrase) && text.includes(phrase),
    );
    claim.highlights = preferAccountMarks([...fromHeadline, ...fromClaim]);
  });
  return claims;
}

/** Advertorial headlines for the advanced option and the operator settings page. */
export function projectFilteredItems(
  review: Catalog,
  sources: readonly ReaderSource[],
): ReaderFilteredItem[] {
  const byId = new Map(sources.map((source) => [source.id, source]));
  const items: ReaderFilteredItem[] = [];
  for (const cluster of review.clusters) {
    for (const item of cluster.filtered) {
      const source = byId.get(item.sourceId);
      if (!source || item.reason !== "advertorial") continue;
      items.push({
        event_id: cluster.id,
        source_id: source.id,
        source_type: source.type,
        name: source.name,
        title: originalText(source.language, item.headline),
        language: headlineLanguage(source.language, originalText(source.language, item.headline)),
        zh_translation: null,
        url: item.url,
        published_at: item.publishedAt,
        reason: "advertorial",
      });
    }
  }
  return items;
}

/**
 * List order for the default reader page.
 * Score = media outlet count × 0.5^(age hours / 18).
 * The outlet count uses the same rule as the two-outlet list: the same group
 * counts once, and government releases and aggregators do not count.
 * The score is not shown, and the list does not display ranks.
 */
function previewHeadlines<T extends { language?: string; published_at: string }>(headlines: readonly T[]): T[] {
  const newest = [...headlines].sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
  const preview = newest.slice(0, READER_PREVIEW_HEADLINE_LIMIT);
  if (preview.some((item) => item.language !== "en")) return preview;
  const chinese = newest.find((item) => item.language !== "en");
  if (!chinese || preview.length === 0) return preview;
  return [...preview.slice(0, -1), chinese];
}

export function readerListScore(mediaOutlets: number, publishedAt: string | null, now: Date): number {
  const at = publishedAt ? Date.parse(publishedAt) : Number.NaN;
  const ageHours = Number.isNaN(at) ? 72 : Math.max(0, (now.getTime() - at) / 3_600_000);
  return mediaOutlets * 0.5 ** (ageHours / 18);
}

/**
 * Independent media outlets on one event.
 * The same group counts once. Government releases and aggregators do not count.
 */
export function mediaOutletCount(
  headlines: readonly { source_id: string; source_type: string }[],
  sources: readonly { id: string; type: string; group?: string; countSeparately?: boolean }[],
): number {
  const byId = new Map(sources.map((source) => [source.id, source]));
  const keys = new Set<string>();
  for (const headline of headlines) {
    const source = byId.get(headline.source_id);
    const type = source?.type ?? headline.source_type;
    if (type === "government" || type === "aggregator") continue;
    if (source?.group && !source.countSeparately) keys.add(`group:${source.group}`);
    else keys.add(`source:${headline.source_id}`);
  }
  return keys.size;
}

function filteredIdsByEvent(review: Catalog): Map<string, Set<string>> {
  return new Map(
    review.clusters.map((cluster) => [
      cluster.id,
      new Set(cluster.filtered.map((item) => item.sourceId)),
    ]),
  );
}

function feedTimes(
  sourceId: string,
  feeds: readonly OperatorFeed[],
): { success: string | null; failure: string | null } {
  let success: string | null = null;
  let failure: string | null = null;
  for (const feed of feeds) {
    if (feed.sourceId !== sourceId) continue;
    if (feed.lastSuccessAt && (!success || feed.lastSuccessAt > success)) success = feed.lastSuccessAt;
    if (feed.lastError && feed.lastAttemptAt && (!failure || feed.lastAttemptAt > failure)) {
      failure = feed.lastAttemptAt;
    }
  }
  return { success, failure };
}

function countCoverage(rows: readonly ReaderCoverageRow[]): ReaderCoverageCounts {
  const byType = emptyByType();
  let seen = 0;
  let independentSeen = 0;
  for (const row of rows) {
    byType[row.source_type].total += 1;
    if (row.status === "seen") {
      seen += 1;
      byType[row.source_type].seen += 1;
      if (row.source_type === "independent_media") independentSeen += 1;
    }
  }
  return {
    seen,
    total: rows.length,
    independent_seen: independentSeen,
    media_outlets: 0,
    by_type: byType,
  };
}

function emptyByType(): Record<SourceType, { seen: number; total: number }> {
  return Object.fromEntries(SOURCE_TYPES.map((type) => [type, { seen: 0, total: 0 }])) as Record<
    SourceType,
    { seen: number; total: number }
  >;
}
