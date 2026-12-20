import { coverageStates, type Catalog } from "@parallel/shared";

/** Public responses omit advertorials. Review keeps them for the operator. */
export function presentCatalog(
  catalog: Catalog,
  verifiedSourceIds: ReadonlySet<string>,
  visibility: "public" | "review",
): Catalog {
  const clusters = catalog.clusters
    .filter((cluster) => visibility === "review" || cluster.items.length > 0)
    .map((cluster) => ({
      ...cluster,
      coverage: coverageStates(cluster, catalog.sources, verifiedSourceIds),
      filtered: visibility === "public" ? [] : cluster.filtered,
    }));
  return {
    ...catalog,
    clusters,
  };
}
