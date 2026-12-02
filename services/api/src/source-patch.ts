import { SOURCE_TYPES, type LocaleText, type SourceType } from "@parallel/shared";

const FORBIDDEN_KEYS = new Set([
  "lean",
  "spectrum",
  "politicalLean",
  "leftRight",
  "blueGreen",
  "body",
  "fullText",
  "articleBody",
  "articleText",
]);

const NAME_MAX = 80;

export type SourcePatch = {
  name?: LocaleText;
  type?: SourceType;
  enabled?: boolean;
};

export type SourcePatchResult =
  | { ok: true; patch: SourcePatch }
  | { ok: false; reasons: string[] };

export function parseSourcePatch(body: unknown): SourcePatchResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, reasons: ["invalid"] };
  }

  const record = body as Record<string, unknown>;
  const reasons: string[] = [];
  for (const key of Object.keys(record)) {
    if (FORBIDDEN_KEYS.has(key)) reasons.push("forbidden_field");
  }

  const patch: SourcePatch = {};
  if ("name" in record) {
    const name = record.name;
    if (!name || typeof name !== "object" || Array.isArray(name)) {
      reasons.push("name_required");
    } else {
      const localized = name as { zhHant?: unknown; en?: unknown };
      const zhHant = typeof localized.zhHant === "string" ? localized.zhHant.trim() : "";
      const en = typeof localized.en === "string" ? localized.en.trim() : "";
      if (!zhHant || !en) reasons.push("name_required");
      if (zhHant.length > NAME_MAX || en.length > NAME_MAX) reasons.push("name_too_long");
      if (zhHant && en && zhHant.length <= NAME_MAX && en.length <= NAME_MAX) {
        patch.name = { zhHant, en };
      }
    }
  }

  if ("type" in record) {
    if (typeof record.type !== "string" || !SOURCE_TYPES.includes(record.type as SourceType)) {
      reasons.push("type_invalid");
    } else {
      patch.type = record.type as SourceType;
    }
  }

  if ("enabled" in record) {
    if (typeof record.enabled !== "boolean") reasons.push("enabled_invalid");
    else patch.enabled = record.enabled;
  }

  if (reasons.length > 0) return { ok: false, reasons: [...new Set(reasons)] };
  if (!patch.name && !patch.type && patch.enabled === undefined) {
    return { ok: false, reasons: ["empty_patch"] };
  }
  return { ok: true, patch };
}
