"use client";

import { sourceTypeLabel, type ReaderFilteredItem } from "@parallel/shared";
import Link from "next/link";
import { useState } from "react";
import { FoldText } from "@/components/fold-text";
import { HongKongTime } from "@/components/hong-kong-time";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isFilteredList } from "@/lib/reader-client";
import { useReader } from "@/lib/use-reader";

export function FilteredList({
  items,
  lang,
  copy: c,
  linkEvent,
}: {
  items: ReaderFilteredItem[];
  lang: Lang;
  copy: Copy;
  linkEvent: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 space-y-4">
      {items.map((item) => (
        <li key={`${item.event_id}-${item.source_id}`} className="space-y-1 text-sm leading-6">
          <p>
            <span>{textOf(lang, sourceTypeLabel[item.source_type])}</span>
            <span className="text-muted-foreground" aria-hidden="true">
              {" "}
              ·{" "}
            </span>
            <span className="font-medium">{textOf(lang, item.name)}</span>
            <span className="text-muted-foreground" aria-hidden="true">
              {" "}
              ·{" "}
            </span>
            <span>{c.advertorial}</span>
          </p>
          <FoldText label={item.language === "en" ? c.englishTitleLabel : c.zhOriginalLabel}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block font-serif text-lg leading-snug underline decoration-border underline-offset-4"
            >
              <span lang={item.language}>{item.title}</span>
            </a>
          </FoldText>
          {item.language === "en" ? (
            <FoldText label={c.translationLabel}>
              {item.zh_translation ? (
                <p>
                  <span lang="zh-Hant">{item.zh_translation}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{c.translationNote}</span>
                </p>
              ) : (
                <p className="text-muted-foreground">{c.translationMissing}</p>
              )}
            </FoldText>
          ) : null}
          <p className="text-muted-foreground">
            <HongKongTime iso={item.published_at} lang={lang} />
          </p>
          <p>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-medium underline decoration-border underline-offset-4"
            >
              {c.openOriginal}
              <span aria-hidden="true"> ↗</span>
            </a>
          </p>
          {linkEvent ? (
            <p>
              <Link
                href={`/events/${item.event_id}#advanced`}
                className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4"
              >
                {c.filteredOpenEvent}
              </Link>
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function AdvancedFiltered({ eventId, lang }: { eventId: string; lang: Lang }) {
  const c = copy[lang];
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const state = useReader(
    open ? `/backend/v1/events/${encodeURIComponent(eventId)}/filtered` : null,
    isFilteredList,
    attempt,
  );

  return (
    <details
      id="advanced"
      className="reader-details"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer py-2 text-base font-medium">{c.filteredAdvanced}</summary>
      <div className="reader-details-body space-y-2 pb-2">
        <p className="text-sm leading-6 text-muted-foreground">{c.filteredAdvancedLead}</p>
        <p className="text-sm leading-6 text-muted-foreground">{c.filteredNote}</p>
        {open && state.status === "loading" ? <p className="text-sm">{c.loading}</p> : null}
        {open && state.status === "error" ? (
          <p>
            <button type="button" className="min-h-11 text-sm underline" onClick={() => setAttempt((value) => value + 1)}>
              {c.retry}
            </button>
          </p>
        ) : null}
        {open && state.status === "ready" && state.data.items.length === 0 ? (
          <p className="text-sm leading-6">{c.filteredEmptyEvent}</p>
        ) : null}
        {open && state.status === "ready" ? (
          <FilteredList items={state.data.items} lang={lang} copy={c} linkEvent={false} />
        ) : null}
      </div>
    </details>
  );
}

export function OperatorFiltered({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader("/backend/v1/filtered", isFilteredList, attempt);

  return (
    <section aria-labelledby="filtered-operator" className="space-y-2 rounded-lg border border-border bg-card px-4 py-4">
      <h3 id="filtered-operator" className="font-serif text-xl">
        {c.filteredTitle}
      </h3>
      <p className="text-sm leading-6 text-muted-foreground">{c.filteredOperatorLead}</p>
      {state.status === "loading" ? <p className="text-sm">{c.loading}</p> : null}
      {state.status === "error" ? (
        <p>
          <button type="button" className="min-h-11 text-sm underline" onClick={() => setAttempt((value) => value + 1)}>
            {c.retry}
          </button>
        </p>
      ) : null}
      {state.status === "ready" && state.data.items.length === 0 ? (
        <p className="text-sm leading-6">{c.filteredEmptyCatalog}</p>
      ) : null}
      {state.status === "ready" ? <FilteredList items={state.data.items} lang={lang} copy={c} linkEvent /> : null}
    </section>
  );
}
