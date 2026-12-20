import type { Source, SourceType } from "./index";

export type ActivitySource = Pick<Source, "id" | "type" | "group" | "countSeparately" | "countInHeat">;

export type ActivityItem = {
  sourceId: string;
  publishedAt: string;
  /** When true, this item is a high-overlap reprint with no counted weight. */
  reprint?: boolean;
};

const WINDOW_HOURS = 48;
const HALF_LIFE_HOURS = 24;

/**
 * Weight for one independent source.
 * Government copy counts 0.25. Aggregators, opted-out outlets, and pure reprints count 0.
 */
export function activityWeight(source: ActivitySource, reprint = false): number {
  if (reprint) return 0;
  if (source.countInHeat === false) return 0;
  if (source.type === "aggregator") return 0;
  if (source.type === "government") return 0.25;
  return 1;
}

/**
 * Public-report activity at `now`.
 * Only items from the past 48 hours count. Each independent source uses its
 * newest counted item, decayed with a 24-hour half-life. Same-group outlets
 * count once. This is not a social-platform discussion score and not a ranking.
 */
export function reportActivity(
  items: readonly ActivityItem[],
  sources: readonly ActivitySource[],
  now: Date,
): number {
  const byId = new Map(sources.map((source) => [source.id, source]));
  const newest = new Map<string, { at: number; weight: number }>();
  const nowMs = now.getTime();
  for (const item of items) {
    const source = byId.get(item.sourceId);
    if (!source) continue;
    const at = Date.parse(item.publishedAt);
    if (Number.isNaN(at)) continue;
    const ageHours = (nowMs - at) / 3_600_000;
    if (ageHours < 0 || ageHours > WINDOW_HOURS) continue;
    const weight = activityWeight(source, item.reprint === true);
    if (weight <= 0) continue;
    const key =
      source.group && !source.countSeparately ? `group:${source.group}` : `source:${source.id}`;
    const current = newest.get(key);
    if (!current || at > current.at) newest.set(key, { at, weight });
  }
  let total = 0;
  for (const entry of newest.values()) {
    const ageHours = (nowMs - entry.at) / 3_600_000;
    total += entry.weight * 0.5 ** (ageHours / HALF_LIFE_HOURS);
  }
  return Math.round(total * 100) / 100;
}

export function governmentType(type: SourceType): boolean {
  return type === "government";
}
