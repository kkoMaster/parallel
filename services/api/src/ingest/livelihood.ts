/**
 * Keep Hong Kong livelihood reports from international feeds.
 *
 * Each item is judged on its own title, excerpt, URL path, and category.
 * The title is the main evidence. The excerpt can confirm or contradict.
 * Category and URL path are helpers only, and cannot admit an item by themselves.
 * A keyword hit is not enough. The item must be both Hong Kong-related and livelihood.
 * Mixed livelihood and political items are left out.
 * If the item cannot be judged as Hong Kong livelihood, it is left out.
 */

const PRESS_RELEASE = /press[- ]release|media release|新聞稿|新聞發布/i;

const POLITICAL_OR_SENSITIVE =
  /\b(election|parliament|congress|minister|president|prime minister|cabinet|sanction|military|missile|troops?|soldiers?|war|ceasefire|diplomat|embassy|geopolitic|coup|sovereignty|administered|politburo|national security|unrest|drone attack|execut(?:e|es|ed|ion)|impeach)\b|選舉|議會|國會|部長|總統|首相|內閣|制裁|軍事|導彈|軍隊|士兵|戰爭|停火|外交|政變|政治|反腐|國安|主權|領土|空襲|轟炸|特朗普|川普|習特|死刑|處決/i;

const EXPLAINER_OR_FEATURE = /^(how|why|watch:|analysis:)|如何|為何|為什麼|回顧/i;

const MARKET_OR_INVESTMENT = /\b(stocks?|shares|investors?|investments?|markets? wrap|dollar|rand|gold)\b|投資|股市|匯率/i;

const HONG_KONG =
  /\bhong[- ]?kong\b|香港|本港|港鐵|\bMTR\b|九龍|新界|港島|kowloon|new territories|lantau|大嶼山|hospital authority|醫院管理局|housing authority|房屋委員會|房屋署/i;

/** Districts and local names that clearly point to Hong Kong, even when the title does not say 香港. */
const HONG_KONG_LOCAL =
  /屯門|沙田|元朗|荃灣|葵青|葵涌|青衣|觀塘|旺角|銅鑼灣|東涌|將軍澳|天水圍|上水|粉嶺|大埔|西貢|離島|灣仔|深水埗|尖沙咀|中環|啟德|黃大仙|九龍城|油尖旺|半山|宏福苑|天文台|\btuen[- ]?mun\b|\bsha[- ]?tin\b|\byuen[- ]?long\b|\btsuen[- ]?wan\b|\bkwai[- ]?tsing\b|\bkwai[- ]?chung\b|\btsing[- ]?yi\b|\bkwun[- ]?tong\b|\bmong[- ]?kok\b|\bcauseway[- ]?bay\b|\btung[- ]?chung\b|\btseung[- ]?kwan[- ]?o\b|\btin[- ]?shui[- ]?wai\b|\bsheung[- ]?shui\b|\bfanling\b|\btai[- ]?po\b|\bsai[- ]?kung\b|\bislands district\b|\bwan[- ]?chai\b|\bsham[- ]?shui[- ]?po\b|\btsim[- ]?sha[- ]?tsui\b|\bkai[- ]?tak\b|\bwong[- ]?tai[- ]?sin\b|\bkowloon[- ]?city\b|\byau[- ]?tsim[- ]?mong\b|\bmid[- ]?levels\b|\bwang fuk court\b|\bhong kong observatory\b/i;

const OTHER_PLACE =
  /\b(south korea|korea|singapore|penang|malaysia|japan|mainland china|taiwan|thailand|vietnam|indonesia|india|australia|mongolia|bangladesh|myanmar|philippines|cambodia|pakistan|cuba|russia|ukraine|united states)\b|韓國|南韓|新加坡|檳城|檳榔嶼|馬來西亞|日本|台灣|臺灣|泰國|越南|印尼|印度|澳洲|蒙古|孟加拉|緬甸|菲律賓|巴基斯坦|古巴|俄羅斯|烏克蘭|美國/i;

const HONG_KONG_PATH = /\/(hong[-_]?kong|hongkong|hk)(\/|$)/i;

const LIVELIHOOD_TOPICS: Array<{ id: string; pattern: RegExp }> = [
  {
    id: "weather",
    pattern:
      /\b(weather|typhoon|rainstorm|flood|flooding|heatwave|snowfall|blizzard|storm surge|avalanche|temperatures?|cold snap|cold weather|cold front)\b|天氣|颱風|暴雨|水浸|酷熱|降雪|暴雪|雪崩|氣溫|寒冷|寒潮|低溫|高溫/i,
  },
  {
    id: "housing",
    pattern: /\b(housing|rent|rents|mortgage|public housing|homeless)\b|房屋|租金|公屋|按揭|劏房|住屋/i,
  },
  {
    id: "transport",
    pattern:
      /\b(fare|fares|commute|commuter|bus fare|rail fare|mtr|transport cost|fuel price|flight suspension)\b|車資|交通費|票價|通勤|巴士加價|港鐵|停飛/i,
  },
  {
    id: "health",
    pattern:
      /\b(hospital|clinic|outbreak|influenza|flu|vaccine|epidemic|patient|medicine safety)\b|醫院|診所|疫情|流感|疫苗|病人|藥物安全/i,
  },
  {
    id: "safety",
    pattern:
      /\b(fire|blaze|accident|crash(?:es|ed)?|evacuat\w*|assault\w*|stab(?:bed|bing)?|data breach|personal information|pollution spill)\b|火警|大火|火災|意外|車禍|疏散|襲擊|刺傷|資料外洩|個人資料|污染/i,
  },
  {
    id: "daily",
    pattern: /\b(cost[- ]of[- ]living|food prices?|utility bills?|electricity bills?)\b|民生|物價|電費|生活費用/i,
  },
];

const HELPER_CATEGORY = /^(weather|health|transport|housing)$/i;
const BLOCKING_CATEGORY = /^(sport|politics|business|world)$/i;

export function isLivelihoodReport(item: {
  title: string;
  excerpt?: string;
  summary?: string;
  url: string;
  category?: string;
}): boolean {
  const title = item.title.trim();
  const excerpt = `${item.excerpt ?? ""} ${item.summary ?? ""}`.trim();
  const category = item.category?.trim() ?? "";
  const path = pathOf(item.url);
  if (!title) return false;
  if (PRESS_RELEASE.test(`${title}\n${excerpt}\n${category}\n${item.url}`)) return false;
  if (EXPLAINER_OR_FEATURE.test(title)) return false;
  if (MARKET_OR_INVESTMENT.test(title)) return false;
  if (/\b(struggling|scrambles for cash|financial crisis)\b/i.test(title)) return false;
  if (POLITICAL_OR_SENSITIVE.test(title) || POLITICAL_OR_SENSITIVE.test(excerpt)) return false;
  if (POLITICAL_OR_SENSITIVE.test(category) || POLITICAL_OR_SENSITIVE.test(path)) return false;
  if (!isHongKongReport(title, excerpt, path, category)) return false;

  const titleTopics = topicsIn(title);
  if (titleTopics.size === 0) return false;

  const excerptTopics = topicsIn(excerpt);
  const categoryHelps = HELPER_CATEGORY.test(category);
  const pathHelps = /\/(weather|health|housing|transport)\b/i.test(path);

  // Category can block a weak title, but it cannot admit an item on its own.
  if (BLOCKING_CATEGORY.test(category) && excerptTopics.size === 0 && !categoryHelps && !pathHelps) {
    return titleTopics.has("safety") || titleTopics.has("weather") || titleTopics.has("health");
  }

  return titleTopics.size > 0;
}

function isHongKongReport(title: string, excerpt: string, path: string, category: string): boolean {
  const titleHongKong = namesHongKong(title);
  const titleExplicitHongKong = HONG_KONG.test(title);
  const titleOtherPlace = OTHER_PLACE.test(title);
  // A district name does not override a title that is about another place.
  if (titleOtherPlace && !titleExplicitHongKong) return false;
  if (titleHongKong) return true;

  // A wire dateline such as "HONG KONG, Dec 30" is not enough on its own.
  const excerptWithoutDateline = excerpt.replace(/^\s*hong[- ]?kong,\s*[a-z]{3,9}\.?\s*\d{1,2}\s*[-–—]\s*/i, "");
  const excerptHongKong = namesHongKong(excerptWithoutDateline);
  const excerptOtherPlace = OTHER_PLACE.test(excerptWithoutDateline);
  if (excerptOtherPlace) return false;

  const pathHongKong = HONG_KONG_PATH.test(path);
  const categoryHongKong = /hong[- ]?kong|香港/i.test(category);
  return excerptHongKong || pathHongKong || categoryHongKong;
}

function namesHongKong(text: string): boolean {
  return HONG_KONG.test(text) || HONG_KONG_LOCAL.test(text);
}

function topicsIn(text: string): Set<string> {
  const found = new Set<string>();
  if (!text.trim()) return found;
  for (const topic of LIVELIHOOD_TOPICS) {
    if (topic.pattern.test(text)) found.add(topic.id);
  }
  return found;
}

function pathOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}
