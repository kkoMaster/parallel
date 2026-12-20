"use client";

import {
  SOURCE_TYPES,
  originalText,
  reliableTraditionalSummary,
  sourceTypeLabel,
  type ReaderCoverageRow,
  type ReaderEventDetail,
  type ReaderHeadline,
} from "@parallel/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CoverageMarks } from "@/components/coverage-marks";
import { AdvancedFiltered } from "@/components/filtered-items";
import { SourceTypeBadge } from "@/components/source-type-badge";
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
      <header className="reader-panel space-y-3 px-4 py-4 sm:px-5">
        <p>
          <Link
            href="/"
            className="reader-link inline-flex min-h-11 items-center text-sm underline decoration-border underline-offset-4"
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
      <AdvancedFiltered eventId={event.id} lang={lang} />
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
    <section aria-labelledby="headlines-heading" className="reader-panel space-y-3 px-4 py-4 sm:px-5" id="headlines">
      <h2 id="headlines-heading" className="font-serif text-2xl">
        {c.headlinesTitle}
      </h2>
      <p className="text-sm leading-6 text-muted-foreground">{c.headlinesNote}</p>
      <ol className="divide-y divide-border">
        {event.headlines.map((item) => (
          <HeadlineRow key={item.source_id} item={item} lang={lang} copy={c} />
        ))}
      </ol>
    </section>
  );
}

function HeadlineRow({ item, lang, copy: c }: { item: ReaderHeadline; lang: Lang; copy: Copy }) {
  return (
    <li className="grid gap-2 py-4 text-sm sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-4">
      <div className="space-y-2">
        <p>
          <span className="text-muted-foreground sm:sr-only">{c.columnType} </span>
          <SourceTypeBadge type={item.source_type} lang={lang} />
        </p>
        <p className="font-medium">
          <span className="font-normal text-muted-foreground sm:sr-only">{c.columnSource} </span>
          {textOf(lang, item.name)}
        </p>
      </div>
      <div className="min-w-0 space-y-1">
        {item.language === "en" ? <p className="text-xs text-muted-foreground">{c.englishTitleLabel}</p> : null}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="reader-link block font-serif text-xl leading-snug underline decoration-border underline-offset-4"
        >
          <span lang={item.language}>{item.title}</span>
        </a>
        <EnglishSummary item={item} copy={c} showAbsence />
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
          <span>
            {c.columnPublished} <HongKongTime iso={item.published_at} lang={lang} />
          </span>
          <span>
            {c.columnDiscovered}{" "}
            {item.discovered_at ? <HongKongTime iso={item.discovered_at} lang={lang} /> : c.noRecord}
          </span>
        </p>
        <p>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-medium text-foreground underline decoration-border underline-offset-4"
          >
            {c.openOriginal}
            <span aria-hidden="true"> ↗</span>
          </a>
        </p>
      </div>
    </li>
  );
}

function EnglishSummary({
  item,
  copy: c,
  showAbsence,
}: {
  item: { language?: string; zh_summary: string | null };
  copy: Copy;
  showAbsence: boolean;
}) {
  if (item.language !== "en") return null;
  if (item.zh_summary) {
    return (
      <p className="text-sm leading-6">
        <span className="text-muted-foreground">{c.zhSummaryLabel}</span> {item.zh_summary}
      </p>
    );
  }
  if (!showAbsence) return null;
  return <p className="text-sm leading-6 text-muted-foreground">{c.noZhSummary}</p>;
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
    <section aria-labelledby="coverage-heading" className="reader-panel space-y-3 px-4 py-4 sm:px-5">
      <h2 id="coverage-heading" className="font-serif text-2xl">
        {c.coverageTitle}
      </h2>
      <p className="text-sm leading-6">{c.coverageNote(event.total)}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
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
                  rows.map((row) => (
                    <CoverageRow
                      key={row.source_id}
                      row={row}
                      lang={lang}
                      copy={c}
                      url={event.headlines.find((item) => item.source_id === row.source_id)?.url}
                    />
                  ))
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

function CoverageRow({
  row,
  lang,
  copy: c,
  url,
}: {
  row: ReaderCoverageRow;
  lang: Lang;
  copy: Copy;
  url?: string;
}) {
  return (
    <tr className="border-b border-border align-top">
      <td className="py-2.5 pr-3">{textOf(lang, row.name)}</td>
      <td className="py-2.5">
        <span className={row.status === "seen" ? "font-medium" : "text-muted-foreground"}>{c.status[row.status]}</span>
        {row.status === "seen" && url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex min-h-11 items-center font-medium underline decoration-border underline-offset-4"
          >
            {c.openOriginal}
            <span aria-hidden="true"> ↗</span>
          </a>
        ) : null}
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
  return (
    <div className="grid gap-4 border-t border-border pt-6 lg:grid-cols-2">
      <section id="summary-slot" data-slot="summary" aria-labelledby="summary-heading" className="reader-panel px-4 py-4 sm:px-5">
        <h2 id="summary-heading" className="font-serif text-xl">
          {c.summaryTitle}
        </h2>
        <SummaryBody event={event} lang={lang} copy={c} />
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.summaryLinks}</p>
        <OriginalLinks event={event} lang={lang} copy={c} />
      </section>
      <section id="claims-slot" data-slot="claims" aria-labelledby="claims-heading" className="reader-panel px-4 py-4 sm:px-5">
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
                <li key={claim.id} className="space-y-3 text-sm leading-6">
                  {claim.source_ids.map((sourceId) => {
                    const item = event.headlines.find((headline) => headline.source_id === sourceId);
                    const name = item ? textOf(lang, item.name) : sourceId;
                    return (
                      <div key={sourceId} className="space-y-1">
                        <p className="font-medium">{name}</p>
                        <ClaimWording item={item} text={claim.text} copy={c} />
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

function SummaryBody({ event, lang, copy: c }: { event: ReaderEventDetail; lang: Lang; copy: Copy }) {
  const zh = reliableTraditionalSummary(event.summary.zhHant);
  const en = event.summary.en.trim();
  const enIsChinese = Boolean(zh) && en === zh;
  if (lang === "zhHant") {
    if (zh) return <p className="mt-2 text-base leading-7">{zh}</p>;
    if (en) {
      return (
        <div className="mt-2 space-y-2">
          <p className="text-sm leading-6">{c.noZhSummary}</p>
          <p className="text-sm leading-6">
            <span className="text-muted-foreground">{c.originalWording}</span> <span lang="en">{en}</span>
          </p>
        </div>
      );
    }
    return <p className="mt-2 text-sm leading-6">{c.summarySlot}</p>;
  }
  if (en && !enIsChinese) return <p className="mt-2 text-base leading-7" lang="en">{en}</p>;
  if (zh) {
    return (
      <div className="mt-2 space-y-1">
        <p className="text-sm text-muted-foreground">{c.zhSummaryLabel}</p>
        <p className="text-base leading-7">{zh}</p>
      </div>
    );
  }
  return <p className="mt-2 text-sm leading-6">{c.summarySlot}</p>;
}

function ClaimWording({
  item,
  text,
  copy: c,
}: {
  item: ReaderHeadline | undefined;
  text: ReaderEventDetail["claims"][number]["text"];
  copy: Copy;
}) {
  if (item?.language === "en") {
    const zh = reliableTraditionalSummary(text.zhHant);
    return (
      <div className="space-y-1">
        {zh ? (
          <p>
            <span className="text-muted-foreground">{c.zhSummaryLabel}</span> {zh}
          </p>
        ) : (
          <p className="text-muted-foreground">{c.noZhSummary}</p>
        )}
        <p lang="en">
          <span className="text-muted-foreground">{c.originalWording}</span> {text.en}
        </p>
      </div>
    );
  }
  const line = item ? originalText(item.language, text) : textOf("zhHant", text);
  return <p lang={item?.language}>{line}</p>;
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
