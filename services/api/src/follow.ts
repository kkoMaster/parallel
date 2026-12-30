import { createHash } from "node:crypto";
import {
  headlineLanguage,
  originalText,
  reportActivity,
  type Catalog,
  type ReaderClaim,
  type ReaderCoverageRow,
  type ReaderFollowDetail,
  type ReaderFollowItem,
  type ReaderFollowSummary,
  type ReaderSource,
  type Source,
  type StoryCluster,
} from "@parallel/shared";
import { finishExcerpt, shortAccount } from "./brief";
import { readerClaims } from "./claims";
import { titleOverlap } from "./ingest/text";

const FOLLOW_LOOKBACK_HOURS = 14 * 24;
const QUIET_HOURS = 48;
const KEY_MIN_HEADLINES = 2;
const KEY_MAX_HEADLINES = 12;

const STOP_KEYS = new Set([
  "香港",
  "政府",
  "警方",
  "今日",
  "新聞",
  "表示",
  "市民",
  "香港特區",
  "天文台",
  "行政長官",
  "立法會",
  "衞生署",
  "律政司",
  "發展局",
  "統計處",
  "警務處",
  "統計數字",
  "確診個案",
  "調查猴痘",
  "獎勵計劃",
  "頒獎典禮",
  "頒獎禮",
  "典禮",
  "部分地區",
  "部分地",
  "分地區",
  "華爾街日報",
  "華爾街",
]);

const BOILERPLATE = [
  "統計",
  "指數",
  "調查",
  "公布",
  "發表",
  "中心",
  "部門",
  "頒獎",
  "典禮",
  "獎勵計劃",
  "只有中文",
  "中文附圖",
  "附圖",
];

type ThreadItem = ReaderFollowItem & {
  headlineText: { zhHant: string; en: string };
  excerptText: { zhHant: string; en: string };
};

/**
 * Follow threads are groups of received original headlines that share a
 * distinctive name. The name must appear in the headline itself.
 * Excerpt text may add an alias only when that same item already carries
 * one of the thread names. This does not invent a display title.
 */
export function buildFollowThreads(
  catalog: Catalog,
  sources: readonly ReaderSource[],
  now = new Date(),
): ReaderFollowDetail[] {
  const enabled = sources.filter((source) => source.enabled);
  const sourceById = new Map(enabled.map((source) => [source.id, source]));
  const catalogSources = catalog.sources;
  const items = collectItems(catalog.clusters, sourceById, now);
  const aliases = aliasGroups(items);
  const aliasCache = new Map<string, string[]>();
  const threads: ReaderFollowDetail[] = [];

  for (const keys of aliases) {
    const matched = items.filter((item) =>
      keys.some((key) => {
        if (containsKey(item.title, key)) return true;
        let names = aliasCache.get(key);
        if (!names) {
          names = aliasesOf(items, key);
          aliasCache.set(key, names);
        }
        return names.some((alias) => containsKey(item.title, alias));
      }),
    );
    if (matched.length > 20 || isColumnLabel(keys, matched) || isBoilerplateKey(keys) || !qualifies(matched)) continue;
    for (const group of splitAppearances(keys, matched)) {
      if (!qualifies(group)) continue;
      const thread = projectThread(group, keys, enabled, catalogSources, catalog, now);
      if (independentCount(group, catalogSources) < 2) continue;
      if (group.length < 3 && independentCount(group, catalogSources) < 3) continue;
      if (!group.some((item) => item.source_type !== "government")) continue;
      threads.push(thread);
    }
  }

  const unique = dedupeThreads(mergeSharedReports(threads, enabled, catalogSources, catalog, now)).flatMap((thread) =>
    splitThreadTopics(thread, enabled, catalogSources, catalog, now),
  );
  return unique.sort((a, b) => {
    if (a.activity !== b.activity) return b.activity - a.activity;
    const aTime = a.latest_published_at ? Date.parse(a.latest_published_at) : 0;
    const bTime = b.latest_published_at ? Date.parse(b.latest_published_at) : 0;
    if (aTime !== bTime) return bTime - aTime;
    return a.id.localeCompare(b.id);
  });
}

export function followSummaries(threads: readonly ReaderFollowDetail[]): ReaderFollowSummary[] {
  return threads.map((thread) => ({
    id: thread.id,
    status: thread.status,
    latest_published_at: thread.latest_published_at,
    latest_title: thread.latest_title,
    latest_language: thread.latest_language,
    latest_zh_translation: thread.latest_zh_translation,
    latest_account: thread.latest_account,
    latest_account_language: thread.latest_account_language,
    latest_account_zh_translation: thread.latest_account_zh_translation,
    item_count: thread.item_count,
    source_count: thread.source_count,
    activity: thread.activity,
    event_ids: thread.event_ids,
  }));
}

function followAccount(timeline: readonly { excerpt: string; language?: string }[]): {
  latest_account: string;
  latest_account_language?: "zh-Hant" | "en";
  latest_account_zh_translation: string | null;
} {
  for (const item of [...timeline].reverse()) {
    if (/沒有短摘|did not include an excerpt/i.test(item.excerpt)) continue;
    const finished = finishExcerpt(item.excerpt);
    const account = finished ? shortAccount(finished) : "";
    if (!account || account.startsWith("（這個 feed")) continue;
    if (account.startsWith("「") && !account.includes("」")) continue;
    return {
      latest_account: account,
      latest_account_language: item.language === "en" ? "en" : "zh-Hant",
      latest_account_zh_translation: null,
    };
  }
  return { latest_account: "", latest_account_zh_translation: null };
}

function collectItems(
  clusters: readonly StoryCluster[],
  sources: ReadonlyMap<string, ReaderSource>,
  now: Date,
): ThreadItem[] {
  const cutoff = now.getTime() - FOLLOW_LOOKBACK_HOURS * 3_600_000;
  const items: ThreadItem[] = [];
  for (const cluster of clusters) {
    for (const item of cluster.items) {
      const source = sources.get(item.sourceId);
      if (!source) continue;
      const published = Date.parse(item.publishedAt);
      if (Number.isNaN(published) || published < cutoff) continue;
      const title = originalText(source.language, item.headline);
      if (isDigestHeadline(title)) continue;
      const excerpt = originalText(source.language, item.excerpt);
      items.push({
        event_id: cluster.id,
        source_id: source.id,
        source_type: source.type,
        name: source.name,
        title,
        language: headlineLanguage(source.language, title),
        excerpt,
        zh_translation: null,
        excerpt_zh_translation: null,
        url: item.url,
        published_at: item.publishedAt,
        headlineText: item.headline,
        excerptText: item.excerpt,
      });
    }
  }
  return items;
}

function aliasGroups(items: readonly ThreadItem[]): string[][] {
  const headlineCount = new Map<string, number>();
  for (const item of items) {
    for (const key of keysIn(item.title)) {
      headlineCount.set(key, (headlineCount.get(key) ?? 0) + 1);
    }
  }
  const usable = [...headlineCount.entries()]
    .filter(([key, count]) => {
      if (count < KEY_MIN_HEADLINES || count > KEY_MAX_HEADLINES || STOP_KEYS.has(key)) return false;
      const cjk = /^[\u3400-\u9fff]+$/.test(key);
      if (cjk && key.length < 4 && count < 4) return false;
      if (key === "Hong Kong" || key === "Kai Tak") return false;
      return true;
    })
    .map(([key]) => key)
    .sort((a, b) => b.length - a.length || a.localeCompare(b));

  const kept: string[] = [];
  const sets: Array<Set<string>> = [];
  for (const key of usable) {
    const urls = new Set(items.filter((item) => containsKey(item.title, key)).map((item) => item.url));
    const covered = sets.some((existing) => [...urls].every((url) => existing.has(url)));
    if (covered) continue;
    kept.push(key);
    sets.push(urls);
  }
  return kept.map((key) => [key]);
}

function independentCount(items: readonly ThreadItem[], sources: readonly Source[]): number {
  const byId = new Map(sources.map((source) => [source.id, source]));
  const keys = new Set<string>();
  for (const item of items) {
    const source = byId.get(item.source_id);
    if (!source) continue;
    keys.add(source.group && !source.countSeparately ? `group:${source.group}` : `source:${source.id}`);
  }
  return keys.size;
}

function mergeSharedReports(
  threads: ReaderFollowDetail[],
  sources: readonly ReaderSource[],
  catalogSources: readonly Source[],
  catalog: Catalog,
  now: Date,
): ReaderFollowDetail[] {
  const groups: ReaderFollowDetail[][] = [];
  for (const thread of threads) {
    const urls = new Set(thread.timeline.map((item) => item.url));
    const hit = groups.find((group) =>
      group.some(
        (other) =>
          other.timeline.filter((item) => urls.has(item.url)).length >= 2 || sameDutyVisit(other, thread),
      ),
    );
    if (hit) hit.push(thread);
    else groups.push([thread]);
  }
  return groups.map((group) => {
    if (group.length === 1) return group[0]!;
    const byUrl = new Map<string, ReaderFollowDetail["timeline"][number]>();
    for (const thread of group) {
      for (const item of thread.timeline) byUrl.set(item.url, item);
    }
    const items = [...byUrl.values()].map((item) => ({
      ...item,
      headlineText: { zhHant: item.title, en: item.title },
      excerptText: { zhHant: item.excerpt, en: item.excerpt },
    }));
    return projectThread(items, [group[0]!.id], sources, catalogSources, catalog, now);
  });
}

function sameDutyVisit(left: ReaderFollowDetail, right: ReaderFollowDetail): boolean {
  const visit = (thread: ReaderFollowDetail) =>
    thread.timeline.some((item) => item.title.includes("李家超") && item.title.includes("述職"));
  return visit(left) && visit(right);
}

function splitThreadTopics(
  thread: ReaderFollowDetail,
  sources: readonly ReaderSource[],
  catalogSources: readonly Source[],
  catalog: Catalog,
  now: Date,
): ReaderFollowDetail[] {
  if (thread.timeline.filter((item) => item.title.includes("案")).length >= 2) return [thread];
  const items: ThreadItem[] = thread.timeline.map((item) => ({
    ...item,
    headlineText: { zhHant: item.title, en: item.title },
    excerptText: { zhHant: item.excerpt, en: item.excerpt },
  }));
  const kept = items.filter((item) => !foreignLead(item.title, items));
  const groups: ThreadItem[][] = [];
  for (const item of kept) {
    const hit = groups.find((group) => group.some((other) => sameFollowTopic(other.title, item.title)));
    if (hit) hit.push(item);
    else groups.push([item]);
  }
  if (groups.length === 1 && kept.length === items.length) return [thread];
  return groups.flatMap((group) => {
    if (!qualifies(group)) return [];
    if (independentCount(group, catalogSources) < 2) return [];
    if (group.length < 3 && independentCount(group, catalogSources) < 3) return [];
    if (!group.some((item) => item.source_type !== "government")) return [];
    return [projectThread(group, [thread.id, group[0]!.url], sources, catalogSources, catalog, now)];
  });
}

function sameFollowTopic(left: string, right: string): boolean {
  return sameWaterfrontTopic(left, right) && samePrivacyTopic(left, right);
}

function sameWaterfrontTopic(left: string, right: string): boolean {
  if (!left.includes("陳茂波") || !right.includes("陳茂波")) return true;
  const food = (title: string) => title.includes("輕食攤檔");
  const path = (title: string) => title.includes("行人通道");
  if (food(left) !== food(right) || path(left) !== path(right)) return false;
  return true;
}

/** A data-leak report and a targeted-scam complaint count are not the same follow-up. */
function samePrivacyTopic(left: string, right: string): boolean {
  const leakOnly = (title: string) => /外洩/.test(title) && !title.includes("精準詐騙");
  const scam = (title: string) => title.includes("精準詐騙");
  if (leakOnly(left) && scam(right)) return false;
  if (leakOnly(right) && scam(left)) return false;
  const namedLeak = (title: string) => /勞力士|rolex/i.test(title);
  if (namedLeak(left) !== namedLeak(right) && /外洩|私隱/.test(left) && /外洩|私隱/.test(right)) return false;
  const namedCase = (title: string) => /鄭曦琳|藥倍安心/.test(title);
  if (namedCase(left) !== namedCase(right)) return false;
  const schoolPlatform = (title: string) => /eClass/i.test(title);
  const regulator = (title: string) => title.includes("證監會");
  if ((schoolPlatform(left) && regulator(right)) || (schoolPlatform(right) && regulator(left))) return false;
  const ages = (title: string) => [...title.matchAll(/(\d+)歲/g)].map((match) => match[1]);
  const leftAges = ages(left);
  const rightAges = ages(right);
  if (leftAges.length > 0 && rightAges.length > 0 && !leftAges.some((age) => rightAges.includes(age))) return false;
  return true;
}

function leadName(title: string): string | null {
  const match = title.match(/^([\u3400-\u9fff]{2,3})(?:：|｜|述職)/);
  return match?.[1] ?? null;
}

function foreignLead(title: string, items: readonly ThreadItem[]): boolean {
  const lead = title.match(/^([\u3400-\u9fff]{2,3})/)?.[1];
  if (!lead) return false;
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const name of ["李家超", "岑浩輝", "陳茂波", "陳國基"]) {
      if (item.title.includes(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  const majority = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (!majority || majority[1] < 2 || lead === majority[0]) return false;
  if (title.includes(majority[0])) return false;
  return lead !== majority[0];
}

function loneTopic(item: ThreadItem, items: readonly ThreadItem[]): boolean {
  const lead = leadName(item.title) ?? items.map((entry) => leadName(entry.title)).find(Boolean) ?? "";
  if (!lead) return false;
  const others = items.filter((entry) => entry !== item);
  if (others.length < 2) return false;
  const strip = (title: string) => title.replaceAll(lead, "").replaceAll("海濱", "");
  return !others.some((other) => sameAppearance("", strip(item.title), strip(other.title)) || sharedTopicWord(strip(item.title), strip(other.title)));
}

function sharedTopicWord(left: string, right: string): boolean {
  return ["輕食攤檔", "行人通道", "無人機", "述職"].some((word) => left.includes(word) && right.includes(word));
}

function dedupeThreads(threads: ReaderFollowDetail[]): ReaderFollowDetail[] {
  const kept: ReaderFollowDetail[] = [];
  const ordered = [...threads].sort((a, b) => b.item_count - a.item_count || a.id.localeCompare(b.id));
  for (const thread of ordered) {
    const urls = new Set(thread.timeline.map((item) => item.url));
    const subset = kept.some((other) => [...urls].every((url) => other.timeline.some((item) => item.url === url)));
    if (subset) continue;
    kept.push(thread);
  }
  return kept;
}

function qualifies(items: readonly ThreadItem[]): boolean {
  if (items.length < 2) return false;
  const stamps = items.map((item) => Date.parse(item.published_at)).filter((value) => !Number.isNaN(value));
  if (stamps.length < 2) return false;
  const spanHours = (Math.max(...stamps) - Math.min(...stamps)) / 3_600_000;
  if (spanHours < 6) return false;
  const sources = new Set(items.map((item) => item.source_id));
  const days = new Set(items.map((item) => item.published_at.slice(0, 10)));
  return sources.size >= 2 || days.size >= 2;
}

function projectThread(
  items: ThreadItem[],
  keys: string[],
  sources: readonly ReaderSource[],
  catalogSources: readonly Source[],
  catalog: Catalog,
  now: Date,
): ReaderFollowDetail {
  const timeline = [...items].sort(
    (a, b) => Date.parse(a.published_at) - Date.parse(b.published_at) || a.url.localeCompare(b.url),
  );
  const latest = timeline[timeline.length - 1]!;
  const latestAt = Date.parse(latest.published_at);
  const quiet = Number.isNaN(latestAt) ? true : now.getTime() - latestAt >= QUIET_HOURS * 3_600_000;
  const status = quiet ? "concluded" : "following";
  const seen = new Set(timeline.map((item) => item.source_id));
  const verified = verifiedIds(catalog, sources);
  const coverage: ReaderCoverageRow[] = sources.map((source) => {
    const item = [...timeline].reverse().find((entry) => entry.source_id === source.id);
    return {
      source_id: source.id,
      source_type: source.type,
      name: source.name,
      status: item ? "seen" : verified.has(source.id) ? "not_seen" : "unverified",
      published_at: item?.published_at ?? null,
      discovered_at: null,
    };
  });
  const claims = threadClaims(timeline);
  const firstDay = latestDay(timeline[0]!.published_at);
  const later = timeline.filter((item) => latestDay(item.published_at) !== firstDay);
  const reportReady = status === "concluded" && timeline.filter((item) => item.url.startsWith("http")).length >= 2;
  const publicItems = timeline.map(({ headlineText: _h, excerptText: _e, ...item }) => item);

  return {
    id: threadId(keys),
    status,
    latest_published_at: latest.published_at,
    latest_title: latest.title,
    latest_language: latest.language,
    latest_zh_translation: null,
    ...followAccount(timeline),
    item_count: timeline.length,
    source_count: seen.size,
    activity: reportActivity(
      timeline.map((item) => ({
        sourceId: item.source_id,
        publishedAt: item.published_at,
        reprint: isReprint(item, timeline, catalogSources),
      })),
      catalogSources,
      now,
    ),
    event_ids: [...new Set(timeline.map((item) => item.event_id))],
    timeline: publicItems,
    coverage,
    claims,
    report: {
      status: status === "following" ? "waiting" : reportReady ? "ready" : "insufficient",
      timeline: reportReady ? publicItems : [],
      later: reportReady ? later.map(({ headlineText: _h, excerptText: _e, ...item }) => item) : [],
      claims: reportReady ? claims : [],
    },
  };
}

function threadClaims(items: readonly ThreadItem[]): ReaderClaim[] {
  return readerClaims(
    items.map((item) => ({
      sourceId: item.source_id,
      headline: item.headlineText,
      excerpt: item.excerptText,
    })),
  );
}

function isReprint(item: ThreadItem, timeline: readonly ThreadItem[], sources: readonly Source[]): boolean {
  const source = sources.find((entry) => entry.id === item.source_id);
  if (!source || source.type === "government") return false;
  return timeline.some((other) => {
    const otherSource = sources.find((entry) => entry.id === other.source_id);
    if (!otherSource || otherSource.type !== "government") return false;
    return titleOverlap(item.title, other.title) > 0;
  });
}

function verifiedIds(catalog: Catalog, sources: readonly ReaderSource[]): Set<string> {
  const verified = new Set<string>();
  for (const source of sources) {
    const checked = catalog.clusters.some((cluster) =>
      cluster.coverage?.some((row) => row.sourceId === source.id && row.state !== "unverified"),
    );
    if (checked || source.last_fetch_success_at) verified.add(source.id);
  }
  return verified;
}

function keysIn(text: string): string[] {
  const keys = new Set<string>();
  const cjk = Array.from(text.normalize("NFKC")).filter((char) => /[\u3400-\u9fff]/.test(char));
  const max = Math.min(8, cjk.length);
  for (let length = 3; length <= max; length += 1) {
    for (let index = 0; index <= cjk.length - length; index += 1) {
      keys.add(cjk.slice(index, index + length).join(""));
    }
  }
  for (const match of text.matchAll(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g)) {
    if (match[1]) keys.add(match[1]);
  }
  return [...keys];
}

function containsKey(text: string, key: string): boolean {
  return text.toLocaleLowerCase().includes(key.toLocaleLowerCase());
}

const GENERIC_RUNS = ["充分肯定", "特區政府", "行政長官", "香港特區", "今日舉行", "表示充分"];

function splitAppearances(keys: readonly string[], items: ThreadItem[]): ThreadItem[][] {
  const person =
    keys.length === 1 &&
    (/^[\u3400-\u9fff]{2,4}$/.test(keys[0] ?? "") || /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+$/.test(keys[0] ?? ""));
  if (!person || items.length < 3) return [items];
  const name = keys[0] ?? "";
  if (items.filter((item) => item.title.includes(`${name}案`)).length >= 2) return [items];
  const eventTokens = frequentEventTokens(name, items);
  const groups: ThreadItem[][] = [];
  for (const item of items) {
    const hit = groups.find((group) =>
      group.some(
        (other) =>
          sameAppearance(name, other.title, item.title) ||
          (eventTokens.some((token) => other.title.includes(token) && item.title.includes(token)) &&
            sharesOtherName(name, other.title, item.title)),
      ),
    );
    if (hit) hit.push(item);
    else groups.push([item]);
  }
  return groups;
}

function sharesOtherName(name: string, left: string, right: string): boolean {
  const chars = Array.from(left.replaceAll(name, "")).filter((char) => /[\u3400-\u9fff]/.test(char));
  for (let index = 0; index < chars.length - 2; index += 1) {
    const token = chars.slice(index, index + 3).join("");
    if (STOP_KEYS.has(token) || GENERIC_RUNS.some((part) => part.includes(token))) continue;
    if (right.includes(token)) return true;
  }
  return false;
}

function frequentEventTokens(name: string, items: readonly ThreadItem[]): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const chars = Array.from(item.title.replaceAll(name, "")).filter((char) => /[\u3400-\u9fff]/.test(char));
    const seen = new Set<string>();
    for (let index = 0; index < chars.length - 1; index += 1) {
      const token = chars.slice(index, index + 2).join("");
      if (STOP_KEYS.has(token) || token === "政府" || token === "出席" || token === "表示") continue;
      seen.add(token);
    }
    for (const token of seen) counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, count]) => count >= 3).map(([token]) => token);
}

function sameAppearance(name: string, left: string, right: string): boolean {
  const a = left.replaceAll(name, "");
  const b = right.replaceAll(name, "");
  const leftCjk = Array.from(a).filter((char) => /[\u3400-\u9fff]/.test(char));
  const rightCjk = new Set<string>();
  const chars = Array.from(b).filter((char) => /[\u3400-\u9fff]/.test(char));
  for (let index = 0; index < chars.length - 3; index += 1) {
    rightCjk.add(chars.slice(index, index + 4).join(""));
  }
  for (let index = 0; index < leftCjk.length - 3; index += 1) {
    const run = leftCjk.slice(index, index + 4).join("");
    if (rightCjk.has(run) && !GENERIC_RUNS.includes(run)) return true;
  }
  const leftWords = new Set((a.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((word) => word !== "about"));
  const rightWords = (b.toLowerCase().match(/[a-z]{5,}/g) ?? []);
  return rightWords.filter((word) => leftWords.has(word)).length >= 2;
}

function isBoilerplateKey(keys: readonly string[]): boolean {
  return keys.some((key) => BOILERPLATE.some((part) => key.includes(part) || (key.length >= 3 && part.includes(key))));
}

/** Aliases only when one received text writes both names together. */
function aliasesOf(items: readonly ThreadItem[], key: string): string[] {
  const aliases = new Set<string>();
  for (const item of items) {
    const blob = `${item.title}\n${item.excerpt}`;
    if (!containsKey(blob, key)) continue;
    for (const match of blob.matchAll(/([\u3400-\u9fff]{2,8})[（(]([A-Za-z][A-Za-z .'-]{2,60})[）)]/g)) {
      const left = match[1] ?? "";
      const right = (match[2] ?? "").trim();
      if (left.includes(key) || key.includes(left)) aliases.add(right);
    }
  }
  return [...aliases];
}

function isColumnLabel(keys: readonly string[], items: readonly { title: string }[]): boolean {
  return keys.some((key) => {
    const labelled = items.filter((item) => item.title.includes("｜") && item.title.split("｜")[0] === key);
    return labelled.length >= Math.ceil(items.length / 2);
  });
}

function isDigestHeadline(title: string): boolean {
  return title.includes("今日重點新聞") || (title.match(/．/g) ?? []).length >= 2;
}

function latestDay(iso: string): string {
  return iso.slice(0, 10);
}

function threadId(keys: readonly string[]): string {
  const hash = createHash("sha256").update([...keys].sort().join("|")).digest("hex").slice(0, 12);
  return `follow-${hash}`;
}
