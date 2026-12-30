import { EXCERPT_MAX_CHARS, SUMMARY_MAX_CHARS } from "@parallel/shared";
import { cleanSummary, decodeEntities, plainFragment } from "./text";

export type ParsedFeedItem = {
  guid: string;
  url: string;
  title: string;
  excerpt: string;
  /** Cleaned description, summary, or a short content snippet. Empty when none was usable. */
  summary: string;
  publishedAt: string | null;
  /** Feed category, used only as a helper when judging an item. */
  category?: string;
};

export type ParsedFeed = {
  kind: "rss" | "atom" | "unknown";
  items: ParsedFeedItem[];
};

type Element = {
  name: string;
  attrs: Record<string, string>;
  inner: string;
};

const TITLE_MAX = 300;

/**
 * Read RSS 2.0 or Atom into metadata.
 * Description or summary becomes the short summary. content:encoded is used
 * only when those are missing, and only as a short plain-text snippet.
 * The raw document is not returned.
 */
export function parseFeedXml(xml: string, baseUrl?: string): ParsedFeed {
  const source = xml.replace(/^\uFEFF/, "");
  const kind = detectKind(source);
  const tag = kind === "atom" ? "entry" : "item";
  if (kind === "unknown") return { kind, items: [] };
  const blocks = extractBlocks(source, tag);
  const items: ParsedFeedItem[] = [];
  for (const block of blocks) {
    const item = readItem(block, kind, baseUrl);
    if (item) items.push(item);
  }
  return { kind, items };
}

export function toIso(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const local = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (local) {
    return hongKongIso(local[1]!, local[2]!, local[3]!, local[4]!, local[5]!, local[6] ?? "00");
  }
  const time = Date.parse(trimmed);
  if (Number.isNaN(time)) return null;
  return new Date(time).toISOString();
}

/** A Hong Kong clock time with no zone, stored as UTC. */
export function hongKongIso(
  year: string,
  month: string,
  day: string,
  hour = "00",
  minute = "00",
  second = "00",
): string | null {
  const stamp = `${year}-${month}-${day}T${hour.padStart(2, "0")}:${minute.padStart(2, "0")}:${second.padStart(2, "0")}+08:00`;
  const time = Date.parse(stamp);
  if (Number.isNaN(time)) return null;
  return new Date(time).toISOString();
}

function detectKind(xml: string): ParsedFeed["kind"] {
  const head = xml.slice(0, 2000).toLowerCase();
  if (head.includes("<rss") || head.includes("<channel") || head.includes("<rdf:rdf")) return "rss";
  if (/<(?:[a-z0-9]+:)?feed[\s>]/.test(head)) return "atom";
  if (xml.toLowerCase().includes("<item")) return "rss";
  if (xml.toLowerCase().includes("<entry")) return "atom";
  return "unknown";
}

function readItem(block: string, kind: ParsedFeed["kind"], baseUrl?: string): ParsedFeedItem | null {
  const elements = topLevelElements(block);
  const title = plainFragment(textOf(elements, ["title"]), TITLE_MAX);
  if (!title) return null;
  const rawUrl = kind === "atom" ? atomLink(elements, baseUrl) : fieldText(textOf(elements, ["link"]));
  const url = resolveHttpUrl(rawUrl, baseUrl);
  if (!url) return null;
  const guidRaw = fieldText(textOf(elements, ["guid", "id"]));
  const guid = guidRaw || url;
  const publishedAt = toIso(fieldText(textOf(elements, ["pubdate", "published", "updated", "date"])));
  const description = textOf(elements, ["description", "summary"]);
  const fallback = description.trim() ? "" : textOf(elements, ["encoded", "content"]);
  const raw = description.trim() ? description : fallback;
  const excerpt = plainFragment(raw);
  const summaryCap = description.trim() ? SUMMARY_MAX_CHARS : EXCERPT_MAX_CHARS;
  const summary = cleanSummary(raw, summaryCap);
  const category = plainFragment(textOf(elements, ["category"]), 80);
  return { guid, url, title, excerpt, summary, publishedAt, category: category || undefined };
}

function textOf(elements: Element[], names: string[]): string {
  const wanted = new Set(names);
  for (const element of elements) {
    if (wanted.has(element.name)) return element.inner;
  }
  return "";
}

function atomLink(elements: Element[], baseUrl?: string): string {
  const links = elements.filter((element) => element.name === "link");
  const ranked = [...links].sort((a, b) => linkRank(a) - linkRank(b));
  for (const link of ranked) {
    const href = fieldText(link.attrs.href ?? "");
    if (resolveHttpUrl(href, baseUrl)) return href;
    const inner = fieldText(link.inner);
    if (resolveHttpUrl(inner, baseUrl)) return inner;
  }
  return "";
}

function linkRank(link: Element): number {
  const rel = (link.attrs.rel ?? "alternate").toLowerCase();
  if (rel === "alternate") return 0;
  if (rel === "self" || rel === "enclosure" || rel === "replies") return 2;
  return 1;
}

function fieldText(value: string): string {
  return decodeEntities(value).replace(/\s+/g, " ").trim();
}

function resolveHttpUrl(value: string, baseUrl?: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (url.username || url.password) return "";
    return url.toString();
  } catch {
    return "";
  }
}

function topLevelElements(block: string): Element[] {
  const elements: Element[] = [];
  let index = 0;
  while (index < block.length) {
    const next = findSpecial(block, index);
    if (!next || next.kind === "end") break;
    if (next.kind !== "start") {
      index = next.end;
      continue;
    }
    const parsed = readElement(block, next.start);
    if (!parsed) break;
    elements.push(parsed.element);
    index = parsed.end;
  }
  return elements;
}

function extractBlocks(xml: string, tag: string): string[] {
  const blocks: string[] = [];
  let index = 0;
  while (index < xml.length) {
    const next = findSpecial(xml, index);
    if (!next) break;
    if (next.kind === "start" && localName(xml.slice(next.start, next.tagEnd)) === tag) {
      const parsed = readElement(xml, next.start);
      if (!parsed) break;
      blocks.push(parsed.element.inner);
      index = parsed.end;
      continue;
    }
    index = next.end;
  }
  return blocks;
}

type Special =
  | { kind: "start" | "end" | "skip"; start: number; end: number; tagEnd: number };

function findSpecial(source: string, from: number): Special | null {
  let index = from;
  while (index < source.length) {
    const start = source.indexOf("<", index);
    if (start < 0) return null;
    if (source.startsWith("<!--", start)) {
      const end = source.indexOf("-->", start + 4);
      return { kind: "skip", start, end: end < 0 ? source.length : end + 3, tagEnd: start };
    }
    if (source.startsWith("<![CDATA[", start)) {
      const end = source.indexOf("]]>", start + 9);
      return { kind: "skip", start, end: end < 0 ? source.length : end + 3, tagEnd: start };
    }
    if (source.startsWith("<!", start) || source.startsWith("<?", start)) {
      const end = source.indexOf(">", start + 2);
      return { kind: "skip", start, end: end < 0 ? source.length : end + 1, tagEnd: start };
    }
    const tagEnd = source.indexOf(">", start + 1);
    if (tagEnd < 0) return null;
    const kind = source[start + 1] === "/" ? "end" : "start";
    return { kind, start, end: tagEnd + 1, tagEnd: tagEnd + 1 };
  }
  return null;
}

function readElement(source: string, start: number): { element: Element; end: number } | null {
  const tagEnd = source.indexOf(">", start + 1);
  if (tagEnd < 0) return null;
  const startTag = source.slice(start, tagEnd + 1);
  const name = localName(startTag);
  const attrs = parseAttrs(startTag);
  if (startTag.endsWith("/>") || name === "") {
    return { element: { name, attrs, inner: "" }, end: tagEnd + 1 };
  }
  let depth = 1;
  let index = tagEnd + 1;
  while (index < source.length && depth > 0) {
    const next = findSpecial(source, index);
    if (!next) return null;
    if (next.kind === "start" && localName(source.slice(next.start, next.tagEnd)) === name) {
      depth += 1;
    } else if (next.kind === "end" && localName(source.slice(next.start, next.tagEnd)) === name) {
      depth -= 1;
      if (depth === 0) {
        return {
          element: { name, attrs, inner: source.slice(tagEnd + 1, next.start) },
          end: next.end,
        };
      }
    }
    index = next.end;
  }
  return null;
}

function localName(tag: string): string {
  const raw = tag.replace(/^<\/?/, "").replace(/\/?>$/, "").trim().split(/\s+/)[0] ?? "";
  const colon = raw.lastIndexOf(":");
  const name = colon >= 0 ? raw.slice(colon + 1) : raw;
  return name.toLowerCase();
}

function parseAttrs(startTag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /([:\w-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  for (const match of startTag.matchAll(pattern)) {
    const key = match[1]?.toLowerCase();
    if (!key) continue;
    attrs[key] = (match[3] ?? match[4] ?? "").trim();
  }
  return attrs;
}
