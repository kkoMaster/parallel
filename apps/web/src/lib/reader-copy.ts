export type Lang = "zhHant" | "en";

export type Copy = {
  skipToContent: string;
  pageKicker: string;
  jumpLabel: string;
  tagline: string;
  introLine: string;
  samplePill: string;
  livePill: string;
  langLabel: string;
  volunteerLine: string;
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
    pageKicker: "原標題對照",
    jumpLabel: "本頁",
    tagline: "把各來源的原標題並排，並標明這個執行個體有沒有收到",
    introLine: "我們是來自大專院校的學生。並報把同一事件的原標題並排呈現，幫助讀者更仔細地觀察新聞，並回到原文核對。",
    samplePill: "樣本資料",
    livePill: "公開報道",
    langLabel: "語言",
    volunteerLine: "未付費志願、開源項目。請核對原文。",
    fictional: "樣本是虛構的山城市，連結指向 example.com，不是真實報道。",
    liveNote: "標題、連結和時間來自名單內的公開報道。請打開原文核對。",
    navLabel: "頁面",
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
    openOriginal: "開原文",
    compareAll: "看原標題對照",
    moreHeadlines: (count) => `另有 ${count} 則原標題`,
    showMoreEvents: "顯示更多事件",
    multiEventsNote: "預設只列出兩間或以上媒體已報道的事件。列表先看有多少間媒體報道，再看是否新近。同一集團算一間。政府稿和轉載不算進這兩間，也不計入這個排序。這不是熱點榜，也不標名次。",
    readingNotes: "閱讀說明",
    eventHeadline: "一則原標題",
    searchLabel: "搜尋已收到的事件",
    searchPlaceholder: "搜尋標題、譯文或短述",
    searchEmpty: "已收到的事件裡，沒有符合這次搜尋的項目。",
    searchClear: "清除搜尋",
    searchCount: (count) => `符合 ${count} 則`,
    singleEventsTitle: "只有一間來源的報道",
    singleEventsNote: "這些報道仍保留，但不放在預設事件列表。",
    singleEventsLink: (count) => `查看只有一間來源的報道（${count}）`,
    backToMultiEvents: "返回多間媒體已報道的事件",
    noEventsTitle: "還沒有事件",
    noEventsBody: "目錄裡還沒有同題。加入來源、原標題和連結。不要貼上全文。",
    noEventsBodyLive: "這個執行個體還沒有從公開供應收到可列出的報道。請稍後再試，並核對來源頁的抓取紀錄。",
    loading: "正在讀取",
    errorTitle: "讀不到資料",
    errorLead: "確認 API 有在跑。在儲存庫根目錄執行：",
    errorHealth: "然後打開健康檢查，應該看到 {\"ok\":true}。",
    retry: "再試一次",
    footer:
      "並報（Parallel）是未付費志願、開源的新聞對照項目，不是新聞機構。請核對各來源的原文。這裡列出原標題和這個執行個體的覆蓋，不存放全文。",
    footerSample: "樣本目錄檔案：",
    footerLive: "預設來源名單：",
    backToEvents: "返回事件",
    headlinesTitle: "原標題對照",
    headlinesNote:
      "每一行是該來源自己的標題，連到原文。發稿時間是原文的時間，收到時間是這個執行個體收到的時間，都顯示為香港時間。",
    coverageTitle: "覆蓋",
    coverageDetail: "按來源查看覆蓋",
    coverageNote: (total) =>
      `分母是這個執行個體已啟用的來源，共 ${total} 個。已過濾的軟文不出現，也不計入分母。「未見報道」只表示已核對而尚未收到，不表示該來源選擇沉默。「無法核對」表示這次未能檢查該來源。`,
    excludedNote: "已排除的廣告稿不計入已見，也不是未見報道。",
    columnType: "類型",
    columnSource: "來源",
    columnTitle: "原標題",
    columnPublished: "發稿時間",
    columnDiscovered: "收到時間",
    columnStatus: "狀態",
    columnCheck: "核對",
    checkReceived: "已收到",
    columnAction: "原文",
    noneOfType: "這個類型沒有已啟用的來源",
    noPublished: "已啟用的來源裡還沒有收到發稿時間",
    status: {
      seen: "已見",
      not_seen: "未見報道",
      unverified: "無法核對",
      excluded: "已排除",
    },
    summaryTitle: "經過",
    originalLinksTitle: "原文連結",
    summarySlot: "這則沒有可合併的摘要。請打開下面的原文。",
    summarySample: "目錄裡的樣本說明",
    summaryLinks: "摘要只摘錄已收到的短摘或原標題，連回各篇原文。請以原文為準。",
    briefFromExcerpt: "這段經過只根據已收到的一兩句，沒有補寫。句子可以接上或刪短，沒有另寫新的事實。",
    briefFromHeadlines: "已收到的材料只有原標題，沒有短摘。上面這段根據這些原標題，不是另寫的經過。下面並列各家原標題。",
    briefDiffer: "上面這段經過只根據已收到的句子，沒有補寫。各家說法不完全相同，下面並列各家原文，並寫明是哪一家。",
    briefInsufficient: "已收到的材料不足以寫出經過。",
    briefMore: (count) => `還有 ${count} 則，打開對照頁可看全部。`,
    highlightNote: "底線標出的字眼，是各家說法有出入的地方，不是順帶提到的細節。",
    zhSummaryLabel: "繁體摘要",
    englishTitleLabel: "英文原標題",
    zhOriginalLabel: "中文原文",
    translationLabel: "翻譯",
    translationNote: "這是機器翻譯，不是來源自己的中文標題。請以英文原文為準。",
    translationMissing: "這則英文原文暫時譯不出來。",
    noZhSummary: "沒有可靠的繁體中文摘要。",
    originalWording: "原文",
    claimsTitle: "說法對照",
    claimsSlot: "這些來源的表述沒有實質差別，所以這裡不另列。",
    claimsNote: "各來源的表述不一致。下面是他們自己的字句，並連回原文。這裡不下結論，也不另寫一個版本。",
    excerptTitle: "短摘",
    excerptNote: "短摘只是片段，不是全文。請打開原文。",
    filteredTitle: "已排除",
    filteredNote:
      "這些是已過濾的軟文。一般列表不出現，也不算未見報道。一般使用者要在事件頁打開進階選項才看得到；營運者與自行架設者可在來源設定查看。",
    filteredAdvanced: "進階選項：已過濾的軟文",
    filteredAdvancedLead: "預設不載入。打開後只顯示標題和原文連結，沒有全文。",
    filteredEmptyEvent: "這則沒有已過濾的軟文。",
    filteredEmptyCatalog: "這份目錄沒有已過濾的軟文。",
    filteredOperatorLead: "營運者與自行架設者可在這裡查看已過濾的軟文。一般讀者的事件列表不出現這些項目。",
    filteredOpenEvent: "回到該則事件的進階選項",
    advertorial: "廣告稿",
    notFoundTitle: "沒有這個事件",
    notFoundBody: "這份目錄裡找不到對應的事件。",
    sourcesTitle: "來源",
    sourcesNote: "這份清單是覆蓋表的分母。未啟用的來源不計入。公開頁不能編輯。「已收到」表示這個執行個體成功取得該來源的公開供應。「無法核對」表示這次未能檢查該來源，包括沒有公開供應，或這次抓取失敗。這不表示該來源選擇沉默。",
    settingsLink: "到來源設定",
    enabled: "啟用",
    disabled: "未啟用",
    homepage: "來源首頁",
    lastSuccess: "上次成功",
    lastFailure: "上次失敗",
    noRecord: "沒有紀錄",
    settingsTitle: "來源設定",
    settingsLead:
      "自託管時在這裡改名稱、類型和啟用狀態。這份已啟用清單就是覆蓋表的分母。公開讀者看來源一覽，不看這個編輯頁。",
    settingsAuth: "這一版沒有帳號。誰能打開這個頁，誰就能改。正式公開前請自行限制。",
    settingsFile:
      "名稱、類型和啟用狀態只覆寫這台機器上的讀者分母，重啟後仍在，不進 git，也不改 sources.yaml。來源仍是目錄裡的那一份。抓取時間在 sample 模式是草稿，在 feeds 模式來自公開 RSS 輪詢，不能在這裡改。",
    settingsBroken:
      "如果設定覆寫壞了，刪掉下面這個檔案，即可回到目錄。來源名單仍是這份目錄，不是另一份名單。",
    typeLabel: "類型",
    typeRequired: "類型必填。類型只描述發布形式，不是政治光譜。",
    nameZh: "名稱（中文）",
    nameEn: "Name (English)",
    save: "儲存",
    saving: "儲存中",
    saved: "已儲存。覆蓋表會用這份已啟用清單做分母。",
    noChange: "沒有變更",
    nameRequired: "請填寫中文和英文名稱。",
    typeInvalid: "類型必須是七種發布形式之一。",
    forbiddenField: "這個欄位不接受政治傾向或全文。",
    saveFailed: "沒有寫入。請再試一次。",
    reset: "還原為目錄預設",
    resetConfirm: "還原後，名稱、類型和啟用狀態回到目錄。要繼續嗎？",
    resetDone: "已回到目錄預設。",
    sourceId: "識別碼",
    followingTitle: "跟進中的事件",
    followingNote:
      "這裡列出仍在收到後續公開報道的事件，以及報道已告一段落的事件。較近、且有較多獨立來源後續報道的事件排在前面。這不是熱點榜，也不標名次，頁面不顯示分數。",
    followingEmpty: "目前沒有符合跟進條件的事件。跟進只收錄原標題裡反覆出現的名稱，以及其後續真實報道。",
    followingStatus: "跟進中",
    concludedStatus: "報道已告一段落",
    activityLabel: "公開報道活躍程度",
    activityNote: "排序只根據名單內獨立來源的後續公開報道，頁面不顯示分數。",
    timelineTitle: "時間順序",
    laterTitle: "後續報道",
    reportTitle: "詳細報告",
    reportWaiting: "這件事仍在跟進。報道告一段落後，才會按已收到的公開報道整理詳細報告。",
    reportInsufficient: "報告尚未能整理。已收到的公開報道不足，這裡不補寫經過。",
    reportNote: "報告只整理已收到的原標題、短摘和原文連結。各家說法不一致時並列原文，不寫成站方結論。",
    reportCourse: "經過",
    reportHeadlines: "各家原標題",
    reportGaps: "覆蓋缺口",
    reportLater: "後續發展",
    reportLinks: "原文連結",
    reportNoGap: "這份名單裡，已啟用來源都有收到這條跟進的原標題。",
    reportNoLater: "已收到的報道裡，沒有比首日更後的原標題。",
    reportSeen: "已見",
    reportMissing: "未見報道",
    reportUnverified: "無法核對",
    backToFollowing: "返回跟進",
    openFollow: "看跟進與時間順序",
    itemCount: (count) => `${count} 則公開報道`,
  },
  en: {
    skipToContent: "Skip to main content",
    pageKicker: "Original headlines",
    jumpLabel: "On this page",
    tagline: "Original headlines side by side, and whether this instance received them",
    introLine: "We are students from tertiary institutions. Parallel places the original headlines of the same event side by side, so readers can observe the news more carefully and return to the original articles.",
    samplePill: "Sample data",
    livePill: "Public reports",
    langLabel: "Language",
    volunteerLine: "Unpaid volunteer, open-source project. Check the original articles.",
    fictional: "The sample is fictional Hilltown. Links go to example.com and are not real reporting.",
    liveNote:
      "Headlines, links, source names, and times come from public reports on the listed news sites. Open the original to check. Outlets with no public supply are marked could not verify.",
    navLabel: "Pages",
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
    openOriginal: "Open original",
    compareAll: "Compare original headlines",
    moreHeadlines: (count) => `${count} more original headlines`,
    showMoreEvents: "Show more events",
    multiEventsNote:
      "The default list shows only events already reported by two or more media outlets. The list leads with events covered by more media outlets, then with more recent events. The same group counts once. Government releases and aggregators do not count toward the two outlets or this order. This is not a heat board, and the list does not show ranks.",
    readingNotes: "How to read this list",
    eventHeadline: "One original headline",
    searchLabel: "Search received events",
    searchPlaceholder: "Search headlines, translations, or short accounts",
    searchEmpty: "No received event matches this search.",
    searchClear: "Clear search",
    searchCount: (count) => `${count} matching`,
    singleEventsTitle: "Reports from only one source",
    singleEventsNote: "These reports are kept, and they are not on the default event list.",
    singleEventsLink: (count) => `See reports from only one source (${count})`,
    backToMultiEvents: "Back to events reported by more than one outlet",
    noEventsTitle: "No events yet",
    noEventsBody: "The catalog has no story yet. Add sources, original headlines, and links. Do not paste full articles.",
    noEventsBodyLive:
      "This instance has not yet received reports from the public feeds. Try again shortly, and check the fetch record on the sources page.",
    loading: "Loading",
    errorTitle: "The data did not load",
    errorLead: "Check that the API is running. From the repository root:",
    errorHealth: "Then open the health check. You should see {\"ok\":true}.",
    retry: "Try again",
    footer:
      "Parallel is an unpaid volunteer, open-source project for comparing news. It is not a newsroom. Please check each source's original article. This page lists original headlines and this instance's coverage. It does not store full text.",
    footerSample: "Sample catalog file:",
    footerLive: "Default source list:",
    backToEvents: "Back to events",
    headlinesTitle: "Original headlines",
    headlinesNote:
      "Each row is that source's own title and links to the original. Published time is the article's time. Received time is when this instance got it. Both are shown in Hong Kong time.",
    coverageTitle: "Coverage",
    coverageDetail: "Coverage by source",
    coverageNote: (total) =>
      `The denominator is this instance's enabled source list: ${total}. Filtered advertorials do not appear and are not counted. "Not received" means this instance checked and has not received it. It does not mean the outlet chose silence. "Could not verify" means this instance could not check that source.`,
    excludedNote: "An excluded advertorial is not counted as seen, and it is not “not received”.",
    columnType: "Type",
    columnSource: "Source",
    columnTitle: "Original title",
    columnPublished: "Published",
    columnDiscovered: "Received",
    columnStatus: "Status",
    columnCheck: "Check",
    checkReceived: "Received",
    columnAction: "Original",
    noneOfType: "No enabled source of this type",
    noPublished: "No publish time has been received for the enabled sources",
    status: {
      seen: "Seen",
      not_seen: "Not received",
      unverified: "Could not verify",
      excluded: "Excluded",
    },
    summaryTitle: "What happened",
    originalLinksTitle: "Original links",
    summarySlot: "There is no single summary to show. Open the originals below.",
    summarySample: "Sample note from the catalog",
    summaryLinks:
      "The summary only quotes a received excerpt or headline and links each original. The original is the article.",
    briefFromExcerpt: "This account uses only one or two received sentences. Nothing was added.",
    briefFromHeadlines: "The received material is only the headlines, with no excerpt. The account above uses those headlines. Each headline stays below.",
    briefDiffer: "The account above uses only received sentences. The outlets do not say the same thing, so each outlet's wording stays below, with the outlet named.",
    briefInsufficient: "The received material is not enough to say what happened.",
    briefMore: (count) => `${count} more on the comparison page.`,
    highlightNote: "Underlined wording marked 出入 is a difference in the account, not an incidental detail.",
    zhSummaryLabel: "Traditional Chinese summary",
    englishTitleLabel: "English original title",
    zhOriginalLabel: "Chinese original",
    translationLabel: "Translation",
    translationNote: "This is a machine translation, not the outlet's own Chinese headline. The English original is the source.",
    translationMissing: "This English original could not be translated.",
    noZhSummary: "There is no reliable Traditional Chinese summary.",
    originalWording: "Original",
    claimsTitle: "Claim comparison",
    claimsSlot: "These accounts do not materially differ, so nothing is listed here.",
    claimsNote:
      "The wording differs. Below are the outlets' own words, each linked to the original. This block does not pick a version or write another account.",
    excerptTitle: "Excerpts",
    excerptNote: "An excerpt is a fragment, not the article. Open the original.",
    filteredTitle: "Excluded",
    filteredNote:
      "These are filtered advertorials. They stay out of the general list, and they are not “not received”. General readers open Advanced on an event. Operators and self-hosters can read them in source settings.",
    filteredAdvanced: "Advanced: filtered advertorials",
    filteredAdvancedLead: "Nothing loads until this is opened. It shows titles and original links only, not the article.",
    filteredEmptyEvent: "This event has no filtered advertorial.",
    filteredEmptyCatalog: "This catalog has no filtered advertorial.",
    filteredOperatorLead:
      "Operators and self-hosters can read filtered advertorials here. They do not appear in the general event list.",
    filteredOpenEvent: "Open this event's advanced option",
    advertorial: "Advertorial",
    notFoundTitle: "No such event",
    notFoundBody: "This catalog has no event with that id.",
    sourcesTitle: "Sources",
    sourcesNote:
      "This list is the coverage-table denominator. Disabled sources are left out. The public page cannot edit it. Received means this instance successfully fetched that source's public supply. Could not verify means this instance could not check that source, including when no public supply is recorded or this fetch failed. It does not mean the outlet chose silence.",
    settingsLink: "Source settings",
    enabled: "Enabled",
    disabled: "Disabled",
    homepage: "Source homepage",
    lastSuccess: "Last success",
    lastFailure: "Last failure",
    noRecord: "No record",
    settingsTitle: "Source settings",
    settingsLead:
      "When you self-host, change the name, type, and enabled state here. The enabled list is the coverage-table denominator. Public readers see the source list, not this editor.",
    settingsAuth:
      "This version has no accounts. Anyone who can open this page can edit it. Limit that before a public launch.",
    settingsFile:
      "Name, type, and enabled state override the reader denominator on this machine. They survive a restart, are not committed, and do not edit sources.yaml. The source list is still the catalog. Fetch times come from the sample draft, or from the public RSS poller in feeds mode, and cannot be edited here.",
    settingsBroken:
      "If the override file is unreadable, delete the file below to return to the catalog. That file is not a second source list.",
    typeLabel: "Type",
    typeRequired: "Type is required. It names the publishing form, not a political spectrum.",
    nameZh: "名稱（中文）",
    nameEn: "Name (English)",
    save: "Save",
    saving: "Saving",
    saved: "Saved. The coverage table uses this enabled list as its denominator.",
    noChange: "No change",
    nameRequired: "Enter both the Chinese name and the English name.",
    typeInvalid: "Type must be one of the seven publishing forms.",
    forbiddenField: "Political-lean and full-text fields are not accepted.",
    saveFailed: "Nothing was written. Try again.",
    reset: "Reset to the catalog",
    resetConfirm: "Reset names, types, and enabled states to the catalog?",
    resetDone: "Restored the catalog defaults.",
    sourceId: "Id",
    followingTitle: "Events being followed",
    followingNote:
      "This list shows events that are still receiving later public reports, and events whose coverage has paused. More recent events with more independent follow-up appear first. This is not a heat board, the list does not show ranks, and the page does not show a score.",
    followingEmpty:
      "No event currently meets the follow rule. Following only keeps names that recur in original headlines, plus the later real reports.",
    followingStatus: "Following",
    concludedStatus: "Coverage has paused",
    activityLabel: "Public-report activity",
    activityNote:
      "Order uses later public reports from independent sources on the recorded list. The page does not show a score.",
    timelineTitle: "Timeline",
    laterTitle: "Later reports",
    reportTitle: "Detailed report",
    reportWaiting:
      "This event is still being followed. A detailed report is compiled from received public reports only after coverage pauses.",
    reportInsufficient:
      "The report cannot be compiled yet. The received public reports are not enough, and this page does not fill in the account.",
    reportNote:
      "The report only arranges received original headlines, short excerpts, and links. When accounts differ, the original wording stays side by side. The site does not write a conclusion.",
    reportCourse: "What was received, in time order",
    reportHeadlines: "Original headlines",
    reportGaps: "Coverage gaps",
    reportLater: "Later reports",
    reportLinks: "Original links",
    reportNoGap: "Every enabled source on this list has an original headline in this follow-up.",
    reportNoLater: "The received reports have no original headline later than the first day.",
    reportSeen: "Seen",
    reportMissing: "Not received",
    reportUnverified: "Could not verify",
    backToFollowing: "Back to following",
    openFollow: "See the follow-up timeline",
    itemCount: (count) => `${count} public reports`,
  },
};

export function textOf(lang: Lang, value: { zhHant: string; en: string }): string {
  return value[lang];
}

export function countPair(lang: Lang, seen: number, total: number): string {
  return `${seen}${lang === "zhHant" ? "／" : "/"}${total}`;
}
