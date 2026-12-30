import {
  formatHongKongAbsolute,
  formatHongKongRelative,
  SOURCE_TYPES,
  type Catalog,
  type CoverageItem,
  type ReaderClaim,
} from "@parallel/shared";
import { presentCatalog } from "./present";
import type { ReaderDraft } from "./reader-draft";
import { buildReaderSources, projectEventDetail, projectEventList } from "./reader-project";
import { parseSourcePatch } from "./source-patch";

export function readerDraftErrors(catalog: Catalog, draft: ReaderDraft): string[] {
  const errors: string[] = [];
  const sourceIds = new Set(catalog.sources.map((source) => source.id));
  const clusterIds = new Set(catalog.clusters.map((cluster) => cluster.id));

  for (const sourceId of Object.keys(draft.sources)) {
    if (!sourceIds.has(sourceId)) errors.push(`reader draft names unknown source ${sourceId}`);
  }
  for (const sourceId of sourceIds) {
    if (!draft.sources[sourceId]) errors.push(`reader draft is missing fetch fields for ${sourceId}`);
  }

  for (const [eventId, bySource] of Object.entries(draft.discovered_at)) {
    if (!clusterIds.has(eventId)) errors.push(`reader draft has discovered_at for unknown event ${eventId}`);
    const cluster = catalog.clusters.find((item) => item.id === eventId);
    if (!cluster) continue;
    const published = new Map(cluster.items.map((item) => [item.sourceId, item.publishedAt]));
    for (const [sourceId, discoveredAt] of Object.entries(bySource)) {
      const publishedAt = published.get(sourceId);
      if (!publishedAt) {
        errors.push(`discovered_at for ${eventId}/${sourceId} has no coverage item`);
        continue;
      }
      if (Number.isNaN(Date.parse(discoveredAt))) {
        errors.push(`discovered_at for ${eventId}/${sourceId} is not a time`);
        continue;
      }
      if (Date.parse(discoveredAt) < Date.parse(publishedAt)) {
        errors.push(`discovered_at for ${eventId}/${sourceId} is earlier than published_at`);
      }
    }
    for (const item of cluster.items) {
      if (!bySource[item.sourceId]) {
        errors.push(`reader draft is missing discovered_at for ${eventId}/${item.sourceId}`);
      }
    }
  }

  const verified = new Set(catalog.sources.map((source) => source.id));
  const published = presentCatalog({ ...catalog, origin: "sample" }, verified, "public");
  const review = presentCatalog({ ...catalog, origin: "sample" }, verified, "review");
  const sources = buildReaderSources(published.sources, draft);
  const list = projectEventList(published, review, sources, draft);
  const footbridgeId = "sample-greystone-footbridge";
  const publicFootbridge = published.clusters.find((item) => item.id === footbridgeId);
  const reviewFootbridge = review.clusters.find((item) => item.id === footbridgeId);
  if (!publicFootbridge || !reviewFootbridge) {
    errors.push("sample is missing the footbridge event");
    return errors;
  }
  const footbridge = projectEventDetail(
    publicFootbridge,
    sources,
    new Set(reviewFootbridge.filtered.map((item) => item.sourceId)),
    draft.discovered_at[footbridgeId] ?? {},
  );
  if (!footbridge.summary.zhHant.trim()) errors.push("the v0 summary text is missing from the event payload");
  checkClaims(errors, "footbridge", footbridge.claims, publicFootbridge.items);
  if (footbridge.claims.some((claim) => claim.source_ids.includes("bridgefront-life"))) {
    errors.push("a filtered advertorial must stay out of the claim comparison");
  }
  const english = "The diversion never says how a wheelchair gets across";
  const northbankItem = publicFootbridge.items.find((item) => item.sourceId === "northbank-online");
  const englishClaim = footbridge.claims.find((claim) => claim.source_ids.includes("northbank-online"));
  if (
    !northbankItem ||
    !englishClaim ||
    (englishClaim.text.en !== northbankItem.headline.en && englishClaim.text.en !== northbankItem.excerpt.en)
  ) {
    errors.push("an English source's claim must keep its original English wording");
  }
  const peak = footbridge.coverage.find((row) => row.source_id === "peak-line");
  if (peak?.status !== "not_seen") {
    errors.push("a checked sample source with no item is not_seen, not unverified");
  }
  if (
    footbridge.coverage.some((row) => row.source_id === "bridgefront-life") ||
    footbridge.headlines.some((row) => row.source_id === "bridgefront-life")
  ) {
    errors.push("a filtered advertorial must stay out of the reader list and the denominator");
  }
  const northbank = footbridge.headlines.find((row) => row.source_id === "northbank-online");
  if (northbank?.language !== "en" || northbank.title !== english) {
    errors.push("an English-language source must keep its original English headline");
  }
  if (northbank?.zh_summary !== "北岸線上走到斑馬線兩端，都有路緣石。") {
    errors.push("an English source must keep its existing Traditional Chinese summary, not a new translation");
  }
  const release = footbridge.headlines.find((row) => row.source_id === "hilltown-info");
  if (!release || release.language !== "zh-Hant" || release.title.startsWith("Release:") || release.zh_summary !== null) {
    errors.push("a Chinese source must keep its original Chinese headline");
  }
  if (!footbridge.by_type.aggregator || Object.keys(footbridge.by_type).length !== SOURCE_TYPES.length) {
    errors.push("coverage must be grouped by the publishing forms");
  }
  const listed = list.find((event) => event.id === footbridgeId);
  if (listed?.headlines.find((row) => row.source_id === "northbank-online")?.title !== english) {
    errors.push("the event list must show the English headline, not a Chinese translation");
  }
  if (listed?.headlines.some((row) => row.source_id === "bridgefront-life")) {
    errors.push("the event list must not preview a filtered advertorial");
  }

  const renamed = buildReaderSources(published.sources, draft, {
    "hilltown-daily": { name: { zhHant: "山城日報測試", en: "Hilltown Daily Test" }, type: "independent_media" },
    "pier-weekly": { enabled: false },
  });
  const ferry = published.clusters.find((item) => item.id === "sample-weekend-ferry");
  if (!ferry) {
    errors.push("sample is missing the ferry event");
  } else {
    const projected = projectEventDetail(ferry, renamed, new Set(), draft.discovered_at[ferry.id] ?? {});
    if (projected.claims.length < 2) {
      errors.push("the ferry accounts differ, so the claim comparison should not be empty");
    }
    if (projected.coverage.some((row) => row.source_id === "pier-weekly")) {
      errors.push("a disabled source must leave the coverage denominator");
    }
    const daily = projected.coverage.find((row) => row.source_id === "hilltown-daily");
    if (daily?.source_type !== "independent_media" || daily.name.zhHant !== "山城日報測試") {
      errors.push("source settings must change the name and type used in coverage");
    }
  }

  const invalidType = parseSourcePatch({ type: "lean" });
  if (invalidType.ok || !invalidType.reasons.includes("type_invalid")) {
    errors.push("a source type outside the publishing forms must be rejected");
  }
  const forbidden = parseSourcePatch({ lean: "left", enabled: true });
  if (forbidden.ok || !forbidden.reasons.includes("forbidden_field")) {
    errors.push("source settings must reject a political-lean field");
  }
  const missingName = parseSourcePatch({ name: { zhHant: "只有中文", en: "  " } });
  if (missingName.ok || !missingName.reasons.includes("name_required")) {
    errors.push("source settings must require both names");
  }

  const clock = "2026-04-14T16:40:00+08:00";
  const absolute = formatHongKongAbsolute(clock, "zhHant");
  if (!absolute.includes("16:40") || !absolute.includes("2026")) {
    errors.push(`Hong Kong absolute time was ${absolute}, expected 16:40 in 2026`);
  }
  const now = new Date("2026-04-14T17:00:00+08:00");
  const justNow = formatHongKongRelative("2026-04-14T16:59:30+08:00", "zhHant", now);
  const tenMinutes = formatHongKongRelative("2026-04-14T16:50:00+08:00", "zhHant", now);
  const ninetyMinutes = formatHongKongRelative("2026-04-14T15:30:00+08:00", "zhHant", now);
  const ninetyEnglish = formatHongKongRelative("2026-04-14T15:30:00+08:00", "en", now);
  if (justNow !== "剛剛") errors.push(`expected 剛剛 for a sub-minute time, got ${justNow}`);
  if (tenMinutes === "剛剛" || tenMinutes !== "10 分鐘前") {
    errors.push(`a 10-minute-old time must not read 剛剛, got ${tenMinutes}`);
  }
  if (!ninetyMinutes || ninetyMinutes.includes("剛剛")) {
    errors.push(`a 90-minute-old time must not read 剛剛, got ${ninetyMinutes}`);
  }
  if (!ninetyEnglish || ninetyEnglish.includes("Just now")) {
    errors.push(`a 90-minute-old time must not read Just now, got ${ninetyEnglish}`);
  }
  if (formatHongKongRelative("2026-04-14T18:00:00+08:00", "zhHant", now) !== null) {
    errors.push("a future time must not get a relative label");
  }

  return errors;
}

function checkClaims(
  errors: string[],
  label: string,
  claims: readonly ReaderClaim[],
  items: readonly CoverageItem[],
): void {
  if (claims.length < 2) {
    errors.push(`${label} accounts differ, so the claim comparison needs more than one wording`);
  }
  const allowed = new Set<string>();
  const seen = new Set(items.map((item) => item.sourceId));
  for (const item of items) {
    allowed.add(item.headline.zhHant);
    allowed.add(item.headline.en);
    allowed.add(item.excerpt.zhHant);
    allowed.add(item.excerpt.en);
  }
  const claimed = new Set<string>();
  for (const claim of claims) {
    if (!allowed.has(claim.text.zhHant) || !allowed.has(claim.text.en)) {
      errors.push(`${label} claim ${claim.id} must copy an original headline or excerpt`);
    }
    if (claim.source_ids.length === 0) errors.push(`${label} claim ${claim.id} has no source`);
    for (const sourceId of claim.source_ids) {
      if (!seen.has(sourceId)) errors.push(`${label} claim cites ${sourceId}, which has no coverage item`);
      claimed.add(sourceId);
    }
  }
  for (const sourceId of seen) {
    if (!claimed.has(sourceId)) errors.push(`${label} is missing a claim for ${sourceId}`);
  }
}

export function assertReaderDraft(catalog: Catalog, draft: ReaderDraft): void {
  const errors = readerDraftErrors(catalog, draft);
  if (errors.length > 0) {
    throw new Error(`Reader draft check failed:\n- ${errors.join("\n- ")}`);
  }
}
