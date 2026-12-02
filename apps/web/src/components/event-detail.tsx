"use client";

import {
  SOURCE_TYPES,
  originalText,
  sourceTypeLabel,
  type ReaderCoverageRow,
  type ReaderEventDetail,
} from "@parallel/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CoverageMarks } from "@/components/coverage-marks";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isEventDetail } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function EventDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader(
    id ? `/backend/v1/events/${encodeURIComponent(id)}` : null,
    isEventDetail,
    attempt,
  );

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "not_found") return <EmptyBlock title={c.notFoundTitle} body={c.notFoundBody} />;
  if (state.status === "error") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  const event = state.data;

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <p>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm underline decoration-border underline-offset-4"
          >
            {c.backToEvents}
          </Link>
        </p>
        <p className="text-base font-medium tabular-nums">
          {c.seenLine(event.seen, event.total, event.independent_seen)}
        </p>
        <CoverageMarks counts={event} lang={lang} />
        <p className="text-sm">
          <span className="text-muted-foreground">{c.latestPublished}</span>{" "}
          {event.latest_published_at ? (
            <HongKongTime iso={event.latest_published_at} lang={lang} withRelative />
          ) : (
            c.noPublished
          )}
          <span className="text-muted-foreground"> · {c.hongKong}</span>
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(16rem,0.8fr)]">
        <HeadlineTable event={event} lang={lang} copy={c} />
        <CoverageTable event={event} lang={lang} copy={c} />
      </div>

      <LaterSlots event={event} lang={lang} copy={c} />
    </article>
  );
}

function HeadlineTable({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  return (
    <section aria-labelledby="headlines-heading" className="space-y-3" id="headlines">
      <h2 id="headlines-heading" className="font-serif text-2xl">
        {c.headlinesTitle}
      </h2>
      <p className="text-sm leading-6 text-muted-foreground">{c.headlinesNote}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
          <caption className="sr-only">{c.headlinesTitle}</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnType}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnSource}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnTitle}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnPublished}
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnDiscovered}
              </th>
              <th scope="col" className="py-2 font-medium">
                {c.columnAction}
              </th>
            </tr>
          </thead>
          <tbody>
            {event.headlines.map((item) => (
                <tr key={item.source_id} className="border-b border-border align-top">
                  <td className="py-3 pr-3 whitespace-nowrap">{textOf(lang, sourceTypeLabel[item.source_type])}</td>
                  <td className="py-3 pr-3 font-medium">{textOf(lang, item.name)}</td>
                  <td className="py-3 pr-3">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-serif text-base leading-snug underline decoration-border underline-offset-4 hover:decoration-foreground"
                    >
                      <span lang={item.language}>{item.title}</span>
                    </a>
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <HongKongTime iso={item.published_at} lang={lang} />
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    {item.discovered_at ? <HongKongTime iso={item.discovered_at} lang={lang} /> : c.noRecord}
                  </td>
                  <td className="py-3 whitespace-nowrap">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center font-medium underline decoration-border underline-offset-4"
                    >
                      {c.openOriginal}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CoverageTable({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  return (
    <section aria-labelledby="coverage-heading" className="space-y-3">
      <h2 id="coverage-heading" className="font-serif text-2xl">
        {c.coverageTitle}
      </h2>
      <p className="text-sm leading-6">{c.coverageNote(event.total)}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[18rem] border-collapse text-left text-sm">
          <caption className="sr-only">{c.coverageTitle}</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-medium">
                {c.columnSource}
              </th>
              <th scope="col" className="py-2 font-medium">
                {c.columnStatus}
              </th>
            </tr>
          </thead>
          {SOURCE_TYPES.map((type) => {
            const rows = event.coverage.filter((row) => row.source_type === type);
            return (
              <tbody key={type}>
                <tr className="border-b border-border bg-muted/50">
                  <th scope="rowgroup" colSpan={2} className="py-2 pr-3 text-left font-medium whitespace-nowrap">
                    {textOf(lang, sourceTypeLabel[type])}
                  </th>
                </tr>
                {rows.length === 0 ? (
                  <tr className="border-b border-border">
                    <td colSpan={2} className="py-3 text-muted-foreground">
                      {c.noneOfType}
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => <CoverageRow key={row.source_id} row={row} lang={lang} copy={c} />)
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

function CoverageRow({ row, lang, copy: c }: { row: ReaderCoverageRow; lang: Lang; copy: Copy }) {
  return (
    <tr className="border-b border-border align-top">
      <td className="py-2.5 pr-3">{textOf(lang, row.name)}</td>
      <td className="py-2.5">
        <span className={row.status === "seen" ? "font-medium" : undefined}>{c.status[row.status]}</span>
      </td>
    </tr>
  );
}

function LaterSlots({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  const summaryText = textOf(lang, event.summary).trim();
  return (
    <div className="grid gap-4 border-t border-border pt-6 md:grid-cols-2">
      <section id="summary-slot" data-slot="summary" aria-labelledby="summary-heading" className="rounded-lg border border-dashed border-border px-4 py-3">
        <h2 id="summary-heading" className="font-serif text-xl">
          {c.summaryTitle}
        </h2>
        <p className="mt-2 text-sm leading-6">{summaryText || c.summarySlot}</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.summaryLinks}</p>
        <OriginalLinks event={event} lang={lang} copy={c} />
      </section>
      <section id="claims-slot" data-slot="claims" aria-labelledby="claims-heading" className="rounded-lg border border-dashed border-border px-4 py-3">
        <h2 id="claims-heading" className="font-serif text-xl">
          {c.claimsTitle}
        </h2>
        {event.claims.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.claimsSlot}</p>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.claimsNote}</p>
            <ul className="mt-3 space-y-4">
              {event.claims.map((claim) => (
                <li key={claim.id} className="space-y-2 text-sm leading-6">
                  {claim.source_ids.map((sourceId) => {
                    const item = event.headlines.find((headline) => headline.source_id === sourceId);
                    const name = item ? textOf(lang, item.name) : sourceId;
                    const line = item ? originalText(item.language, claim.text) : textOf(lang, claim.text);
                    return (
                      <div key={sourceId} className="space-y-1">
                        <p className="font-medium">{name}</p>
                        <p lang={item?.language}>{line}</p>
                        {item ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center font-medium underline decoration-border underline-offset-4"
                          >
                            {c.openOriginal}
                            <span aria-hidden="true"> ↗</span>
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function OriginalLinks({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  if (event.headlines.length === 0) return null;
  return (
    <ul className="mt-3 space-y-1">
      {event.headlines.map((item) => {
        const name = textOf(lang, item.name);
        return (
          <li key={item.source_id}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
            >
              {name}
              <span className="sr-only"> {c.openOriginal}</span>
              <span aria-hidden="true"> ↗</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
