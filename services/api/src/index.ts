import { serve } from "@hono/node-server";
import { StaticCatalogAdapter } from "./adapter";
import { sampleCatalog } from "./catalog";
import { loadSourcesFile } from "./ingest/config";
import { FeedCatalogAdapter } from "./ingest/feed-adapter";
import { resolveRepoPath } from "./ingest/paths";
import { assertCatalog } from "./invariants";
import { createApp } from "./server";
import type { ServingAdapter } from "./serving";

assertCatalog(sampleCatalog);

const config = loadSourcesFile();
const adapter: ServingAdapter =
  config.mode === "feeds"
    ? new FeedCatalogAdapter(config, resolveRepoPath(process.env.FEED_STORE ?? "data/feed-store.json"))
    : new StaticCatalogAdapter(sampleCatalog);

if (adapter instanceof FeedCatalogAdapter) adapter.start();

const port = readPort(process.env.API_PORT ?? "4317");

serve(
  {
    fetch: createApp(adapter).fetch,
    hostname: "0.0.0.0",
    port,
  },
  (info) => {
    console.log(`Parallel API  http://127.0.0.1:${info.port}  mode=${config.mode}`);
  },
);

function readPort(raw: string): number {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`API_PORT must be an integer from 1 to 65535, got ${raw}`);
  }
  return port;
}
