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
});
