import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SOURCE_TYPES, heatByType } from "@parallel/shared";
import { StaticCatalogAdapter } from "./adapter";
import { sampleCatalog } from "./catalog";
import { catalogErrors } from "./invariants";
import { createApp } from "./server";

describe("GET /v1/catalog", () => {
  it("serves the fictional sample with coverage states and no advertorials", async () => {
    const app = createApp(new StaticCatalogAdapter(sampleCatalog));
    const response = await app.request("/v1/catalog");
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.origin, "sample");
    assert.equal(body.clusters.length, 1);
    assert.equal(catalogErrors(body).length, 0);
    const cluster = body.clusters[0];
    assert.equal(cluster.filtered.length, 0);
    assert.equal(JSON.stringify(body).includes("opening-discount"), false);
    assert.equal(cluster.coverage.length, sampleCatalog.sources.length);
    const state = Object.fromEntries(cluster.coverage.map((entry: { sourceId: string; state: string }) => [entry.sourceId, entry.state]));
    assert.equal(state["hilltown-info"], "seen");
    assert.equal(state["hilltown-daily"], "seen");
    assert.equal(state["laneway-review"], "seen");
    assert.equal(state["peak-line"], "not_seen");
    assert.equal(state["pier-weekly"], "not_seen");
    assert.equal(state["bridgefront-life"], "not_seen");
    assert.equal(Object.values(state).includes("unverified"), false);
    const heat = heatByType(cluster, body.sources);
    assert.equal(heat.government, 1);
    assert.equal(heat.public_broadcaster, 1);
    assert.equal(heat.newspaper, 2);
    assert.equal(heat.independent_media, 1);
    assert.equal(heat.commercial_broadcaster, 0);
    assert.equal(heat.digital_news_platform, 0);
    assert.equal(heat.aggregator, 0);
    assert.equal(SOURCE_TYPES.length, 7);
    assert.equal(cluster.items.length, 5);
    assert.match(cluster.summary.zhHant, /山城市政/);
  });

  it("keeps advertorials on the operator review path", async () => {
    const app = createApp(new StaticCatalogAdapter(sampleCatalog));
    const response = await app.request("/v1/review");
    const body = await response.json();
    assert.equal(body.clusters[0].filtered.length, 1);
    assert.equal(body.clusters[0].filtered[0].sourceId, "bridgefront-life");
    assert.equal(body.clusters[0].filtered[0].reason, "advertorial");
    assert.equal(JSON.stringify(body).includes("opening-discount"), true);
    const sources = await (await app.request("/v1/sources")).json();
    assert.equal(sources.mode, "sample");
    assert.equal(sources.sources.length, sampleCatalog.sources.length);
    assert.equal(JSON.stringify(sources).includes("opening-discount"), false);
  });
});
