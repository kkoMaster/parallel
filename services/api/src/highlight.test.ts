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
    assert.equal(right?.some((phrase) => phrase === "國際" || phrase === "渠道" || phrase.includes("國際考試渠道")), true);
    assert.equal(left?.some((phrase) => phrase === "臨時" || phrase === "增設" || phrase.includes("臨時增設")), true);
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

  it("marks complete differing words and keeps the received 檢現金 wording", () => {
    const cable = "蔡天鳳案｜鄺港智被捕時檢現金名錶 與蔡遺產管理人爭議擁有權";
    const witness = "蔡天鳳案 鄺港智、蔡遺產管理人爭議名錶等擁有權 官指樂意裁決候雙方通知意向";
    const [cableMarks, witnessMarks] = differingPhrases([cable, witness]);
    assert.equal(cable.includes("檢現金"), true);
    assert.equal(cableMarks?.includes("被捕時檢"), false);
    assert.equal(witnessMarks?.includes("官指樂意裁決候雙方通知意向"), false);
    assert.equal(witnessMarks?.includes("樂意裁決候"), false);
    assert.equal(witnessMarks?.every((phrase) => witness.includes(phrase) && phrase.length <= 6), true);
    assert.equal(witnessMarks?.some((phrase) => phrase.includes("樂意") || phrase.includes("裁決")), true);
  });

  it("marks differing English wording as phrases rather than separate words", () => {
    const denied = "Hong Kong court denies Deliveroo’s bid to throw out injured rider’s compensation claim";
    const trial = "Hong Kong court lets injured ex-Deliveroo rider take employment claim to trial";
    const [deniedMarks, trialMarks] = differingPhrases([denied, trial]);
    assert.equal(deniedMarks?.some((phrase) => phrase.includes(" ") && denied.includes(phrase)), true);
    assert.equal(deniedMarks?.includes("out"), false);
    assert.equal(deniedMarks?.includes("bid"), false);
    assert.equal(deniedMarks?.some((phrase) => phrase.includes("Hong Kong court")), false);
    assert.equal(trialMarks?.includes("lets"), false);
    assert.equal(trialMarks?.includes("ex"), false);
    assert.equal(trialMarks?.some((phrase) => phrase.includes("employment")), true);
  });

  it("marks only the differing Rolex phrases and does not underline the shared headline", () => {
    const rthk = "私隱公署：勞力士外洩事故或涉15萬7千人身份證號碼及財務資料";
    const cable = "私隱公署：勞力士雲端系統遭入侵 逾15.7萬人個人資料外洩 涉身份證號碼、財務資料等";
    const [rthkMarks, cableMarks] = differingPhrases([rthk, cable]);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("私隱公署")), false);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("財務資料")), false);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("身份證")), false);
    assert.equal(rthkMarks?.some((phrase) => phrase.includes("身份證")), false);
    assert.equal(cableMarks?.some((phrase) => cable.includes(phrase) && phrase.length > 16), false);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("雲端系統") || phrase.includes("入侵")), true);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("15.7")), true);
    assert.equal(cableMarks?.includes("15.7萬人個人"), false);
    assert.equal(cableMarks?.includes("個人"), false);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("個人資料")), true);
    assert.equal(rthkMarks?.some((phrase) => phrase.includes("15萬7千") || phrase.includes("事故")), true);
  });

  it("keeps 深水埗 as one place name", () => {
    const cable = "深水埗商店涉賣未經註冊藥劑製品 兩人被捕";
    const rthk = "衞生署搜屯門藥房發現多種疑未註冊藥劑製品包括抗肥胖症針劑";
    const [cableMarks] = differingPhrases([cable, rthk]);
    assert.equal(cableMarks?.includes("深水"), false);
    assert.equal(cableMarks?.some((phrase) => phrase.includes("深水埗")), true);
  });
});
