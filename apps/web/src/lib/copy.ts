export type Lang = "zhHant" | "en";

export type Copy = {
  tagline: string;
  samplePill: string;
  langLabel: string;
  fictional: string;
  summaryNote: string;
  heatTitle: string;
  heatNote: string;
  headlinesTitle: string;
  headlinesDiffer: string;
  timeOrder: string;
  excerptLabel: string;
  sampleOriginal: string;
  coverageTitle: string;
  coverageNote: string;
  covered: string;
  didNotCover: string;
  none: string;
  noneOfType: string;
  filteredTitle: string;
  filteredNote: string;
  filteredEmpty: string;
  advertorial: string;
  sourcesTitle: string;
  sourcesNote: string;
  sampleHomepage: string;
  loading: string;
  errorTitle: string;
  errorLead: string;
  errorHealth: string;
  retry: string;
  emptyTitle: string;
  emptyBody: string;
  footer: string;
  editHint: string;
  updated: string;
};

export const copy: Record<Lang, Copy> = {
  zhHant: {
    tagline: "自託管的新聞對照起步專案",
    samplePill: "樣本資料",
    langLabel: "語言",
    fictional:
      "這是虛構的山城市例子，用來示範版面。標題、短摘和連結都是佔位，不是真實報道。",
    summaryNote: "上面這段是樣本說明，不是新聞全文。",
    heatTitle: "熱度，按來源類型分開",
    heatNote:
      "一個來源只計一次。政府機關或公共廣播的稿，不會加進報紙或獨立媒體的數字。四個數字不合成一個總分。",
    headlinesTitle: "原標題對照",
    headlinesDiffer: "各來源的標題並不一致。下面是他們自己的標題和短摘，不是改寫。",
    timeOrder: "依樣本上的發稿時間排列，從早上到下午（UTC+8）。",
    excerptLabel: "短摘",
    sampleOriginal: "樣本原頁",
    coverageTitle: "誰報了，誰沒有",
    coverageNote: "只計算目錄裡的來源。沒有接入的媒體不會出現。",
    covered: "有報",
    didNotCover: "未見報道",
    none: "沒有",
    noneOfType: "目錄裡還沒有這個類型",
    filteredTitle: "已排除，不計入熱度",
    filteredNote: "標成廣告稿的項目不放進上面的對照，也不計入熱度。",
    filteredEmpty: "這題沒有被標成廣告稿的項目。",
    advertorial: "廣告稿",
    sourcesTitle: "目錄裡的來源",
    sourcesNote: "自託管時換成你自己的來源。不要貼上全文。",
    sampleHomepage: "樣本首頁",
    loading: "正在讀取樣本目錄",
    errorTitle: "讀不到目錄",
    errorLead: "確認 API 有在跑。在儲存庫根目錄執行：",
    errorHealth: "然後打開健康檢查，應該看到 {\"ok\":true}。",
    retry: "再試一次",
    emptyTitle: "目錄裡還沒有同題",
    emptyBody: "加入來源、原標題、短摘和連結。不要貼上全文。",
    footer: "不標政治傾向。不存放全文。來源由你自己接。",
    editHint: "樣本寫在這個檔。存檔後 API 會重載，再重新整理這個頁面。",
    updated: "樣本更新時間",
  },
  en: {
    tagline: "A self-hosted news comparison starter",
    samplePill: "Sample data",
    langLabel: "Language",
    fictional:
      "This is a fictional Hilltown example, to show the layout. Headlines, excerpts, and links are placeholders, not real reporting.",
    summaryNote: "The paragraph above is a note for this sample, not the article.",
    heatTitle: "Heat, split by source type",
    heatNote:
      "Each source counts once. A government or public-broadcaster item does not increase the newspaper or independent-media numbers. The four numbers are not combined into one score.",
    headlinesTitle: "Original headlines",
    headlinesDiffer:
      "The headlines do not match. Below are each outlet's own headline and a short excerpt, not a rewrite.",
    timeOrder: "Ordered by the sample publish time, morning through afternoon (UTC+8).",
    excerptLabel: "Excerpt",
    sampleOriginal: "Sample original",
    coverageTitle: "Who covered it, and who did not",
    coverageNote: "Only sources in the catalog are counted. Outlets you have not added do not appear.",
    covered: "Covered",
    didNotCover: "No item",
    none: "None",
    noneOfType: "No source of this type is configured",
    filteredTitle: "Filtered out of the heat count",
    filteredNote:
      "Items marked as advertorials stay out of the comparison above and out of the heat counts.",
    filteredEmpty: "Nothing on this story was marked as an advertorial.",
    advertorial: "Advertorial",
    sourcesTitle: "Sources in this catalog",
    sourcesNote: "When you self-host, swap these for your own sources. Do not paste full articles.",
    sampleHomepage: "Sample homepage",
    loading: "Loading the sample catalog",
    errorTitle: "The catalog did not load",
    errorLead: "Check that the API is running. From the repository root:",
    errorHealth: "Then open the health check. You should see {\"ok\":true}.",
    retry: "Try again",
    emptyTitle: "No story in the catalog yet",
    emptyBody: "Add sources, original headlines, short excerpts, and links. Do not paste full articles.",
    footer: "No political-lean labels. No full article text. You plug in the sources.",
    editHint: "The sample lives in this file. Save it, the API reloads, then refresh this page.",
    updated: "Sample updated",
  },
};

export function textOf(lang: Lang, value: { zhHant: string; en: string }): string {
  return value[lang];
}
