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

  it("does not join different Kai Tak stories just because they share the place name", () => {
    const catalog = fixtureCatalog();
    catalog.clusters.push(
      cluster("k1", "hkfp", "Kai Tak transit may stop during extreme weather", "2026-12-19T05:13:21.000Z"),
      cluster("k2", "stheadline", "Kai Tak transit may stop during extreme weather", "2026-12-19T06:13:21.000Z"),
      cluster("k3", "i-cable", "Kai Tak transit may stop during extreme weather", "2026-12-20T06:13:21.000Z"),
      cluster("k4", "hkfp", "Falling TV screen injures worker in Kai Tak", "2026-12-21T12:50:53.000Z"),
      cluster("k5", "stheadline", "Falling TV screen injures worker in Kai Tak", "2026-12-21T13:10:53.000Z"),
      cluster("k6", "i-cable", "Falling TV screen injures worker in Kai Tak", "2026-12-21T14:10:53.000Z"),
    );
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-21T16:00:00.000Z"));
    assert.equal(
      threads.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("transit")) &&
          thread.timeline.some((row) => row.title.includes("TV screen")),
      ),
      false,
    );
  });

  it("does not join separate statistics releases or unrelated health notices", () => {
    const catalog = fixtureCatalog();
    catalog.clusters.push(
      cluster("s1", "info", "二零二六年第三季服務行業按季業務收益指數", "2026-12-10T08:00:00.000Z"),
      cluster("s2", "info", "二零二六年第三季《公開資料守則》統計數字發表", "2026-12-18T08:00:00.000Z"),
      cluster("h1", "info", "衞生防護中心調查兩宗懷疑因享用火鍋而一氧化碳中毒的個案", "2026-12-17T08:00:00.000Z"),
      cluster("h2", "info", "衞生防護中心調查猴痘確診個案", "2026-12-18T08:00:00.000Z"),
      cluster("h3", "stheadline", "衞生防護中心調查猴痘確診個案", "2026-12-18T09:00:00.000Z"),
    );
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    assert.equal(
      threads.some((thread) => thread.timeline.some((row) => row.title.includes("業務收益指數"))),
      false,
    );
    assert.equal(
      threads.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("一氧化碳")) &&
          thread.timeline.some((row) => row.title.includes("猴痘")),
      ),
      false,
    );
    catalog.clusters.push(
      cluster("w1", "stheadline", "匈牙利、英國和瑞典部分地區禽肉及禽類產品暫停進口", "2026-12-18T08:25:00.000Z"),
      cluster("w2", "i-cable", "天文台料未來一兩日跌至10度 新界部分地區嚴寒", "2026-12-20T03:58:00.000Z"),
      cluster("w3", "hkfp", "天文台料今晚明早寒冷市區最低9度左右 新界部分地區嚴寒", "2026-12-20T03:50:00.000Z"),
    );
    const weather = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    assert.equal(
      weather.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("禽肉")) &&
          thread.timeline.some((row) => row.title.includes("嚴寒")),
      ),
      false,
    );
  });

  it("does not join a named data leak with a general privacy-assistance headline", () => {
    const catalog = fixtureCatalog();
    catalog.clusters.push(
      cluster("r1", "stheadline", "私隱公署：勞力士雲端系統遭入侵 逾15.7萬人個人資料外洩", "2026-12-20T02:00:00.000Z"),
      cluster("r2", "i-cable", "私隱公署：勞力士雲端系統遭入侵 個人資料外洩", "2026-12-20T02:10:00.000Z"),
      cluster("a1", "i-cable", "民間反詐騙大聯盟將助資料外洩苦主尋求私隱公署法律協助", "2026-12-20T03:00:00.000Z"),
      cluster("a2", "stheadline", "團體倡研引用私隱公署例助資料外洩受害人追討", "2026-12-20T03:10:00.000Z"),
    );
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    assert.equal(
      threads.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("勞力士")) &&
          thread.timeline.some((row) => row.title.includes("反詐騙")),
      ),
      false,
    );
  });

  it("does not join unrelated court cases or different flu patients", () => {
    const catalog = fixtureCatalog();
    catalog.clusters.push(
      cluster("d1", "i-cable", "藥倍安心｜鄭曦琳被控起底罪 押至明年再訊", "2026-12-18T02:00:00.000Z"),
      cluster("d2", "stheadline", "藥倍安心「吹哨者」鄭曦琳被控4項起底罪", "2026-12-19T02:00:00.000Z"),
      cluster("n1", "i-cable", "42歲馬會護士涉用假單報銷逾2.7萬元 准保釋", "2026-12-19T03:00:00.000Z"),
      cluster("n2", "stheadline", "馬會護士涉用假單報銷 准保釋押後再訊", "2026-12-20T03:00:00.000Z"),
      cluster("f1", "i-cable", "3歲女童染甲型流感併發急性壞死性腦病變", "2026-12-18T04:00:00.000Z"),
      cluster("f2", "stheadline", "3歲女童染甲流併發腦病變 情況危殆", "2026-12-19T04:00:00.000Z"),
      cluster("f3", "hkfp", "6歲女童感染甲流併發腦病變情況危殆", "2026-12-19T05:00:00.000Z"),
    );
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    assert.equal(
      threads.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("鄭曦琳")) &&
          thread.timeline.some((row) => row.title.includes("馬會護士")),
      ),
      false,
    );
    assert.equal(
      threads.some(
        (thread) =>
          thread.timeline.some((row) => row.title.includes("3歲")) &&
          thread.timeline.some((row) => row.title.includes("6歲")),
      ),
      false,
    );
  });

  it("joins an English headline only when a received excerpt writes that exact alias", () => {
    const catalog = fixtureCatalog();
    const first = catalog.clusters[0]!.items[0]!;
    first.excerpt = {
      zhHant: "梁傑財（Jacky Jie Cai Liang）的案件有後續。",
      en: "梁傑財（Jacky Jie Cai Liang）的案件有後續。",
    };
    catalog.clusters.push(
      cluster("e6", "hkfp", "Court filing names Jacky Jie Cai Liang", "2026-12-18T04:00:00.000Z"),
      cluster("e7", "hkfp", "Mourners remember Jacky Liang", "2026-12-19T04:00:00.000Z"),
    );
    const threads = buildFollowThreads(catalog, sources, new Date("2026-12-20T04:00:00.000Z"));
    const thread = threads.find((item) => item.timeline.some((row) => row.title.includes("梁傑財")));
    assert.ok(thread);
    assert.equal(thread.timeline.some((row) => row.title.includes("Jacky Jie Cai Liang")), true);
    assert.equal(thread.timeline.some((row) => row.title === "Mourners remember Jacky Liang"), false);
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
