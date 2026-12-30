import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isLivelihoodReport } from "./livelihood";

describe("livelihood filter", () => {
  it("keeps a clear Hong Kong weather report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Hong Kong raises typhoon warning as heavy rain floods low-lying roads",
        excerpt: "Transport fares are unchanged while the storm passes.",
        url: "https://example.com/hong-kong/weather/typhoon",
      }),
      true,
    );
  });

  it("drops a political story even when a daily-life word appears", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Minister says Hong Kong hospital funding will be debated after the election",
        excerpt: "The cabinet will vote next week.",
        url: "https://example.com/politics/hospital",
        category: "Health",
      }),
      false,
    );
  });

  it("does not treat an unclear story as livelihood", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Writer's magazine removes stories after AI allegations",
        url: "https://example.com/culture/writer",
      }),
      false,
    );
  });

  it("does not admit an item from category alone", () => {
    assert.equal(
      isLivelihoodReport({
        title: "City desk notebook for Wednesday",
        excerpt: "Editors list the day's assignments.",
        url: "https://example.com/news/notebook",
        category: "Health",
      }),
      false,
    );
  });

  it("drops a mixed livelihood and political item", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Hong Kong hospital queues grow as parliament debates the health budget",
        excerpt: "Opposition parties criticised the minister.",
        url: "https://example.com/health/queues",
        category: "Health",
      }),
      false,
    );
  });

  it("drops a Singapore public-safety report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Singapore charges man with assaulting elderly stall owner",
        excerpt: "A video of the alleged assault went viral.",
        url: "https://example.com/singapore/assault",
        category: "Singapore",
      }),
      false,
    );
  });

  it("drops an explainer even when it mentions a Hong Kong data leak", () => {
    assert.equal(
      isLivelihoodReport({
        title: "香港資料外洩事故激增，AI如何改變網絡攻擊？",
        excerpt: "專家警告未來或會出現針對金融機構的攻勢。",
        url: "https://example.com/zhongwen/cyber",
      }),
      false,
    );
  });

  it("drops a Penang data-breach report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Penang confirms data breach, shuts down affected server",
        excerpt: "A hacker claimed to have obtained more than 100,000 identity-card records.",
        url: "https://example.com/asia/penang-breach",
      }),
      false,
    );
  });

  it("drops a South Korea personal-information leak", () => {
    assert.equal(
      isLivelihoodReport({
        title: "South Korea says 398,000 foreigners' personal information leaked in website hacks",
        excerpt: "The authorities are fixing security flaws across immigration and border systems.",
        url: "https://example.com/asia/korea-leak",
      }),
      false,
    );
  });

  it("keeps a Hong Kong data-breach report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Hong Kong confirms data breach, personal information of residents accessed",
        excerpt: "The Hospital Authority said the affected server has been shut down.",
        url: "https://example.com/hong-kong/data-breach",
      }),
      true,
    );
  });

  it("does not treat a Hong Kong dateline as a Hong Kong story", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Flooding hits low-lying roads after heavy rain",
        excerpt: "HONG KONG, Dec 30 - The flooding continued on Wednesday.",
        url: "https://example.com/asia/shoal",
      }),
      false,
    );
  });

  it("drops a livelihood report whose place cannot be judged", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Typhoon warning raised as heavy rain floods low-lying roads",
        excerpt: "Transport fares are unchanged while the storm passes.",
        url: "https://example.com/weather/typhoon",
      }),
      false,
    );
  });

  it("keeps a Tuen Mun warehouse fire even when the title does not say Hong Kong", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Tuen Mun warehouse fire forces evacuation",
        excerpt: "Firefighters brought the blaze under control. About 200 people were evacuated.",
        url: "https://example.com/asia/tuen-mun-fire",
      }),
      true,
    );
    assert.equal(
      isLivelihoodReport({
        title: "屯門貨倉火警，約二百人疏散",
        excerpt: "消防到場灌救，火警中無人受傷。",
        url: "https://example.com/zhongwen/tuen-mun-fire",
      }),
      true,
    );
  });

  it("drops a Tuen Mun story that is political", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Tuen Mun fire probe becomes an election issue",
        excerpt: "The minister will face parliament next week.",
        url: "https://example.com/politics/tuen-mun",
      }),
      false,
    );
  });

  it("does not treat a Singapore story as Hong Kong just because a district name appears", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Singapore officials visit Sha Tin style housing showflat",
        excerpt: "The visit focused on public housing design.",
        url: "https://example.com/singapore/housing",
      }),
      false,
    );
  });

  it("keeps the earlier Hong Kong livelihood examples, including temperature, cold snap, and 大火", () => {
    const kept = [
      "屯門貨倉火警",
      "Tuen Mun warehouse fire",
      "香港資料外洩事故激增",
      "香港租金創新高",
      "Hong Kong rents hit record high",
      "香港錄得 12 月最高氣溫",
      "Hong Kong records highest December temperature",
      "香港寒潮",
      "Hong Kong braces for cold snap",
      "天文台料今晚明早寒冷 香港市區最低9度",
      "宏福苑大火",
    ];
    for (const title of kept) {
      assert.equal(isLivelihoodReport({ title, url: "https://example.com/hk-livelihood" }), true, title);
    }
  });

  it("still drops a cold-snap story that is not about Hong Kong", () => {
    assert.equal(
      isLivelihoodReport({
        title: "South Korea braces for cold snap",
        url: "https://example.com/korea/cold",
      }),
      false,
    );
  });

  it("drops a press release", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Media release: Hong Kong hospital opens a new clinic",
        url: "https://example.com/press-release/clinic",
      }),
      false,
    );
  });
});
