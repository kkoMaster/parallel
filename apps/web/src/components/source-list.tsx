"use client";

import { type ReaderSource } from "@parallel/shared";
import { ArrowRight } from "lucide-react";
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
    <section aria-labelledby="sources-heading" className="space-y-5">
      <header className="max-w-3xl space-y-2.5">
        <p className="page-kicker">{c.navSources}</p>
        <h2 id="sources-heading" className="font-serif text-[2rem] font-semibold tracking-tight sm:text-4xl">
          {c.sourcesTitle}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.sourcesNote}</p>
        <p>
          <Link
            href="/settings/sources"
            className="compare-cta mt-1"
          >
            <span>{c.settingsLink}</span>
            <ArrowRight className="cta-arrow size-4" aria-hidden="true" />
          </Link>
        </p>
      </header>
      <div className="hidden border-b border-border pb-2.5 text-xs font-medium tracking-wide text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1.15fr)_7.5rem_5.5rem_10.5rem_10.5rem_6rem] lg:gap-x-3">
        <span>{c.columnSource}</span>
        <span>{c.columnType}</span>
        <span>{c.columnCheck}</span>
        <span>{c.lastSuccess}</span>
        <span>{c.lastFailure}</span>
        <span>{c.homepage}</span>
      </div>
      <ul className="reader-panel divide-y divide-border overflow-hidden">
        {state.data.sources.map((source) => (
          <SourceRow key={source.id} source={source} lang={lang} copy={c} />
        ))}
      </ul>
    </section>
  );
}

function SourceRow({ source, lang, copy: c }: { source: ReaderSource; lang: Lang; copy: Copy }) {
  const statusKind = !source.enabled
    ? "disabled"
    : source.last_fetch_success_at
      ? "received"
      : "unverified";

  return (
    <li className="source-row grid gap-2 px-4 py-4 text-sm lg:grid-cols-[minmax(0,1.15fr)_7.5rem_5.5rem_10.5rem_10.5rem_6rem] lg:items-center lg:gap-x-3">
      <p className="font-medium text-foreground">
        <span className="font-normal text-muted-foreground lg:sr-only">{c.columnSource} </span>
        {textOf(lang, source.name)}
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.columnType} </span>
        <SourceTypeBadge type={source.type} lang={lang} />
      </p>
      <p>
        <span className="text-muted-foreground lg:sr-only">{c.columnCheck} </span>
        <span className={`source-status-pill is-${statusKind}`}>{sourceCheck(source, c)}</span>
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
          className="original-link inline-flex min-h-11 items-center gap-1 underline decoration-border underline-offset-4"
        >
          <span>{c.homepage}</span>
          <span className="ext-arrow" aria-hidden="true">↗</span>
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
