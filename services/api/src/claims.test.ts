import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { catalogErrors } from "./invariants";
import { readerClaims, sharedSummary, type ClaimSource } from "./claims";
import { buildCatalog } from "./ingest/build-catalog";
import type { FeedItem } from "./ingest/cluster";
import { defaultConfig, type FeedSourceConfig, type IngestConfig } from "./ingest/config";
import { reliableTraditionalSummary, type Source } from "@parallel/shared";

const line = (zhHant: string, en = zhHant) => ({ zhHant, en });

describe("reader claims", () => {
  it("stays empty when the wording does not materially differ", () => {
    const headline = "Greystone footbridge closes for three weeks of repairs";
    assert.deepEqual(
      readerClaims([
        source("daily", headline, headline),
        source("radio", `${headline}.`, "Greystone footbridge closes for 3 weeks of repairs"),
      ]),
      [],
    );
    assert.deepEqual(sharedSummary([headline, `${headline}.`]), { zhHant: headline, en: headline });
    assert.deepEqual(sharedSummary(["", "  "]), { zhHant: "", en: "" });
  });

  it("copies differing original lines and does not write a merged summary", () => {
    const claims = readerClaims([
      source("info", "青石行人天橋封閉三週", "已通知區內，請改走斑馬線。"),
      source("daily", "青石行人天橋封閉兩週", "商戶說今早才見到圍板。"),
    ]);
    assert.deepEqual(
      claims.map((claim) => claim.text.zhHant),
      ["已通知區內，請改走斑馬線。", "商戶說今早才見到圍板。"],
    );
    assert.deepEqual(sharedSummary(["已通知區內，請改走斑馬線。", "商戶說今早才見到圍板。"]), {
      zhHant: "",
      en: "",
    });
    assert.equal(JSON.stringify(claims).includes("verdict"), false);
  });

  it("ignores an empty feed excerpt instead of inventing a side", () => {
    const claims = readerClaims([
      source("daily", "Greystone footbridge closes for two weeks of repairs", "Shops say nobody told them."),
      {
        sourceId: "radio",
        headline: line("Greystone footbridge closes for three weeks of repairs"),
        excerpt: line("（這個 feed 項目沒有短摘。）", "(This feed item did not include an excerpt.)"),
      },
    ]);
    assert.deepEqual(
      claims.map((claim) => claim.id.replace(/-[0-9a-f]{8}$/, "")),
      ["headline-daily", "headline-radio"],
    );
    assert.equal(new Set(claims.map((claim) => claim.id)).size, claims.length);
  });

  it("keeps claim ids unique when one source contributes two different excerpts", () => {
    const claims = readerClaims([
      source("i-cable", "洪水橋大學城用地今截止申請", "嶺大已遞交申請。"),
      source("i-cable", "洪水橋大學城三幅用地今日截標", "至少八間院校表明已入標。"),
      source("hkej", "洪水橋大學城用地今截標", "至少七間院校申請進駐。"),
    ]);
    assert.equal(claims.length >= 2, true);
    assert.equal(new Set(claims.map((claim) => claim.id)).size, claims.length);
  });
});

describe("traditional chinese summaries", () => {
  it("keeps Chinese text and does not treat copied English as a translation", () => {
    assert.equal(
      reliableTraditionalSummary("北岸線上走到斑馬線兩端，都有路緣石。"),
      "北岸線上走到斑馬線兩端，都有路緣石。",
    );
    assert.equal(reliableTraditionalSummary("Shops say the hoardings appeared this morning."), null);
    assert.equal(reliableTraditionalSummary("（這個 feed 項目沒有短摘。）"), null);
    assert.equal(reliableTraditionalSummary("  "), null);
  });
});

describe("feed summaries", () => {
  it("uses one shared feed summary and leaves a disagreement empty", () => {
    const same = buildCatalog(config([outlet("daily"), outlet("radio")]), [
      feed("daily", "Greystone footbridge closes for three weeks of repairs", "Shops say the hoardings appeared this morning."),
      feed("radio", "Greystone footbridge closes for three weeks of repairs.", "Shops say the hoardings appeared this morning."),
    ]);
    assert.equal(catalogErrors(same).length, 0);
    assert.equal(same.clusters[0]?.summary.zhHant, "Shops say the hoardings appeared this morning.");
    assert.equal(JSON.stringify(same).includes("這一版只並排原標題"), false);

    const oneSided = buildCatalog(config([outlet("daily"), outlet("radio")]), [
      feed("daily", "Greystone footbridge closes for three weeks of repairs", "The district was notified before the closure."),
      feed("radio", "Greystone footbridge closes for three weeks of repairs", ""),
    ]);
    assert.equal(oneSided.clusters[0]?.summary.zhHant, "The district was notified before the closure.");
    assert.equal(catalogErrors(oneSided).length, 0);

    const different = buildCatalog(config([outlet("daily"), outlet("radio")]), [
      feed("daily", "Greystone footbridge closes for three weeks of repairs", "The district was notified before the closure."),
      feed("radio", "Greystone footbridge closes for three weeks of repairs", "Shops say the hoardings appeared this morning."),
    ]);
    assert.equal(different.clusters[0]?.summary.zhHant, "");
    assert.equal(different.clusters[0]?.summary.en, "");
    assert.equal(catalogErrors(different).length, 0);
  });
});

function source(sourceId: string, headline: string, excerpt: string): ClaimSource {
  return { sourceId, headline: line(headline), excerpt: line(excerpt) };
}

function feed(sourceId: string, title: string, summary: string): FeedItem {
  return {
    sourceId,
    guid: `https://example.com/${sourceId}`,
    url: `https://example.com/${sourceId}`,
    title,
    excerpt: summary,
    summary,
    publishedAt: "2026-04-14T03:00:00.000Z",
  };
}

function outlet(id: string): FeedSourceConfig {
  return {
    id,
    name: { zhHant: id, en: id },
    type: "newspaper" satisfies Source["type"],
    homepage: `https://example.com/${id}`,
    feeds: [`https://example.com/${id}/feed.xml`],
    countSeparately: false,
  };
}

function config(sources: FeedSourceConfig[]): IngestConfig {
  return { ...defaultConfig(), mode: "feeds", sources };
}
