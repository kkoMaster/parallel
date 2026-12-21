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

const ALIASES = [
  ["香港大學", "港大"],
  ["安老院", "安老院舍"],
];

/**
 * Phrases in each received text that another account of the same event does not use.
 * Only wording present in the text is returned. Style words alone are ignored.
 */
export function differingPhrases(texts: readonly string[]): string[][] {
  if (texts.length < 2) return texts.map(() => []);
  const found = texts.map((text, index) => phrasesIn(text, texts, index));
  if (found.every((phrases) => phrases.length === 0)) return texts.map(() => []);
  return found;
}

function phrasesIn(text: string, texts: readonly string[], index: number): string[] {
  const phrases: string[] = [];
  for (const token of claimTokens(text, texts, index)) {
    if (STYLE.has(token.toLowerCase())) continue;
    const others = texts.filter((_, otherIndex) => otherIndex !== index);
    const numeric = /[\d%]|^(?:one|two|three|four|five|six|seven|eight|nine|ten|most)$/i.test(token) || /^[〇零一二三四五六七八九十百千萬億兩两]/.test(token);
    const missing = numeric
      ? others.some((other) => !appears(other, token))
      : others.every((other) => !appears(other, token));
    if (missing && contains(text, token)) phrases.push(token);
  }
  return preferLonger(phrases);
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
  for (const match of source.matchAll(/[A-Za-z]{6,}/g)) {
    const word = match[0];
    if (!STYLE.has(word.toLowerCase())) tokens.add(word);
  }
  for (const span of distinctiveWords(source, texts, index)) tokens.add(span);
  return [...tokens];
}

function distinctiveWords(text: string, texts: readonly string[], index: number): string[] {
  const others = texts.filter((_, otherIndex) => otherIndex !== index);
  const segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" });
  const parts = [...segmenter.segment(text)];
  const phrases: string[] = [];
  let current = "";
  const flush = () => {
    const phrase = current.trim();
    if (phrase.length >= 2 && !STYLE.has(phrase)) phrases.push(phrase);
    current = "";
  };
  for (const part of parts) {
    const word = part.segment;
    const differs =
      part.isWordLike &&
      word.length >= 2 &&
      !STYLE.has(word) &&
      others.every((other) => !appears(other, word));
    if (differs) current += word;
    else flush();
  }
  flush();
  return phrases;
}

function contains(text: string, token: string): boolean {
  return text.toLocaleLowerCase().includes(token.toLocaleLowerCase());
}

function appears(text: string, token: string): boolean {
  if (contains(text, token)) return true;
  return ALIASES.some((group) => group.includes(token) && group.some((alias) => alias !== token && contains(text, alias)));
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
