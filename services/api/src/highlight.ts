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
]);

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
      ? others.some((other) => !contains(other, token))
      : others.every((other) => !contains(other, token));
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
  if (source.length <= 90) {
    for (const match of source.matchAll(/[A-Za-z]{6,}/g)) {
      const word = match[0];
      if (!STYLE.has(word.toLowerCase())) tokens.add(word);
    }
    for (const span of distinctiveCjk(source, texts, index)) tokens.add(span);
  }
  return [...tokens];
}

function distinctiveCjk(text: string, texts: readonly string[], index: number): string[] {
  const others = texts.filter((_, otherIndex) => otherIndex !== index);
  const chars = Array.from(text).filter((char) => /[\u3400-\u9fff]/.test(char));
  const found: string[] = [];
  for (let length = 6; length >= 2; length -= 1) {
    for (let start = 0; start <= chars.length - length; start += 1) {
      const span = chars.slice(start, start + length).join("");
      if (STYLE.has(span) || span === "有線新聞" || span === "香港電台") continue;
      if (others.every((other) => !contains(other, span))) found.push(span);
    }
  }
  const ordered = preferLonger(found).filter((span) => span.length <= 6);
  const taken: Array<{ start: number; end: number }> = [];
  const kept: string[] = [];
  for (const span of ordered) {
    const trimmed = trimShared(span, others);
    if (trimmed.length < 3) continue;
    const start = text.indexOf(trimmed);
    if (start < 0) continue;
    const end = start + trimmed.length;
    if (kept.includes(trimmed)) continue;
    if (taken.some((range) => start < range.end && end > range.start)) continue;
    taken.push({ start, end });
    kept.push(trimmed);
  }
  return kept;
}

function trimShared(span: string, others: readonly string[]): string {
  let next = span;
  while (next.length > 3 && others.some((other) => contains(other, next.slice(0, 2)))) next = next.slice(1);
  while (next.length > 3 && others.some((other) => contains(other, next.slice(-2)))) next = next.slice(0, -1);
  return next;
}

function contains(text: string, token: string): boolean {
  return text.toLocaleLowerCase().includes(token.toLocaleLowerCase());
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
