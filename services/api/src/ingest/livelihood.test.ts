import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isLivelihoodReport } from "./livelihood";

describe("livelihood filter", () => {
  it("keeps a clear weather report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Typhoon warning raised as heavy rain floods low-lying roads",
        excerpt: "Transport fares are unchanged while the storm passes.",
        url: "https://example.com/weather/typhoon",
      }),
      true,
    );
  });

  it("drops a political story even when a daily-life word appears", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Minister says hospital funding will be debated after the election",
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
        title: "Hospital queues grow as parliament debates the health budget",
        excerpt: "Opposition parties criticised the minister.",
        url: "https://example.com/health/queues",
        category: "Health",
      }),
      false,
    );
  });

  it("keeps a public-safety assault report", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Singapore charges man with assaulting elderly stall owner",
        excerpt: "A video of the alleged assault went viral.",
        url: "https://example.com/singapore/assault",
        category: "Singapore",
      }),
      true,
    );
  });

  it("drops an explainer even when it mentions a data leak", () => {
    assert.equal(
      isLivelihoodReport({
        title: "香港資料外洩事故激增，AI如何改變網絡攻擊？",
        excerpt: "專家警告未來或會出現針對金融機構的攻勢。",
        url: "https://example.com/zhongwen/cyber",
      }),
      false,
    );
  });

  it("keeps a data-breach report when the excerpt does not contradict the title", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Penang confirms data breach, shuts down affected server",
        excerpt: "A hacker claimed to have obtained more than 100,000 identity-card records.",
        url: "https://example.com/asia/penang-breach",
      }),
      true,
    );
  });

  it("drops a press release", () => {
    assert.equal(
      isLivelihoodReport({
        title: "Media release: hospital opens a new clinic",
        url: "https://example.com/press-release/clinic",
      }),
      false,
    );
  });
});
