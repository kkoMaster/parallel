import { hongKongIso, parseFeedXml, toIso } from "./feed-xml";
import { decodeEntities, plainFragment } from "./text";

/**
 * Public listing pages read on 2026-12-30 because these default outlets
 * still have no recorded RSS in docs/sources.yaml. The Standard homepage
 * returned HTTP 403 and is left off this map.
 *
 * Police: the press-release page links a public RSS subscribe URL.
 * Now News: the local page loads a public JSON list.
 * Commercial Radio: crhk.com redirects to 881903.com; the local news page
 * embeds the public listing.
 */
export const LISTING_SUPPLY: Record<string, string[]> = {
  police: ["https://www.police.gov.hk/app/php/press_release.php?lang=tc"],
  "hospital-authority": [
    "https://www.ha.org.hk/visitor/ha_view_content.asp?Parent_ID=10000&Content_ID=643&Dimension=1&Lang=CHIB5&Ver=HTML&Change_Page=1",
  ],
  hkej: ["https://www.hkej.com/instantnews"],
  am730: ["https://www.am730.com.hk/"],
  wenweipo: ["https://www.wenweipo.com/"],
  takungpao: ["https://www.takungpao.com.hk/"],
  hkcd: ["https://www.hkcd.com.hk/"],
  hk01: ["https://www.hk01.com/zone/1/%E6%B8%AF%E8%81%9E"],
  "tvb-news": ["https://news.tvb.com/tc"],
  "now-news": ["https://newsapi1.now.com/pccw-news-api/api/getNewsList?category=119&pageNo=1&pageSize=20"],
  crhk: ["https://www.881903.com/news/local"],
};

export type ListingItem = {
  guid: string;
  url: string;
  title: string;
  publishedAt: string;
  dateOnly: boolean;
};

const TITLE_MAX = 300;

export function parseListing(sourceId: string, body: string, pageUrl: string, now: Date): ListingItem[] {
  const feed = parseFeedXml(body, pageUrl);
  if (feed.kind !== "unknown" && feed.items.length > 0) {
    return feed.items
      .filter((item) => item.publishedAt)
      .map((item) => ({
        guid: item.guid,
        url: item.url,
        title: item.title,
        publishedAt: item.publishedAt!,
        dateOnly: false,
      }));
  }
  if (sourceId === "hospital-authority") return parseHa(body, pageUrl);
  if (sourceId === "hkej") return parseHkej(body, pageUrl);
  if (sourceId === "am730") return parseAm730(body, pageUrl, now);
  if (sourceId === "wenweipo") return parseWenwei(body, pageUrl, now);
  if (sourceId === "takungpao") return parseTakung(body, pageUrl);
  if (sourceId === "hkcd") return parseHkcd(body, pageUrl);
  if (sourceId === "hk01") return parseHk01(body, pageUrl);
  if (sourceId === "tvb-news") return parseTvb(body, pageUrl, now);
  if (sourceId === "now-news") return parseNow(body);
  if (sourceId === "crhk") return parseCrhk(body);
  return [];
}

function parseHa(body: string, pageUrl: string): ListingItem[] {
  const items: ListingItem[] = [];
  const row = /<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<td[^>]*>\s*(\d{2})\.(\d{2})\.(\d{4})\s*<\/td>/gi;
  for (const match of body.matchAll(row)) {
    const publishedAt = hongKongIso(match[5]!, match[4]!, match[3]!);
    push(items, pageUrl, match[1]!, match[2]!, publishedAt, true);
  }
  return items;
}

function parseHkej(body: string, pageUrl: string): ListingItem[] {
  const selected = body.match(/<option value='\/instantnews\?date=(\d{4}-\d{2}-\d{2})' selected>/);
  const day = selected?.[1];
  const items: ListingItem[] = [];
  const link = /<a href="(\/instantnews\/[^"]*article\/\d+[^"]*)"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,900})/gi;
  for (const match of body.matchAll(link)) {
    const title = plainFragment(match[2]!, TITLE_MAX);
    if (!title || title === "全文") continue;
    const time = match[3]!.match(/(\d{1,2}):(\d{2})/);
    let publishedAt: string | null = null;
    let dateOnly = false;
    if (day && time) {
      publishedAt = hongKongIso(day.slice(0, 4), day.slice(5, 7), day.slice(8, 10), time[1], time[2]);
    } else if (day) {
      publishedAt = hongKongIso(day.slice(0, 4), day.slice(5, 7), day.slice(8, 10));
      dateOnly = true;
    }
    push(items, pageUrl, match[1]!, title, publishedAt, dateOnly);
  }
  return dedupe(items);
}

function parseAm730(body: string, pageUrl: string, now: Date): ListingItem[] {
  const items: ListingItem[] = [];
  const link = /<(?:h6|p) class="(?:newsitem-title|coveritem-title|columnitem2-title)"[^>]*>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]{0,400}?(?:newsitem-time|columnitem2-time|coveritem-time)">([^<]+)</gi;
  for (const match of body.matchAll(link)) {
    push(items, pageUrl, match[1]!, match[2]!, relativeIso(match[3]!, now), false);
  }
  return dedupe(items);
}

function parseWenwei(body: string, pageUrl: string, now: Date): ListingItem[] {
  const items: ListingItem[] = [];
  const link = /<a\b[^>]*href="(https:\/\/www\.wenweipo\.com\/a\/(\d{4})(\d{2})\/(\d{2})\/[^"]+)"[^>]*(?:title="([^"]*)")?[^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of body.matchAll(link)) {
    const title = match[5] || match[6] || "";
    const after = body.slice(match.index ?? 0, (match.index ?? 0) + 800);
    const relative = after.match(/<time class="time">\s*([^<]+)<\/time>/);
    const publishedAt = relative ? relativeIso(relative[1]!, now) : hongKongIso(match[2]!, match[3]!, match[4]!);
    push(items, pageUrl, match[1]!, title, publishedAt, !relative);
  }
  return dedupe(items);
}

function parseTakung(body: string, pageUrl: string): ListingItem[] {
  const items: ListingItem[] = [];
  const link = /<a\b[^>]*href="(https:\/\/www\.takungpao\.com\.hk\/a\/[^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]{0,16000})/gi;
  for (const match of body.matchAll(link)) {
    const window = match[3]!.split(/href="https:\/\/www\.takungpao\.com\.hk\/a\//)[0] ?? "";
    const stamp = window.match(/story-list-unit-bottom-time1">(\d{4})\.(\d{2})\.(\d{2})<\/span>\s*<span class="story-list-unit-bottom-time2">(\d{2}):(\d{2})/);
    const publishedAt = stamp
      ? hongKongIso(stamp[1]!, stamp[2]!, stamp[3]!, stamp[4]!, stamp[5]!)
      : dateFromPath(match[1]!);
    push(items, pageUrl, match[1]!, match[2]!, publishedAt, !stamp);
  }
  return dedupe(items);
}

function parseHkcd(body: string, pageUrl: string): ListingItem[] {
  const items: ListingItem[] = [];
  const link = /<a href="(\/hkcdweb\/content\/(\d{4})\/(\d{2})\/(\d{2})\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of body.matchAll(link)) {
    const raw = plainFragment(match[5]!, TITLE_MAX);
    const time = raw.match(/(\d{1,2}):(\d{2})\s*$/);
    const title = time ? raw.slice(0, time.index).trim() : raw;
    const publishedAt = time
      ? hongKongIso(match[2]!, match[3]!, match[4]!, time[1], time[2])
      : hongKongIso(match[2]!, match[3]!, match[4]!);
    push(items, pageUrl, match[1]!, title, publishedAt, !time);
  }
  return dedupe(items);
}

function parseHk01(body: string, pageUrl: string): ListingItem[] {
  const data = nextData(body);
  if (!data) return [];
  const items: ListingItem[] = [];
  walk(data, (node) => {
    const title = typeof node.title === "string" ? node.title : "";
    const path = typeof node.publishUrl === "string" ? node.publishUrl : typeof node.canonicalUrl === "string" ? node.canonicalUrl : "";
    const published = typeof node.publishTime === "number" ? new Date(node.publishTime * 1000).toISOString() : null;
    if (!title || !path || !published) return;
    push(items, pageUrl, path, title, published, false);
  });
  return dedupe(items);
}

function parseTvb(body: string, pageUrl: string, now: Date): ListingItem[] {
  const items: ListingItem[] = [];
  const block = /<a href="((?:https:\/\/news\.tvb\.com)?\/tc\/\d+[^"]*)"[^>]*>[\s\S]*?<h[23][^>]*>([\s\S]*?)<\/h[23]>[\s\S]*?<div class="time_box"[^>]*>[\s\S]*?<span[^>]*>([^<]*(?:分鐘前|小時前|日前|天前))<\/span>/gi;
  for (const match of body.matchAll(block)) {
    push(items, pageUrl, match[1]!, match[2]!, relativeIso(match[3]!, now), false);
  }
  return dedupe(items);
}

function parseNow(body: string): ListingItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const items: ListingItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as { newsId?: unknown; title?: unknown; publishDate?: unknown };
    if (typeof row.newsId !== "string" || typeof row.title !== "string" || typeof row.publishDate !== "number") continue;
    const publishedAt = new Date(row.publishDate).toISOString();
    push(items, "https://news.now.com/", `/home/local/player?newsId=${encodeURIComponent(row.newsId)}`, row.title, publishedAt, false);
  }
  return items;
}

function parseCrhk(body: string): ListingItem[] {
  const items: ListingItem[] = [];
  const row = /"item_id":(\d+),"title":"((?:\\.|[^"\\])*)"[\s\S]*?"display_ts":(\d+)/g;
  for (const match of body.matchAll(row)) {
    const title = decodeJson(match[2]!);
    const publishedAt = new Date(Number(match[3]) * 1000).toISOString();
    push(items, "https://www.881903.com/", `/news/local/${match[1]}`, title, publishedAt, false);
  }
  return dedupe(items);
}

function push(
  items: ListingItem[],
  pageUrl: string,
  href: string,
  titleHtml: string,
  publishedAt: string | null,
  dateOnly: boolean,
): void {
  const title = plainFragment(decodeEntities(titleHtml), TITLE_MAX);
  const url = resolveUrl(href, pageUrl);
  if (!title || title.length < 4 || !url || !publishedAt) return;
  if (/^(主頁|更多|全文|本地|國際|娛樂)$/.test(title)) return;
  items.push({ guid: url, url, title, publishedAt, dateOnly });
}

function dedupe(items: ListingItem[]): ListingItem[] {
  const seen = new Set<string>();
  const out: ListingItem[] = [];
  for (const item of items) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
  }
  return out;
}

function resolveUrl(href: string, base: string): string | null {
  try {
    const url = new URL(decodeEntities(href), base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function dateFromPath(url: string): string | null {
  const match = url.match(/\/a\/(\d{4})(\d{2})\/(\d{2})\//);
  if (!match) return null;
  return hongKongIso(match[1]!, match[2]!, match[3]!);
}

function relativeIso(raw: string, now: Date): string | null {
  const text = raw.replace(/\s+/g, "");
  const match = text.match(/^(\d+)(分鐘前|小時前|日前|天前)$/);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const unit = match[2]!;
  const ms = unit === "分鐘前" ? amount * 60_000 : unit === "小時前" ? amount * 3_600_000 : amount * 86_400_000;
  if (unit === "分鐘前" && amount > 24 * 60) return null;
  if (unit === "小時前" && amount > 72) return null;
  if ((unit === "日前" || unit === "天前") && amount > 14) return null;
  return new Date(now.getTime() - ms).toISOString();
}

function nextData(body: string): unknown {
  const match = body.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]!);
  } catch {
    return null;
  }
}

function walk(value: unknown, visit: (node: Record<string, unknown>) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit);
    return;
  }
  if (!value || typeof value !== "object") return;
  const node = value as Record<string, unknown>;
  visit(node);
  for (const child of Object.values(node)) walk(child, visit);
}

function decodeJson(value: string): string {
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return value;
  }
}

export function looksLikeChallenge(status: number, body: string): boolean {
  if (status === 403 || status === 401) return true;
  const head = body.slice(0, 1500).toLowerCase();
  return head.includes("cf-challenge") || head.includes("attention required") || head.includes("just a moment");
}

export { toIso };
