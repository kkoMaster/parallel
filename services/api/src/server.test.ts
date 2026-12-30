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
    assert.equal(body.clusters.length, 2);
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
    assert.equal(heat.commercial_broadcaster, 1);
    assert.equal(heat.digital_news_platform, 1);
    assert.equal(heat.aggregator, 0);
    assert.equal(SOURCE_TYPES.length, 8);
    assert.equal(SOURCE_TYPES.includes("international_media"), true);
    assert.equal(cluster.items.length, 7);
    assert.match(cluster.summary.zhHant, /山城市政/);
  });

  it("fills the event summary and lists differing original wording", async () => {
    const app = createApp(new StaticCatalogAdapter(sampleCatalog));
    const response = await app.request("/v1/events/sample-greystone-footbridge");
    assert.equal(response.status, 200);
    const event = await response.json();
    assert.match(event.summary.zhHant, /山城市政/);
    assert.ok(event.claims.length >= 2);
    const claimed = new Set(event.claims.flatMap((claim: { source_ids: string[] }) => claim.source_ids));
    assert.equal(claimed.has("hilltown-info"), true);
    assert.equal(claimed.has("hilltown-daily"), true);
    assert.equal(claimed.has("northbank-online"), true);
    assert.equal(claimed.has("bridgefront-life"), false);
    const english = event.claims.find((claim: { source_ids: string[]; text: { en: string } }) =>
      claim.source_ids.includes("northbank-online"),
    );
    assert.equal(english?.text.en, "Northbank Online walked the crossing and found curbs at both ends.");
    const northbank = event.headlines.find(
      (row: { source_id: string; language?: string; title?: string; zh_summary?: string | null }) =>
        row.source_id === "northbank-online",
    );
    assert.equal(northbank?.language, "en");
    assert.equal(northbank?.title, "The diversion never says how a wheelchair gets across");
    assert.equal(northbank?.zh_summary, "北岸線上走到斑馬線兩端，都有路緣石。");
    const release = event.headlines.find(
      (row: { source_id: string; zh_summary?: string | null }) => row.source_id === "hilltown-info",
    );
    assert.equal(release?.zh_summary, null);
    assert.equal(JSON.stringify(event).includes("opening-discount"), false);
    assert.equal(JSON.stringify(event).includes("verdict"), false);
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

  it("keeps filtered advertorials off the event list and on the advanced route", async () => {
    const app = createApp(new StaticCatalogAdapter(sampleCatalog));
    const list = await (await app.request("/v1/events")).json();
    assert.equal(JSON.stringify(list).includes("opening-discount"), false);
    const hidden = await app.request("/v1/events/sample-greystone-footbridge/filtered");
    assert.equal(hidden.status, 200);
    const body = await hidden.json();
    assert.equal(body.items.length, 1);
    assert.equal(body.items[0].source_id, "bridgefront-life");
    assert.equal(body.items[0].reason, "advertorial");
    assert.equal(body.items[0].title, "青石天橋旁新舖開幕，維修期間出示此稿可打折");
    assert.equal(body.items[0].url, "https://example.com/sample/bridgefront-life/opening-discount");
    assert.equal("body" in body.items[0], false);
    const ferry = await (await app.request("/v1/events/sample-weekend-ferry/filtered")).json();
    assert.equal(ferry.items.length, 0);
    const missing = await app.request("/v1/events/missing-event/filtered");
    assert.equal(missing.status, 404);
    const all = await (await app.request("/v1/filtered")).json();
    assert.equal(all.items.length, 1);
    assert.equal(all.items[0].event_id, "sample-greystone-footbridge");
  });
});
