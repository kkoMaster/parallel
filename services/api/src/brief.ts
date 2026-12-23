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
 * Differing excerpts stay as separate accounts. Sentences may be joined or trimmed.
 * Nothing is paraphrased, and no fact is added.
 */
export function readerBrief(items: readonly BriefSource[]): ReaderBrief {
  const excerpts = items.flatMap((item) => {
    const text = usable(item.excerpt);
    if (!text || text === item.headline.trim()) return [];
    return [account(item, shortAccount(finishExcerpt(clip(text, 320))))];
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
    const lead = leadFrom(excerpts);
    return { basis: "differ", text: lead.text, language: lead.language, zh_translation: null, accounts: excerpts, highlights: [] };
  }

  const headlines = items.flatMap((item) => {
    const text = usable(item.headline);
    return text ? [account(item, text)] : [];
  });
  if (headlines.length === 0) {
    return { basis: "insufficient", text: "", language: null, zh_translation: null, accounts: [], highlights: [] };
  }
  const lead = leadFrom(headlines);
  return { basis: "headlines", text: lead.text, language: lead.language, zh_translation: null, accounts: headlines, highlights: [] };
}

/** Use one received sentence as the short account. Do not blend differing outlets. */
function leadFrom(accounts: readonly ReaderBriefAccount[]): { text: string; language: SourceLanguage | null } {
  const chinese = accounts.filter((item) => item.language === "zh-Hant" && item.text.trim());
  const pool = chinese.length > 0 ? chinese : accounts.filter((item) => item.text.trim());
  const chosen = [...pool].sort((a, b) => a.text.length - b.text.length || a.source_id.localeCompare(b.source_id))[0];
  return { text: chosen?.text ?? "", language: chosen?.language ?? null };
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

/** Join up to two received sentences, trimming a long second sentence. Nothing is added. */
export function shortAccount(text: string): string {
  const clean = stripBoilerplate(text);
  const parts = splitSentences(clean);
  if (parts.length === 0) return clean.length > 72 ? trimSentence(clean, 72) : clean;
  const first = parts[0]!;
  if (first.length >= 36 || parts.length === 1) return first.length > 72 ? trimSentence(first, 72) : first;
  const second = trimSentence(parts[1]!, Math.max(28, 72 - first.length));
  return joinSentences(first, second);
}

/** Keep the opening received sentences, so the brief reads as a short account. */
export function firstSentence(text: string): string {
  return shortAccount(text);
}

function stripBoilerplate(text: string): string {
  return text
    .replace(/^【[^】]{1,16}】\s*/, "")
    .replace(/\s*編輯[：:]\s*\S+\s*$/u, "")
    .trim();
}

function splitSentences(text: string): string[] {
  return (text.match(/[^。！？.!?]+[。！？.!?]+/g) ?? []).map((part) => part.trim()).filter(Boolean);
}

function trimSentence(sentence: string, max: number): string {
  if (sentence.length <= max) return sentence;
  const slice = sentence.slice(0, max);
  const marks = ["，", "、", ", ", "。", "！", "？"];
  let cut = -1;
  for (const mark of marks) {
    const at = slice.lastIndexOf(mark);
    if (at > cut) cut = at + mark.length;
  }
  const trimmed = (cut >= 24 ? slice.slice(0, cut) : slice).trim();
  return trimmed.replace(/[，、,]\s*$/u, "");
}

function joinSentences(first: string, second: string): string {
  if (!second) return first;
  if (/[。！？]$/.test(first) || /^[\u4e00-\u9fff「『]/.test(second)) return `${first}${second}`;
  return `${first} ${second}`;
}

/** Drop a trailing fragment when the received excerpt already stops mid-sentence. */
export function finishExcerpt(text: string): string {
  if (/[。！？.!?]$/.test(text)) return text;
  const ends = ["。", "！", "？", ". ", "! ", "? "];
  let cut = -1;
  let width = 1;
  for (const mark of ends) {
    const at = text.lastIndexOf(mark);
    if (at > cut) {
      cut = at;
      width = mark.length;
    }
  }
  return cut >= 8 ? text.slice(0, cut + width).trim() : text;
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
