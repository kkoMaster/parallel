import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SourcePatch } from "./source-patch";

export type StoredSourceOverride = {
  name?: SourcePatch["name"];
  type?: SourcePatch["type"];
  enabled?: boolean;
};

export type SourceOverrideMap = Record<string, StoredSourceOverride>;

const defaultFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../data/source-settings.json",
);

export class SourceSettingsStore {
  private cache: SourceOverrideMap | null = null;

  constructor(private readonly filePath: string = defaultFile) {}

  async read(): Promise<SourceOverrideMap> {
    if (this.cache) return this.cache;
    this.cache = await readOverrides(this.filePath);
    return this.cache;
  }

  async update(sourceId: string, patch: SourcePatch): Promise<SourceOverrideMap> {
    const current = await this.read();
    const previous = current[sourceId] ?? {};
    current[sourceId] = {
      ...previous,
      ...patch,
    };
    this.cache = current;
    await writeOverrides(this.filePath, current);
    return current;
  }

  async clear(): Promise<void> {
    this.cache = {};
    await rm(this.filePath, { force: true });
  }
}

async function readOverrides(filePath: string): Promise<SourceOverrideMap> {
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if (isNotFound(error)) return {};
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`source settings file is not valid JSON: ${filePath}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`source settings file must be an object: ${filePath}`);
  }
  const sources = (parsed as { sources?: unknown }).sources;
  if (!sources || typeof sources !== "object" || Array.isArray(sources)) return {};
  return sources as SourceOverrideMap;
}

async function writeOverrides(filePath: string, sources: SourceOverrideMap): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.tmp`;
  await writeFile(temporary, `${JSON.stringify({ sources }, null, 2)}\n`, "utf8");
  await rename(temporary, filePath);
}

function isNotFound(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "ENOENT");
}
