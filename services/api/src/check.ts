import { heatByType, uncoveredSources } from "@parallel/shared";
import { sampleCatalog } from "./catalog";
import { assertCatalog } from "./invariants";

assertCatalog(sampleCatalog);

for (const cluster of sampleCatalog.clusters) {
  const heat = heatByType(cluster, sampleCatalog.sources);
  const missing = uncoveredSources(cluster, sampleCatalog.sources);
  console.log(
    [
      `story ${cluster.id}`,
      `government=${heat.government}`,
      `public_broadcaster=${heat.public_broadcaster}`,
      `newspaper=${heat.newspaper}`,
      `independent_media=${heat.independent_media}`,
      `uncovered=${missing.length}`,
      `filtered=${cluster.filtered.length}`,
    ].join(" "),
  );
}

console.log("catalog ok");
