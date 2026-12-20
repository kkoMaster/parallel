import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { reportActivity, type Catalog, type ReaderSource } from "@parallel/shared";
import { buildFollowThreads } from "./follow";

const sources: ReaderSource[] = [
  source("stheadline", "newspaper", "星島頭條"),
  source("i-cable", "commercial_broadcaster", "有線新聞"),
  source("hkfp", "independent_media", "Hong Kong Free Press"),
  source("info", "government", "新聞公報"),
];

describe("public-report activity", () => {
  it("counts a merged government group as 0.25 and ignores aggregators", () => {
    const now = new Date("2026-12-20T02:00:00.000Z");
    const score = reportActivity(
      [
        { sourceId: "gia", publishedAt: "2026-12-20T01:00:00.000Z" },
        { sourceId: "news", publishedAt: "2026-12-20T01:10:00.000Z" },
        { sourceId: "yahoo", publishedAt: "2026-12-20T01:20:00.000Z" },
        { sourceId: "cable", publishedAt: "2026-12-20T01:30:00.000Z" },
      ],
      [
        { id: "gia", type: "government", group: "isd" },
        { id: "news", type: "government", group: "isd" },
        { id: "yahoo", type: "aggregator", countInHeat: false },
        { id: "cable", type: "commercial_broadcaster" },
      ],
      now,
    );
    assert.ok(score > 1.2 && score < 1.3);
  });
});

describe("follow threads", () => {
  it("joins later headlines that share a name and keeps digest roundups out", () => {
    const catalog = fixtureCatalog();
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    const thread = threads.find((item) => item.timeline.some((row) => row.title.includes("梁傑財")));
    assert.ok(thread);
    assert.equal(thread.item_count, 4);
    assert.equal(threads.filter((item) => item.timeline.some((row) => row.title.includes("梁傑財"))).length, 1);
    assert.equal(thread.timeline.some((row) => row.title.includes("今日重點新聞")), false);
    assert.equal(thread.status, "following");
    assert.equal(thread.report.status, "waiting");
    assert.equal(thread.latest_title.includes("舉殯"), true);
  });

  it("opens a report only after coverage goes quiet, and only from received headlines", () => {
    const catalog = fixtureCatalog();
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-22T04:00:00.000Z"));
    const thread = threads.find((item) => item.timeline.some((row) => row.title.includes("梁傑財")));
    assert.ok(thread);
    assert.equal(thread.status, "concluded");
    assert.equal(thread.report.status, "ready");
    assert.equal(thread.report.timeline.length, 4);
    assert.equal(thread.report.later.length >= 1, true);
    assert.equal(
      thread.report.timeline.every((row) => row.url.startsWith("https://example.com/")),
      true,
    );
  });
});

function fixtureCatalog(): Catalog {
  return {
    origin: "feeds",
    sources: sources.map((item) => ({
      id: item.id,
      name: item.name,
      type: item.type,
      homepage: item.homepage,
    })),
    clusters: [
      cluster("e1", "stheadline", "梁傑財案｜家屬更換律師團", "2026-12-16T07:12:58.000Z"),
      cluster("e2", "stheadline", "梁傑財案｜抖音帳號曝光", "2026-12-16T08:19:39.000Z"),
      cluster("e3", "i-cable", "梁傑財舉殯｜紐約市長及州長致哀", "2026-12-19T01:11:04.000Z"),
      cluster(
        "e4",
        "i-cable",
        "今日重點新聞｜考評局強化防作弊．梁傑財遇害案15歲少女獲釋",
        "2026-12-18T12:48:13.000Z",
      ),
      cluster("e5", "hkfp", "梁傑財案｜另一家跟進", "2026-12-18T03:00:00.000Z"),
    ],
  };
}

function cluster(id: string, sourceId: string, title: string, publishedAt: string) {
  return {
    id,
    title: { zhHant: title, en: title },
    summary: { zhHant: "", en: "" },
    updatedAt: publishedAt,
    items: [
      {
        sourceId,
        headline: { zhHant: title, en: title },
        excerpt: { zhHant: title, en: title },
        url: `https://example.com/${id}`,
        publishedAt,
      },
    ],
    coverage: sources.map((item) => ({
      sourceId: item.id,
      state: item.id === sourceId ? ("seen" as const) : ("not_seen" as const),
    })),
    filtered: [],
  };
}

function source(id: string, type: ReaderSource["type"], name: string): ReaderSource {
  return {
    id,
    name: { zhHant: name, en: name },
    type,
    homepage: `https://example.com/${id}`,
    enabled: true,
    last_fetch_success_at: "2026-12-20T00:00:00.000Z",
    last_fetch_failure_at: null,
  };
}
