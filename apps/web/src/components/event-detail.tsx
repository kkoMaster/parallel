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
import { EventBrief } from "@/components/event-brief";
import { HighlightedText } from "@/components/highlighted-text";
import { FoldText } from "@/components/fold-text";
import { AdvancedFiltered } from "@/components/filtered-items";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { leadHeadline } from "@/lib/lead-headline";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isEventDetail } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function EventDetail({ initialData }: { initialData?: ReaderEventDetail }) {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader(
    id ? `/backend/v1/events/${encodeURIComponent(id)}` : null,
    isEventDetail,
    attempt,
    initialData,
  );

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "not_found") return <EmptyBlock title={c.notFoundTitle} body={c.notFoundBody} />;
  if (state.status === "error") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  const event = state.data;

  return (
    <article className="space-y-6">
      <header className="reader-panel detail-block space-y-3 px-4 py-4 sm:space-y-4 sm:px-6 sm:py-5">
        <p>
          <Link
            href="/"
            className="reader-link inline-flex min-h-11 items-center text-sm underline decoration-border underline-offset-4"
          >
            {c.backToEvents}
          </Link>
        </p>
        <p className="page-kicker">{c.pageKicker}</p>
        <EventTitle event={event} lang={lang} copy={c} />
        <details className="reader-details reading-notes">
          <summary className="fold-summary">{c.readingNotes}</summary>
          <div className="reading-notes-body">
            <p>{c.translationNote}</p>
            <p>{c.highlightNote}</p>
          </div>
        </details>
        <p className="event-count">
          <span className="text-xs font-medium tracking-[0.14em] text-muted-foreground">
            {lang === "zhHant" ? "已見" : "Seen"}
          </span>
          <span className="event-count-num tabular-nums">
            {event.seen}
            <span className="text-muted-foreground">／{event.total}</span>
          </span>
          <span className="text-sm text-muted-foreground">
            {lang === "zhHant"
              ? `媒體 ${event.media_outlets} 間`
              : `${event.media_outlets} media outlets`}
          </span>
        </p>
        <p className="sr-only">{c.seenLine(event.seen, event.total, event.media_outlets)}</p>
        <CoverageGlance event={event} lang={lang} copy={c} />
        <p className="text-sm leading-6">
          <span className="text-muted-foreground">{c.latestPublished}</span>{" "}
          {event.latest_published_at ? (
            <HongKongTime iso={event.latest_published_at} lang={lang} withRelative />
          ) : (
            c.noPublished
          )}
          <span className="text-muted-foreground"> · {c.hongKong}</span>
        </p>
        <nav aria-label={c.jumpLabel} className="jump-nav border-t border-border pt-2">
          <a href="#headlines" className="reader-link">
            {c.headlinesTitle}
          </a>
          <a href="#coverage" className="reader-link">
            {c.coverageTitle}
          </a>
          <a href="#summary-slot" className="reader-link">
            {c.summaryTitle}
          </a>
          <a href="#claims-slot" className="reader-link">
            {c.claimsTitle}
          </a>
        </nav>
      </header>

      <div id="summary-slot" className="detail-block">
        <EventBrief brief={event.brief} lang={lang} />
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.summaryLinks}</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(16rem,0.8fr)]">
        <HeadlineTable event={event} lang={lang} copy={c} />
        <details className="reader-details coverage-fold" id="coverage">
          <summary className="fold-summary">{c.coverageDetail}</summary>
          <CoverageTable event={event} lang={lang} copy={c} />
        </details>
      </div>

      <LaterSlots event={event} lang={lang} copy={c} />
      <AdvancedFiltered eventId={event.id} lang={lang} />
    </article>
  );
}

function EventTitle({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  const lead = leadHeadline(event.headlines);
  const headline = event.headlines.find((item) => item.source_id === lead?.sourceId);
  if (!lead || !headline) return null;
  return (
    <div className="event-title-block">
      <p className="text-xs tracking-[0.12em] text-muted-foreground">
        {lead.translated ? c.translationLabel : c.eventHeadline} · {textOf(lang, headline.name)}
      </p>
      <h2 className="event-title font-serif tracking-tight">
        <span lang={lead.language}>{lead.text}</span>
      </h2>
      {headline.language === "en" ? (
        <FoldText label={c.englishTitleLabel}>
          <p className="text-sm leading-6" lang="en">
            {headline.title}
          </p>
        </FoldText>
      ) : null}
    </div>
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
    <section aria-labelledby="headlines-heading" className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6" id="headlines">
      <p className="page-kicker">{c.columnTitle}</p>
      <h2 id="headlines-heading" className="font-serif text-3xl tracking-tight">
        {c.headlinesTitle}
      </h2>
      <p className="text-sm leading-6 text-muted-foreground max-sm:sr-only">{c.headlinesNote}</p>
      <ol className="divide-y divide-border">
        {event.headlines.map((item, index) => (
          <HeadlineRow key={item.source_id} item={item} lang={lang} copy={c} index={index} />
        ))}
      </ol>
    </section>
  );
}

function HeadlineRow({
  item,
  lang,
  copy: c,
  index,
}: {
  item: ReaderHeadline;
  lang: Lang;
  copy: Copy;
  index: number;
}) {
  return (
    <li className="grid grid-cols-[2.2rem_minmax(0,1fr)] gap-3 py-5 text-sm sm:grid-cols-[2.4rem_9rem_minmax(0,1fr)] sm:gap-x-4">
      <p className="headline-index tabular-nums sm:pt-0.5" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </p>
      <div className="space-y-3 sm:contents">
      <div className="flex flex-wrap items-center gap-2 sm:block sm:space-y-2">
        <p>
          <span className="text-muted-foreground sm:sr-only">{c.columnType} </span>
          <SourceTypeBadge type={item.source_type} lang={lang} />
        </p>
        <p className="font-medium">
          <span className="font-normal text-muted-foreground sm:sr-only">{c.columnSource} </span>
          {textOf(lang, item.name)}
        </p>
      </div>
      <div className="min-w-0 space-y-2">
        <FoldText label={item.language === "en" ? c.englishTitleLabel : c.zhOriginalLabel}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="reader-link block font-serif text-[1.35rem] leading-snug tracking-tight underline decoration-border underline-offset-4 sm:text-[1.5rem]"
          >
            <span lang={item.language}>
              <HighlightedText text={item.title} phrases={item.highlights} />
            </span>
          </a>
        </FoldText>
        {item.language === "en" ? (
          <FoldText label={c.translationLabel}>
            {item.zh_translation ? (
              <p className="text-sm leading-6">
                <span lang="zh-Hant">{item.zh_translation}</span>
              </p>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">{c.translationMissing}</p>
            )}
          </FoldText>
        ) : null}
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
      <FoldText label={c.zhSummaryLabel}>
        <p className="text-sm leading-6">{item.zh_summary}</p>
      </FoldText>
    );
  }
  if (!showAbsence) return null;
  return <p className="text-sm leading-6 text-muted-foreground">{c.noZhSummary}</p>;
}

function CoverageGlance({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  const groups = [
    { status: "seen" as const, label: c.status.seen },
    { status: "not_seen" as const, label: c.status.not_seen },
    { status: "unverified" as const, label: c.status.unverified },
  ];
  return (
    <div className="coverage-glance">
      {groups.map((group) => {
        const rows = event.coverage.filter((row) => row.status === group.status);
        return (
          <section key={group.status} className={`coverage-glance-group status-${group.status}`}>
            <h3>
              {group.label}
              <span className="tabular-nums">{rows.length}</span>
            </h3>
            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">{c.noneOfType}</p>
            ) : (
              <ul>
                {rows.map((row) => (
                  <li key={row.source_id}>{textOf(lang, row.name)}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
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
    <section aria-labelledby="coverage-heading" className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6">
      <p className="page-kicker">{c.columnStatus}</p>
      <h2 id="coverage-heading" className="font-serif text-3xl tracking-tight">
        {c.coverageTitle}
      </h2>
      <p className="text-sm leading-6">{c.coverageNote(event.total)}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{c.coverageTitle}</caption>
          <thead>
            <tr className="border-b border-border text-xs tracking-[0.08em] text-muted-foreground">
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
                <tr className="border-b border-border bg-muted/60">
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
        <span className={`status-mark status-${row.status}`}>
          <span className="status-glyph" aria-hidden="true" />
          <span>{c.status[row.status]}</span>
        </span>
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
      <section data-slot="summary" aria-labelledby="summary-links-heading" className="reader-panel detail-block px-4 py-5 sm:px-6">
        <h2 id="summary-links-heading" className="font-serif text-2xl">
          {c.originalLinksTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.summaryLinks}</p>
        <OriginalLinks event={event} lang={lang} copy={c} />
      </section>
      <ClaimsSlot event={event} lang={lang} copy={c} />
    </div>
  );
}

function claimRepeatsHeadline(
  item: ReaderHeadline | undefined,
  text: ReaderEventDetail["claims"][number]["text"],
): boolean {
  if (!item) return false;
  const line = (item.language === "en" ? text.en || text.zhHant : text.zhHant || text.en).trim();
  return line === item.title.trim();
}

function ClaimsSlot({
  event,
  lang,
  copy: c,
}: {
  event: ReaderEventDetail;
  lang: Lang;
  copy: Copy;
}) {
  const claims = event.claims
    .map((claim) => ({
      ...claim,
      source_ids: claim.source_ids.filter((sourceId) => {
        const item = event.headlines.find((headline) => headline.source_id === sourceId);
        return !claimRepeatsHeadline(item, claim.text);
      }),
    }))
    .filter((claim) => claim.source_ids.length > 0);
  const body =
    claims.length === 0 ? (
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.claimsSlot}</p>
    ) : (
      <>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.claimsNote}</p>
        <ul className="mt-3 space-y-4">
          {claims.map((claim) => (
            <li key={claim.id} className="space-y-3 text-sm leading-6">
              {claim.source_ids.map((sourceId) => {
                const item = event.headlines.find((headline) => headline.source_id === sourceId);
                const name = item ? textOf(lang, item.name) : sourceId;
                return (
                  <div key={sourceId} className="space-y-1">
                    <p className="font-medium">{name}</p>
                    <ClaimWording item={item} text={claim.text} translation={claim.zh_translation} highlights={claim.highlights} copy={c} />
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
    );
  if (claims.length === 0) {
    return (
      <details id="claims-slot" className="reader-details detail-block">
        <summary className="fold-summary" id="claims-heading">
          {c.claimsTitle}
        </summary>
        {body}
      </details>
    );
  }
  return (
    <section id="claims-slot" data-slot="claims" aria-labelledby="claims-heading" className="reader-panel detail-block px-4 py-5 sm:px-6">
      <p className="page-kicker">{c.claimsTitle}</p>
      <h2 id="claims-heading" className="mt-1 font-serif text-2xl">
        {c.claimsTitle}
      </h2>
      {body}
    </section>
  );
}

function ClaimWording({
  item,
  text,
  translation,
  highlights,
  copy: c,
}: {
  item: ReaderHeadline | undefined;
  text: ReaderEventDetail["claims"][number]["text"];
  translation: string | null;
  highlights: readonly string[];
  copy: Copy;
}) {
  if (item?.language === "en") {
    const zh = reliableTraditionalSummary(text.zhHant);
    const english = text.en || text.zhHant;
    return (
      <div className="space-y-2">
        {zh ? (
          <FoldText label={c.zhSummaryLabel}>
            <p className="claim-quote">{zh}</p>
          </FoldText>
        ) : null}
        <FoldText label={c.originalWording}>
          <p className="claim-quote" lang="en">
            <HighlightedText text={english} phrases={highlights} />
          </p>
        </FoldText>
        <FoldText label={c.translationLabel}>
          {translation ? (
            <p className="text-sm leading-6">
              <span lang="zh-Hant">{translation}</span>
            </p>
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">{c.translationMissing}</p>
          )}
        </FoldText>
      </div>
    );
  }
  const line = item ? originalText(item.language, text) : textOf("zhHant", text);
  return (
    <FoldText label={c.zhOriginalLabel}>
      <p className="claim-quote" lang={item?.language}>
        <HighlightedText text={line} phrases={highlights} />
      </p>
    </FoldText>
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
