export function HighlightedText({ text, phrases }: { text: string; phrases: readonly string[] }) {
  const ranges = mergedRanges(text, phrases);
  if (ranges.length === 0) return <>{text}</>;
  const parts: { text: string; mark: boolean }[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) parts.push({ text: text.slice(cursor, range.start), mark: false });
    parts.push({ text: text.slice(range.start, range.end), mark: true });
    cursor = range.end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), mark: false });
  return (
    <>
      {parts.map((part, index) =>
        part.mark ? (
          <mark key={index} className="claim-diff">
            <span className="sr-only">出入：</span>
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

function mergedRanges(text: string, phrases: readonly string[]): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  const lower = text.toLocaleLowerCase();
  for (const phrase of phrases) {
    if (!phrase) continue;
    const needle = phrase.toLocaleLowerCase();
    let from = 0;
    while (from < lower.length) {
      const at = lower.indexOf(needle, from);
      if (at < 0) break;
      if (latinPhrase(phrase) && !wordBoundary(text, at, at + phrase.length)) {
        from = at + 1;
        continue;
      }
      ranges.push({ start: at, end: at + phrase.length });
      from = at + phrase.length;
    }
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

function latinPhrase(phrase: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9'’%.-]*$/.test(phrase);
}

function wordBoundary(text: string, start: number, end: number): boolean {
  const before = start === 0 ? "" : text[start - 1] ?? "";
  const after = end >= text.length ? "" : text[end] ?? "";
  return !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
}
