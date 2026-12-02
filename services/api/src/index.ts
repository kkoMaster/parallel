import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { StaticCatalogAdapter } from "./adapter";
import { sampleCatalog } from "./catalog";
import { assertCatalog } from "./invariants";

assertCatalog(sampleCatalog);

const adapter = new StaticCatalogAdapter(sampleCatalog);
const app = new Hono();

app.use(
  "*",
  secureHeaders({
    crossOriginResourcePolicy: "cross-origin",
  }),
);
app.use("*", cors());

app.get("/health", (c) => c.json({ ok: true }));

app.get("/v1/catalog", async (c) => {
  const catalog = await adapter.load();
  return c.json(catalog);
});

app.notFound((c) => c.json({ error: "not_found" }, 404));

const port = readPort(process.env.API_PORT ?? "4317");

serve(
  {
    fetch: app.fetch,
    hostname: "0.0.0.0",
    port,
  },
  (info) => {
    console.log(`Parallel API  http://127.0.0.1:${info.port}`);
  },
);

function readPort(raw: string): number {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`API_PORT must be an integer from 1 to 65535, got ${raw}`);
  }
  return port;
}
