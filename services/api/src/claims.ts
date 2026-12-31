import { createHash } from "node:crypto";
import type { LocaleText, ReaderClaim } from "@parallel/shared";
import { finishExcerpt } from "./brief";
import { materiallyDiffer, pairDiffers } from "./ingest/wording";

export type ClaimSource = {
  sourceId: string;
  headline: LocaleText;
  excerpt: LocaleText;
};

const PLACEHOLDER_TEXT = new Set([
  "（這個 feed 項目沒有短摘。）",
  "(This feed item did not include an excerpt.)",
  "這一版只並排原標題，不另寫摘要。",
  "This version places original headlines side by side and does not add a summary.",
]);

/**
 * Original lines, side by side, only when the wording materially differs.
 * Each claim copies one outlet's headline or excerpt. Nothing is rewritten.
 * An empty list means the lines do not materially differ.
 */
export function readerClaims(items: readonly ClaimSource[]): ReaderClaim[] {
  const excerpts = excerptClaims(items);
  if (excerpts.length > 0) return excerpts;
  return headlineClaims(items);
}

function headlineClaims(items: readonly ClaimSource[]): ReaderClaim[] {
  return groupIfDiffer(items, (item) => item.headline, "headline");
}

function excerptClaims(items: readonly ClaimSource[]): ReaderClaim[] {
  const usable = items.flatMap((item) => {
    if (!usableText(item.excerpt) || !addsWording(item.headline, item.excerpt)) return [];
    const excerpt = {
      zhHant: finishExcerpt(item.excerpt.zhHant) || item.headline.zhHant,
      en: finishExcerpt(item.excerpt.en) || item.headline.en,
    };
    return [{ ...item, excerpt }];
  });
  return groupIfDiffer(usable, (item) => item.excerpt, "excerpt");
}

function groupIfDiffer(
  items: readonly ClaimSource[],
  pick: (item: ClaimSource) => LocaleText,
  prefix: string,
): ReaderClaim[] {
  if (!localesDiffer(items.map(pick))) return [];
  const groups = new Map<string, { text: LocaleText; sourceIds: string[] }>();
  for (const item of items) {
    const text = pick(item);
    if (!usableText(text)) continue;
    const key = `${text.zhHant}\n${text.en}`;
    const existing = groups.get(key);
    if (existing) {
      if (!existing.sourceIds.includes(item.sourceId)) existing.sourceIds.push(item.sourceId);
    } else groups.set(key, { text, sourceIds: [item.sourceId] });
  }
  if (groups.size < 2) return [];
  return [...groups.values()].map((group) => ({
    id: claimId(prefix, group.sourceIds, group.text),
    text: group.text,
    source_ids: group.sourceIds,
    zh_translation: null,
    highlights: [],
  }));
}

/** Follow threads can repeat one source. Keep each wording on its own id. */
function claimId(prefix: string, sourceIds: readonly string[], text: LocaleText): string {
  const sources = [...sourceIds].sort().join("-");
  const digest = createHash("sha256").update(`${text.zhHant}\n${text.en}`).digest("hex").slice(0, 8);
  return `${prefix}-${sources}-${digest}`;
}

function localesDiffer(texts: readonly LocaleText[]): boolean {
  return materiallyDiffer(texts.map((text) => text.zhHant)) || materiallyDiffer(texts.map((text) => text.en));
}

function addsWording(headline: LocaleText, excerpt: LocaleText): boolean {
  return pairDiffers(headline.zhHant, excerpt.zhHant) || pairDiffers(headline.en, excerpt.en);
}

function usableText(text: LocaleText): boolean {
  if (PLACEHOLDER_TEXT.has(text.zhHant) || PLACEHOLDER_TEXT.has(text.en)) return false;
  return Boolean(text.zhHant.trim() || text.en.trim());
}

/** Shared feed summary. Empty when there is nothing usable or the texts differ. */
export function sharedSummary(texts: readonly string[]): LocaleText {
  const usable = texts.map((text) => text.trim()).filter(Boolean);
  if (usable.length === 0 || materiallyDiffer(usable)) return { zhHant: "", en: "" };
  const text = usable[0] ?? "";
  return { zhHant: text, en: text };
}
