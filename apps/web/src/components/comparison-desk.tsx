"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Catalog } from "@parallel/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StoryClusterView } from "@/components/story-cluster-view";
import { copy, type Lang } from "@/lib/copy";
import { isCatalog } from "@/lib/is-catalog";

const catalogFile = "services/api/src/catalog.ts";
const langKey = "parallel-lang";
const langListeners = new Set<() => void>();

function subscribeLang(listener: () => void) {
  langListeners.add(listener);
  return () => langListeners.delete(listener);
}

function readLang(): Lang {
  const saved = window.localStorage.getItem(langKey);
  return saved === "en" ? "en" : "zhHant";
}

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; catalog: Catalog };

export function ComparisonDesk() {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "zhHant" as Lang);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const c = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang === "zhHant" ? "zh-Hant" : "en";
  }, [lang]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setState({ status: "loading" });
      for (let tryIndex = 0; tryIndex < 4; tryIndex += 1) {
        try {
          const response = await fetch("/backend/v1/catalog", {
            signal: controller.signal,
            cache: "no-store",
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload: unknown = await response.json();
          if (!isCatalog(payload)) throw new Error("catalog shape");
          setState({ status: "ready", catalog: payload });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
          if (tryIndex === 3) {
            setState({ status: "error" });
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt]);

  function choose(next: Lang) {
    window.localStorage.setItem(langKey, next);
    for (const listener of langListeners) listener();
  }

  return (
    <div className="min-h-full bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h1 className="font-serif text-4xl leading-none tracking-tight">
              並報
              <span className="ml-3 align-middle font-sans text-xs font-medium tracking-[0.22em] text-muted-foreground">
                PARALLEL
              </span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{c.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border px-3 py-1 text-xs">{c.samplePill}</span>
            <div role="group" aria-label={c.langLabel} className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={lang === "zhHant" ? "default" : "outline"}
                aria-pressed={lang === "zhHant"}
                className="min-h-11"
                onClick={() => choose("zhHant")}
              >
                中文
              </Button>
              <Button
                type="button"
                size="sm"
                variant={lang === "en" ? "default" : "outline"}
                aria-pressed={lang === "en"}
                className="min-h-11"
                onClick={() => choose("en")}
              >
                English
              </Button>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-4 sm:px-6" aria-hidden="true">
          <div className="mast-rule" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {state.status === "loading" ? <Loading label={c.loading} /> : null}
        {state.status === "error" ? (
          <ErrorState
            title={c.errorTitle}
            lead={c.errorLead}
            health={c.errorHealth}
            retry={c.retry}
            onRetry={() => setAttempt((value) => value + 1)}
          />
        ) : null}
        {state.status === "ready" && state.catalog.clusters.length === 0 ? (
          <EmptyState title={c.emptyTitle} body={c.emptyBody} />
        ) : null}
        {state.status === "ready"
          ? state.catalog.clusters.map((cluster) => (
              <StoryClusterView
                key={cluster.id}
                catalog={state.catalog}
                cluster={cluster}
                lang={lang}
              />
            ))
          : null}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <p>{c.footer}</p>
          <p>
            {c.editHint}{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-[0.85em] text-foreground">{catalogFile}</code>
          </p>
        </div>
      </footer>
    </div>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-20 rounded-none" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-64" />
        ))}
      </div>
    </div>
  );
}

function ErrorState({
  title,
  lead,
  health,
  retry,
  onRetry,
}: {
  title: string;
  lead: string;
  health: string;
  retry: string;
  onRetry: () => void;
}) {
  return (
    <Card role="alert" className="shadow-none">
      <CardHeader>
        <CardTitle>
          <h2 className="font-serif text-2xl">{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6">{lead}</p>
        <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2 text-sm">npm run dev</pre>
        <p className="text-sm leading-6">{health}</p>
        <p>
          <a
            className="inline-flex min-h-11 items-center break-all text-sm underline underline-offset-4"
            href="http://127.0.0.1:4317/health"
          >
            http://127.0.0.1:4317/health
          </a>
        </p>
        <Button type="button" className="min-h-11" onClick={onRetry}>
          {retry}
        </Button>
      </CardContent>
    </Card>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>
          <h2 className="font-serif text-2xl">{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm leading-6">{body}</p>
        <code className="inline-block rounded bg-muted px-1.5 py-0.5 text-sm">{catalogFile}</code>
      </CardContent>
    </Card>
  );
}
