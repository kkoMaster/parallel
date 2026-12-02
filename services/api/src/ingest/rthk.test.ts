import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { partitionFeeds } from "./rthk";

describe("RTHK default rule", () => {
  it("keeps local Chinese and English RSS and skips other feeds", () => {
    const plan = partitionFeeds({
      homepage: "https://rthk.hk/",
      feeds: [
        "https://rthk.hk/rthk/news/rss/c_expressnews_clocal.xml",
        "https://rthk.hk/rthk/news/rss/e_expressnews_elocal.xml",
        "https://rthk.hk/rthk/news/rss/c_expressnews_greaterchina.xml",
        "https://rthk9.rthk.hk/rthk/news/rss/c_expressnews_cinternational.xml",
        "https://rthk.hk/rthk/news/rss/e_expressnews_finance.xml",
      ],
    });
    assert.deepEqual(plan.poll, [
      "https://rthk.hk/rthk/news/rss/c_expressnews_clocal.xml",
      "https://rthk.hk/rthk/news/rss/e_expressnews_elocal.xml",
    ]);
    assert.equal(plan.skipped.length, 3);
    assert.match(plan.skipped[0]?.reason ?? "", /local Chinese and English/);
  });

  it("does not apply the rule to other hosts", () => {
    const plan = partitionFeeds({
      homepage: "https://example.com/sample/hilltown-radio",
      feeds: ["https://example.com/sample/hilltown-radio/feed.xml"],
    });
    assert.equal(plan.skipped.length, 0);
    assert.equal(plan.poll.length, 1);
  });
});
