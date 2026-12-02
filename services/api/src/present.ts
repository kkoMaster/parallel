import { coverageStates, type Catalog } from "@parallel/shared";

/** Public responses omit advertorials. Review keeps them for the operator. */
export function presentCatalog(
  catalog: Catalog,
  verifiedSourceIds: ReadonlySet<string>,
  visibility: "public" | "review",
): Catalog {
  return {
    ...catalog,
    clusters: catalog.clusters.map((cluster) => ({
      ...cluster,
      coverage: coverageStates(cluster, catalog.sources, verifiedSourceIds),
      filtered: visibility === "public" ? [] : cluster.filtered,
    })),
  };
}
