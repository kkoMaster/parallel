"use client";

import { SOURCE_TYPES, sourceTypeLabel, type ReaderSource, type SourceType } from "@parallel/shared";
import { useEffect, useState } from "react";
import { OperatorFiltered } from "@/components/filtered-items";
import { HongKongTime } from "@/components/hong-kong-time";
import { ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { Button } from "@/components/ui/button";
import { copy, textOf, type Copy } from "@/lib/reader-copy";
import { fetchReader, isEventList, isSource, reasonsOf } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";

type Draft = {
  nameZh: string;
  nameEn: string;
  type: SourceType;
  enabled: boolean;
};

const settingsFile = "data/reader-source-settings.json";

export function SourceSettings() {
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [sources, setSources] = useState<ReaderSource[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [rowMessage, setRowMessage] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      for (let tryIndex = 0; tryIndex < 4; tryIndex += 1) {
        try {
          const response = await fetch("/backend/v1/events", {
            signal: controller.signal,
            cache: "no-store",
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload: unknown = await response.json();
          if (!isEventList(payload)) throw new Error("shape");
          setSources(payload.sources);
          setDrafts(Object.fromEntries(payload.sources.map((source) => [source.id, toDraft(source)])));
          setStatus("ready");
          return;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
          if (tryIndex === 3) {
            setStatus("error");
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt]);

  async function save(source: ReaderSource) {
    const draft = drafts[source.id];
    if (!draft) return;
    if (!draft.nameZh.trim() || !draft.nameEn.trim()) {
      setRowMessage((current) => ({ ...current, [source.id]: c.nameRequired }));
      return;
    }
    if (!dirty(source, draft)) {
      setRowMessage((current) => ({ ...current, [source.id]: c.noChange }));
      return;
    }

    setSavingId(source.id);
    setRowMessage((current) => ({ ...current, [source.id]: "" }));
    const result = await fetchReader(`/backend/v1/sources/${encodeURIComponent(source.id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: { zhHant: draft.nameZh.trim(), en: draft.nameEn.trim() },
        type: draft.type,
        enabled: draft.enabled,
      }),
    });
    setSavingId(null);
    if (result.status !== 200 || !isSource(result.body)) {
      setRowMessage((current) => ({ ...current, [source.id]: messageFor(reasonsOf(result.body), c) }));
      return;
    }
    const saved = result.body;
    setSources((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    setDrafts((current) => ({ ...current, [saved.id]: toDraft(saved) }));
    setRowMessage((current) => ({ ...current, [saved.id]: c.saved }));
    setPageMessage(null);
  }

  async function reset() {
    if (!window.confirm(c.resetConfirm)) return;
    const result = await fetchReader("/backend/v1/source-settings", { method: "DELETE" });
    if (result.status !== 200) {
      setPageMessage(c.saveFailed);
      return;
    }
    setPageMessage(c.resetDone);
    setRowMessage({});
    setAttempt((value) => value + 1);
  }

  if (status === "loading") return <LoadingBlock label={c.loading} />;
  if (status === "error") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <header className="max-w-3xl space-y-3">
        <h2 id="settings-heading" className="font-serif text-2xl">
          {c.settingsTitle}
        </h2>
        <p className="text-sm leading-6">{c.settingsLead}</p>
        <p className="text-sm leading-6 text-muted-foreground">{c.settingsAuth}</p>
        <p className="text-sm leading-6 text-muted-foreground">{c.settingsFile}</p>
        <p className="text-sm leading-6 text-muted-foreground">
          {c.settingsBroken}{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-[0.85em] text-foreground">{settingsFile}</code>
        </p>
        <p className="text-sm leading-6">{c.typeRequired}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => void reset()}>
          {c.reset}
        </Button>
        {pageMessage ? <p className="text-sm">{pageMessage}</p> : null}
      </header>
      <ul className="divide-y overflow-hidden rounded-lg border border-border bg-card">
        {sources.map((source) => {
          const draft = drafts[source.id];
          if (!draft) return null;
          const field = `${source.id}-name`;
          return (
            <li key={source.id} className="space-y-4 px-4 py-4">
              <fieldset className="space-y-3" disabled={savingId === source.id}>
                <legend className="text-base font-medium">{textOf(lang, source.name)}</legend>
                <p className="text-xs text-muted-foreground">
                  {c.sourceId} <code>{source.id}</code>
                </p>
                <label className="flex min-h-11 items-center gap-2 text-sm" htmlFor={`${source.id}-enabled`}>
                  <input
                    id={`${source.id}-enabled`}
                    type="checkbox"
                    className="size-4"
                    checked={draft.enabled}
                    onChange={(event) => updateDraft(source.id, { enabled: event.target.checked })}
                  />
                  {c.enabled}
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm" htmlFor={`${field}-zh`}>
                    {c.nameZh}
                    <input
                      id={`${field}-zh`}
                      required
                      autoComplete="off"
                      value={draft.nameZh}
                      onChange={(event) => updateDraft(source.id, { nameZh: event.target.value })}
                      className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </label>
                  <label className="block text-sm" htmlFor={`${field}-en`}>
                    {c.nameEn}
                    <input
                      id={`${field}-en`}
                      required
                      autoComplete="off"
                      value={draft.nameEn}
                      onChange={(event) => updateDraft(source.id, { nameEn: event.target.value })}
                      className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </label>
                </div>
                <label className="block max-w-xs text-sm" htmlFor={`${source.id}-type`}>
                  {c.typeLabel}
                  <select
                    id={`${source.id}-type`}
                    required
                    value={draft.type}
                    onChange={(event) => updateDraft(source.id, { type: event.target.value as SourceType })}
                    className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3"
                  >
                    {SOURCE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {textOf(lang, sourceTypeLabel[type])}
                      </option>
                    ))}
                  </select>
                </label>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">{c.lastSuccess}</dt>
                    <dd>
                      {source.last_fetch_success_at ? (
                        <HongKongTime iso={source.last_fetch_success_at} lang={lang} />
                      ) : (
                        c.noRecord
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{c.lastFailure}</dt>
                    <dd>
                      {source.last_fetch_failure_at ? (
                        <HongKongTime iso={source.last_fetch_failure_at} lang={lang} />
                      ) : (
                        c.noRecord
                      )}
                    </dd>
                  </div>
                </dl>
                <Button type="button" className="min-h-11" onClick={() => void save(source)}>
                  {savingId === source.id ? c.saving : c.save}
                </Button>
                {rowMessage[source.id] ? <p className="text-sm">{rowMessage[source.id]}</p> : null}
              </fieldset>
            </li>
          );
        })}
      </ul>
      <OperatorFiltered lang={lang} />
    </section>
  );

  function updateDraft(id: string, patch: Partial<Draft>) {
    setDrafts((current) => {
      const previous = current[id];
      if (!previous) return current;
      return { ...current, [id]: { ...previous, ...patch } };
    });
    setRowMessage((current) => ({ ...current, [id]: "" }));
  }
}

function toDraft(source: ReaderSource): Draft {
  return {
    nameZh: source.name.zhHant,
    nameEn: source.name.en,
    type: source.type,
    enabled: source.enabled,
  };
}

function dirty(source: ReaderSource, draft: Draft): boolean {
  return (
    draft.nameZh.trim() !== source.name.zhHant ||
    draft.nameEn.trim() !== source.name.en ||
    draft.type !== source.type ||
    draft.enabled !== source.enabled
  );
}

function messageFor(reasons: string[], c: Copy): string {
  if (reasons.includes("name_required") || reasons.includes("name_too_long")) return c.nameRequired;
  if (reasons.includes("type_invalid")) return c.typeInvalid;
  if (reasons.includes("forbidden_field")) return c.forbiddenField;
  return c.saveFailed;
}
