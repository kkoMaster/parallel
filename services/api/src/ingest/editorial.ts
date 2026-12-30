import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { SourceLanguage, SourceType } from "@parallel/shared";
import type { FeedSourceConfig } from "./config";
import { LISTING_SUPPLY } from "./listings";
import { resolveRepoPath } from "./paths";
import { assertHttpUrl } from "./url";

/**
 * Maps the editorial roster in docs/sources.yaml onto the operator feed config.
 * This file does not add outlets or invent feed URLs. Optional outlets stay off
 * the default reader list. Missing public supply stays in the list with no feed.
 */

const TYPE_MAP: Record<string, SourceType> = {
  government: "government",
  public_broadcaster: "public_broadcaster",
  commercial_broadcaster: "commercial_broadcaster",
  newspaper: "newspaper",
  digital_native: "digital_news_platform",
  digital_news_platform: "digital_news_platform",
  independent: "independent_media",
  independent_media: "independent_media",
  international_media: "international_media",
  aggregator: "aggregator",
};

/** Established English names for the listed outlets. Not headlines. */
const ENGLISH_NAMES: Record<string, string> = {
  "news-gov-hk": "Hong Kong Government News",
  "info-gov-hk-gia": "Information Services Department press releases",
  censtatd: "Census and Statistics Department",
  chp: "Centre for Health Protection",
  "hko-warnings": "Hong Kong Observatory weather warnings",
  police: "Hong Kong Police Force",
  "hospital-authority": "Hospital Authority",
  rthk: "RTHK",
  mingpao: "Ming Pao",
  "oriental-daily": "Oriental Daily News",
  stheadline: "Sing Tao Headline",
  hket: "Hong Kong Economic Times",
  scmp: "South China Morning Post",
  hkej: "Hong Kong Economic Journal",
  "the-standard": "The Standard",
  am730: "AM730",
  wenweipo: "Wen Wei Po",
  takungpao: "Ta Kung Pao",
  hkcd: "Hong Kong Commercial Daily",
  hkfp: "Hong Kong Free Press",
  inmediahk: "InMedia",
  "the-witness": "The Witness",
  initium: "Initium Media",
  "the-young-reporter": "The Young Reporter",
  "i-cable": "i-Cable News",
  hk01: "HK01",
  "tvb-news": "TVB News",
  "now-news": "Now News",
  crhk: "Commercial Radio Hong Kong",
  "bbc-news": "BBC News",
  "bbc-news-chinese": "BBC News Chinese",
  cna: "CNA",
  "straits-times": "The Straits Times",
  bloomberg: "Bloomberg",
};

/**
 * Default outlets that stay on the coverage list but are not polled today.
 * The editorial YAML still records their URLs. This mapper does not invent replacements.
 * oriental-daily: the listed RSS still returns 200, but every item is dated 2020-07-11.
 * hket: the listed RSS returned HTTP 403 behind a verification page.
 */
const HOLD_INGEST = new Set(["oriental-daily", "hket"]);

const GROUP_IDS: Record<string, string> = {
  香港特區政府新聞處: "isd",
  政府統計處: "censtatd",
  衞生防護中心: "chp",
  香港天文台: "hko",
  香港警務處: "police",
  醫院管理局: "hospital-authority",
  香港電台: "rthk",
  明報: "mingpao",
  東方報業集團: "oriental-press",
  星島新聞集團: "singtao",
  經濟日報集團: "hket-group",
  南華早報: "scmp",
  信報: "hkej",
  AM730: "am730",
  大公文匯傳媒集團: "takung-wenwei",
  香港商報: "hkcd",
  "Hong Kong Free Press": "hkfp",
  香港獨立媒體: "inmediahk",
  法庭線: "the-witness",
  端傳媒: "initium",
  "The Young Reporter": "the-young-reporter",
  "有線寬頻 / HOY": "i-cable",
  香港01: "hk01",
  電視廣播有限公司: "tvb",
  電訊盈科: "pccw",
  商業電台: "crhk",
  BBC: "bbc",
  CNA: "cna",
  "The Straits Times": "straits-times",
  Bloomberg: "bloomberg",
};

export function loadEditorialSources(file = "docs/sources.yaml"): FeedSourceConfig[] {
  const path = resolveRepoPath(file);
  return parseEditorialSources(readFileSync(path, "utf8"), file);
}

export function parseEditorialSources(text: string, label = "docs/sources.yaml"): FeedSourceConfig[] {
  const parsed: unknown = parse(text);
  const root = asRecord(parsed, label);
  const sources = asArray(root.sources, `${label} sources`);
  const mapped: FeedSourceConfig[] = [];
  const ids = new Set<string>();
  for (const [index, entry] of sources.entries()) {
    const source = readEditorialSource(entry, `${label} sources[${index}]`);
    if (!source) continue;
    if (ids.has(source.id)) throw new Error(`${label} duplicate source id ${source.id}`);
    ids.add(source.id);
    mapped.push(source);
  }
  if (mapped.length === 0) throw new Error(`${label} has no default sources`);
  return mapped;
}

function readEditorialSource(value: unknown, label: string): FeedSourceConfig | null {
  const record = asRecord(value, label);
  const included = requiredString(record.included, `${label}.included`);
  if (included === "optional") return null;
  if (included !== "default") {
    throw new Error(`${label}.included must be default or optional`);
  }
  const id = requiredString(record.id, `${label}.id`);
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) {
    throw new Error(`${label}.id must be lowercase letters, numbers, and hyphens`);
  }
  const zhHant = requiredString(record.name, `${label}.name`);
  const typeKey = requiredString(record.type, `${label}.type`);
  const type = TYPE_MAP[typeKey];
  if (!type) throw new Error(`${label}.type ${typeKey} is not a known publishing form`);
  const homepage = requiredString(record.homepage, `${label}.homepage`);
  assertHttpUrl(homepage, `${label}.homepage`);
  const mediaGroup = requiredString(record.media_group, `${label}.media_group`);
  const group = GROUP_IDS[mediaGroup] ?? id;
  const feeds = HOLD_INGEST.has(id) ? [] : readEditorialFeeds(record, label);
  return {
    id,
    name: { zhHant, en: ENGLISH_NAMES[id] ?? zhHant },
    type,
    language: readLanguage(record.language, `${label}.language`),
    homepage,
    feeds,
    pages: HOLD_INGEST.has(id) ? [] : [...(LISTING_SUPPLY[id] ?? [])],
    group,
    countSeparately: false,
    countInHeat: record.count_in_heat !== false,
  };
}

function readEditorialFeeds(record: Record<string, unknown>, label: string): string[] {
  if (record.feeds === undefined) return [];
  const list = asArray(record.feeds, `${label}.feeds`);
  const unique: string[] = [];
  list.forEach((entry, index) => {
    const url = requiredString(entry, `${label}.feeds[${index}]`);
    assertHttpUrl(url, `${label}.feeds[${index}]`);
    if (!url.startsWith("https://")) {
      throw new Error(`${label}.feeds[${index}] must be https`);
    }
    if (!unique.includes(url)) unique.push(url);
  });
  return unique;
}

function readLanguage(value: unknown, label: string): SourceLanguage | undefined {
  if (value === undefined) return undefined;
  const raw = requiredString(value, label);
  const parts = raw.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 1 && (parts[0] === "zh-Hant" || parts[0] === "en")) return parts[0];
  if (parts.includes("zh-Hant") && parts.includes("en")) return undefined;
  throw new Error(`${label} must be zh-Hant, en, or both`);
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} must be a non-empty string`);
  return value.trim();
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be a map`);
  }
  return value as Record<string, unknown>;
}

function asArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be a list`);
  return value;
}
