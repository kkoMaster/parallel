import {
  COVERAGE_STATES,
  EXCERPT_MAX_CHARS,
  SOURCE_LANGUAGES,
  SOURCE_TYPES,
  SUMMARY_MAX_CHARS,
  TITLE_MAX_CHARS,
  type Catalog,
} from "@parallel/shared";

export const FORBIDDEN_KEYS = new Set([
  "lean",
  "spectrum",
  "politicalLean",
  "leftRight",
  "blueGreen",
  "body",
  "fullText",
  "articleBody",
  "articleText",
  "verdict",
  "trueVersion",
]);

const PLACEHOLDER_SUMMARY = new Set([
  "這一版只並排原標題，不另寫摘要。",
  "This version places original headlines side by side and does not add a summary.",
]);

const sourceTypeSet = new Set<string>(SOURCE_TYPES);
const coverageStateSet = new Set<string>(COVERAGE_STATES);
const sourceLanguageSet = new Set<string>(SOURCE_LANGUAGES);

export function catalogErrors(catalog: Catalog): string[] {
  const errors: string[] = [];
  const sourceIds = new Set<string>();

  for (const source of catalog.sources) {
    if (!source.id.trim()) errors.push("a source is missing an id");
    if (sourceIds.has(source.id)) errors.push(`duplicate source id ${source.id}`);
    sourceIds.add(source.id);
    if (!sourceTypeSet.has(source.type)) {
      errors.push(`source ${source.id} has a source type outside the seven publishing forms`);
    }
    if (source.language !== undefined && !sourceLanguageSet.has(source.language)) {
      errors.push(`source ${source.id} language must be zh-Hant or en`);
    }
    requireBoth(errors, `source ${source.id} name`, source.name.zhHant, source.name.en);
    if (!isHttpUrl(source.homepage)) {
      errors.push(`source ${source.id} homepage must be an http(s) URL`);
    }
    if (source.group !== undefined && !/^[a-z0-9][a-z0-9-]{0,63}$/.test(source.group)) {
      errors.push(`source ${source.id} group must be lowercase letters, numbers, and hyphens`);
    }
  }

  const clusterIds = new Set<string>();
  for (const cluster of catalog.clusters) {
    if (!cluster.id.trim()) errors.push("a story is missing an id");
    if (clusterIds.has(cluster.id)) errors.push(`duplicate story id ${cluster.id}`);
    clusterIds.add(cluster.id);
    requireBoth(errors, `story ${cluster.id} title`, cluster.title.zhHant, cluster.title.en);
    checkClusterSummary(errors, cluster.id, cluster.summary);
    if (cluster.title.zhHant.length > TITLE_MAX_CHARS || cluster.title.en.length > TITLE_MAX_CHARS) {
      errors.push(`story ${cluster.id} title is longer than ${TITLE_MAX_CHARS} characters`);
    }
    if (Number.isNaN(Date.parse(cluster.updatedAt))) {
      errors.push(`story ${cluster.id} has an invalid updatedAt`);
    }

    const seen = new Set<string>();
    const heldBack = new Set<string>();
    for (const item of cluster.filtered) {
      if (!sourceIds.has(item.sourceId)) {
        errors.push(`story ${cluster.id} filters unknown source ${item.sourceId}`);
      }
      if (item.reason !== "advertorial") {
        errors.push(`story ${cluster.id} filter for ${item.sourceId} must use reason advertorial`);
      }
      if (heldBack.has(item.sourceId)) {
        errors.push(`story ${cluster.id} filters ${item.sourceId} more than once`);
      }
      heldBack.add(item.sourceId);
      checkPiece(errors, `filtered ${item.sourceId}`, item.headline.zhHant, item.headline.en, item.url);
      if (Number.isNaN(Date.parse(item.publishedAt))) {
        errors.push(`filtered ${item.sourceId} has an invalid publishedAt`);
      }
    }

    for (const item of cluster.items) {
      if (!sourceIds.has(item.sourceId)) {
        errors.push(`story ${cluster.id} cites unknown source ${item.sourceId}`);
      }
      if (seen.has(item.sourceId)) {
        errors.push(`story ${cluster.id} lists ${item.sourceId} more than once; merge duplicates`);
      }
      seen.add(item.sourceId);
      if (heldBack.has(item.sourceId)) {
        errors.push(`story ${cluster.id} includes filtered source ${item.sourceId} as coverage`);
      }
      checkPiece(errors, item.sourceId, item.headline.zhHant, item.headline.en, item.url);
      requireBoth(errors, `excerpt ${item.sourceId}`, item.excerpt.zhHant, item.excerpt.en);
      if (
        item.excerpt.zhHant.length > EXCERPT_MAX_CHARS ||
        item.excerpt.en.length > EXCERPT_MAX_CHARS
      ) {
        errors.push(
          `excerpt for ${item.sourceId} is longer than ${EXCERPT_MAX_CHARS} characters; keep a fragment, not the article`,
        );
      }
      if (Number.isNaN(Date.parse(item.publishedAt))) {
        errors.push(`${item.sourceId} has an invalid publishedAt`);
      }
    }

    if (cluster.coverage) {
      const itemIds = new Set(cluster.items.map((item) => item.sourceId));
      const listed = new Set<string>();
      for (const entry of cluster.coverage) {
        if (!sourceIds.has(entry.sourceId)) {
          errors.push(`story ${cluster.id} coverage lists unknown source ${entry.sourceId}`);
        }
        if (listed.has(entry.sourceId)) {
          errors.push(`story ${cluster.id} coverage lists ${entry.sourceId} more than once`);
        }
        listed.add(entry.sourceId);
        if (!coverageStateSet.has(entry.state)) {
          errors.push(`story ${cluster.id} coverage for ${entry.sourceId} has an unknown state`);
        }
        if (entry.state === "seen" && !itemIds.has(entry.sourceId)) {
          errors.push(`story ${cluster.id} marks ${entry.sourceId} seen without a headline`);
        }
        if (entry.state !== "seen" && itemIds.has(entry.sourceId)) {
          errors.push(`story ${cluster.id} has a headline for ${entry.sourceId} but does not mark it seen`);
        }
      }
      for (const source of catalog.sources) {
        if (!listed.has(source.id)) {
          errors.push(`story ${cluster.id} coverage is missing ${source.id}`);
        }
      }
    }
  }

  walkKeys(catalog, errors);
  return errors;
}

export function assertCatalog(catalog: Catalog): void {
  const errors = catalogErrors(catalog);
  if (errors.length > 0) {
    throw new Error(`Catalog check failed:\n- ${errors.join("\n- ")}`);
  }
}

function checkClusterSummary(
  errors: string[],
  storyId: string,
  summary: { zhHant: string; en: string },
): void {
  const zh = summary.zhHant.trim();
  const en = summary.en.trim();
  if (!zh && !en) return;
  requireBoth(errors, `story ${storyId} summary`, summary.zhHant, summary.en);
  if (summary.zhHant.length > SUMMARY_MAX_CHARS || summary.en.length > SUMMARY_MAX_CHARS) {
    errors.push(`story ${storyId} summary is longer than ${SUMMARY_MAX_CHARS} characters`);
  }
  if (PLACEHOLDER_SUMMARY.has(summary.zhHant) || PLACEHOLDER_SUMMARY.has(summary.en)) {
    errors.push(`story ${storyId} summary is still the placeholder sentence`);
  }
}

function requireBoth(errors: string[], label: string, zhHant: string, en: string): void {
  if (!zhHant.trim() || !en.trim()) {
    errors.push(`${label} needs both Traditional Chinese and English text`);
  }
}

function checkPiece(
  errors: string[],
  label: string,
  zhHant: string,
  en: string,
  url: string,
): void {
  requireBoth(errors, `${label} headline`, zhHant, en);
  if (!isHttpUrl(url)) errors.push(`${label} url must be an http(s) URL`);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function walkKeys(value: unknown, errors: string[], path = "catalog"): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkKeys(item, errors, `${path}[${index}]`));
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      errors.push(`forbidden field ${path}.${key}`);
    }
    walkKeys(child, errors, `${path}.${key}`);
  }
}

