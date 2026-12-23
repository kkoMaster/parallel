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
    const finished = finishExcerpt(clip(text, 320));
    if (!finished) return [];
    return [account(item, shortAccount(finished))];
  });
  if (excerpts.length > 0) {
    const distinct = new Set(excerpts.map((item) => item.text));
    if (distinct.size === 1) {
      const first = excerpts[0]!;
      const lead = stubAccount(first.text) || nameOnly(first.text) ? leadFrom(headlinesFrom(items)) : { text: first.text, language: first.language };
      return {
        basis: "excerpts",
        text: lead.text,
        language: lead.language,
        zh_translation: null,
        accounts: excerpts,
        highlights: [],
      };
    }
    const lead = leadFrom(excerpts, headlinesFrom(items));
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

function headlinesFrom(items: readonly BriefSource[]): ReaderBriefAccount[] {
  return items.flatMap((item) => {
    const text = usable(item.headline);
    return text ? [account(item, text)] : [];
  });
}

/** Use one received sentence as the short account. Do not blend differing outlets. */
function leadFrom(
  accounts: readonly ReaderBriefAccount[],
  fallback: readonly ReaderBriefAccount[] = [],
): { text: string; language: SourceLanguage | null } {
  const usableAccounts = accounts.filter((item) => item.text.trim() && !nameOnly(item.text) && !stubAccount(item.text));
  const chinese = usableAccounts.filter((item) => item.language === "zh-Hant");
  const pool = chinese.length > 0 ? chinese : usableAccounts;
  const complete = pool.filter((item) => /[。！？.!?]$/.test(item.text.trim()));
  const rankedPool = complete.length > 0 ? complete : pool;
  if (rankedPool.length === 0 && fallback.length > 0) return headlineLead(fallback);
  const chosen = [...rankedPool].sort((a, b) => a.text.length - b.text.length || a.source_id.localeCompare(b.source_id))[0];
  if ((!chosen || stubAccount(chosen.text)) && fallback.length > 0) return headlineLead(fallback);
  return { text: chosen?.text ?? "", language: chosen?.language ?? null };
}

function headlineLead(accounts: readonly ReaderBriefAccount[]): { text: string; language: SourceLanguage | null } {
  const usableAccounts = accounts.filter((item) => item.text.trim() && !nameOnly(item.text));
  const chinese = usableAccounts.filter((item) => item.language === "zh-Hant");
  const pool = chinese.length > 0 ? chinese : usableAccounts;
  const chosen = [...pool].sort((a, b) => a.text.length - b.text.length || a.source_id.localeCompare(b.source_id))[0];
  return { text: chosen?.text ?? "", language: chosen?.language ?? null };
}

function stubAccount(text: string): boolean {
  const clean = text.trim();
  if (/公布$|表示$|指出$/.test(clean)) return true;
  if (/[。！？.!?]$/.test(clean)) return false;
  return /[A-Za-z]/.test(clean) || clean.length < 28;
}

function nameOnly(text: string): boolean {
  const clean = text.trim();
  return /^[A-Z][A-Za-z'’-]+(?:\s+[A-Z][A-Za-z'’-]+){1,4}$/.test(clean);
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
  if (parts.length === 0) return "";
  const first = parts[0]!;
  const chinese = /[\u4e00-\u9fff]/.test(first);
  if (first.length > (chinese ? 72 : 280)) {
    const trimmed = trimSentence(first, chinese ? 64 : 220);
    if (trimmed.length < 18) return first;
    if (chinese && !/[。！？，]$/.test(trimmed) && first.startsWith(`${trimmed}，`)) return `${trimmed}，`;
    return trimmed;
  }
  if (first.length >= 36 || parts.length === 1) return first;
  const second = parts[1]!;
  if (first.length + second.length > 72) return first;
  return joinSentences(first, second);
}

/** Keep the opening received sentences, so the brief reads as a short account. */
export function firstSentence(text: string): string {
  return shortAccount(text);
}

function stripBoilerplate(text: string): string {
  return text
    .replace(/^【[^】]{1,16}】\s*/, "")
    .replace(/^下稿代[^：:]{1,24}發出[：:]\s*/, "")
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
  let trimmed = (cut >= 24 ? slice.slice(0, cut) : slice).trim();
  if (cut < 24 && /[A-Za-z]/.test(sentence)) {
    const space = slice.lastIndexOf(" ");
    if (space >= 24) trimmed = slice.slice(0, space).trim();
  }
  return trimmed.replace(/[，、,]\s*$/u, "");
}

function joinSentences(first: string, second: string): string {
  if (!second) return first;
  if (/[。！？]$/.test(first) || /^[\u4e00-\u9fff「『]/.test(second)) return `${first}${second}`;
  return `${first} ${second}`;
}

/** Drop a trailing fragment when the received excerpt already stops mid-sentence. */
export function finishExcerpt(text: string): string {
  const clean = stripBoilerplate(text);
  if (/[。！？.!?]$/.test(clean)) return clean;
  text = clean;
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
  if (cut >= 8) return text.slice(0, cut + width).trim();
  return "";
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
