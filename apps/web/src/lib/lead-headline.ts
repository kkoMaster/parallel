export type LeadHeadline = {
  sourceId: string;
  text: string;
  language: "zh-Hant" | "en";
  translated: boolean;
};

type HeadlineLike = {
  source_id: string;
  title: string;
  language?: "zh-Hant" | "en";
  zh_translation?: string | null;
  published_at?: string;
};

/** Prefer a received Chinese headline. Otherwise use the labeled translation of an English original. */
export function leadHeadline(headlines: readonly HeadlineLike[]): LeadHeadline | null {
  const ordered = [...headlines].sort((a, b) => Date.parse(b.published_at ?? "") - Date.parse(a.published_at ?? ""));
  const chinese = ordered.find((item) => item.language !== "en" && item.title.trim());
  if (chinese) {
    return { sourceId: chinese.source_id, text: chinese.title, language: "zh-Hant", translated: false };
  }
  const english = ordered.find((item) => item.title.trim());
  if (!english) return null;
  const translation = english.zh_translation?.trim();
  if (translation) {
    return { sourceId: english.source_id, text: translation, language: "zh-Hant", translated: true };
  }
  return { sourceId: english.source_id, text: english.title, language: english.language === "en" ? "en" : "zh-Hant", translated: false };
}
