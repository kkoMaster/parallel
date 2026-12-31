export type Lang = "zhHant" | "en";

export const ownerGithubUrl = "https://github.com/kkoMaster";

export type Copy = {
  skipToContent: string;
  backToTop: string;
  pageKicker: string;
  jumpLabel: string;
  tagline: string;
  introLine: string;
  samplePill: string;
  livePill: string;
  langLabel: string;
  fictional: string;
  liveNote: string;
  navLabel: string;
  navEvents: string;
  navFollowing: string;
  navSources: string;
  navAbout: string;
  navSettings: string;
  eventsTitle: string;
  seenLine: (seen: number, total: number, independent: number) => string;
  latestPublished: string;
  hongKong: string;
  openOriginal: string;
  compareAll: string;
  moreHeadlines: (count: number) => string;
  showMoreEvents: string;
  multiEventsNote: string;
  readingNotes: string;
  eventHeadline: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchEmpty: string;
  searchClear: string;
  searchCount: (count: number) => string;
  singleEventsTitle: string;
  singleEventsNote: string;
  singleEventsLink: (count: number) => string;
  backToMultiEvents: string;
  noEventsTitle: string;
  noEventsBody: string;
  noEventsBodyLive: string;
  loading: string;
  errorTitle: string;
  errorLead: string;
  errorHealth: string;
  retry: string;
  footer: string;
  footerSample: string;
  footerLive: string;
  backToEvents: string;
  headlinesTitle: string;
  headlinesNote: string;
  coverageTitle: string;
  coverageDetail: string;
  coverageNote: (total: number) => string;
  excludedNote: string;
  columnType: string;
  columnSource: string;
  columnTitle: string;
  columnPublished: string;
  columnDiscovered: string;
  columnStatus: string;
  columnCheck: string;
  checkReceived: string;
  columnAction: string;
  noneOfType: string;
  noPublished: string;
  status: {
    seen: string;
    not_seen: string;
    unverified: string;
    excluded: string;
  };
  summaryTitle: string;
  originalLinksTitle: string;
  summarySlot: string;
  summarySample: string;
  summaryLinks: string;
  briefFromExcerpt: string;
  briefFromHeadlines: string;
  briefDiffer: string;
  briefInsufficient: string;
  briefMore: (count: number) => string;
  highlightNote: string;
  zhSummaryLabel: string;
  englishTitleLabel: string;
  zhOriginalLabel: string;
  translationLabel: string;
  translationNote: string;
  translationMissing: string;
  noZhSummary: string;
  originalWording: string;
  claimsTitle: string;
  claimsSlot: string;
  claimsNote: string;
  excerptTitle: string;
  excerptNote: string;
  filteredTitle: string;
  filteredNote: string;
  filteredAdvanced: string;
  filteredAdvancedLead: string;
  filteredEmptyEvent: string;
  filteredEmptyCatalog: string;
  filteredOperatorLead: string;
  filteredOpenEvent: string;
  advertorial: string;
  notFoundTitle: string;
  notFoundBody: string;
  sourcesTitle: string;
  sourcesNote: string;
  settingsLink: string;
  enabled: string;
  disabled: string;
  homepage: string;
  lastSuccess: string;
  lastFailure: string;
  noRecord: string;
  settingsTitle: string;
  settingsLead: string;
  settingsAuth: string;
  settingsFile: string;
  settingsBroken: string;
  typeLabel: string;
  typeRequired: string;
  nameZh: string;
  nameEn: string;
  save: string;
  saving: string;
  saved: string;
  noChange: string;
  nameRequired: string;
  typeInvalid: string;
  forbiddenField: string;
  saveFailed: string;
  reset: string;
  resetConfirm: string;
  resetDone: string;
  sourceId: string;
  followingTitle: string;
  followingNote: string;
  followingEmpty: string;
  followingStatus: string;
  concludedStatus: string;
  activityLabel: string;
  activityNote: string;
  timelineTitle: string;
  laterTitle: string;
  reportTitle: string;
  reportWaiting: string;
  reportInsufficient: string;
  reportNote: string;
  reportCourse: string;
  reportHeadlines: string;
  reportGaps: string;
  reportLater: string;
  reportLinks: string;
  reportNoGap: string;
  reportNoLater: string;
  reportSeen: string;
  reportMissing: string;
  reportUnverified: string;
  backToFollowing: string;
  openFollow: string;
  itemCount: (count: number) => string;
};

export const copy: Record<Lang, Copy> = {
  zhHant: {
    skipToContent: "跳至主要內容",
    backToTop: "返回頂部",
    pageKicker: "原標題對照",
    jumpLabel: "本頁導覽",
    tagline: "並排呈現各來源原標題，清楚標示收錄與覆蓋情況",
    introLine: "我是來自香港的學生。並報把同一的新聞事件原本標題並排呈現，幫助讀者更容易，更仔細地觀察報章們想帶給讀者什麼的新聞內容。並把讀者帶回文章的主旨。",
    samplePill: "樣本資料",
    livePill: "公開報道",
    langLabel: "語言",
    fictional: "目前為虛構「山城市」示範樣本，連結指向 example.com，並非真實新聞報道。",
    liveNote: "標題、連結與發稿時間均來自名單內的公開報道，請打開原文查閱核對。",
    navLabel: "主導覽列",
    navEvents: "事件",
    navFollowing: "跟進",
    navSources: "來源",
    navAbout: "關於",
    navSettings: "來源設定",
    eventsTitle: "事件",
    seenLine: (seen, total, independent) =>
      `已見 ${seen}／${total}，媒體 ${independent} 間`,
    latestPublished: "最新發稿",
    hongKong: "香港時間",
    openOriginal: "閱讀原文",
    compareAll: "查看原標題對照",
    moreHeadlines: (count) => `另有 ${count} 則原標題`,
    showMoreEvents: "載入更多事件",
    multiEventsNote: "預設只列出兩間或以上獨立媒體報道的事件，優先呈現報道媒體較多與較新近的項目。同一媒體集團只計一次；政府稿及轉載不計入此門檻與排序。此列表並非熱點榜，亦不設排名。",
    readingNotes: "閱讀說明",
    eventHeadline: "焦點原標題",
    searchLabel: "搜尋已收錄的新聞事件",
    searchPlaceholder: "搜尋新聞標題、譯文或摘要…",
    searchEmpty: "目前未找到符合條件的新聞事件。",
    searchClear: "清除搜尋",
    searchCount: (count) => `找到 ${count} 則相符事件`,
    singleEventsTitle: "單一來源報道",
    singleEventsNote: "以下為目前僅見單一來源的報道，仍完整保留，惟不列入預設多方對照列表。",
    singleEventsLink: (count) => `查看單一來源報道（${count}）`,
    backToMultiEvents: "返回多方報道事件",
    noEventsTitle: "暫無事件",
    noEventsBody: "目錄中尚未收錄同題事件，請加入來源、原標題與連結（請勿貼上新聞全文）。",
    noEventsBodyLive: "暫時尚未從公開來源收到可列出的報道，請稍後再試，或到來源頁查看更新紀錄。",
    loading: "正在載入資料…",
    errorTitle: "暫時無法載入資料",
    errorLead: "請確認本機 API 服務正在執行，可在專案根目錄輸入：",
    errorHealth: "啟動後打開健康檢查頁面，正常應顯示 {\"ok\":true}。",
    retry: "重新載入",
    footer:
      "並報（Parallel）是一個志願開源的新聞對照項目，希望幫助讀者更仔細地觀察新聞。",
    footerSample: "樣本目錄檔案：",
    footerLive: "預設來源名單：",
    backToEvents: "返回事件列表",
    headlinesTitle: "原標題對照",
    headlinesNote:
      "每一列均保留各來源原本標題並連回原文。發稿時間為原報道刊出時間，收到時間為本站收錄時間，均以香港時間顯示。",
    coverageTitle: "媒體覆蓋",
    coverageDetail: "按來源查看覆蓋明細",
    coverageNote: (total) =>
      `分母為目前已啟用的 ${total} 個來源；已過濾的軟文不會顯示，亦不計入分母。「未見報道」僅代表已核對但暫未收到，並不代表該媒體選擇沉默；「無法核對」則代表本次未能檢查該來源。`,
    excludedNote: "已排除的廣告稿不計入「已見」，亦不等同「未見報道」。",
    columnType: "類型",
    columnSource: "來源",
    columnTitle: "原標題",
    columnPublished: "發稿時間",
    columnDiscovered: "收錄時間",
    columnStatus: "狀態",
    columnCheck: "核對",
    checkReceived: "已收到",
    columnAction: "原文",
    noneOfType: "此類型暫無已啟用的來源",
    noPublished: "已啟用的來源暫未提供發稿時間",
    status: {
      seen: "已見",
      not_seen: "未見報道",
      unverified: "無法核對",
      excluded: "已排除",
    },
    summaryTitle: "事件經過",
    originalLinksTitle: "原文連結",
    summarySlot: "此事件暫無可合併摘要，請直接瀏覽以下原文。",
    summarySample: "目錄中的樣本說明",
    summaryLinks: "摘要僅整理已收錄的短摘或原標題，並連回各篇原文；一切內容以原文為準。",
    briefFromExcerpt: "以下經過僅按已收錄的一兩句短摘整理，絕不自行補寫新事實。",
    briefFromHeadlines: "目前僅收錄到各家原標題（未含短摘），以下整理僅依據原標題，並於下方並列原文。",
    briefDiffer: "以下經過僅根據已收錄句子整理，絕不補寫。由於各家說法略有不同，下方並列各家原文並註明出處。",
    briefInsufficient: "目前收錄的資訊不足以整理經過，請直接查閱原文。",
    briefMore: (count) => `尚有 ${count} 則報道，打開對照頁查看全部。`,
    highlightNote: "底線標示的字詞代表各家表述有出入之處，並非順帶提及的細節。",
    zhSummaryLabel: "繁體摘要",
    englishTitleLabel: "英文原標題",
    zhOriginalLabel: "中文原文",
    translationLabel: "參考譯文",
    translationNote: "此為機器翻譯，並非該媒體原本的中文標題，請以英文原文為準。",
    translationMissing: "此則英文標題暫時無法翻譯。",
    noZhSummary: "暫無可靠的繁體中文摘要。",
    originalWording: "原文表述",
    claimsTitle: "說法對照",
    claimsSlot: "各來源的表述並無實質差異，因此不另行分列。",
    claimsNote: "各來源表述有所出入，以下保留各自原句並連回原文；本站不作定論，亦不代寫綜合版本。",
    excerptTitle: "短摘",
    excerptNote: "短摘僅為報道片段，並非全文，請開啟原文閱讀。",
    filteredTitle: "已排除項目",
    filteredNote:
      "以下為系統過濾的軟文或廣告稿，不會出現在一般列表中，亦不算作未見報道。讀者可在事件頁展開進階選項檢視；自託管營運者亦可於來源設定查閱。",
    filteredAdvanced: "進階選項：查看已過濾的軟文",
    filteredAdvancedLead: "預設不會載入；展開後僅顯示標題與原文連結，不載入全文。",
    filteredEmptyEvent: "此事件未有被過濾的軟文。",
    filteredEmptyCatalog: "目前目錄中未有被過濾的軟文。",
    filteredOperatorLead: "自託管營運者可在此檢視已過濾的軟文，這些項目不會出現在公開事件列表中。",
    filteredOpenEvent: "前往該事件的進階選項",
    advertorial: "廣告稿",
    notFoundTitle: "找不到此事件",
    notFoundBody: "目前目錄中找不到對應的新聞事件。",
    sourcesTitle: "來源名單",
    sourcesNote: "此清單為覆蓋表的計算分母，未啟用的來源不會計入，公開頁面僅供查閱。「已收到」表示本站已成功讀取該來源的公開供應；「無法核對」表示暫無公開供應或本次讀取失敗，並不代表該來源選擇沉默。",
    settingsLink: "前往來源設定",
    enabled: "已啟用",
    disabled: "未啟用",
    homepage: "來源主頁",
    lastSuccess: "上次成功",
    lastFailure: "上次失敗",
    noRecord: "暫無紀錄",
    settingsTitle: "來源設定",
    settingsLead:
      "自託管時可在此調整來源名稱、類型及啟用狀態；已啟用清單即為覆蓋表的計算分母。公開讀者僅見來源一覽，無法進入此編輯頁。",
    settingsAuth: "本版本未設帳號權限，能開啟此頁者皆可修改設定；公開部署前請自行加上存取限制。",
    settingsFile:
      "這裡的修改僅覆寫本機的來源分母（重啟後仍會保留，不會寫入 git 或改動 sources.yaml）。抓取時間由系統自動記錄，無法手動編輯。",
    settingsBroken:
      "若設定檔損毀無法讀取，只需刪除以下檔案即可還原為目錄預設值：",
    typeLabel: "發布類型",
    typeRequired: "類型為必填項，僅用於標示媒體發布形態，絕非政治立場分類。",
    nameZh: "名稱（中文）",
    nameEn: "Name (English)",
    save: "儲存變更",
    saving: "儲存中…",
    saved: "已儲存設定，覆蓋表將即時採用最新的已啟用清單。",
    noChange: "沒有變更",
    nameRequired: "請同時填寫中文與英文名稱。",
    typeInvalid: "類型必須為系統預設的發布形態之一。",
    forbiddenField: "此欄位不接受政治傾向或新聞全文資料。",
    saveFailed: "儲存失敗，請稍後再試。",
    reset: "還原為預設設定",
    resetConfirm: "還原後，所有來源名稱、類型與啟用狀態將回復至目錄預設值，確定繼續嗎？",
    resetDone: "已還原至目錄預設設定。",
    sourceId: "來源識別碼",
    followingTitle: "持續跟進事件",
    followingNote:
      "收錄仍在持續發酵或剛告一段落的新聞事件，按近期程度與獨立來源後續報道量排序。此非熱點排行榜，亦不設名次與分數。",
    followingEmpty: "目前暫無符合持續跟進條件的事件。系統僅收錄原標題反覆出現並有後續公開報道的事件。",
    followingStatus: "持續跟進中",
    concludedStatus: "報道已告一段落",
    activityLabel: "公開報道活躍度",
    activityNote: "排序僅依據名單內獨立來源的後續公開報道，頁面不設分數或熱度排名。",
    timelineTitle: "時間順序",
    laterTitle: "後續報道",
    reportTitle: "詳細對照報告",
    reportWaiting: "此事件仍在持續跟進中，待報道告一段落後，系統將按已收錄的公開報道整理詳細報告。",
    reportInsufficient: "目前收錄的公開報道尚不足以整理報告，本站不會自行補寫經過。",
    reportNote: "報告僅整理已收錄的原標題、短摘與原文連結；各家說法不一之處會並列呈現，不作站方定論。",
    reportCourse: "事件經過",
    reportHeadlines: "各家原標題",
    reportGaps: "覆蓋缺口",
    reportLater: "後續發展",
    reportLinks: "原文連結",
    reportNoGap: "此名單中所有已啟用的來源皆已收錄本跟進事件的原標題。",
    reportNoLater: "目前收錄的報道中，未有比首日更新的後續原標題。",
    reportSeen: "已見",
    reportMissing: "未見報道",
    reportUnverified: "無法核對",
    backToFollowing: "返回跟進列表",
    openFollow: "查看跟進與時間順序",
    itemCount: (count) => `${count} 則公開報道`,
  },
  en: {
    skipToContent: "Skip to main content",
    backToTop: "Back to top",
    pageKicker: "Original headlines",
    jumpLabel: "On this page",
    tagline: "Original headlines side by side, with transparent coverage checks",
    introLine: "I am a student from Hong Kong. Parallel places the original headlines of the same news event side by side, helping readers observe more easily and more carefully what news content the newspapers mean to give readers. It also brings readers back to the main point of the article.",
    samplePill: "Sample data",
    livePill: "Public reports",
    langLabel: "Language",
    fictional: "Showing fictional Hilltown sample data. Links point to example.com and are not real reporting.",
    liveNote:
      "Headlines, links, source names, and timestamps come directly from public reports on listed outlets. Open the original to verify.",
    navLabel: "Primary navigation",
    navEvents: "Events",
    navFollowing: "Following",
    navSources: "Sources",
    navAbout: "About",
    navSettings: "Source settings",
    eventsTitle: "Events",
    seenLine: (seen, total, independent) =>
      `Seen ${seen}/${total}, ${independent} media outlets`,
    latestPublished: "Latest published",
    hongKong: "Hong Kong time",
    openOriginal: "Read original",
    compareAll: "Compare original headlines",
    moreHeadlines: (count) => `${count} more original headlines`,
    showMoreEvents: "Load more events",
    multiEventsNote:
      "By default, only events reported by two or more independent outlets are listed, prioritizing broader coverage and recency. Outlets in the same media group count once; government releases and aggregators are excluded from this threshold and ordering. This is not a trending board and displays no rankings.",
    readingNotes: "How to read this list",
    eventHeadline: "Lead original headline",
    searchLabel: "Search received events",
    searchPlaceholder: "Search headlines, translations, or summaries…",
    searchEmpty: "No received events match your search.",
    searchClear: "Clear search",
    searchCount: (count) => `${count} matching`,
    singleEventsTitle: "Single-source reports",
    singleEventsNote: "Reports seen from only one outlet are preserved here rather than listed in the main comparison feed.",
    singleEventsLink: (count) => `View single-source reports (${count})`,
    backToMultiEvents: "Back to multi-outlet events",
    noEventsTitle: "No events yet",
    noEventsBody: "No grouped stories are in the catalog yet. Add sources, original headlines, and links without full article text.",
    noEventsBodyLive:
      "No listable reports have been received from public feeds yet. Try again shortly or check fetch logs on the Sources page.",
    loading: "Loading…",
    errorTitle: "Unable to load data",
    errorLead: "Make sure the local API server is running from the repository root:",
    errorHealth: "Then open the health endpoint; it should return {\"ok\":true}.",
    retry: "Try again",
    footer:
      "Parallel is a volunteer, open-source news comparison project that aims to help readers observe the news more carefully.",
    footerSample: "Sample catalog file:",
    footerLive: "Default source list:",
    backToEvents: "Back to events",
    headlinesTitle: "Original headlines",
    headlinesNote:
      "Each row preserves the outlet's own headline and links to the original article. Both publish and received times are shown in Hong Kong time.",
    coverageTitle: "Coverage",
    coverageDetail: "View coverage by source",
    coverageNote: (total) =>
      `The denominator consists of all ${total} enabled sources. Filtered advertorials are excluded. "Not received" means the source was checked with no report found—not that the outlet chose silence. "Could not verify" means the source could not be checked this cycle.`,
    excludedNote: "Excluded advertorials are counted neither as seen nor as “not received”.",
    columnType: "Type",
    columnSource: "Source",
    columnTitle: "Original title",
    columnPublished: "Published",
    columnDiscovered: "Received",
    columnStatus: "Status",
    columnCheck: "Check",
    checkReceived: "Received",
    columnAction: "Original",
    noneOfType: "No enabled sources of this type",
    noPublished: "No publish timestamp received yet for enabled sources",
    status: {
      seen: "Seen",
      not_seen: "Not received",
      unverified: "Could not verify",
      excluded: "Excluded",
    },
    summaryTitle: "What happened",
    originalLinksTitle: "Original links",
    summarySlot: "No combined summary is available. Open the original articles below.",
    summarySample: "Sample note from the catalog",
    summaryLinks:
      "Summaries draw strictly from received excerpts or headlines and link back to each original article.",
    briefFromExcerpt: "Compiled strictly from one or two received excerpt sentences, with no added facts.",
    briefFromHeadlines: "Only headlines were received (no excerpts). The brief above reflects those headlines, shown verbatim below.",
    briefDiffer: "Compiled strictly from received text. Where outlets differ, their exact wording is placed side by side below.",
    briefInsufficient: "Insufficient received text to summarize what happened. Please read the originals.",
    briefMore: (count) => `${count} more on the comparison page.`,
    highlightNote: "Underlined phrases mark material differences in wording across accounts, not incidental details.",
    zhSummaryLabel: "Traditional Chinese summary",
    englishTitleLabel: "English original title",
    zhOriginalLabel: "Chinese original",
    translationLabel: "Machine translation",
    translationNote: "Machine-translated for reference, not the outlet's own Chinese headline. Refer to the English original.",
    translationMissing: "This English headline could not be translated at this time.",
    noZhSummary: "No reliable Traditional Chinese summary available.",
    originalWording: "Original wording",
    claimsTitle: "Claim comparison",
    claimsSlot: "Accounts do not materially differ, so no separate comparison is listed.",
    claimsNote:
      "Outlets report differing details. Their own wording is shown below with direct links to each original—without taking a side.",
    excerptTitle: "Excerpts",
    excerptNote: "An excerpt is only a brief fragment, not the full story. Open the original.",
    filteredTitle: "Excluded",
    filteredNote:
      "Filtered advertorials stay out of the main feed and coverage denominator. Readers can inspect them under Advanced; operators can review them in Source settings.",
    filteredAdvanced: "Advanced: filtered advertorials",
    filteredAdvancedLead: "Not loaded by default. Expanding displays titles and original links only.",
    filteredEmptyEvent: "No advertorials were filtered for this event.",
    filteredEmptyCatalog: "No advertorials have been filtered in this catalog.",
    filteredOperatorLead:
      "Operators and self-hosters can review filtered advertorials here. They remain hidden from the public event list.",
    filteredOpenEvent: "Open this event's advanced section",
    advertorial: "Advertorial",
    notFoundTitle: "Event not found",
    notFoundBody: "No matching event exists in the current catalog.",
    sourcesTitle: "Sources",
    sourcesNote:
      "This list forms the coverage-table denominator; disabled sources are excluded. \"Received\" means public supply was fetched successfully. \"Could not verify\" means no public feed is recorded or the latest fetch failed—not that the outlet chose silence.",
    settingsLink: "Open source settings",
    enabled: "Enabled",
    disabled: "Disabled",
    homepage: "Homepage",
    lastSuccess: "Last success",
    lastFailure: "Last failure",
    noRecord: "No record",
    settingsTitle: "Source settings",
    settingsLead:
      "When self-hosting, adjust source names, publishing types, and enabled status here. The enabled list forms the coverage denominator.",
    settingsAuth:
      "This release includes no authentication. Anyone who can access this page can edit settings—restrict access before any public deployment.",
    settingsFile:
      "Changes override the local denominator only (persisted across restarts without touching git or sources.yaml). Fetch timestamps are managed automatically.",
    settingsBroken:
      "If the local override file becomes unreadable, delete it to restore catalog defaults:",
    typeLabel: "Publishing type",
    typeRequired: "Required. Describes publishing format only, never political leaning.",
    nameZh: "名稱（中文）",
    nameEn: "Name (English)",
    save: "Save changes",
    saving: "Saving…",
    saved: "Saved. The coverage table now uses the updated enabled list.",
    noChange: "No changes",
    nameRequired: "Please enter both the Chinese and English names.",
    typeInvalid: "Type must be one of the supported publishing formats.",
    forbiddenField: "Political-lean and full-text fields are not permitted.",
    saveFailed: "Could not save changes. Please try again.",
    reset: "Reset to defaults",
    resetConfirm: "Reset all source names, types, and enabled states back to catalog defaults?",
    resetDone: "Restored catalog defaults.",
    sourceId: "Source ID",
    followingTitle: "Events being followed",
    followingNote:
      "Tracks ongoing stories still receiving public follow-up as well as recently concluded threads, ordered by recency and independent follow-up volume—never a trending board or ranking.",
    followingEmpty:
      "No events currently meet the follow-up criteria. Only recurring subjects with subsequent public reports appear here.",
    followingStatus: "Following",
    concludedStatus: "Coverage paused",
    activityLabel: "Public-report activity",
    activityNote:
      "Ordered strictly by follow-up reports from independent listed sources; no score or rank is shown.",
    timelineTitle: "Timeline",
    laterTitle: "Later reports",
    reportTitle: "Detailed report",
    reportWaiting:
      "This story is still being followed. A compiled report will be generated once active coverage pauses.",
    reportInsufficient:
      "Not enough public reports have been received to compile a report, and this reader does not fabricate missing details.",
    reportNote:
      "Arranges received original headlines, excerpts, and links only. Differing accounts stay side by side with no editorial verdict.",
    reportCourse: "Chronology of received reports",
    reportHeadlines: "Original headlines",
    reportGaps: "Coverage gaps",
    reportLater: "Later developments",
    reportLinks: "Original links",
    reportNoGap: "Every enabled source in this list has a headline in this follow-up thread.",
    reportNoLater: "No received headlines are dated later than the opening day.",
    reportSeen: "Seen",
    reportMissing: "Not received",
    reportUnverified: "Could not verify",
    backToFollowing: "Back to following",
    openFollow: "View follow-up timeline",
    itemCount: (count) => `${count} public reports`,
  },
};

export function textOf(lang: Lang, value: { zhHant: string; en: string }): string {
  return value[lang];
}

export function countPair(lang: Lang, seen: number, total: number): string {
  return `${seen}${lang === "zhHant" ? "／" : "/"}${total}`;
}
