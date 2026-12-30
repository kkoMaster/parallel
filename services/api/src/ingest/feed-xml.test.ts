import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { EXCERPT_MAX_CHARS } from "@parallel/shared";
import { parseFeedXml } from "./feed-xml";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "../../fixtures");

function read(name: string): string {
  return readFileSync(join(fixtures, name), "utf8");
}

describe("parseFeedXml", () => {
  it("reads RSS titles, links, and a short plain excerpt", () => {
    const parsed = parseFeedXml(read("rss-daily.xml"));
    assert.equal(parsed.kind, "rss");
    assert.equal(parsed.items.length, 3);
    const first = parsed.items[0];
    assert.ok(first);
    assert.equal(first.title, "Greystone footbridge closes for three weeks of repairs");
    assert.equal(first.url, "https://example.com/sample/hilltown-daily/greystone?utm_source=rss");
    assert.equal(first.guid, "daily-greystone");
    assert.equal(first.excerpt, "Shops say the hoardings appeared this morning.");
    assert.equal(first.summary, "Shops say the hoardings appeared this morning.");
    assert.equal(first.summary.includes("UNIQUE_TAIL_NOT_STORED"), false);
    assert.equal(first.publishedAt, "2026-04-14T03:05:00.000Z");
    assert.equal(JSON.stringify(parsed).includes("UNIQUE_TAIL_NOT_STORED"), false);
  });

  it("reads Atom alternate links and summaries", () => {
    const parsed = parseFeedXml(read("atom-radio.xml"));
    assert.equal(parsed.kind, "atom");
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0]?.url, "https://example.com/sample/hilltown-radio/greystone");
    assert.equal(parsed.items[0]?.excerpt, "Daytime buses 12 and 12A divert around the closed bridge.");
  });

  it("truncates a body when the feed has no description", () => {
    const parsed = parseFeedXml(read("rss-long-body.xml"));
    const excerpt = parsed.items[0]?.excerpt ?? "";
    const summary = parsed.items[0]?.summary ?? "";
    assert.ok(excerpt.length <= EXCERPT_MAX_CHARS);
    assert.ok(summary.length <= EXCERPT_MAX_CHARS);
    assert.equal(excerpt.includes("UNIQUE_TAIL_NOT_STORED"), false);
    assert.equal(summary.includes("UNIQUE_TAIL_NOT_STORED"), false);
    assert.match(excerpt, /^Crews stayed on the bridge/);
  });

  it("leaves the summary empty when the feed text is only a link", () => {
    const parsed = parseFeedXml(`<?xml version="1.0"?>
      <rss version="2.0"><channel>
        <item>
          <title>Market opens Saturday</title>
          <link>https://example.com/sample/market</link>
          <pubDate>Tue, 14 Apr 2026 01:00:00 GMT</pubDate>
          <description>https://example.com/sample/market Read more</description>
        </item>
      </channel></rss>`);
    assert.equal(parsed.items[0]?.summary, "");
  });

  it("does not treat HTML as a feed", () => {
    const parsed = parseFeedXml("<!DOCTYPE html><html><title>Not a feed</title></html>");
    assert.equal(parsed.kind, "unknown");
    assert.deepEqual(parsed.items, []);
  });

  it("resolves a relative item link against the feed URL", () => {
    const parsed = parseFeedXml(
      `<?xml version="1.0"?>
      <rss version="2.0"><channel>
        <item>
          <title>天氣寒冷市民應注意健康</title>
          <link>/tc/media/116/110661.html</link>
          <pubDate>Sat, 19 Dec 2026 00:00:00 +0800</pubDate>
          <description>一段短摘。</description>
        </item>
      </channel></rss>`,
      "https://www.chp.gov.hk/rss/pressreleases_zh_tw_RSS.xml",
    );
    assert.equal(parsed.items[0]?.url, "https://www.chp.gov.hk/tc/media/116/110661.html");
    assert.equal(parsed.items[0]?.title, "天氣寒冷市民應注意健康");
  });

  it("still reads WordPress RSS that mentions a feed-additions namespace", () => {
    const parsed = parseFeedXml(`<?xml version="1.0"?>
      <rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
        <channel>
          <atom:link href="https://hongkongfp.com/feed/" rel="self" type="application/rss+xml" />
          <site xmlns="com-wordpress:feed-additions:1">1</site>
          <item>
            <title>Harbourfront walkway to open next week</title>
            <link>https://hongkongfp.com/2026/12/20/harbourfront-walkway/</link>
            <pubDate>Sun, 20 Dec 2026 03:50:21 +0000</pubDate>
            <description>A short line from the feed.</description>
          </item>
        </channel>
      </rss>`);
    assert.equal(parsed.kind, "rss");
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0]?.title, "Harbourfront walkway to open next week");
  });

  it("turns leftover HTML spaces into plain text", () => {
    const parsed = parseFeedXml(`<?xml version="1.0"?>
      <rss version="2.0"><channel>
        <item>
          <title>酒牌局周二舉行會議</title>
          <link>https://www.info.gov.hk/gia/general/202612/20/example.htm</link>
          <pubDate>Sun, 20 Dec 2026 11:00:00 +0800</pubDate>
          <description>下稿代酒牌局發出：&nbsp; 酒牌局星期二舉行會議。&#8203;</description>
        </item>
      </channel></rss>`);
    assert.equal(parsed.items[0]?.excerpt.includes("&nbsp;"), false);
    assert.match(parsed.items[0]?.excerpt ?? "", /酒牌局星期二舉行會議/);
  });

  it("reads a CDATA link and date instead of inventing a current timestamp", () => {
    const parsed = parseFeedXml(
      `<?xml version="1.0"?>
      <rss version="2.0"><channel>
        <item>
          <title><![CDATA[再增32宗本地確診]]></title>
          <link><![CDATA[http://orientaldaily.on.cc/cnt/news/20200711/00174_001.html]]></link>
          <pubDate><![CDATA[Sat, 11 Jul 2020 00:00:00 EDT]]></pubDate>
        </item>
      </channel></rss>`,
      "https://orientaldaily.on.cc/rss/news.xml",
    );
    assert.equal(parsed.items[0]?.url, "http://orientaldaily.on.cc/cnt/news/20200711/00174_001.html");
    assert.equal(parsed.items[0]?.publishedAt, "2020-07-11T04:00:00.000Z");
  });
});
