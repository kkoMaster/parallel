import type { Catalog } from "@parallel/shared";

export function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== "object") return false;
  const record = value as { sources?: unknown; clusters?: unknown };
  return Array.isArray(record.sources) && Array.isArray(record.clusters);
}
