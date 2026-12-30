import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { loadSourcesFile, parseSourcesYaml, resolveIngestConfig } from "./config";
import { repoRoot } from "./paths";
import { join } from "node:path";

describe("sources.yaml", () => {
  it("loads the editorial roster as the committed default", () => {
    const parsed = parseSourcesYaml(readFileSync(join(repoRoot(), "sources.yaml"), "utf8"));
    assert.equal(parsed.mode, "feeds");
    assert.equal(parsed.roster, "editorial");
    assert.deepEqual(parsed.sources, []);
    const config = resolveIngestConfig(parsed);
    assert.equal(config.sources.length, 29);
    assert.equal(config.sources.some((source) => source.id === "rthk"), true);
    assert.equal(config.sources.some((source) => source.id === "hkma"), false);
    const police = config.sources.find((source) => source.id === "police");
    assert.ok(police);
    assert.deepEqual(police.feeds, []);
    const mingpao = config.sources.find((source) => source.id === "mingpao");
    assert.deepEqual(mingpao?.feeds, ["https://news.mingpao.com/rss/ins/s00001.xml"]);
    assert.equal(config.sources.find((source) => source.id === "hkfp")?.type, "independent_media");
    assert.equal(config.sources.find((source) => source.id === "scmp")?.language, "en");
    assert.equal(loadSourcesFile().mode, "feeds");
    assert.deepEqual(config.sources.find((source) => source.id === "oriental-daily")?.feeds, []);
    assert.deepEqual(config.sources.find((source) => source.id === "hket")?.feeds, []);
    assert.equal(config.poll.retainDays, 14);
    assert.equal(config.poll.daytimeIntervalMinutes, 12);
    assert.equal(config.poll.nightIntervalMinutes, 60);
    assert.equal(config.poll.timezone, "Asia/Hong_Kong");
  });

  it("still parses sample mode for tests and self-hosting", () => {
    const config = parseSourcesYaml("mode: sample\nsources: []\n");
    assert.equal(config.mode, "sample");
    assert.deepEqual(config.sources, []);
  });

  it("parses the example as fictional feeds, including an outlet with no feed", () => {
    const config = parseSourcesYaml(readFileSync(join(repoRoot(), "sources.example.yaml"), "utf8"), "sources.example.yaml");
    assert.equal(config.mode, "feeds");
    const pier = config.sources.find((source) => source.id === "pier-weekly");
    assert.ok(pier);
    assert.deepEqual(pier.feeds, []);
    const net = config.sources.find((source) => source.id === "hilltown-net");
    const wire = config.sources.find((source) => source.id === "wire-collect");
    assert.equal(net?.group, "hilltown-desk");
    assert.equal(net?.countSeparately, false);
    assert.equal(wire?.countSeparately, true);
    for (const source of config.sources) {
      assert.equal(new URL(source.homepage).hostname, "example.com");
      for (const feed of source.feeds) assert.equal(new URL(feed).hostname, "example.com");
      assert.equal(source.id.includes("rthk"), false);
    }
  });

  it("rejects political-lean and article-body fields", () => {
    assert.throws(() => parseSourcesYaml("mode: sample\nsources: []\nlean: left\n"), /not allowed/);
    assert.throws(() => parseSourcesYaml("mode: sample\nsources: []\nbody: a full article\n"), /not allowed/);
  });

  it("accepts the added source types and an empty feed list", () => {
    const config = parseSourcesYaml(`
mode: feeds
sources:
  - id: wave
    name: { zhHant: 峰波商業電台, en: Summit Wave }
    type: commercial_broadcaster
    homepage: https://example.com/sample/summit-wave
    feed: https://example.com/sample/summit-wave/feed.xml
  - id: quiet
    name: { zhHant: 碼頭週刊, en: Pier Weekly }
    type: digital_news_platform
    homepage: https://example.com/sample/pier-weekly
`);
    assert.equal(config.sources[0]?.type, "commercial_broadcaster");
    assert.deepEqual(config.sources[1]?.feeds, []);
  });
});
