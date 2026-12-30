/**
 * Keep livelihood reports from international feeds.
 *
 * Each item is judged on its own title, excerpt, URL path, and category.
 * The title is the main evidence. The excerpt can confirm or contradict.
 * Category and URL path are helpers only, and cannot admit an item by themselves.
 * A keyword hit is not enough. Mixed livelihood and political items are left out.
 * If the item cannot be judged as livelihood, it is left out.
 */

const PRESS_RELEASE = /press[- ]release|media release|新聞稿|新聞發布/i;

const POLITICAL_OR_SENSITIVE =
  /\b(election|parliament|congress|minister|president|prime minister|cabinet|sanction|military|missile|troops?|soldiers?|war|ceasefire|diplomat|embassy|geopolitic|coup|sovereignty|administered|politburo|national security|unrest|drone attack|execut(?:e|es|ed|ion)|impeach)\b|選舉|議會|國會|部長|總統|首相|內閣|制裁|軍事|導彈|軍隊|士兵|戰爭|停火|外交|政變|政治|反腐|國安|主權|領土|空襲|轟炸|特朗普|川普|習特|死刑|處決/i;

const EXPLAINER_OR_FEATURE = /^(how|why|watch:|analysis:)|如何|為何|為什麼|回顧/i;

const MARKET_OR_INVESTMENT = /\b(stocks?|shares|investors?|investments?|markets? wrap|dollar|rand|gold)\b|投資|股市|匯率/i;

const LIVELIHOOD_TOPICS: Array<{ id: string; pattern: RegExp }> = [
  {
    id: "weather",
    pattern:
      /\b(weather|typhoon|rainstorm|flood|flooding|heatwave|snowfall|blizzard|storm surge|avalanche)\b|天氣|颱風|暴雨|水浸|酷熱|降雪|暴雪|雪崩/i,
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
      /\b(fire|blaze|accident|crash(?:es|ed)?|evacuat\w*|assault\w*|stab(?:bed|bing)?|data breach|personal information|pollution spill)\b|火警|意外|車禍|疏散|襲擊|刺傷|資料外洩|個人資料|污染/i,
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
