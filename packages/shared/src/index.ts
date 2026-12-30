/**
 * Shared catalog types.
 *
 * Source type describes what kind of outlet an item came from.
 * It is not a political score. Do not add lean, spectrum, left/right,
 * or blue/green fields.
 *
 * Records are metadata only: names, headlines, short excerpts, summaries,
 * and links. Do not add a field for the article body.
 */

export const SOURCE_TYPES = [
  "government",
  "public_broadcaster",
  "commercial_broadcaster",
  "newspaper",
  "digital_news_platform",
  "independent_media",
  "international_media",
  "aggregator",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_LANGUAGES = ["zh-Hant", "en"] as const;

export type SourceLanguage = (typeof SOURCE_LANGUAGES)[number];

export type LocaleText = {
  zhHant: string;
  en: string;
};

/**
 * Reader-facing marks for the publishing forms.
 * These name the kind of text, not a political camp or a foreign-influence score.
 */
export const sourceTypeLabel: Record<SourceType, LocaleText> = {
  government: { zhHant: "政府稿", en: "Government release" },
  public_broadcaster: { zhHant: "公共廣播", en: "Public broadcaster" },
  commercial_broadcaster: { zhHant: "商業廣播", en: "Commercial broadcaster" },
  newspaper: { zhHant: "報章", en: "Newspaper" },
  digital_news_platform: { zhHant: "數碼新聞平台", en: "Digital news platform" },
  independent_media: { zhHant: "獨立媒體", en: "Independent media" },
  international_media: { zhHant: "國際媒體", en: "International media" },
  aggregator: { zhHant: "轉載／聚合", en: "Reprint / aggregation" },
};

/**
 * The outlet's own headline.
 * English sources stay in English. When a feed stored the same original string
 * in both languages, either field is that original title.
 */
export function originalText(language: SourceLanguage | undefined, text: LocaleText): string {
  if (language === "en") return text.en;
  if (language === "zh-Hant") return text.zhHant;
  return text.zhHant === text.en ? text.en : text.zhHant;
}

/**
 * Language of one original headline. Mixed-language outlets keep each title
 * in the script it was published in. This does not translate.
 */
export function headlineLanguage(
  sourceLanguage: SourceLanguage | undefined,
  title: string,
): SourceLanguage | undefined {
  if (/\p{Script=Han}/u.test(title)) return "zh-Hant";
  if (/[A-Za-z]/.test(title)) return "en";
  return sourceLanguage;
}

const NOT_A_SUMMARY = new Set([
  "（這個 feed 項目沒有短摘。）",
  "這一版只並排原標題，不另寫摘要。",
]);

/**
 * A Traditional Chinese summary only when the text is already Chinese.
 * English copied into the Chinese field, and placeholder sentences, are not summaries.
 * This does not translate anything.
 */
export function reliableTraditionalSummary(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed || NOT_A_SUMMARY.has(trimmed)) return null;
  if (!/\p{Script=Han}/u.test(trimmed)) return null;
  return trimmed;
}

export type Source = {
  id: string;
  name: LocaleText;
  type: SourceType;
  /**
   * Language of this outlet's original headlines. Not a political label.
   * Omitted on feed config that has not set one; the feed title is already the original.
   */
  language?: SourceLanguage;
  homepage: string;
  /**
   * Outlets that share a group count once for heat, unless countSeparately is set.
   * This is operator config, not a roster of real media groups.
   */
  group?: string;
  countSeparately?: boolean;
  /**
   * When false, this outlet stays on the coverage list but adds nothing to
   * the public-report activity figure. Lausan is the recorded example.
   */
  countInHeat?: boolean;
};

export const COVERAGE_STATES = ["seen", "not_seen", "unverified"] as const;

export type CoverageState = (typeof COVERAGE_STATES)[number];

export const coverageStateLabel: Record<CoverageState, LocaleText> = {
  seen: { zhHant: "已見", en: "Seen" },
  not_seen: { zhHant: "未見", en: "Not seen" },
  unverified: { zhHant: "無法核對", en: "Could not verify" },
};

export type SourceCoverage = {
  sourceId: string;
  state: CoverageState;
};

export type CoverageItem = {
  sourceId: string;
  /** The outlet's own headline, not a rewrite. */
  headline: LocaleText;
  /** A short fragment for side-by-side comparison. Never the full article. */
  excerpt: LocaleText;
  url: string;
  publishedAt: string;
  /** True when the public page gave a date and no clock time. */
  publishedDateOnly?: boolean;
  /** When this instance first stored the item. Omitted when unknown. */
  receivedAt?: string;
};

export type FilterReason = "advertorial";

export type FilteredItem = {
  sourceId: string;
  reason: FilterReason;
  headline: LocaleText;
  url: string;
  publishedAt: string;
};

export type StoryCluster = {
  id: string;
  title: LocaleText;
  /** Short orientation. Readers follow item links for the originals. */
  summary: LocaleText;
  updatedAt: string;
  items: CoverageItem[];
  /**
   * One entry per configured source.
   * The API adds this. The hand-written sample file may omit it.
   * seen: we have that source's original headline.
   * not_seen: we successfully checked and found no coverage.
   * unverified: we could not check. A failed or skipped fetch is never not_seen.
   */
  coverage?: SourceCoverage[];
  /**
   * Operator review only. The public catalog leaves this empty.
   * Filtered advertorials (軟文) stay out of the public reader list and out of the reader denominator.
   */
  filtered: FilteredItem[];
};

export type Catalog = {
  sources: Source[];
  clusters: StoryCluster[];
  /**
   * Set by the API when it serves a catalog.
   * Omitted on the hand-written sample file.
   * "feeds" means the clusters were built from the operator's RSS/Atom config.
   */
  origin?: "sample" | "feeds";
};

export type HeatByType = Record<SourceType, number>;

/**
 * Counts only, split by source type. Not a ranking and not a heat board.
 * A source counts once. Outlets in the same group count once together,
 * using the type of the first configured member that covered the story,
 * unless that member sets countSeparately.
 */
export function heatByType(
  cluster: StoryCluster,
  sources: readonly Source[],
): HeatByType {
  const heat = Object.fromEntries(SOURCE_TYPES.map((type) => [type, 0])) as HeatByType;
  const covered = new Set(cluster.items.map((item) => item.sourceId));
  const counted = new Set<string>();
  for (const source of sources) {
    if (!covered.has(source.id)) continue;
    const key =
      source.group && !source.countSeparately ? `group:${source.group}` : `source:${source.id}`;
    if (counted.has(key)) continue;
    counted.add(key);
    heat[source.type] += 1;
  }
  return heat;
}

/** seen when this story has the source's headline; otherwise not_seen only if that source was checked. */
export function coverageStates(
  cluster: Pick<StoryCluster, "items">,
  sources: readonly Pick<Source, "id">[],
  verifiedSourceIds: ReadonlySet<string>,
): SourceCoverage[] {
  const seen = new Set(cluster.items.map((item) => item.sourceId));
  return sources.map((source) => ({
    sourceId: source.id,
    state: seen.has(source.id)
      ? "seen"
      : verifiedSourceIds.has(source.id)
        ? "not_seen"
        : "unverified",
  }));
}

/** Catalog sources with no item on this story, excluding filtered items. */
export function uncoveredSources(
  cluster: StoryCluster,
  sources: readonly Source[],
): Source[] {
  const covered = new Set(cluster.items.map((item) => item.sourceId));
  const heldBack = new Set(cluster.filtered.map((item) => item.sourceId));
  return sources.filter(
    (source) => !covered.has(source.id) && !heldBack.has(source.id),
  );
}

/**
 * Self-host seam. A later importer should implement this and still return
 * headlines, short excerpts, and links — not article bodies.
 */
export interface CatalogAdapter {
  load(): Promise<Catalog>;
}

export const EXCERPT_MAX_CHARS = 280;
export const SUMMARY_MAX_CHARS = 600;
export const TITLE_MAX_CHARS = 120;

export {
  activityWeight,
  reportActivity,
} from "./heat";
export type { ActivityItem, ActivitySource } from "./heat";
export {
  COVERAGE_STATUSES,
  READER_PREVIEW_HEADLINE_LIMIT,
} from "./reader";
export type {
  CoverageStatus,
  ReaderClaim,
  ReaderCoverageCounts,
  ReaderCoverageRow,
  ReaderEventDetail,
  ReaderBrief,
  ReaderBriefAccount,
  ReaderBriefBasis,
  ReaderEventSummary,
  ReaderFilteredItem,
  ReaderFollowDetail,
  ReaderFollowItem,
  ReaderFollowReport,
  ReaderFollowSummary,
  ReaderHeadline,
  ReaderHeadlinePreview,
  ReaderSource,
} from "./reader";
export { formatHongKongAbsolute, formatHongKongDate, formatHongKongRelative } from "./time";
export type { ReaderLang } from "./time";
