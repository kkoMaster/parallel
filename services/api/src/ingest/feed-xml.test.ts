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
    assert.ok(excerpt.length <= EXCERPT_MAX_CHARS);
    assert.equal(excerpt.includes("UNIQUE_TAIL_NOT_STORED"), false);
    assert.match(excerpt, /^Crews stayed on the bridge/);
  });

  it("does not treat HTML as a feed", () => {
    const parsed = parseFeedXml("<!DOCTYPE html><html><title>Not a feed</title></html>");
    assert.equal(parsed.kind, "unknown");
    assert.deepEqual(parsed.items, []);
  });
});
