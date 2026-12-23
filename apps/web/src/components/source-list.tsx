"use client";

import { type ReaderSource } from "@parallel/shared";
import Link from "next/link";
import { useState } from "react";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { HongKongTime } from "@/components/hong-kong-time";
import { ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isEventList, type ReaderEventList } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function SourceList({ initialData }: { initialData?: ReaderEventList }) {
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader("/backend/v1/events", isEventList, attempt, initialData);

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status !== "ready") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <section aria-labelledby="sources-heading" className="space-y-4">
      <header className="max-w-3xl space-y-2">
        <h2 id="sources-heading" className="font-serif text-3xl tracking-tight">
          {c.sourcesTitle}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.sourcesNote}</p>
        <p>
          <Link
            href="/settings/sources"
            className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
          >
            {c.settingsLink}
          </Link>
        </p>
      </header>
      <div className="hidden border-b border-border pb-2 text-xs text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1.2fr)_7rem_5rem_8rem_8rem_6rem] lg:gap-x-3">
        <span>{c.columnSource}</span>
        <span>{c.columnType}</span>
        <span>{c.columnCheck}</span>
        <span>{c.lastSuccess}</span>
        <span>{c.lastFailure}</span>
        <span>{c.homepage}</span>
      </div>
      <ul className="reader-panel divide-y divide-border px-4">
        {state.data.sources.map((source) => (
          <SourceRow key={source.id} source={source} lang={lang} copy={c} />
        ))}
      </ul>
    </section>
  );
}

function SourceRow({ source, lang, copy: c }: { source: ReaderSource; lang: Lang; copy: Copy }) {
  return (
    <li className="grid gap-2 py-4 text-sm lg:grid-cols-[minmax(0,1.2fr)_7rem_5rem_8rem_8rem_6rem] lg:gap-x-3">
      <p className="font-medium">
        <span className="font-normal text-muted-foreground lg:sr-only">{c.columnSource} </span>
        {textOf(lang, source.name)}
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.columnType} </span>
        <SourceTypeBadge type={source.type} lang={lang} />
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.columnCheck} </span>
        {sourceCheck(source, c)}
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.lastSuccess} </span>
        <FetchTime iso={source.last_fetch_success_at} lang={lang} empty={c.noRecord} />
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.lastFailure} </span>
        <FetchTime iso={source.last_fetch_failure_at} lang={lang} empty={c.noRecord} />
      </p>
      <p>
        <a
          href={source.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4"
        >
          {c.homepage}
          <span aria-hidden="true"> ↗</span>
        </a>
      </p>
    </li>
  );
}

function sourceCheck(source: ReaderSource, c: Copy): string {
  if (!source.enabled) return c.disabled;
  if (source.last_fetch_success_at) return c.checkReceived;
  return c.status.unverified;
}

function FetchTime({ iso, lang, empty }: { iso: string | null; lang: Lang; empty: string }) {
  if (!iso) return <span className="text-muted-foreground">{empty}</span>;
  return <HongKongTime iso={iso} lang={lang} />;
}
