import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { resolveRepoPath } from "./ingest/paths";
import { readerDraft } from "./reader-draft";
import { attachReaderTranslations } from "./attach-translations";
import { buildFollowThreads, followSummaries } from "./follow";
import { buildReaderSources, projectEventDetail, projectEventList, projectFilteredItems } from "./reader-project";
import { parseSourcePatch } from "./source-patch";
import { SourceSettingsStore } from "./source-settings-store";
import type { ServingAdapter } from "./serving";

export function createApp(adapter: ServingAdapter, options?: { settingsFile?: string }): Hono {
  const settings = new SourceSettingsStore(
    options?.settingsFile ?? resolveRepoPath("data/reader-source-settings.json"),
  );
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

  app.get("/v1/following", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const catalog = await adapter.load();
    return c.json({
      origin: catalog.origin ?? adapter.operatorView().mode,
      threads: followSummaries(viewed.following),
    });
  });

  app.get("/v1/following/:id", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const thread = viewed.following.find((item) => item.id === c.req.param("id"));
    if (!thread) return c.json({ error: "not_found" }, 404);
    return c.json(thread);
  });

  app.get("/v1/events", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const catalog = await adapter.load();
    return c.json({ origin: catalog.origin ?? adapter.operatorView().mode, events: viewed.events, sources: viewed.sources });
  });

  app.get("/v1/events/:id/filtered", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const id = c.req.param("id");
    if (!viewed.eventsDetail.some((item) => item.id === id)) return c.json({ error: "not_found" }, 404);
    return c.json({ items: viewed.filtered.filter((item) => item.event_id === id) });
  });

  app.get("/v1/events/:id", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const event = viewed.eventsDetail.find((item) => item.id === c.req.param("id"));
    if (!event) return c.json({ error: "not_found" }, 404);
    return c.json(event);
  });

  app.get("/v1/filtered", async (c) => {
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    return c.json({ items: viewed.filtered });
  });

  app.patch("/v1/sources/:id", async (c) => {
    const id = c.req.param("id");
    const catalog = await adapter.load();
    if (!catalog.sources.some((source) => source.id === id)) {
      return c.json({ error: "not_found" }, 404);
    }
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "invalid", reasons: ["invalid"] }, 400);
    }
    const parsed = parseSourcePatch(body);
    if (!parsed.ok) return c.json({ error: "invalid", reasons: parsed.reasons }, 400);
    try {
      await settings.update(id, parsed.patch);
    } catch {
      return c.json({ error: "settings_unreadable" }, 500);
    }
    const viewed = await readerView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    return c.json(viewed.sources.find((source) => source.id === id));
  });

  app.delete("/v1/source-settings", async (c) => {
    try {
      await settings.clear();
    } catch {
      return c.json({ error: "settings_unreadable" }, 500);
    }
    return c.json({ ok: true });
  });

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  return app;
}

async function readerView(adapter: ServingAdapter, settings: SourceSettingsStore) {
  try {
    const [catalog, review] = await Promise.all([adapter.load(), adapter.review()]);
    const overrides = await settings.read();
    const sources = buildReaderSources(catalog.sources, readerDraft, overrides, adapter.operatorView().feeds);
    const filtered = new Map(
      review.clusters.map((cluster) => [cluster.id, new Set(cluster.filtered.map((item) => item.sourceId))]),
    );
    const view = {
      ok: true as const,
      sources,
      events: projectEventList(catalog, review, sources, readerDraft),
      eventsDetail: catalog.clusters.map((cluster) =>
        projectEventDetail(cluster, sources, filtered.get(cluster.id) ?? new Set(), readerDraft.discovered_at[cluster.id] ?? {}),
      ),
      filtered: projectFilteredItems(review, sources),
      following: buildFollowThreads(catalog, sources),
    };
    await attachReaderTranslations(view);
    return view;
  } catch {
    return { ok: false as const };
  }
}
