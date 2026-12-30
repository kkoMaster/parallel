import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { resolveRepoPath } from "./ingest/paths";

const cacheFile = resolveRepoPath("data/translation-cache.json");
const script = resolveRepoPath("services/api/scripts/translate_en_zh.py");

type Cache = Record<string, string | null>;

let memory: Cache | null = null;
let queue: Promise<void> = Promise.resolve();

/** Local Argos translation, converted to Traditional Chinese. Null when the text cannot be translated. */
export async function translateMany(texts: readonly string[]): Promise<Map<string, string | null>> {
  const unique = [...new Set(texts.map((text) => text.trim()).filter(Boolean))];
  const cache = await loadCache();
  const missing = unique.filter((text) => !(text in cache));
  if (missing.length > 0 && process.env.PARALLEL_TRANSLATE !== "off") {
    await enqueue(async () => {
      const stillMissing = missing.filter((text) => !(text in cache));
      if (stillMissing.length === 0) return;
      const translated = await runTranslator(stillMissing);
      stillMissing.forEach((text, index) => {
        cache[text] = translated[index] ?? null;
      });
      await saveCache(cache);
    });
  }
  const result = new Map<string, string | null>();
  for (const text of unique) result.set(text, cache[text] ?? null);
  return result;
}

export function englishLanguage(language: string | undefined, text: string): boolean {
  if (language === "en") return true;
  if (language === "zh-Hant") return false;
  return /[A-Za-z]/.test(text) && !/\p{Script=Han}/u.test(text);
}

export function translationOf(map: Map<string, string | null>, text: string, language?: string): string | null {
  if (language !== "en") return null;
  const key = text.trim();
  if (!key) return null;
  return map.get(key) ?? null;
}

function enqueue(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function loadCache(): Promise<Cache> {
  if (memory) return memory;
  try {
    const raw = await readFile(cacheFile, "utf8");
    const parsed = JSON.parse(raw) as Cache;
    memory = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    memory = {};
  }
  return memory;
}

async function saveCache(cache: Cache): Promise<void> {
  memory = cache;
  await mkdir(dirname(cacheFile), { recursive: true });
  await writeFile(cacheFile, JSON.stringify(cache), "utf8");
}

function runTranslator(texts: string[]): Promise<Array<string | null>> {
  return new Promise((resolve) => {
    const child = spawn("python3", [script], {
      env: { ...process.env, ARGOS_CHUNK_TYPE: "MINISBD" },
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.on("error", () => resolve(texts.map(() => null)));
    child.on("close", (code) => {
      if (code !== 0) {
        resolve(texts.map(() => null));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as unknown;
        if (!Array.isArray(parsed) || parsed.length !== texts.length) {
          resolve(texts.map(() => null));
          return;
        }
        resolve(parsed.map((item) => (typeof item === "string" && item.trim() ? item : null)));
      } catch {
        resolve(texts.map(() => null));
      }
    });
    child.stdin.end(JSON.stringify(texts));
  });
}
