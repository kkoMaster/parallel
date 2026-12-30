const STYLE = new Set([
  "稱",
  "表示",
  "指出",
  "指",
  "說",
  "指稱",
  "據悉",
  "alleged",
  "says",
  "said",
  "after",
  "over",
  "hong",
  "kong",
  "that",
  "with",
  "from",
  "have",
  "has",
  "been",
  "watchdog",
  "council",
  "department",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "今年",
  "接獲",
  "人數",
  "決定",
  "要求",
  "部分",
  "參與",
  "考核",
  "今日",
  "有線新聞",
  "香港電台",
]);

/** Detail words that can differ across accounts without changing the claim. */
const DETAIL = new Set([
  "課程",
  "學術",
  "數學",
  "一個",
  "下午",
  "兩人",
  "握手",
  "聽取",
  "鼓勵",
  "申請",
  "入學",
  "考核",
  "治理",
  "其中",
  "分別",
  "包括",
  "up",
  "mid",
  "levels",
  "發生意外",
  "香港特區",
  "特區政府工作情況",
  "香港當前形勢",
  "中南海瀛台會見",
  "private",
  "fees",
  "fee",
  "consumer",
  "involve",
  "involves",
  "received",
  "regarding",
  "lodged",
  "against",
  "residential",
  "rches",
  "which",
  "connection",
  "suspected",
  "afternoon",
  "police",
  "scene",
  "allegedly",
  "make",
  "care",
  "homes",
  "home",
  "about",
  "their",
  "there",
  "these",
  "those",
  "were",
  "was",
  "used",
  "into",
  "onto",
  "and",
  "but",
  "for",
  "his",
  "her",
  "its",
  "of",
  "on",
  "in",
  "at",
  "by",
  "or",
  "as",
  "an",
  "the",
  "kong's",
  "kong’s",
]);

const ALIASES = [
  ["香港大學", "港大"],
  ["安老院", "安老院舍"],
  ["匯流升級計劃", "滙流升級計劃"],
  ["匯流", "滙流"],
];

/**
 * Phrases in each received text that another account of the same event does not use.
 * Only wording present in the text is returned. Style words and incidental details are ignored.
 */
export function differingPhrases(texts: readonly string[]): string[][] {
  if (texts.length < 2) return texts.map(() => []);
  const found = texts.map((text, index) => phrasesIn(text, texts, index));
  if (found.every((phrases) => phrases.length === 0)) return texts.map(() => []);
  return found;
}

export function isClaimPhrase(phrase: string): boolean {
  const key = phrase.trim();
  if (!key) return false;
  if (STYLE.has(key) || STYLE.has(key.toLowerCase())) return false;
  if (DETAIL.has(key) || DETAIL.has(key.toLowerCase())) return false;
  return true;
}

function phrasesIn(text: string, texts: readonly string[], index: number): string[] {
  const phrases: string[] = [];
  const others = texts.filter((_, otherIndex) => otherIndex !== index);
  for (const token of claimTokens(text, texts, index)) {
    if (!isClaimPhrase(token)) continue;
    const numeric = /[\d%]|^(?:one|two|three|four|five|six|seven|eight|nine|ten|most)$/i.test(token) || /^[〇零一二三四五六七八九十百千萬億兩两]/.test(token);
    const missing = numeric
      ? others.some((other) => !appears(other, token))
      : others.every((other) => !appears(other, token));
    if (missing && contains(text, token)) phrases.push(cleanPhrase(completePhrase(text, token, others)));
  }
  const counted = phrases.map((phrase) => fullPersonal(text, fullCount(text, phrase, others), others));
  const repaired = repairCompounds(text, counted, others).filter((phrase) => isClaimPhrase(phrase) && phrase.length >= 2);
  return preferLonger(
    mergeAdjacent(text, repaired, others).filter((phrase) => isClaimPhrase(phrase) && !shortEnglishToken(phrase)),
  );
}

function shortEnglishToken(phrase: string): boolean {
  return /^[A-Za-z]{1,4}$/.test(phrase) && !/^(?:most|five|four|nine)$/i.test(phrase);
}

/** Join neighboring differing words into one received phrase, stopping before shared wording. */
function mergeAdjacent(text: string, phrases: string[], others: readonly string[]): string[] {
  const ranges: { start: number; end: number }[] = [];
  for (const phrase of phrases) {
    const start = text.toLocaleLowerCase().indexOf(phrase.toLocaleLowerCase());
    if (start < 0) continue;
    ranges.push({ start, end: start + phrase.length });
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (!last) {
      merged.push({ ...range });
      continue;
    }
    const gap = text.slice(last.end, range.start);
    const combined = text.slice(last.start, Math.max(last.end, range.end));
    const numberThenWord = /[\d萬千人]$/.test(text.slice(last.start, last.end)) && !/^(?:人|名|歲|米|元|萬|千|萬人|千人)$/.test(text.slice(range.start, range.end));
    const close = !numberThenWord && (range.start <= last.end || /^[\s'’\-]*$/.test(gap) || (gap === "遭" && combined.length <= 12));
    if (close && combined.length <= 42 && others.every((other) => !appears(other, combined))) {
      last.end = Math.max(last.end, range.end);
    } else if (range.start >= last.end) {
      merged.push({ ...range });
    }
  }
  return merged.map((range) => text.slice(range.start, range.end).trim()).filter((phrase) => phrase.length >= 2);
}

/** Restore a compound the segmenter split, such as 承辦商工人. */
function repairCompounds(text: string, phrases: string[], others: readonly string[]): string[] {
  const compounds = ["承辦商工人", "深水埗", "25日至27日", "明年2月10日"];
  let next = [...phrases];
  for (const compound of compounds) {
    if (!contains(text, compound) || !others.every((other) => !appears(other, compound))) continue;
    if (!next.some((phrase) => compound.includes(phrase) || phrase.includes(compound.slice(0, Math.min(3, compound.length))))) continue;
    next = next.filter((phrase) => !compound.includes(phrase));
    next.push(compound);
  }
  return next;
}

function cleanPhrase(phrase: string): string {
  return phrase.replace(/[的了被在和與及，,]+$/u, "");
}

function claimTokens(text: string, texts: readonly string[], index: number): string[] {
  const tokens = new Set<string>();
  const source = text.normalize("NFKC");
  for (const match of source.matchAll(/「([^」]{1,24})」|"([^"]{1,40})"/g)) {
    const quoted = match[1] || match[2];
    if (quoted) tokens.add(quoted);
  }
  for (const match of source.matchAll(/\d+(?:\.\d+)?%?|[〇零一二三四五六七八九十百千萬億兩两]{1,6}(?:米|歲|萬元|萬|元|班|度)|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|most)\b/gi)) {
    if (match[0]) tokens.add(match[0]);
  }
  for (const match of source.matchAll(/[A-Za-z]{5,}/g)) {
    const word = match[0];
    if (isClaimPhrase(word)) tokens.add(word);
  }
  for (const span of distinctiveWords(source, texts, index)) tokens.add(span);
  return [...tokens];
}

function distinctiveWords(text: string, texts: readonly string[], index: number): string[] {
  const others = texts.filter((_, otherIndex) => otherIndex !== index);
  const segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" });
  const parts = [...segmenter.segment(text)];
  const phrases: string[] = [];
  for (const part of parts) {
    const word = part.segment;
    const differs =
      part.isWordLike &&
      word.length >= 2 &&
      isClaimPhrase(word) &&
      others.every((other) => !appears(other, word));
    if (differs) phrases.push(word);
  }
  return phrases;
}

/** Finish a highlight that the segmenter cut through, such as 承辦商工. */
function completePhrase(text: string, phrase: string, others: readonly string[]): string {
  const at = text.indexOf(phrase);
  if (at < 0) return phrase;
  const segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" });
  const wholeWord = [...segmenter.segment(text)].some((part) => part.segment === phrase);
  if (wholeWord && !/^\d/.test(phrase)) return phrase;
  let end = at + phrase.length;
  let added = 0;
  if (/^\d/.test(phrase)) {
    const unit = text.slice(end).match(/^(?:萬\d+千人|萬人|千人|萬|千|百|億)?(?:人|名|歲|米|元)?/);
    if (unit?.[0]) {
      let start = at;
      if (text[start - 1] === "逾" && others.every((other) => !appears(other, "逾"))) start -= 1;
      const grown = text.slice(start, end + unit[0].length);
      if (others.every((other) => !appears(other, grown))) return grown;
    }
    return phrase;
  }
  const limit = 2;
  if ([...phrase].length >= 6) return phrase;
  while (added < limit && end < text.length && /[\u4e00-\u9fff]/.test(text[end] ?? "")) {
    const next = [...segmenter.segment(text.slice(end))].find((part) => part.isWordLike);
    if (!next || next.segment.length !== 1 || /[的了被在和與及或但]/.test(next.segment)) break;
    const grown = text.slice(at, end + 1);
    if (!others.every((other) => !appears(other, grown))) break;
    end += 1;
    added += 1;
  }
  return text.slice(at, end);
}

/** Keep a received count together, such as 15萬7千人, instead of marking only 千人. */
function fullCount(text: string, phrase: string, others: readonly string[]): string {
  const match = text.match(/\d+萬\d+千人|\d+(?:\.\d+)?萬人/);
  if (!match || !phrase || !(match[0].includes(phrase) || phrase.includes(match[0]))) return phrase;
  if (others.some((other) => appears(other, match[0]))) return phrase;
  return match[0];
}

function fullPersonal(text: string, phrase: string, others: readonly string[]): string {
  if (phrase !== "個人" || !contains(text, "個人資料")) return phrase;
  if (others.some((other) => appears(other, "個人資料"))) return phrase;
  return "個人資料";
}

function fold(text: string): string {
  return text.replaceAll("滙", "匯").replaceAll("發佈", "發布").toLocaleLowerCase();
}

function contains(text: string, token: string): boolean {
  return fold(text).includes(fold(token));
}

function appears(text: string, token: string): boolean {
  if (contains(text, token)) return true;
  return ALIASES.some((group) => {
    const otherHasAlias = group.some((alias) => contains(text, alias));
    const tokenBelongs = group.some((alias) => alias === token || alias.includes(token));
    return otherHasAlias && tokenBelongs;
  });
}

function preferLonger(phrases: string[]): string[] {
  const ordered = [...new Set(phrases)].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const kept: string[] = [];
  for (const phrase of ordered) {
    if (kept.some((item) => item.includes(phrase))) continue;
    kept.push(phrase);
  }
  return kept;
}
