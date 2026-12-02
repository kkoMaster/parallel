import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coverageStates } from "@parallel/shared";
import { buildCatalog } from "./build-catalog";
import { parseSourcesYaml } from "./config";
import { pollFeeds } from "./poll";
import { emptyStore, feedKey } from "./store";
import { verifiedSourceIds } from "./verified";

const yaml = `
mode: feeds
sources:
  - id: daily
    name: { zhHant: 山城日報, en: Hilltown Daily }
    type: newspaper
    homepage: https://example.com/sample/hilltown-daily
    feed: https://example.com/sample/hilltown-daily/feed.xml
  - id: radio
    name: { zhHant: 山城公共廣播, en: Hilltown Public Radio }
    type: public_broadcaster
    homepage: https://example.com/sample/hilltown-radio
    feed: https://example.com/sample/hilltown-radio/feed.xml
  - id: pier
    name: { zhHant: 碼頭週刊, en: Pier Weekly }
    type: independent_media
    homepage: https://example.com/sample/pier-weekly
  - id: rthk-local
    name: { zhHant: 本地台, en: Local Desk }
    type: public_broadcaster
    homepage: https://rthk.hk/
    feeds:
      - https://rthk.hk/rthk/news/rss/c_expressnews_clocal.xml
      - https://rthk.hk/rthk/news/rss/c_expressnews_greaterchina.xml
`;

const rss = `<?xml version="1.0"?><rss version="2.0"><channel><item>
  <title>Greystone footbridge closes for three weeks of repairs</title>
  <link>https://example.com/sample/hilltown-daily/greystone</link>
  <guid>daily-1</guid>
  <pubDate>Tue, 14 Apr 2026 03:05:00 GMT</pubDate>
  <description>A short line from the feed.</description>
</item></channel></rss>`;

describe("pollFeeds", () => {
  it("checks only configured feeds, records failures, and does not call a skipped RTHK feed", async () => {
    const config = parseSourcesYaml(yaml);
    const seen: string[] = [];
    const now = new Date("2026-04-14T02:00:00.000Z");
    const result = await pollFeeds({
      config,
      store: emptyStore(),
      now,
      fetchImpl: async (input, init) => {
        const url = String(input);
        seen.push(url);
        const headers = new Headers(init?.headers);
        assert.match(headers.get("user-agent") ?? "", /Parallel/);
        if (url.endsWith("/hilltown-radio/feed.xml")) {
          return new Response("<html><title>not a feed</title></html>", {
            status: 200,
            headers: { "content-type": "text/html" },
          });
        }
        if (url.endsWith("/hilltown-daily/feed.xml") || url.includes("clocal")) {
          return new Response(rss, {
            status: 200,
            headers: { "content-type": "application/rss+xml", etag: '"v1"' },
          });
        }
        return new Response("no", { status: 500 });
      },
    });

    assert.equal(seen.includes("https://rthk.hk/rthk/news/rss/c_expressnews_greaterchina.xml"), false);
    assert.equal(seen.includes("https://example.com/sample/pier-weekly"), false);
    assert.ok(seen.includes("https://example.com/sample/hilltown-daily/feed.xml"));
    assert.ok(seen.includes("https://rthk.hk/rthk/news/rss/c_expressnews_clocal.xml"));

    const daily = result.store.feeds[feedKey("daily", "https://example.com/sample/hilltown-daily/feed.xml")];
    const radio = result.store.feeds[feedKey("radio", "https://example.com/sample/hilltown-radio/feed.xml")];
    const regional = result.store.feeds[feedKey("rthk-local", "https://rthk.hk/rthk/news/rss/c_expressnews_greaterchina.xml")];
    assert.equal(daily?.lastStatus, 200);
    assert.equal(daily?.items.length, 1);
    assert.match(radio?.lastError ?? "", /does not scrape HTML/);
    assert.equal(regional?.skipped, true);
    assert.equal(regional?.lastSuccessAt, undefined);

    const verified = verifiedSourceIds(config, result.store);
    assert.equal(verified.has("daily"), true);
    assert.equal(verified.has("radio"), false);
    assert.equal(verified.has("pier"), false);
    assert.equal(verified.has("rthk-local"), true);

    const catalog = buildCatalog(config, [
      {
        sourceId: "daily",
        guid: "daily-1",
        url: "https://example.com/sample/hilltown-daily/greystone",
        title: "Greystone footbridge closes for three weeks of repairs",
        excerpt: "A short line from the feed.",
        summary: "A short line from the feed.",
        publishedAt: "2026-04-14T03:05:00.000Z",
      },
    ]);
    const states = coverageStates(catalog.clusters[0]!, catalog.sources, verified);
    const byId = Object.fromEntries(states.map((entry) => [entry.sourceId, entry.state]));
    assert.equal(byId.daily, "seen");
    assert.equal(byId.radio, "unverified");
    assert.equal(byId.pier, "unverified");
    assert.equal(byId["rthk-local"], "not_seen");
  });

  it("sends validators again and keeps items on 304", async () => {
    const config = parseSourcesYaml(yaml);
    const first = await pollFeeds({
      config,
      store: emptyStore(),
      now: new Date("2026-04-14T02:00:00.000Z"),
      fetchImpl: async () =>
        new Response(rss, {
          status: 200,
          headers: { "content-type": "application/rss+xml", etag: '"v1"', "last-modified": "Tue, 14 Apr 2026 03:05:00 GMT" },
        }),
    });
    let conditional = false;
    const second = await pollFeeds({
      config,
      store: first.store,
      now: new Date("2026-04-14T02:20:00.000Z"),
      fetchImpl: async (input, init) => {
        const url = String(input);
        if (!url.endsWith("/hilltown-daily/feed.xml")) return new Response("", { status: 304 });
        const headers = new Headers(init?.headers);
        conditional = headers.get("if-none-match") === '"v1"' && Boolean(headers.get("if-modified-since"));
        return new Response(null, { status: 304 });
      },
    });
    assert.equal(conditional, true);
    const daily = second.store.feeds[feedKey("daily", "https://example.com/sample/hilltown-daily/feed.xml")];
    assert.equal(daily?.items.length, 1);
    assert.equal(daily?.lastStatus, 304);
  });
});
