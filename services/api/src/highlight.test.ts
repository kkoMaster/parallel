import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { differingPhrases } from "./highlight";

describe("differing phrases", () => {
  it("highlights a number that another headline does not use", () => {
    const [left, right] = differingPhrases([
      "Most complaints on private elderly homes over fees",
      "85% of complaints about Hong Kong elderly care homes involve fee disputes",
    ]);
    assert.equal(left?.includes("Most"), true);
    assert.equal(right?.some((phrase) => phrase.includes("85")), true);
  });

  it("does not highlight when the received wording does not differ", () => {
    const phrases = differingPhrases(["天橋封閉三星期", "天橋封閉三星期"]);
    assert.deepEqual(phrases, [[], []]);
  });

  it("only returns wording that is present in the received text", () => {
    const title = "啟德體育園有電視屏幕疑從約2米高墜下";
    const [phrases] = differingPhrases([title, "啟德體育園主場館墮電視屏幕"]);
    assert.equal(phrases?.every((phrase) => title.includes(phrase)), true);
    assert.equal(phrases?.some((phrase) => phrase.includes("2")), true);
  });

  it("does not underline a whole headline when only some phrases differ", () => {
    const left = "稱內地生遠超課程學額 港大臨時增設網上評估篩選「擇優而錄」";
    const right = "港大稱經國際考試渠道申請入讀內地生遠超學額 故增網上評估";
    const [leftMarks, rightMarks] = differingPhrases([left, right]);
    assert.equal(leftMarks?.includes("內地生"), false);
    assert.equal(rightMarks?.includes("網上評估"), false);
    assert.equal(leftMarks?.some((phrase) => left.includes(phrase) && phrase.includes("擇優")), true);
    assert.equal(leftMarks?.includes("稱內地"), false);
    assert.equal(rightMarks?.includes("增設網"), false);
    assert.equal(rightMarks?.includes("故增網"), false);
  });

  it("does not mark a shared background phrase in the summary", () => {
    const [left] = differingPhrases([
      "【有線新聞】香港大學今年接獲內地生申請入學人數遠超課程學額，決定臨時增設網上評估篩選考生。",
      "港大要求部分經國際考試渠道申請入學的內地生，參與網上學術評估，考核英文口試、數學等。",
    ]);
    assert.equal(left?.includes("香港大學今年接獲"), false);
    assert.equal(left?.includes("有線新聞"), false);
    assert.equal(left?.some((phrase) => phrase.includes("臨時增設") || phrase.includes("篩選")), true);
  });

  it("does not mark incidental detail words in a summary", () => {
    const [left, right] = differingPhrases([
      "香港大學今年接獲內地生申請入學人數遠超課程學額，決定臨時增設網上評估篩選考生。",
      "港大要求部分經國際考試渠道申請入學的內地生，參與網上學術評估，考核英文口試、數學等。",
    ]);
    assert.equal(left?.includes("課程"), false);
    assert.equal(right?.includes("學術"), false);
    assert.equal(right?.includes("數學"), false);
    assert.equal(right?.some((phrase) => phrase.includes("國際考試渠道")), true);
    assert.equal(left?.some((phrase) => phrase.includes("臨時增設")), true);
  });

  it("does not cut through 承辦商工人", () => {
    const [, right] = differingPhrases([
      "啟德體育園一個電視屏幕在約2米高墜下，擊中一名男員工，送院治理。",
      "啟德體育園主場館發生意外，一名承辦商工人被2米高墮下的電視屏幕打傷，清醒送院。",
    ]);
    assert.equal(right?.includes("承辦商工"), false);
    assert.equal(right?.some((phrase) => phrase.includes("承辦商工人") || phrase.includes("工人")), true);
    assert.equal(right?.includes("承辦商工人被"), false);
  });
});
