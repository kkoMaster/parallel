import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { resolveRepoPath } from "./ingest/paths";
import { readerDraft } from "./reader-draft";
import { attachReaderTranslations } from "./attach-translations";
import { buildFollowThreads, followSummaries } from "./follow";
import {
  buildReaderSources,
  mediaOutletCount,
  readerListScore,
  projectEventDetail,
  projectEventList,
  projectFilteredItems,
} from "./reader-project";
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
    const viewed = await eventView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const catalog = await adapter.load();
    const scope = c.req.query("scope") === "single" ? "single" : "multi";
    const detailById = new Map(viewed.eventsDetail.map((detail) => [detail.id, detail]));
    const counted = viewed.events.map((event) => ({
      event,
      media: mediaOutletCount(detailById.get(event.id)?.headlines ?? event.headlines, catalog.sources),
    }));
    const now = new Date();
    const events = counted
      .filter((row) => (scope === "single" ? row.media < 2 : row.media >= 2))
      .sort((a, b) => {
        const score = readerListScore(b.media, b.event.latest_published_at, now) - readerListScore(a.media, a.event.latest_published_at, now);
        if (score !== 0) return score;
        const aTime = a.event.latest_published_at ? Date.parse(a.event.latest_published_at) : 0;
        const bTime = b.event.latest_published_at ? Date.parse(b.event.latest_published_at) : 0;
        if (aTime !== bTime) return bTime - aTime;
        return a.event.id.localeCompare(b.event.id);
      })
      .map((row) => row.event);
    await attachReaderTranslations({ events, eventsDetail: [], filtered: [], following: [] });
    return c.json({
      origin: catalog.origin ?? adapter.operatorView().mode,
      scope,
      single_count: counted.filter((row) => row.media < 2).length,
      events,
      sources: viewed.sources,
    });
  });

  app.get("/v1/events/:id/filtered", async (c) => {
    const viewed = await eventView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const id = c.req.param("id");
    if (!viewed.eventsDetail.some((item) => item.id === id)) return c.json({ error: "not_found" }, 404);
    const items = viewed.filtered.filter((item) => item.event_id === id);
    await attachReaderTranslations({ events: [], eventsDetail: [], filtered: items, following: [] });
    return c.json({ items });
  });

  app.get("/v1/events/:id", async (c) => {
    const viewed = await eventView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    const event = viewed.eventsDetail.find((item) => item.id === c.req.param("id"));
    if (!event) return c.json({ error: "not_found" }, 404);
    await attachReaderTranslations({ events: [], eventsDetail: [event], filtered: [], following: [] });
    return c.json(event);
  });

  app.get("/v1/filtered", async (c) => {
    const viewed = await eventView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    await attachReaderTranslations({ events: [], eventsDetail: [], filtered: viewed.filtered, following: [] });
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
    eventCache = null;
    followCache = null;
    const viewed = await eventView(adapter, settings);
    if (!viewed.ok) return c.json({ error: "settings_unreadable" }, 500);
    return c.json(viewed.sources.find((source) => source.id === id));
  });

  app.delete("/v1/source-settings", async (c) => {
    try {
      await settings.clear();
      eventCache = null;
      followCache = null;
    } catch {
      return c.json({ error: "settings_unreadable" }, 500);
    }
    return c.json({ ok: true });
  });

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  return app;
}

type EventView = {
  ok: true;
  sources: ReturnType<typeof buildReaderSources>;
  events: ReturnType<typeof projectEventList>;
  eventsDetail: ReturnType<typeof projectEventDetail>[];
  filtered: ReturnType<typeof projectFilteredItems>;
};

type FollowView = {
  ok: true;
  following: ReturnType<typeof buildFollowThreads>;
};

let eventCache: { key: string; view: EventView } | null = null;
let followCache: { key: string; view: FollowView } | null = null;

async function eventView(adapter: ServingAdapter, settings: SourceSettingsStore) {
  try {
    const [catalog, review] = await Promise.all([adapter.load(), adapter.review()]);
    const overrides = await settings.read();
    const key = viewKey(catalog, overrides);
    if (eventCache?.key === key) return eventCache.view;
    const sources = buildReaderSources(catalog.sources, readerDraft, overrides, adapter.operatorView().feeds);
    const filtered = new Map(
      review.clusters.map((cluster) => [cluster.id, new Set(cluster.filtered.map((item) => item.sourceId))]),
    );
    const view: EventView = {
      ok: true,
      sources,
      events: projectEventList(catalog, review, sources, readerDraft),
      eventsDetail: catalog.clusters.map((cluster) =>
        projectEventDetail(cluster, sources, filtered.get(cluster.id) ?? new Set(), readerDraft.discovered_at[cluster.id] ?? {}),
      ),
      filtered: projectFilteredItems(review, sources),
    };
    eventCache = { key, view };
    return view;
  } catch {
    return { ok: false as const };
  }
}

async function readerView(adapter: ServingAdapter, settings: SourceSettingsStore) {
  try {
    const [catalog, review] = await Promise.all([adapter.load(), adapter.review()]);
    const overrides = await settings.read();
    const key = viewKey(catalog, overrides);
    if (followCache?.key === key) return followCache.view;
    const sources = buildReaderSources(catalog.sources, readerDraft, overrides, adapter.operatorView().feeds);
    const view: FollowView = {
      ok: true,
      following: buildFollowThreads(catalog, sources),
    };
    await attachReaderTranslations({ events: [], eventsDetail: [], filtered: [], following: view.following });
    followCache = { key, view };
    return view;
  } catch {
    return { ok: false as const };
  }
}

function viewKey(catalog: { clusters: Array<{ id: string; updatedAt: string; items: unknown[] }> }, overrides: unknown): string {
  const clusters = catalog.clusters.map((cluster) => `${cluster.id}:${cluster.updatedAt}:${cluster.items.length}`).join("|");
  return `${clusters}#${JSON.stringify(overrides)}`;
}
