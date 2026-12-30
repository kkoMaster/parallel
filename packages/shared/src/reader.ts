import type { CoverageState, LocaleText, SourceLanguage, SourceType } from "./index";

/**
 * Wire types for the reader API.
 *
 * New record fields use snake_case (`published_at`, `discovered_at`).
 * Localized strings stay `{ zhHant, en }`, the same shape as the catalog.
 *
 * `summary` is the short summary. It is not a display title and not a substitute
 * for the originals. Empty text means there was no single usable summary.
 * `claims` lists original wording when the accounts differ, and is empty when they do not.
 * There is no site-written display title on these records.
 */

/** Same three states as the catalog coverage table. */
export const COVERAGE_STATUSES = ["seen", "not_seen", "unverified"] as const;

export type CoverageStatus = CoverageState;

/** Original headlines shown on an event card before the reader opens the full table. */
export const READER_PREVIEW_HEADLINE_LIMIT = 3;

export type ReaderSource = {
  id: string;
  name: LocaleText;
  type: SourceType;
  language?: SourceLanguage;
  group?: string;
  countSeparately?: boolean;
  homepage: string;
  /** Included in the coverage denominator when true. */
  enabled: boolean;
  /** Draft until a fetcher records it. Null means this instance has no success time. */
  last_fetch_success_at: string | null;
  /** Draft until a fetcher records it. Null means this instance has no failure time. */
  last_fetch_failure_at: string | null;
};

export type ReaderHeadlinePreview = {
  source_id: string;
  source_type: SourceType;
  name: LocaleText;
  /** Original headline in `language`. Not a translation into the other language. */
  title: string;
  language?: SourceLanguage;
  /**
   * Traditional Chinese summary for an English-language source, copied from that
   * item's excerpt when the text is already Chinese. Null when there is none.
   * Never a generated translation. Chinese sources leave this null.
   */
  zh_summary: string | null;
  /**
   * Traditional Chinese translation of an English original title.
   * Null when the title is not English, or when the local translator could not translate it.
   * This is not the outlet's own Chinese headline.
   */
  zh_translation: string | null;
  /** Phrases in `title` that another received headline for this event does not use. */
  highlights: string[];
  url: string;
  published_at: string;
  /** True when the source published a date and no clock time. */
  published_date_only?: boolean;
};

/** Filtered advertorial. Headline and link only. Not part of the public event list. */
export type ReaderFilteredItem = {
  event_id: string;
  source_id: string;
  source_type: SourceType;
  name: LocaleText;
  title: string;
  language?: SourceLanguage;
  zh_translation: string | null;
  url: string;
  published_at: string;
  reason: "advertorial";
};

export type ReaderHeadline = ReaderHeadlinePreview & {
  discovered_at: string | null;
};

export type ReaderCoverageRow = {
  source_id: string;
  source_type: SourceType;
  name: LocaleText;
  status: CoverageStatus;
  published_at: string | null;
  /** When this instance received the item. Null when the catalog has no receipt time. */
  discovered_at: string | null;
};

export type ReaderCoverageCounts = {
  /** Enabled sources with status `seen`. */
  seen: number;
  /**
   * Enabled sources, excluding advertorials filtered out of this event.
   * Those items are not in the reader list and are not part of this denominator.
   */
  total: number;
  /** Enabled independent-media sources with status `seen`. */
  independent_seen: number;
  /**
   * Media outlets on this event. The same group counts once.
   * Government releases and aggregators do not count.
   */
  media_outlets: number;
  by_type: Record<SourceType, { seen: number; total: number }>;
};

/**
 * One outlet's own wording in a claim comparison.
 * `text` is copied from a headline or excerpt. `source_ids` are who used it.
 * There is no verdict on this record.
 */
export type ReaderClaim = {
  id: string;
  text: LocaleText;
  source_ids: string[];
  /** Translation of English claim wording. Null when the wording is not English or could not be translated. */
  zh_translation: string | null;
  /** Phrases in this claim's original wording that another claim does not use. */
  highlights: string[];
};

export type ReaderBriefBasis = "excerpts" | "headlines" | "differ" | "insufficient";

/** One received line used in a brief. The text is copied, not rewritten. */
export type ReaderBriefAccount = {
  source_id: string;
  name: LocaleText;
  url: string;
  text: string;
  language: SourceLanguage;
  /** Machine translation when `text` is English. Null otherwise. */
  zh_translation: string | null;
  highlights: string[];
};

/**
 * Short account of what the received reports say.
 * Text is clipped from a received excerpt or headline. Nothing is added.
 * `differ` means the excerpts do not say the same thing, so each outlet's wording stays side by side under the short account.
 */
export type ReaderBrief = {
  basis: ReaderBriefBasis;
  text: string;
  language: SourceLanguage | null;
  zh_translation: string | null;
  accounts: ReaderBriefAccount[];
  highlights: string[];
};

export type ReaderEventSummary = ReaderCoverageCounts & {
  id: string;
  latest_published_at: string | null;
  /** Full set of seen headlines. `headlines` is only the preview. */
  headline_count: number;
  headlines: ReaderHeadlinePreview[];
  brief: ReaderBrief;
};

export type ReaderFollowItem = {
  event_id: string;
  source_id: string;
  source_type: SourceType;
  name: LocaleText;
  title: string;
  language?: SourceLanguage;
  excerpt: string;
  zh_translation: string | null;
  excerpt_zh_translation: string | null;
  url: string;
  published_at: string;
};

export type ReaderFollowSummary = {
  id: string;
  status: "following" | "concluded";
  latest_published_at: string | null;
  /** Latest original headline. Not a site-written title. */
  latest_title: string;
  latest_language?: SourceLanguage;
  latest_zh_translation: string | null;
  /** Short received account from the latest excerpt. Empty when no usable excerpt was received. */
  latest_account: string;
  latest_account_language?: SourceLanguage;
  latest_account_zh_translation: string | null;
  item_count: number;
  source_count: number;
  /**
   * Public-report activity from independent sources on the recorded list.
   * Not a social-platform discussion count.
   */
  activity: number;
  event_ids: string[];
};

export type ReaderFollowReport = {
  status: "waiting" | "ready" | "insufficient";
  timeline: ReaderFollowItem[];
  later: ReaderFollowItem[];
  claims: ReaderClaim[];
};

export type ReaderFollowDetail = ReaderFollowSummary & {
  timeline: ReaderFollowItem[];
  coverage: ReaderCoverageRow[];
  claims: ReaderClaim[];
  report: ReaderFollowReport;
};

export type ReaderEventDetail = ReaderCoverageCounts & {
  id: string;
  latest_published_at: string | null;
  /**
   * Short summary. Readers still follow the original articles.
   * Both strings empty means there is no single usable summary to show.
   */
  summary: LocaleText;
  /** Translation of an English summary. Null when the summary is not English or could not be translated. */
  summary_zh_translation: string | null;
  brief: ReaderBrief;
  claims: ReaderClaim[];
  headlines: ReaderHeadline[];
  coverage: ReaderCoverageRow[];
};
