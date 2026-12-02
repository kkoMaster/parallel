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
  "newspaper",
  "independent_media",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export type LocaleText = {
  zhHant: string;
  en: string;
};

export const sourceTypeLabel: Record<SourceType, LocaleText> = {
  government: { zhHant: "政府機關", en: "Government" },
  public_broadcaster: { zhHant: "公共廣播", en: "Public broadcaster" },
  newspaper: { zhHant: "報紙", en: "Newspaper" },
  independent_media: { zhHant: "獨立媒體", en: "Independent media" },
};

export type Source = {
  id: string;
  name: LocaleText;
  type: SourceType;
  homepage: string;
};

export type CoverageItem = {
  sourceId: string;
  /** The outlet's own headline, not a rewrite. */
  headline: LocaleText;
  /** A short fragment for side-by-side comparison. Never the full article. */
  excerpt: LocaleText;
  url: string;
  publishedAt: string;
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
  /** Same-topic items kept out of the comparison and out of the heat counts. */
  filtered: FilteredItem[];
};

export type Catalog = {
  sources: Source[];
  clusters: StoryCluster[];
};

export type HeatByType = Record<SourceType, number>;

/** Distinct sources on this story, counted once, split by source type. */
export function heatByType(
  cluster: StoryCluster,
  sources: readonly Source[],
): HeatByType {
  const byId = new Map(sources.map((source) => [source.id, source]));
  const heat: HeatByType = {
    government: 0,
    public_broadcaster: 0,
    newspaper: 0,
    independent_media: 0,
  };
  const seen = new Set<string>();
  for (const item of cluster.items) {
    if (seen.has(item.sourceId)) continue;
    seen.add(item.sourceId);
    const source = byId.get(item.sourceId);
    if (!source) continue;
    heat[source.type] += 1;
  }
  return heat;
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
