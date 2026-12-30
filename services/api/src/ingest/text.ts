import { EXCERPT_MAX_CHARS, SUMMARY_MAX_CHARS } from "@parallel/shared";

const EN_STOP = new Set([
  "that",
  "this",
  "with",
  "from",
  "have",
  "were",
  "will",
  "after",
  "hong",
  "kong",
  "before",
  "today",
  "tomorrow",
  "three",
  "weeks",
  "week",
  "says",
  "said",
  "say",
  "report",
  "reports",
  "update",
  "live",
  "closes",
  "closed",
  "closing",
  "close",
  "opens",
  "opened",
  "open",
  "repairs",
  "repair",
  "without",
  "notice",
  "during",
  "their",
  "they",
  "them",
  "been",
  "into",
  "over",
  "under",
  "about",
  "would",
  "could",
  "should",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "morning",
  "afternoon",
  "evening",
  "night",
  "official",
  "release",
  "city",
  "town",
  "local",
  "news",
  "story",
  "more",
  "than",
  "when",
  "what",
  "where",
  "which",
  "while",
  "again",
  "first",
  "second",
  "year",
  "years",
  "meets",
  "meet",
  "reprint",
  "republished",
  "updated",
]);

/** Shared boilerplate bigrams. Kept out of the overlap count. */
const CJK_STOP = new Set([
  "山城",
  "城市",
  "市政",
  "政府",
  "公布",
  "表示",
  "今日",
  "昨日",
  "進行",
  "新聞",
  "工作",
  "開始",
  "將於",
  "以及",
  "本港",
  "香港",
]);

const HEADS = ["bridge", "school", "tunnel", "street", "river", "market", "station", "ferry"];

export function truncateChars(value: string, max: number): string {
  if (value.length <= max) return value;
  let end = max - 1;
  const before = value.charCodeAt(end - 1);
  if (before >= 0xd800 && before <= 0xdbff) end -= 1;
  if (end < 1) return value.slice(0, max);
  return `${value.slice(0, end)}…`;
}

export function stripHtml(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]+>/g, " ");
}

export function decodeEntities(value: string): string {
  const withoutCdata = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return withoutCdata
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_match, digits: string) => fromCodePoint(Number(digits)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&ensp;/gi, " ")
    .replace(/&emsp;/gi, " ")
    .replace(/&amp;/g, "&");
}

export function plainFragment(value: string, max = EXCERPT_MAX_CHARS): string {
  const plain = stripHtml(decodeEntities(value))
    .replace(/[\u200b\u200c\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return truncateChars(plain, max);
}

const TRAILING_BOILERPLATE = [
  /\s+the post\s+.+?\s+appeared first on\s+\S.*$/i,
  /\s+continue reading\b.*$/i,
  /\s+read more\b[\s.…]*$/i,
  /^(?:read more|continue reading)[\s.…]*$/i,
  /\s*繼續閱讀[\s.…]*$/,
  /\s*閱讀全文[\s.…]*$/,
];

/**
 * Plain text from a feed description, summary, or content snippet.
 * Returns "" when nothing usable remains. Does not write a replacement sentence.
 */
export function cleanSummary(value: string, max = SUMMARY_MAX_CHARS): string {
  let plain = stripHtml(decodeEntities(value))
    .replace(/[\u200b\u200c\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  for (const pattern of TRAILING_BOILERPLATE) plain = plain.replace(pattern, "").trim();
  plain = plain.replace(/https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim();
  const letters = [...plain].filter((char) => /[\p{L}\p{N}]/u.test(char)).length;
  if (letters < 4) return "";
  return truncateChars(plain, max);
}

/** Shared distinctive tokens. 0 means the titles should not be treated as the same story. */
export function titleOverlap(left: string, right: string): number {
  const a = tokenSet(left);
  const b = tokenSet(right);
  let shared = 0;
  for (const token of a) {
    if (b.has(token)) shared += 1;
  }
  const leftCjk = (left.match(/[\u3400-\u9fff]/g) ?? []).length;
  const rightCjk = (right.match(/[\u3400-\u9fff]/g) ?? []).length;
  if (districtConflict(left, right)) return 0;
  const bothCjk = leftCjk >= 4 && rightCjk >= 4;
  if (bothCjk) {
    const run = longestCjkRun(left, right);
    if (shared < 4 || run < 5) return 0;
    // A shared outlet or court phrase such as 華爾街日報 or 終極上訴 is not enough on its own.
    if (run < 6 && shared < 7) return 0;
    return shared;
  }
  if (shared < 2) return 0;
  if (shared >= 3) return shared;
  const pair = [...a].filter((token) => b.has(token));
  const distinctive = pair.filter((token) => token.length >= 7 && !WEAK_EN.has(token));
  return distinctive.length >= 1 && pair.every((token) => !WEAK_EN.has(token)) ? shared : 0;
}

const DISTRICTS = [
  "中西區",
  "灣仔",
  "東區",
  "南區",
  "油尖旺",
  "深水埗",
  "九龍城",
  "黃大仙",
  "觀塘",
  "葵青",
  "荃灣",
  "屯門",
  "元朗",
  "北區",
  "大埔",
  "沙田",
  "西貢",
  "離島",
  "銅鑼灣",
  "旺角",
  "尖沙咀",
  "中環",
  "啟德",
  "大嶼山",
  "東涌",
];

function districtsIn(title: string): Set<string> {
  return new Set(DISTRICTS.filter((name) => title.includes(name)));
}

/** Two titles that name different districts are not the same event. */
function districtConflict(left: string, right: string): boolean {
  const a = districtsIn(left);
  const b = districtsIn(right);
  if (a.size === 0 || b.size === 0) return false;
  for (const name of a) {
    if (b.has(name)) return false;
  }
  return true;
}

/** Same falling-display injury, even when one headline is Chinese and the other is English. */
export function sameStadiumDisplayIncident(left: string, right: string): boolean {
  const stadium = (title: string) => /啟德|kai tak/i.test(title);
  const display = (title: string) => /屏幕|電視|display|monitor|\bTV\b/i.test(title);
  const worker = (title: string) => /工人|員工|worker/i.test(title);
  return stadium(left) && stadium(right) && display(left) && display(right) && worker(left) && worker(right);
}

const WEAK_EN = new Set([
  "china",
  "chinese",
  "ties",
  "talks",
  "temperatures",
  "temperature",
  "plunge",
  "plunged",
  "surge",
  "again",
  "amid",
  "injured",
  "accident",
  "weather",
  "warning",
  "traffic",
  "killed",
  "personal",
  "information",
]);

function longestCjkRun(left: string, right: string): number {
  const a = Array.from(left.normalize("NFKC"));
  const b = Array.from(right.normalize("NFKC"));
  let best = 0;
  for (let i = 0; i < a.length; i += 1) {
    for (let j = 0; j < b.length; j += 1) {
      let length = 0;
      while (
        a[i + length] &&
        a[i + length] === b[j + length] &&
        /[\u3400-\u9fff]/.test(a[i + length] ?? "")
      ) {
        length += 1;
      }
      if (length > best) best = length;
    }
  }
  return best;
}

export function tokenSet(value: string): Set<string> {
  const tokens = new Set<string>();
  const source = value.normalize("NFKC").toLowerCase();
  const parts = source.match(/[a-z0-9]+|[\u3400-\u9fff]+/g) ?? [];
  for (const part of parts) {
    if (/^[a-z0-9]+$/.test(part)) {
      if (part.length < 4 || EN_STOP.has(part)) continue;
      tokens.add(part);
      if (part.length >= 8) {
        for (const head of HEADS) {
          if (part.endsWith(head) && part !== head) tokens.add(head);
        }
      }
      continue;
    }
    const chars = Array.from(part);
    for (let index = 0; index < chars.length - 1; index += 1) {
      const bigram = `${chars[index]}${chars[index + 1]}`;
      if (!CJK_STOP.has(bigram)) tokens.add(bigram);
    }
  }
  return tokens;
}

function fromCodePoint(code: number): string {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}
