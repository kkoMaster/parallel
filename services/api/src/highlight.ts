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
    for (const span of uniqueCjkSpans(source, texts, index)) tokens.add(span);
  }
  return [...tokens];
}

function uniqueCjkSpans(text: string, texts: readonly string[], index: number): string[] {
  const others = texts.filter((_, otherIndex) => otherIndex !== index);
  const spans: string[] = [];
  for (const run of text.match(/[\u3400-\u9fff]+/g) ?? []) {
    const chars = Array.from(run);
    let start = 0;
    while (start < chars.length) {
      let end = start;
      while (end < chars.length) {
        const span = chars.slice(start, end + 1).join("");
        if (others.every((other) => !contains(other, span))) end += 1;
        else break;
      }
      if (end - start >= 2) {
        const span = chars.slice(start, end).join("");
        if (!STYLE.has(span)) spans.push(span);
        start = end;
      } else {
        start += 1;
      }
    }
  }
  return spans;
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
