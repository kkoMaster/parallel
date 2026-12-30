import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { parseEditorialSources } from "./editorial";
import { repoRoot } from "./paths";

describe("docs/sources.yaml", () => {
  it("maps only default outlets and keeps missing feeds empty", () => {
    const sources = parseEditorialSources(readFileSync(join(repoRoot(), "docs/sources.yaml"), "utf8"));
    assert.equal(sources.length, 34);
    assert.equal(sources.find((source) => source.id === "bbc-news")?.type, "international_media");
    assert.equal(sources.find((source) => source.id === "bbc-news")?.group, "bbc");
    assert.equal(sources.find((source) => source.id === "bbc-news-chinese")?.group, "bbc");
    assert.equal(sources.some((source) => source.id === "reuters"), false);
    assert.equal(sources.some((source) => source.id === "cnn"), false);
    assert.equal(sources.some((source) => source.id === "lausan"), false);
    assert.equal(sources.some((source) => source.id === "yahoo-news-hk"), false);
    const feeds = sources.flatMap((source) => source.feeds);
    assert.equal(feeds.every((url) => url.startsWith("https://")), true);
    assert.equal(
      sources.filter((source) => source.feeds.length === 0).map((source) => source.id).sort().join(","),
      [
        "am730",
        "crhk",
        "hk01",
        "hkcd",
        "hkej",
        "hket",
        "hospital-authority",
        "now-news",
        "oriental-daily",
        "police",
        "takungpao",
        "the-standard",
        "tvb-news",
        "wenweipo",
      ].join(","),
    );
    assert.equal(sources.some((source) => source.id === "hkex"), false);
    assert.deepEqual(sources.find((source) => source.id === "oriental-daily")?.feeds, []);
    assert.deepEqual(sources.find((source) => source.id === "hket")?.feeds, []);
    assert.equal((sources.find((source) => source.id === "police")?.pages ?? []).length, 1);
    assert.equal((sources.find((source) => source.id === "the-standard")?.pages ?? []).length, 0);
    assert.equal((sources.find((source) => source.id === "hket")?.pages ?? []).length, 0);
    assert.deepEqual(sources.find((source) => source.id === "mingpao")?.feeds, [
      "https://news.mingpao.com/rss/ins/s00001.xml",
    ]);
    assert.deepEqual(sources.find((source) => source.id === "inmediahk")?.feeds, [
      "https://www.inmediahk.net/rss.xml",
    ]);
    const rthk = sources.find((source) => source.id === "rthk");
    assert.deepEqual(rthk?.feeds, [
      "https://rthk.hk/rthk/news/rss/c_expressnews_clocal.xml",
      "https://rthk.hk/rthk/news/rss/e_expressnews_elocal.xml",
    ]);
    assert.equal(rthk?.language, undefined);
    const newsGov = sources.find((source) => source.id === "news-gov-hk");
    const gia = sources.find((source) => source.id === "info-gov-hk-gia");
    assert.equal(newsGov?.group, "isd");
    assert.equal(gia?.group, "isd");
    const headline = sources.find((source) => source.id === "stheadline");
    const standard = sources.find((source) => source.id === "the-standard");
    assert.equal(headline?.group, "singtao");
    assert.equal(standard?.group, "singtao");
  });
});
