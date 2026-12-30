import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseListing } from "./listings";

const now = new Date("2026-12-30T09:00:00.000Z");

describe("public listing pages", () => {
  it("reads Hospital Authority titles, links, and date-only stamps", () => {
    const html = `<table><tr><td><a href="/visitor/ha_view_content.asp?Content_ID=1">醫院管理局元旦假期家庭醫學門診服務安排</a></td><td>30.12.2026</td></tr></table>`;
    const items = parseListing("hospital-authority", html, "https://www.ha.org.hk/visitor/ha_view_content.asp", now);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.title, "醫院管理局元旦假期家庭醫學門診服務安排");
    assert.equal(items[0]?.dateOnly, true);
    assert.equal(items[0]?.publishedAt, "2026-12-29T16:00:00.000Z");
  });

  it("pairs an HKEJ headline with the listing date and clock time", () => {
    const html = `<option value='/instantnews?date=2026-12-30' selected>2026年12月30日</option>
      <a href="/instantnews/hongkong/article/1/story">結業潮丨盤點第四季食肆結業</a>
      <span class="hkej_toc_top2_timeStamp_2014">17:02</span>`;
    const items = parseListing("hkej", html, "https://www.hkej.com/instantnews", now);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.publishedAt, "2026-12-30T09:02:00.000Z");
    assert.equal(items[0]?.dateOnly, false);
  });

  it("does not invent a Now News link when the public list has no title", () => {
    const items = parseListing("now-news", JSON.stringify([{ newsId: "1", publishDate: 1798620000000 }]), "https://newsapi1.now.com/", now);
    assert.equal(items.length, 0);
  });

  it("reads a Now News title, public player link, and publish time", () => {
    const items = parseListing(
      "now-news",
      JSON.stringify([{ newsId: "675049", title: "香港與意大利工作假期計劃　元旦起開始接受申請", publishDate: 1798620000000 }]),
      "https://newsapi1.now.com/",
      now,
    );
    assert.equal(items[0]?.url, "https://news.now.com/home/local/player?newsId=675049");
    assert.equal(items[0]?.publishedAt, "2026-12-30T08:40:00.000Z");
  });
});
