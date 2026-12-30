import { readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
import { SOURCE_LANGUAGES, SOURCE_TYPES, type SourceLanguage, type SourceType } from "@parallel/shared";
import { FORBIDDEN_KEYS } from "../invariants";
import type { AdvertorialConfig, AdvertorialRule } from "./advertorial";
import { loadEditorialSources } from "./editorial";
import { resolveRepoPath } from "./paths";
import { assertHttpUrl } from "./url";

export const DEFAULT_USER_AGENT =
  "Parallel/0.1 (unpaid volunteer; metadata-only public RSS/Atom poller; +https://github.com/kkoMaster/parallel)";

export type FeedSourceConfig = {
  id: string;
  name: { zhHant: string; en: string };
  type: SourceType;
  language?: SourceLanguage;
  homepage: string;
  /** Public RSS/Atom URLs. Empty when the outlet has no public feed; it still stays in the catalog. */
  feeds: string[];
  /** Public listing pages or public JSON lists used when no RSS is recorded. */
  pages?: string[];
  group?: string;
  countSeparately: boolean;
  countInHeat?: boolean;
};

export type IngestConfig = {
  mode: "sample" | "feeds";
  /** When editorial, sources come from docs/sources.yaml rather than this file. */
  roster?: "editorial";
  sources: FeedSourceConfig[];
  poll: {
    daytimeIntervalMinutes: number;
    nightIntervalMinutes: number;
    dayStartHour: number;
    dayEndHour: number;
    timezone: string;
    userAgent: string;
    timeoutMs: number;
    backoffInitialMs: number;
    backoffMaxMs: number;
    retainDays: number;
    clusterWindowHours: number;
    tickMs: number;
  };
  advertorial: AdvertorialConfig;
};

const sourceTypes = new Set<string>(SOURCE_TYPES);
const sourceLanguages = new Set<string>(SOURCE_LANGUAGES);

export function defaultConfig(): IngestConfig {
  return {
    mode: "sample",
    sources: [],
    poll: {
      daytimeIntervalMinutes: 12,
      nightIntervalMinutes: 60,
      dayStartHour: 7,
      dayEndHour: 23,
      timezone: "Asia/Hong_Kong",
      userAgent: DEFAULT_USER_AGENT,
      timeoutMs: 15_000,
      backoffInitialMs: 60_000,
      backoffMaxMs: 3_600_000,
      retainDays: 14,
      clusterWindowHours: 36,
      tickMs: 30_000,
    },
    advertorial: {
      builtinMarkers: true,
      urls: [],
      rules: [],
    },
  };
}

export function loadSourcesFile(file = process.env.SOURCES_FILE ?? "sources.yaml"): IngestConfig {
  const path = resolveRepoPath(file);
  if (!existsSync(path)) return defaultConfig();
  return resolveIngestConfig(parseSourcesYaml(readFileSync(path, "utf8"), path));
}

export function resolveIngestConfig(config: IngestConfig): IngestConfig {
  if (config.mode !== "feeds" || config.roster !== "editorial") return config;
  return { ...config, sources: loadEditorialSources() };
}

export function parseSourcesYaml(text: string, label = "sources.yaml"): IngestConfig {
  const parsed: unknown = parse(text);
  rejectForbidden(parsed, label);
  const root = asRecord(parsed, label);
  const base = defaultConfig();
  const mode = requiredString(root.mode, `${label} mode`);
  if (mode !== "sample" && mode !== "feeds") {
    throw new Error(`${label} mode must be sample or feeds`);
  }
  const roster = readRoster(root.roster, `${label} roster`);
  const sources = root.sources === undefined ? [] : asArray(root.sources, `${label} sources`);
  const poll = root.poll === undefined ? {} : asRecord(root.poll, `${label} poll`);
  const advertorial =
    root.advertorial === undefined ? {} : asRecord(root.advertorial, `${label} advertorial`);
  const config: IngestConfig = {
    mode,
    roster,
    sources: sources.map((entry, index) => readSource(entry, `${label} sources[${index}]`)),
    poll: {
      daytimeIntervalMinutes: readInt(poll.daytimeIntervalMinutes, base.poll.daytimeIntervalMinutes, `${label} poll.daytimeIntervalMinutes`, 5, 180),
      nightIntervalMinutes: readInt(poll.nightIntervalMinutes, base.poll.nightIntervalMinutes, `${label} poll.nightIntervalMinutes`, 5, 24 * 60),
      dayStartHour: readInt(poll.dayStartHour, base.poll.dayStartHour, `${label} poll.dayStartHour`, 0, 23),
      dayEndHour: readInt(poll.dayEndHour, base.poll.dayEndHour, `${label} poll.dayEndHour`, 1, 24),
      timezone: readZone(poll.timezone, base.poll.timezone, `${label} poll.timezone`),
      userAgent: readUserAgent(poll.userAgent, base.poll.userAgent, `${label} poll.userAgent`),
      timeoutMs: readInt(poll.timeoutMs, base.poll.timeoutMs, `${label} poll.timeoutMs`, 1000, 60_000),
      backoffInitialMs: readInt(poll.backoffInitialMs, base.poll.backoffInitialMs, `${label} poll.backoffInitialMs`, 10_000, 3_600_000),
      backoffMaxMs: readInt(poll.backoffMaxMs, base.poll.backoffMaxMs, `${label} poll.backoffMaxMs`, 10_000, 86_400_000),
      retainDays: readInt(poll.retainDays, base.poll.retainDays, `${label} poll.retainDays`, 1, 30),
      clusterWindowHours: readInt(poll.clusterWindowHours, base.poll.clusterWindowHours, `${label} poll.clusterWindowHours`, 1, 168),
      tickMs: readInt(poll.tickMs, base.poll.tickMs, `${label} poll.tickMs`, 5_000, 120_000),
    },
    advertorial: readAdvertorial(advertorial, `${label} advertorial`),
  };
  if (config.poll.dayStartHour >= config.poll.dayEndHour) {
    throw new Error(`${label} poll.dayStartHour must be earlier than dayEndHour`);
  }
  if (config.poll.backoffMaxMs < config.poll.backoffInitialMs) {
    throw new Error(`${label} poll.backoffMaxMs must be at least backoffInitialMs`);
  }
  const ids = new Set<string>();
  for (const source of config.sources) {
    if (ids.has(source.id)) throw new Error(`${label} duplicate source id ${source.id}`);
    ids.add(source.id);
  }
  return config;
}

function readSource(value: unknown, label: string): FeedSourceConfig {
  const record = asRecord(value, label);
  const id = requiredString(record.id, `${label}.id`);
  if (!idOk(id)) {
    throw new Error(`${label}.id must be lowercase letters, numbers, and hyphens`);
  }
  const name = asRecord(record.name, `${label}.name`);
  const zhHant = requiredString(name.zhHant, `${label}.name.zhHant`);
  const en = requiredString(name.en, `${label}.name.en`);
  const type = requiredString(record.type, `${label}.type`);
  if (!sourceTypes.has(type)) {
    throw new Error(`${label}.type must be one of ${SOURCE_TYPES.join(", ")}`);
  }
  const language = readLanguage(record.language, `${label}.language`);
  const homepage = requiredString(record.homepage, `${label}.homepage`);
  assertHttpUrl(homepage, `${label}.homepage`);
  const group = record.group === undefined ? undefined : requiredString(record.group, `${label}.group`);
  if (group !== undefined && !idOk(group)) {
    throw new Error(`${label}.group must be lowercase letters, numbers, and hyphens`);
  }
  return {
    id,
    name: { zhHant, en },
    type: type as SourceType,
    language,
    homepage,
    feeds: readFeeds(record, label),
    pages: readPages(record, label),
    group,
    countSeparately: readBool(record.countSeparately, false, `${label}.countSeparately`),
    countInHeat: readBool(record.countInHeat, type !== "aggregator", `${label}.countInHeat`),
  };
}

function readFeeds(record: Record<string, unknown>, label: string): string[] {
  const urls: string[] = [];
  if (record.feed !== undefined) urls.push(requiredString(record.feed, `${label}.feed`));
  if (record.feeds !== undefined) {
    const list = asArray(record.feeds, `${label}.feeds`);
    list.forEach((entry, index) => {
      urls.push(requiredString(entry, `${label}.feeds[${index}]`));
    });
  }
  const unique: string[] = [];
  for (const url of urls) {
    assertHttpUrl(url, `${label} feed`);
    if (!unique.includes(url)) unique.push(url);
  }
  return unique;
}

function readPages(record: Record<string, unknown>, label: string): string[] | undefined {
  if (record.pages === undefined) return undefined;
  const list = asArray(record.pages, `${label}.pages`);
  const unique: string[] = [];
  list.forEach((entry, index) => {
    const url = requiredString(entry, `${label}.pages[${index}]`);
    assertHttpUrl(url, `${label}.pages[${index}]`);
    if (!unique.includes(url)) unique.push(url);
  });
  return unique;
}

function idOk(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);
}

function readRoster(value: unknown, label: string): "editorial" | undefined {
  if (value === undefined) return undefined;
  const roster = requiredString(value, label);
  if (roster !== "editorial") throw new Error(`${label} must be editorial`);
  return roster;
}

function readLanguage(value: unknown, label: string): SourceLanguage | undefined {
  if (value === undefined) return undefined;
  const language = requiredString(value, label);
  if (!sourceLanguages.has(language)) {
    throw new Error(`${label} must be zh-Hant or en`);
  }
  return language as SourceLanguage;
}

function readAdvertorial(record: Record<string, unknown>, label: string): AdvertorialConfig {
  const urls = record.urls === undefined ? [] : asArray(record.urls, `${label}.urls`);
  const rules = record.rules === undefined ? [] : asArray(record.rules, `${label}.rules`);
  const parsedUrls = urls.map((entry, index) => {
    const url = requiredString(entry, `${label}.urls[${index}]`);
    assertHttpUrl(url, `${label}.urls[${index}]`);
    return url;
  });
  const parsedRules: AdvertorialRule[] = rules.map((entry, index) => {
    const rule = asRecord(entry, `${label}.rules[${index}]`);
    const titleContains = optionalString(rule.titleContains, `${label}.rules[${index}].titleContains`);
    const urlContains = optionalString(rule.urlContains, `${label}.rules[${index}].urlContains`);
    if (!titleContains && !urlContains) {
      throw new Error(`${label}.rules[${index}] needs titleContains or urlContains`);
    }
    return { titleContains, urlContains };
  });
  return {
    builtinMarkers: readBool(record.builtinMarkers, true, `${label}.builtinMarkers`),
    urls: parsedUrls,
    rules: parsedRules,
  };
}

function readUserAgent(value: unknown, fallback: string, label: string): string {
  if (value === undefined) return fallback;
  const agent = requiredString(value, label);
  if (agent.length < 12 || !agent.includes("Parallel")) {
    throw new Error(`${label} must identify Parallel and be at least 12 characters`);
  }
  if (/^mozilla\b/i.test(agent)) {
    throw new Error(`${label} must not impersonate a browser`);
  }
  return agent;
}

function readZone(value: unknown, fallback: string, label: string): string {
  const zone = value === undefined ? fallback : requiredString(value, label);
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone }).format(new Date());
  } catch {
    throw new Error(`${label} must be an IANA time zone`);
  }
  return zone;
}

function readInt(value: unknown, fallback: number, label: string, min: number, max: number): number {
  if (value === undefined) return fallback;
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${label} must be an integer from ${min} to ${max}`);
  }
  return number;
}

function readBool(value: unknown, fallback: boolean, label: string): boolean {
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") throw new Error(`${label} must be true or false`);
  return value;
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} must be a non-empty string`);
  return value.trim();
}

function optionalString(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  return requiredString(value, label);
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be a map`);
  }
  return value as Record<string, unknown>;
}

function asArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be a list`);
  return value;
}

function rejectForbidden(value: unknown, path: string): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => rejectForbidden(item, `${path}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`${path}.${key} is not allowed`);
    }
    rejectForbidden(child, `${path}.${key}`);
  }
}
