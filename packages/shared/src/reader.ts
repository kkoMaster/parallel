import type { CoverageState, LocaleText, SourceLanguage, SourceType } from "./index";

/**
 * Wire types for the reader API.
 *
 * New record fields use snake_case (`published_at`, `discovered_at`).
 * Localized strings stay `{ zhHant, en }`, the same shape as the catalog.
 *
 * `summary` is the v0 summary slot. This cut does not treat it as the page lead.
 * `claims` is the v0 claim-by-claim slot. This cut leaves the list empty.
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
  url: string;
  published_at: string;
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
  by_type: Record<SourceType, { seen: number; total: number }>;
};

/**
 * Hook for v0 claim-by-claim comparison when accounts differ.
 * This cut does not populate it.
 */
export type ReaderClaim = {
  id: string;
  text: LocaleText;
  source_ids: string[];
};

export type ReaderEventSummary = ReaderCoverageCounts & {
  id: string;
  latest_published_at: string | null;
  /** Full set of seen headlines. `headlines` is only the preview. */
  headline_count: number;
  headlines: ReaderHeadlinePreview[];
};

export type ReaderEventDetail = ReaderCoverageCounts & {
  id: string;
  latest_published_at: string | null;
  /**
   * Catalog summary, kept for the v0 summary slot.
   * Readers still follow the original articles. This is not a display title.
   */
  summary: LocaleText;
  claims: ReaderClaim[];
  headlines: ReaderHeadline[];
  coverage: ReaderCoverageRow[];
};
