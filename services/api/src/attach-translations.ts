import type {
  ReaderClaim,
  ReaderEventDetail,
  ReaderEventSummary,
  ReaderFilteredItem,
  ReaderFollowDetail,
  ReaderFollowItem,
  ReaderHeadlinePreview,
} from "@parallel/shared";
import { englishLanguage, translateMany, translationOf } from "./translate";

export async function attachReaderTranslations(view: {
  events: ReaderEventSummary[];
  eventsDetail: ReaderEventDetail[];
  filtered: ReaderFilteredItem[];
  following: ReaderFollowDetail[];
}): Promise<void> {
  const texts: string[] = [];
  for (const event of view.events) collectHeadlines(event.headlines, texts);
  for (const event of view.eventsDetail) {
    collectHeadlines(event.headlines, texts);
    collectClaims(event.claims, texts);
    if (englishLanguage(undefined, event.summary.en) && event.summary.en.trim()) texts.push(event.summary.en);
  }
  for (const item of view.filtered) {
    if (englishLanguage(item.language, item.title)) texts.push(item.title);
  }
  for (const thread of view.following) {
    if (englishLanguage(thread.latest_language, thread.latest_title)) texts.push(thread.latest_title);
    collectFollowItems(thread.timeline, texts);
    collectFollowItems(thread.report.timeline, texts);
    collectFollowItems(thread.report.later, texts);
    collectClaims(thread.claims, texts);
    collectClaims(thread.report.claims, texts);
  }
  const translated = await translateMany(texts);
  for (const event of view.events) applyHeadlines(event.headlines, translated);
  for (const event of view.eventsDetail) {
    applyHeadlines(event.headlines, translated);
    applyClaims(event.claims, translated);
    event.summary_zh_translation = englishLanguage(undefined, event.summary.en)
      ? translationOf(translated, event.summary.en, "en")
      : null;
  }
  for (const item of view.filtered) {
    item.zh_translation = translationOf(translated, item.title, englishLanguage(item.language, item.title) ? "en" : item.language);
  }
  for (const thread of view.following) {
    thread.latest_zh_translation = translationOf(
      translated,
      thread.latest_title,
      englishLanguage(thread.latest_language, thread.latest_title) ? "en" : thread.latest_language,
    );
    applyFollowItems(thread.timeline, translated);
    applyFollowItems(thread.report.timeline, translated);
    applyFollowItems(thread.report.later, translated);
    applyClaims(thread.claims, translated);
    applyClaims(thread.report.claims, translated);
  }
}

function collectHeadlines(items: readonly ReaderHeadlinePreview[], texts: string[]): void {
  for (const item of items) {
    if (englishLanguage(item.language, item.title)) texts.push(item.title);
  }
}

function applyHeadlines(items: ReaderHeadlinePreview[], translated: Map<string, string | null>): void {
  for (const item of items) {
    item.zh_translation = translationOf(
      translated,
      item.title,
      englishLanguage(item.language, item.title) ? "en" : item.language,
    );
  }
}

function collectFollowItems(items: readonly ReaderFollowItem[], texts: string[]): void {
  for (const item of items) {
    if (englishLanguage(item.language, item.title)) texts.push(item.title);
    if (englishLanguage(item.language, item.excerpt) && item.excerpt.trim()) texts.push(item.excerpt);
  }
}

function applyFollowItems(items: ReaderFollowItem[], translated: Map<string, string | null>): void {
  for (const item of items) {
    const language = englishLanguage(item.language, item.title) ? "en" : item.language;
    item.zh_translation = translationOf(translated, item.title, language);
    item.excerpt_zh_translation = englishLanguage(item.language, item.excerpt)
      ? translationOf(translated, item.excerpt, "en")
      : null;
  }
}

function collectClaims(claims: readonly ReaderClaim[], texts: string[]): void {
  for (const claim of claims) {
    const text = claim.text.en || claim.text.zhHant;
    if (englishLanguage(undefined, text)) texts.push(text);
  }
}

function applyClaims(claims: ReaderClaim[], translated: Map<string, string | null>): void {
  for (const claim of claims) {
    const text = claim.text.en || claim.text.zhHant;
    claim.zh_translation = englishLanguage(undefined, text) ? translationOf(translated, text, "en") : null;
  }
}
