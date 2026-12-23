import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Source } from "@parallel/shared";
import { mediaOutletCount, readerListScore } from "./reader-project";

const sources: Source[] = [
  { id: "gia", name: { zhHant: "新聞公報", en: "GIA" }, type: "government", homepage: "https://example.com/gia", group: "isd" },
  { id: "news", name: { zhHant: "新聞網", en: "News" }, type: "government", homepage: "https://example.com/news", group: "isd" },
  { id: "rthk", name: { zhHant: "香港電台", en: "RTHK" }, type: "public_broadcaster", homepage: "https://example.com/rthk", group: "rthk" },
  { id: "stheadline", name: { zhHant: "星島", en: "Sing Tao" }, type: "newspaper", homepage: "https://example.com/st", group: "singtao" },
  { id: "singtao-en", name: { zhHant: "星島英文", en: "Sing Tao EN" }, type: "newspaper", homepage: "https://example.com/sten", group: "singtao" },
];

describe("media outlet count", () => {
  it("needs two media outlets and does not let government copy or one group make that count", () => {
    assert.equal(
      mediaOutletCount(
        [
          { source_id: "gia", source_type: "government" },
          { source_id: "news", source_type: "government" },
        ],
        sources,
      ),
      0,
    );
    assert.equal(
      mediaOutletCount(
        [
          { source_id: "gia", source_type: "government" },
          { source_id: "rthk", source_type: "public_broadcaster" },
        ],
        sources,
      ),
      1,
    );
    assert.equal(
      mediaOutletCount(
        [
          { source_id: "stheadline", source_type: "newspaper" },
          { source_id: "singtao-en", source_type: "newspaper" },
        ],
        sources,
      ),
      1,
    );
    assert.equal(
      mediaOutletCount(
        [
          { source_id: "rthk", source_type: "public_broadcaster" },
          { source_id: "stheadline", source_type: "newspaper" },
        ],
        sources,
      ),
      2,
    );
  });

  it("ranks a fresher event with more media outlets ahead of an older one", () => {
    const now = new Date("2026-12-23T08:00:00.000Z");
    const wider = readerListScore(3, "2026-12-23T02:00:00.000Z", now);
    const newerThin = readerListScore(2, "2026-12-23T07:00:00.000Z", now);
    const olderWide = readerListScore(3, "2026-12-21T08:00:00.000Z", now);
    assert.equal(wider > newerThin, true);
    assert.equal(wider > olderWide, true);
  });
});
