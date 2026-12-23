import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clip, finishExcerpt, firstSentence, readerBrief } from "./brief";

const name = { zhHant: "甲報", en: "Daily" };

describe("reader brief", () => {
  it("copies one shared excerpt and does not add words", () => {
    const brief = readerBrief([
      source("daily", "天橋封閉三星期", "商戶說圍板今早出現。"),
      source("radio", "天橋封閉三星期", "商戶說圍板今早出現。"),
    ]);
    assert.equal(brief.basis, "excerpts");
    assert.equal(brief.text, "商戶說圍板今早出現。");
    assert.equal(brief.text.includes("封閉"), false);
  });

  it("keeps differing excerpts side by side instead of blending them", () => {
    const brief = readerBrief([
      source("daily", "天橋封閉", "區議會在封閉前獲通知。"),
      source("radio", "天橋封閉", "商戶說圍板今早出現。"),
    ]);
    assert.equal(brief.basis, "differ");
    assert.equal(brief.text, "商戶說圍板今早出現。");
    assert.deepEqual(
      brief.accounts.map((item) => item.text),
      ["區議會在封閉前獲通知。", "商戶說圍板今早出現。"],
    );
  });

  it("falls back to received headlines when there is no excerpt", () => {
    const brief = readerBrief([source("daily", "天橋封閉三星期", ""), source("radio", "天橋封閉三星期", "")]);
    assert.equal(brief.basis, "headlines");
    assert.equal(brief.accounts[0]?.text, "天橋封閉三星期");
  });

  it("drops a trailing fragment already present in a received excerpt", () => {
    assert.equal(finishExcerpt("大學決定增設評估。港大發言人表示，大"), "大學決定增設評估。");
  });

  it("drops an unfinished trailing clause instead of cutting a word", () => {
    assert.equal(finishExcerpt("入境處預計，聖誕節及元旦假期有約1038萬人次出入境，當中超過880萬人次經陸"), "");
    assert.equal(
      finishExcerpt("啟德體育園一個電視屏幕在約2米高墜下，擊中一名男員工，送院治理。警方下午2時許接報，送院時清醒"),
      "啟德體育園一個電視屏幕在約2米高墜下，擊中一名男員工，送院治理。",
    );
  });

  it("does not use a bare personal name as the short account", () => {
    const brief = readerBrief([
      source("hkfp", "Abby Choi murder: All 3 former in-laws lodge appeals against convictions", "Anthony Kwong Kong-kit"),
      source("scmp", "Third Kwong appeals Abby Choi murder conviction after father and brother", "The third member of a family convicted."),
    ]);
    assert.equal(brief.text.includes("Anthony Kwong"), false);
  });

  it("joins two received sentences and does not add a third", () => {
    assert.equal(
      firstSentence("香港大學決定臨時增設網上評估。其後再公布細節。第三句不應加入。"),
      "香港大學決定臨時增設網上評估。其後再公布細節。",
    );
  });

  it("trims an outlet label and keeps only received sentences", () => {
    assert.equal(
      firstSentence(      "【有線新聞】香港大學決定臨時增設網上評估。其後再公布細節。"),
      "香港大學決定臨時增設網上評估。其後再公布細節。",
    );
  });

  it("keeps a shorter complete received sentence when one outlet provides it", () => {
    const brief = readerBrief([
      source("daily", "資料外洩", "本港近期接連發生不少機構被黑客非法存取個人資料並外洩事件，立法會議員表示希望探尋可索償的途徑。"),
      source("radio", "資料外洩", "團體將協助資料外洩的人尋求法律協助。"),
    ]);
    assert.equal(brief.text, "團體將協助資料外洩的人尋求法律協助。");
  });

  it("shortens one long Chinese sentence at a received clause", () => {
    const text = "本港近期接連發生不少機構被黑客非法存取個人資料並外洩事件，立法會議員吳傑莊表示，他與團隊深人研究法例，希望為公眾探尋一條可索償的途徑，認為循《私隱條例》第66B 條是可行方向。";
    const account = firstSentence(text);
    assert.equal(text.startsWith(account), true);
    assert.equal(account.length < text.length, true);
    assert.equal(account.includes("可索償"), false);
  });

  it("trims a long received sentence so the account stays short", () => {
    const text = `${"甲".repeat(40)}，${"乙".repeat(250)}，其後再寫。`;
    const account = firstSentence(text);
    assert.equal(text.startsWith(account), true);
    assert.equal(account.length <= 280, true);
    assert.equal(/[A-Za-z]$/.test(account) && !account.includes("，"), false);
    assert.equal(account.includes("其後再寫"), false);
  });

  it("clips a long excerpt without inventing an ending", () => {
    const text = `${"甲".repeat(60)}。${"乙".repeat(200)}`;
    const clipped = clip(text, 90);
    assert.equal(text.startsWith(clipped), true);
    assert.equal(clipped.endsWith("。"), true);
  });
});

function source(sourceId: string, headline: string, excerpt: string) {
  return {
    sourceId,
    name,
    url: `https://example.test/${sourceId}`,
    language: "zh-Hant" as const,
    headline,
    excerpt,
  };
}
