import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { heatByType, type Source } from "@parallel/shared";
import { buildCatalog } from "./build-catalog";
import { buildStoryDrafts, type FeedItem } from "./cluster";
import { defaultConfig, type FeedSourceConfig, type IngestConfig } from "./config";
import { titleOverlap } from "./text";

const windowHours = 36;

function item(partial: Partial<FeedItem> & Pick<FeedItem, "sourceId" | "title" | "url">): FeedItem {
  return {
    guid: partial.url,
    excerpt: partial.excerpt ?? "A short excerpt.",
    summary: partial.summary ?? partial.excerpt ?? "A short excerpt.",
    publishedAt: partial.publishedAt ?? "2026-04-14T03:00:00.000Z",
    ...partial,
  };
}

describe("title overlap", () => {
  it("joins the same footbridge story and leaves a different story alone", () => {
    assert.ok(
      titleOverlap(
        "Greystone footbridge closes for three weeks of repairs",
        "Greystone bridge shut for three weeks as buses divert",
      ) >= 2,
    );
    assert.ok(
      titleOverlap(
        "Greystone footbridge closes for three weeks of repairs",
        "Shops say the Greystone footbridge closed without notice",
      ) >= 2,
    );
    assert.equal(
      titleOverlap(
        "Water jet drenches vehicles as flushing pipe bursts in Hong Kong",
        "Hong Kong mulls mandatory 48-hour data breach reporting rule",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Trade office opens in Hong Kong to deepen business ties with mainland China, Asean",
        "China hails US ties after G20 talks, despite tensions",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Frost warning as temperatures plunge again",
        "Hiker, 68, rescued in Hong Kong after 10-hour search amid plunge in temperatures",
      ),
      0,
    );
    assert.ok(
      titleOverlap(
        "Some rides at AIA Carnival not available after late shipments delay safety tests",
        "No go for amusement rides at carnival, for now",
      ) >= 2,
    );
    assert.equal(
      titleOverlap(
        "Hong Kong urges stronger collaboration as cyberattacks surge, breaches rise 76%",
        "Hong Kong mulls mandatory 48-hour data breach reporting rule with large fines, amid surge in cyberattacks",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "South Korea says 398,000 foreigners' personal information leaked in website hacks",
        "Two SPF e-services hit by cybersecurity incident; personal information of more than 200 people accessed",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "律政司政府律師涉屢冒簽、呈偽造文件、訛稱民事案已和解 被控13罪押明年2月再訊",
        "大埔宏福苑大火丨總承建商宏業遭呈請清盤 被指拖欠數百萬元薪金 押明年1月再訊",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Greystone footbridge closes for three weeks of repairs",
        "Harbour tunnel toll rises on Friday",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Greystone footbridge closes for three weeks of repairs",
        "Greystone school closes for repairs",
      ),
      0,
    );
    assert.ok(titleOverlap("青石行人天橋封閉三週維修", "商戶稱青石行人天橋封閉前未獲通知") >= 4);
    assert.equal(titleOverlap("警方拘捕兩人涉危險駕駛", "警方拘捕一人涉店鋪盜竊"), 0);
    assert.equal(titleOverlap("青石行人天橋封閉三週維修", "海港隧道周五加價"), 0);
    assert.equal(titleOverlap("山城市政公布青石天橋封閉", "山城市政公布海港隧道加價"), 0);
    assert.equal(titleOverlap("Council meets on Monday", "Council meets on Tuesday"), 0);
    assert.equal(
      titleOverlap(
        "蔡天鳳案｜女子助鄺港智潛逃罪成 申終極上訴許可 終院要求提出不應駁回原因",
        "民主派顛覆政權案｜11人申終極上訴 終院周四宣布決定",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "鄭嘉如私人檢控前僱主《華爾街日報》一罪成 明年1.28判刑",
        "【華爾街日報】最新私隱噩夢：AI能讀懂碎紙文件、推斷密碼",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Hong Kong worker injured in TV display accident at Kai Tak Stadium",
        "Woman dies, four injured in Lantau traffic accident",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "深水埗商店涉賣未經註冊藥劑製品 兩人被捕",
        "衞生署搜屯門藥房發現多種疑未註冊藥劑製品包括抗肥胖症針劑",
      ),
      0,
    );
    assert.equal(
      titleOverlap(
        "Doctor warns of rising flu threat in cold weather",
        "Hong Kong cancels cold weather warning but Christmas weekend chill is on the way",
      ),
      0,
    );
    assert.ok(
      titleOverlap(
        "蔡天鳳案 鄺港智、蔡遺產管理人爭議名錶等擁有權 官指樂意裁決候雙方通知意向",
        "蔡天鳳案｜鄺港智被捕時檢現金名錶 與蔡遺產管理人爭議擁有權",
      ) >= 4,
    );
  });
});

describe("clustering", () => {
  it("keeps original headlines side by side and collapses a same-source reprint", () => {
    const drafts = buildStoryDrafts(
      [
        item({
          sourceId: "daily",
          title: "Greystone footbridge closes for three weeks of repairs",
          url: "https://example.com/daily/a",
          publishedAt: "2026-04-14T03:00:00.000Z",
        }),
        item({
          sourceId: "daily",
          title: "Reprint: Greystone footbridge closes for three weeks of repairs",
          url: "https://example.com/daily/b",
          publishedAt: "2026-04-14T08:00:00.000Z",
        }),
        item({
          sourceId: "radio",
          title: "Greystone bridge shut for three weeks as buses divert",
          url: "https://example.com/radio/a",
          publishedAt: "2026-04-14T01:15:00.000Z",
        }),
        item({
          sourceId: "daily",
          title: "Harbour tunnel toll rises on Friday",
          url: "https://example.com/daily/harbour",
          publishedAt: "2026-04-14T06:00:00.000Z",
        }),
      ],
      [],
      windowHours,
    );
    const footbridge = drafts.find((draft) => draft.news.some((entry) => entry.url.endsWith("/radio/a")));
    assert.ok(footbridge);
    assert.deepEqual(
      footbridge.news.map((entry) => entry.sourceId).sort(),
      ["daily", "radio"],
    );
    assert.equal(footbridge.news.filter((entry) => entry.sourceId === "daily").length, 1);
    assert.equal(footbridge.news.find((entry) => entry.sourceId === "daily")?.url, "https://example.com/daily/a");
    assert.equal(drafts.length, 2);
  });
});

describe("heat and advertorials", () => {
  const sources: FeedSourceConfig[] = [
    source("info", "government"),
    source("radio", "public_broadcaster"),
    source("wave", "commercial_broadcaster"),
    source("daily", "newspaper", "hilltown-desk"),
    source("net", "digital_news_platform", "hilltown-desk"),
    source("wire", "aggregator", "hilltown-desk", true),
    source("lane", "independent_media"),
  ];

  it("counts each type separately and counts a group once unless overridden", () => {
    const catalog = buildCatalog(config(sources), [
      item({ sourceId: "info", title: "Greystone footbridge closes for three weeks of repairs", url: "https://example.com/info" }),
      item({ sourceId: "radio", title: "Greystone bridge shut for three weeks as buses divert", url: "https://example.com/radio" }),
      item({ sourceId: "wave", title: "Greystone footbridge closes and buses divert", url: "https://example.com/wave" }),
      item({ sourceId: "daily", title: "Greystone footbridge closes for three weeks of repairs", url: "https://example.com/daily" }),
      item({ sourceId: "net", title: "Greystone footbridge closes for three weeks of repairs", url: "https://example.com/net" }),
      item({ sourceId: "wire", title: "Greystone footbridge closes for three weeks of repairs", url: "https://example.com/wire" }),
      item({ sourceId: "lane", title: "Shops say the Greystone footbridge closed without notice", url: "https://example.com/lane" }),
    ]);
    assert.equal(catalog.clusters.length, 1);
    const heat = heatByType(catalog.clusters[0]!, catalog.sources);
    assert.equal(heat.government, 1);
    assert.equal(heat.public_broadcaster, 1);
    assert.equal(heat.commercial_broadcaster, 1);
    assert.equal(heat.newspaper, 1);
    assert.equal(heat.digital_news_platform, 0);
    assert.equal(heat.aggregator, 1);
    assert.equal(heat.independent_media, 1);
    assert.equal(heat.international_media, 0);
    assert.equal(Object.keys(heat).length, 8);
  });

  it("keeps an advertorial out of coverage items", () => {
    const catalog = buildCatalog(config([...sources, source("shop", "newspaper")]), [
      item({ sourceId: "daily", title: "Greystone footbridge closes for three weeks of repairs", url: "https://example.com/daily" }),
      item({
        sourceId: "shop",
        title: "【廣告】Greystone footbridge shop discount during the closure",
        url: "https://example.com/shop/advertorial/deal",
      }),
    ]);
    const cluster = catalog.clusters[0];
    assert.ok(cluster);
    assert.equal(cluster.items.some((entry) => entry.sourceId === "shop"), false);
    assert.equal(cluster.filtered.length, 1);
    assert.equal(cluster.filtered[0]?.reason, "advertorial");
    const heat = heatByType(cluster, catalog.sources);
    assert.equal(heat.newspaper, 1);
  });
});

function source(
  id: string,
  type: Source["type"],
  group?: string,
  countSeparately = false,
): FeedSourceConfig {
  return {
    id,
    name: { zhHant: id, en: id },
    type,
    homepage: `https://example.com/${id}`,
    feeds: [`https://example.com/${id}/feed.xml`],
    group,
    countSeparately,
  };
}

function config(sources: FeedSourceConfig[]): IngestConfig {
  return { ...defaultConfig(), mode: "feeds", sources };
}
