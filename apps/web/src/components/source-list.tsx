"use client";

import { sourceTypeLabel, type ReaderSource } from "@parallel/shared";
import Link from "next/link";
import { useState } from "react";
import { HongKongTime } from "@/components/hong-kong-time";
import { ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isEventList } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function SourceList() {
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader("/backend/v1/events", isEventList, attempt);

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status !== "ready") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <section aria-labelledby="sources-heading" className="space-y-4">
      <header className="space-y-2">
        <h2 id="sources-heading" className="font-serif text-2xl">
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <caption className="sr-only">{c.sourcesTitle}</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnSource}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnType}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnStatus}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.lastSuccess}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.lastFailure}
              </th>
              <th scope="col" className="py-2 font-medium">
                {c.homepage}
              </th>
            </tr>
          </thead>
          <tbody>
            {state.data.sources.map((source) => (
              <SourceRow key={source.id} source={source} lang={lang} copy={c} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SourceRow({ source, lang, copy: c }: { source: ReaderSource; lang: Lang; copy: Copy }) {
  return (
    <tr className="border-b border-border align-top">
      <th scope="row" className="py-3 pr-3 text-left font-medium">
        {textOf(lang, source.name)}
      </th>
      <td className="py-3 pr-3">{textOf(lang, sourceTypeLabel[source.type])}</td>
      <td className="py-3 pr-3">{source.enabled ? c.enabled : c.disabled}</td>
      <td className="py-3 pr-3 whitespace-nowrap">
        <FetchTime iso={source.last_fetch_success_at} lang={lang} empty={c.noRecord} />
      </td>
      <td className="py-3 pr-3 whitespace-nowrap">
        <FetchTime iso={source.last_fetch_failure_at} lang={lang} empty={c.noRecord} />
      </td>
      <td className="py-3">
        <a
          href={source.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4"
        >
          {c.homepage}
          <span aria-hidden="true"> ↗</span>
        </a>
      </td>
    </tr>
  );
}

function FetchTime({ iso, lang, empty }: { iso: string | null; lang: Lang; empty: string }) {
  if (!iso) return <span className="text-muted-foreground">{empty}</span>;
  return <HongKongTime iso={iso} lang={lang} />;
}
