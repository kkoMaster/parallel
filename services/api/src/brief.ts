import type { LocaleText, ReaderBrief, ReaderBriefAccount, SourceLanguage } from "@parallel/shared";

const PLACEHOLDER = new Set([
  "（這個 feed 項目沒有短摘。）",
  "(This feed item did not include an excerpt.)",
]);

export type BriefSource = {
  sourceId: string;
  name: LocaleText;
  url: string;
  language: SourceLanguage;
  headline: string;
  excerpt: string;
};

/**
 * Build a short brief only from received headlines and excerpts.
 * Differing excerpts stay as separate accounts. Nothing is paraphrased.
 */
export function readerBrief(items: readonly BriefSource[]): ReaderBrief {
  const excerpts = items.flatMap((item) => {
    const text = usable(item.excerpt);
    if (!text || text === item.headline.trim()) return [];
    return [account(item, firstSentence(finishExcerpt(clip(text))))];
  });
  if (excerpts.length > 0) {
    const distinct = new Set(excerpts.map((item) => item.text));
    if (distinct.size === 1) {
      const first = excerpts[0]!;
      return {
        basis: "excerpts",
        text: first.text,
        language: first.language,
        zh_translation: null,
        accounts: excerpts,
        highlights: [],
      };
    }
    return { basis: "differ", text: "", language: null, zh_translation: null, accounts: excerpts, highlights: [] };
  }

  const headlines = items.flatMap((item) => {
    const text = usable(item.headline);
    return text ? [account(item, text)] : [];
  });
  if (headlines.length === 0) {
    return { basis: "insufficient", text: "", language: null, zh_translation: null, accounts: [], highlights: [] };
  }
  return { basis: "headlines", text: "", language: null, zh_translation: null, accounts: headlines, highlights: [] };
}

function account(item: BriefSource, text: string): ReaderBriefAccount {
  return {
    source_id: item.sourceId,
    name: item.name,
    url: item.url,
    text,
    language: item.language,
    zh_translation: null,
    highlights: [],
  };
}

function usable(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || PLACEHOLDER.has(clean)) return "";
  return clean;
}

/** Keep the opening received sentence, so the brief reads as a short account. */
export function firstSentence(text: string): string {
  const match = text.match(/^.*?[。！？]/);
  if (match?.[0] && match[0].length >= 12) return match[0].trim();
  const english = text.match(/^.*?[.!?](?:\s|$)/);
  if (english?.[0] && english[0].trim().length >= 24) return english[0].trim();
  return text;
}

/** Drop a trailing fragment when the received excerpt already stops mid-sentence. */
export function finishExcerpt(text: string): string {
  if (/[。！？.!?]$/.test(text)) return text;
  const ends = ["。", "！", "？"];
  let cut = -1;
  for (const mark of ends) cut = Math.max(cut, text.lastIndexOf(mark));
  return cut >= 8 ? text.slice(0, cut + 1) : text;
}

/** Keep the opening of a received line. Cut on a sentence end when one is near the limit. */
export function clip(text: string, max = 180): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max);
  const marks = ["。", "！", "？", ". ", "! ", "? ", "，", "、", ", "];
  let cut = -1;
  for (const mark of marks) {
    const at = slice.lastIndexOf(mark);
    if (at > cut) cut = at + (mark.endsWith(" ") ? mark.length - 1 : mark.length);
  }
  return (cut >= 48 ? slice.slice(0, cut) : slice).trim();
}
