import { SOURCE_TYPES, heatByType, uncoveredSources } from "@parallel/shared";
import { sampleCatalog } from "./catalog";
import { assertCatalog } from "./invariants";

assertCatalog(sampleCatalog);

for (const cluster of sampleCatalog.clusters) {
  const heat = heatByType(cluster, sampleCatalog.sources);
  const missing = uncoveredSources(cluster, sampleCatalog.sources);
  console.log(
    [
      `story ${cluster.id}`,
      ...SOURCE_TYPES.map((type) => `${type}=${heat[type]}`),
      `uncovered=${missing.length}`,
      `filtered=${cluster.filtered.length}`,
    ].join(" "),
  );
}

console.log("catalog ok");
