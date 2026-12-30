import {
  COVERAGE_STATUSES,
  SOURCE_TYPES,
  type CoverageStatus,
  type ReaderEventDetail,
  type ReaderEventSummary,
  type ReaderFilteredItem,
  type ReaderFollowDetail,
  type ReaderFollowSummary,
  type ReaderSource,
  type SourceType,
} from "@parallel/shared";

export type ReaderEventList = {
  origin?: "sample" | "feeds";
  events: ReaderEventSummary[];
  sources: ReaderSource[];
  scope?: "multi" | "single";
  single_count?: number;
};
export type ReaderSourceList = { sources: ReaderSource[] };
export type ReaderFilteredList = { items: ReaderFilteredItem[] };
export type ReaderFollowList = {
  origin?: "sample" | "feeds";
  threads: ReaderFollowSummary[];
};

export function isEventList(value: unknown): value is ReaderEventList {
  return (
    isRecord(value) &&
    (value.origin === undefined || value.origin === "sample" || value.origin === "feeds") &&
    Array.isArray(value.events) &&
    value.events.every(isEventSummary) &&
    Array.isArray(value.sources) &&
    value.sources.every(isSource) &&
    (value.scope === undefined || value.scope === "multi" || value.scope === "single") &&
    (value.single_count === undefined || (typeof value.single_count === "number" && Number.isFinite(value.single_count)))
  );
}

export function isEventDetail(value: unknown): value is ReaderEventDetail {
  if (!isRecord(value) || !isEventCore(value)) return false;
  return (
    isLocale(value.summary) &&
    isOptionalText(value.summary_zh_translation) &&
    isBrief(value.brief) &&
    Array.isArray(value.claims) &&
    value.claims.every(isClaim) &&
    Array.isArray(value.headlines) &&
    value.headlines.every(isHeadline) &&
    Array.isArray(value.coverage) &&
    value.coverage.every(isCoverageRow)
  );
}

export function isFollowList(value: unknown): value is ReaderFollowList {
  return (
    isRecord(value) &&
    (value.origin === undefined || value.origin === "sample" || value.origin === "feeds") &&
    Array.isArray(value.threads) &&
    value.threads.every(isFollowSummary)
  );
}

export function isFollowDetail(value: unknown): value is ReaderFollowDetail {
  if (!isRecord(value) || !isFollowSummary(value)) return false;
  const record = value as Record<string, unknown>;
  const report = record.report;
  return (
    Array.isArray(record.timeline) &&
    record.timeline.every(isFollowItem) &&
    Array.isArray(record.coverage) &&
    record.coverage.every(isCoverageRow) &&
    Array.isArray(record.claims) &&
    record.claims.every(isClaim) &&
    isRecord(report) &&
    (report.status === "waiting" || report.status === "ready" || report.status === "insufficient") &&
    Array.isArray(report.timeline) &&
    report.timeline.every(isFollowItem) &&
    Array.isArray(report.later) &&
    report.later.every(isFollowItem) &&
    Array.isArray(report.claims) &&
    report.claims.every(isClaim)
  );
}

export function isSourceList(value: unknown): value is ReaderSourceList {
  return isRecord(value) && Array.isArray(value.sources) && value.sources.every(isSource);
}

export function isSource(value: unknown): value is ReaderSource {
  return isRecord(value) && isSourceFields(value);
}

export function isFilteredList(value: unknown): value is ReaderFilteredList {
  return isRecord(value) && Array.isArray(value.items) && value.items.every(isFilteredItem);
}

export function reasonsOf(value: unknown): string[] {
  if (!isRecord(value) || !Array.isArray(value.reasons)) return [];
  return value.reasons.filter((item): item is string => typeof item === "string");
}

export async function fetchReader(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(path, { ...init, cache: "no-store" });
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

function isFollowSummary(value: unknown): value is ReaderFollowSummary {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    (value.status === "following" || value.status === "concluded") &&
    (value.latest_published_at === null || typeof value.latest_published_at === "string") &&
    typeof value.latest_title === "string" &&
    isLanguage(value.latest_language) &&
    isOptionalText(value.latest_zh_translation) &&
    (value.latest_account === undefined || typeof value.latest_account === "string") &&
    isLanguage(value.latest_account_language) &&
    (value.latest_account_zh_translation === undefined || isOptionalText(value.latest_account_zh_translation)) &&
    isCount(value.item_count) &&
    isCount(value.source_count) &&
    isCount(value.activity) &&
    Array.isArray(value.event_ids) &&
    value.event_ids.every((id) => typeof id === "string")
  );
}

function isFollowItem(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.event_id === "string" &&
    typeof value.source_id === "string" &&
    isSourceType(value.source_type) &&
    isLocale(value.name) &&
    typeof value.title === "string" &&
    isLanguage(value.language) &&
    typeof value.excerpt === "string" &&
    isOptionalText(value.zh_translation) &&
    isOptionalText(value.excerpt_zh_translation) &&
    typeof value.url === "string" &&
    typeof value.published_at === "string"
  );
}

function isClaim(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isLocale(value.text) &&
    Array.isArray(value.source_ids) &&
    value.source_ids.every((sourceId) => typeof sourceId === "string") &&
    isOptionalText(value.zh_translation) &&
    isHighlightList(value.highlights)
  );
}

function isEventSummary(value: unknown): value is ReaderEventSummary {
  if (!isRecord(value) || !isEventCore(value)) return false;
  return (
    isCount(value.headline_count) &&
    Array.isArray(value.headlines) &&
    value.headlines.every(isPreview) &&
    isBrief(value.brief)
  );
}

function isHighlightList(value: unknown): boolean {
  return Array.isArray(value) && value.every((phrase) => typeof phrase === "string");
}

function isBrief(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    (value.basis === "excerpts" || value.basis === "headlines" || value.basis === "differ" || value.basis === "insufficient") &&
    typeof value.text === "string" &&
    (value.language === null || value.language === "zh-Hant" || value.language === "en") &&
    isOptionalText(value.zh_translation) &&
    isHighlightList(value.highlights) &&
    Array.isArray(value.accounts) &&
    value.accounts.every(isBriefAccount)
  );
}

function isBriefAccount(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.source_id === "string" &&
    isLocale(value.name) &&
    typeof value.url === "string" &&
    typeof value.text === "string" &&
    (value.language === "zh-Hant" || value.language === "en") &&
    isOptionalText(value.zh_translation) &&
    Array.isArray(value.highlights) &&
    value.highlights.every((phrase) => typeof phrase === "string")
  );
}

function isEventCore(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === "string" &&
    isCount(value.seen) &&
    isCount(value.total) &&
    isCount(value.independent_seen) &&
    isCount(value.media_outlets) &&
    isByType(value.by_type) &&
    (value.latest_published_at === null || typeof value.latest_published_at === "string")
  );
}

function isPreview(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.source_id === "string" &&
    isSourceType(value.source_type) &&
    isLocale(value.name) &&
    typeof value.title === "string" &&
    isLanguage(value.language) &&
    (value.zh_summary === null || typeof value.zh_summary === "string") &&
    isOptionalText(value.zh_translation) &&
    Array.isArray(value.highlights) &&
    value.highlights.every((phrase) => typeof phrase === "string") &&
    typeof value.url === "string" &&
    typeof value.published_at === "string" &&
    (value.published_date_only === undefined || typeof value.published_date_only === "boolean")
  );
}

function isHeadline(value: unknown): boolean {
  return isPreview(value) && isRecord(value) && isNullableString(value.discovered_at);
}

function isCoverageRow(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.source_id === "string" &&
    isSourceType(value.source_type) &&
    isLocale(value.name) &&
    isCoverageStatus(value.status) &&
    isNullableString(value.published_at) &&
    isNullableString(value.discovered_at)
  );
}

function isSourceFields(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === "string" &&
    isLocale(value.name) &&
    isSourceType(value.type) &&
    isLanguage(value.language) &&
    typeof value.homepage === "string" &&
    typeof value.enabled === "boolean" &&
    isNullableString(value.last_fetch_success_at) &&
    isNullableString(value.last_fetch_failure_at)
  );
}

function isByType(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return SOURCE_TYPES.every((type) => {
    const entry = value[type];
    return isRecord(entry) && isCount(entry.seen) && isCount(entry.total);
  });
}

function isFilteredItem(value: unknown): value is ReaderFilteredItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.event_id === "string" &&
    typeof value.source_id === "string" &&
    isSourceType(value.source_type) &&
    isLocale(value.name) &&
    typeof value.title === "string" &&
    isLanguage(value.language) &&
    isOptionalText(value.zh_translation) &&
    typeof value.url === "string" &&
    typeof value.published_at === "string" &&
    value.reason === "advertorial"
  );
}

function isLocale(value: unknown): boolean {
  return isRecord(value) && typeof value.zhHant === "string" && typeof value.en === "string";
}

function isLanguage(value: unknown): boolean {
  return value === undefined || value === "zh-Hant" || value === "en";
}

function isSourceType(value: unknown): value is SourceType {
  return typeof value === "string" && SOURCE_TYPES.some((type) => type === value);
}

function isCoverageStatus(value: unknown): value is CoverageStatus {
  return typeof value === "string" && COVERAGE_STATUSES.some((status) => status === value);
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isOptionalText(value: unknown): boolean {
  return value === undefined || value === null || typeof value === "string";
}

function isCount(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}
