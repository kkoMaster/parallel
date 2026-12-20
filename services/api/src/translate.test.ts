import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { translationOf } from "./translate";

describe("translation labels", () => {
  it("returns a translation only for English text that the local translator produced", () => {
    const map = new Map<string, string | null>([
      ["Court filing names a chef", "法庭文件點名一名廚師"],
      ["Broken sentence.", null],
    ]);
    assert.equal(translationOf(map, "Court filing names a chef", "en"), "法庭文件點名一名廚師");
    assert.equal(translationOf(map, "Broken sentence.", "en"), null);
    assert.equal(translationOf(map, "梁傑財舉殯", "zh-Hant"), null);
  });
});
