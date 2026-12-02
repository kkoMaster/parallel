import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { ServingAdapter } from "./serving";

export function createApp(adapter: ServingAdapter): Hono {
  const app = new Hono();

  app.use(
    "*",
    secureHeaders({
      crossOriginResourcePolicy: "cross-origin",
    }),
  );
  app.use("*", cors());

  app.get("/health", (c) => c.json({ ok: true, mode: adapter.operatorView().mode }));

  app.get("/v1/catalog", async (c) => {
    const catalog = await adapter.load();
    return c.json(catalog);
  });

  app.get("/v1/review", async (c) => {
    const catalog = await adapter.review();
    return c.json(catalog);
  });

  app.get("/v1/sources", (c) => c.json(adapter.operatorView()));

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  return app;
}
