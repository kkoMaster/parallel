import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root, from services/api/src/ingest/. */
export function repoRoot(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "../../../..");
}

export function resolveRepoPath(file: string): string {
  return isAbsolute(file) ? file : join(repoRoot(), file);
}
