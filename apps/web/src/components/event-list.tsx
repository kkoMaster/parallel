"use client";

import { type ReaderBrief, type ReaderEventSummary } from "@parallel/shared";
import Link from "next/link";
import { useState } from "react";
import { HighlightedText } from "@/components/highlighted-text";
import { FoldText } from "@/components/fold-text";
import { CoverageMarks } from "@/components/coverage-marks";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { leadHeadline } from "@/lib/lead-headline";
import { copy, textOf } from "@/lib/reader-copy";
import { isEventList, type ReaderEventList } from "@/lib/reader-client";
import { useCatalogMode } from "@/lib/use-catalog-mode";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function EventList({
  scope = "multi",
  initialData,
}: {
  scope?: "multi" | "single";
  initialData?: ReaderEventList;
}) {
  const { lang } = useLang();
  const c = copy[lang];
  const mode = useCatalogMode();
  const [attempt, setAttempt] = useState(0);
  const state = useReader(
    scope === "single" ? "/backend/v1/events?scope=single" : "/backend/v1/events",
    isEventList,
    attempt,
    initialData,
  );
  const live = (state.status === "ready" ? state.data.origin : undefined) === "feeds" || mode === "feeds";
  const [visibleCount, setVisibleCount] = useState(40);
  const [query, setQuery] = useState("");

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "error" || state.status === "not_found") {
    return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (state.data.events.length === 0) {
    return <EmptyBlock title={c.noEventsTitle} body={live ? c.noEventsBodyLive : c.noEventsBody} />;
  }

  return (
    <section aria-labelledby="events-heading" className="space-y-5 sm:space-y-7">
      <header className="max-w-3xl space-y-2">
        <p className="page-kicker">{c.pageKicker}</p>
        <h2 id="events-heading" className="font-serif text-[1.9rem] tracking-tight sm:text-[2.6rem]">
          {scope === "single" ? c.singleEventsTitle : c.eventsTitle}
        </h2>
        {scope === "single" || !live ? (
          <p className="text-[0.8125rem] leading-6 text-muted-foreground sm:text-sm sm:leading-7">
            {scope === "single" ? c.singleEventsNote : c.fictional}
          </p>
        ) : null}
        {scope === "multi" ? (
          <details className="reader-details reading-notes">
            <summary className="fold-summary">{c.readingNotes}</summary>
            <div className="reading-notes-body">
              <p>{c.multiEventsNote}</p>
              <p>{c.translationNote}</p>
              <p>{c.highlightNote}</p>
              {(state.data.single_count ?? 0) > 0 ? (
                <p>
                  <Link href="/single" className="reader-link underline decoration-border underline-offset-4">
                    {c.singleEventsLink(state.data.single_count ?? 0)}
                  </Link>
                </p>
              ) : null}
            </div>
          </details>
        ) : (
          <>
            <details className="reader-details reading-notes">
              <summary className="fold-summary">{c.readingNotes}</summary>
              <div className="reading-notes-body">
                <p>{c.translationNote}</p>
                <p>{c.highlightNote}</p>
              </div>
            </details>
            <p>
              <Link href="/" className="reader-link text-sm underline decoration-border underline-offset-4">
                {c.backToMultiEvents}
              </Link>
            </p>
          </>
        )}
      </header>
      {scope === "multi" && (state.data.single_count ?? 0) > 0 ? (
        <p className="single-source-link">
          <Link href="/single" className="reader-link text-sm underline decoration-border underline-offset-4">
            {c.singleEventsLink(state.data.single_count ?? 0)}
          </Link>
        </p>
      ) : null}
      <label className="event-search">
        <span className="sr-only">{c.searchLabel}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setVisibleCount(40);
          }}
          placeholder={c.searchPlaceholder}
        />
      </label>
      {query.trim() ? (
        <div className="search-status">
          <p className="text-sm text-muted-foreground">{c.searchCount(matchedEvents(state.data.events, query).length)}</p>
          <button type="button" className="search-clear" onClick={() => setQuery("")}>
            {c.searchClear}
          </button>
        </div>
      ) : null}
      {query.trim() && matchedEvents(state.data.events, query).length === 0 ? (
        <div className="search-empty">
          <p>{c.searchEmpty}</p>
          <button type="button" className="search-clear" onClick={() => setQuery("")}>
            {c.searchClear}
          </button>
        </div>
      ) : null}
      <div className="space-y-5">
        {matchedEvents(state.data.events, query).slice(0, visibleCount).map((event, index) => (
          <EventCard key={event.id} event={event} lang={lang} index={index} />
        ))}
      </div>
      {visibleCount < matchedEvents(state.data.events, query).length ? (
        <p>
          <button
            type="button"
            className="more-events"
            onClick={() => setVisibleCount((count) => count + 40)}
          >
            {c.showMoreEvents}
          </button>
        </p>
      ) : null}
    </section>
  );
}

function matchedEvents(events: readonly ReaderEventSummary[], query: string): ReaderEventSummary[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [...events];
  return events.filter((event) => eventSearchText(event).includes(needle));
}

function eventSearchText(event: ReaderEventSummary): string {
  const parts = [
    event.brief.text,
    event.brief.zh_translation ?? "",
    ...event.headlines.flatMap((item) => [item.title, item.zh_translation ?? "", textOf("zhHant", item.name), textOf("en", item.name)]),
  ];
  return parts.join("\n").toLocaleLowerCase();
}

function CardAccount({
  brief,
  lang,
  lead,
}: {
  brief: ReaderBrief;
  lang: "zhHant" | "en";
  lead: string;
}) {
  const c = copy[lang];
  const text = brief.language === "en" ? brief.zh_translation : brief.text;
  if (!text || text.trim() === lead.trim()) return null;
  return (
    <p className="card-account" lang="zh-Hant">
      {brief.language === "en" ? <span className="brief-translation-label">{c.translationLabel}</span> : null}
      {text}
    </p>
  );
}

function EventCard({
  event,
  lang,
  index,
}: {
  event: ReaderEventSummary;
  lang: "zhHant" | "en";
  index: number;
}) {
  const c = copy[lang];
  const extra = event.headline_count - event.headlines.length;
  const lead = leadHeadline(event.headlines);
  const leadSource = event.headlines.find((item) => item.source_id === lead?.sourceId);

  return (
    <article className="event-card space-y-4" style={{ ["--stagger" as string]: String(Math.min(index, 8)) }}>
      {lead && leadSource ? (
        <div className="event-scan">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <SourceTypeBadge type={leadSource.source_type} lang={lang} />
            <span className="font-medium">{textOf(lang, leadSource.name)}</span>
            {lead.translated ? <span className="brief-translation-label">{c.translationLabel}</span> : null}
          </p>
          <Link href={`/events/${event.id}`} className="reader-link">
            <span lang={lead.language} className="event-scan-title">
              {lead.text}
            </span>
          </Link>
          <CardAccount brief={event.brief} lang={lang} lead={lead.text} />
          {lead.translated ? (
            <FoldText label={c.englishTitleLabel}>
              <a
                href={leadSource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="reader-link block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span lang="en" className="headline-text block font-serif leading-snug tracking-tight">
                  <HighlightedText text={leadSource.title} phrases={leadSource.highlights} />
                </span>
              </a>
            </FoldText>
          ) : null}
          <a
            href={leadSource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
          >
            {c.openOriginal}
            <span aria-hidden="true"> ↗</span>
          </a>
          <p>
            <Link href={`/events/${event.id}#headlines`} className="compare-cta">
              {c.compareAll}
              <span aria-hidden="true">→</span>
            </Link>
          </p>
        </div>
      ) : null}
      <header className="event-meta">
        <p className="event-count">
          <span className="text-xs font-medium tracking-[0.14em] text-muted-foreground">
            {lang === "zhHant" ? "已見" : "Seen"}
          </span>
          <span className="event-count-num tabular-nums">
            {event.seen}
            <span className="text-muted-foreground">／{event.total}</span>
          </span>
          <span className="text-sm text-muted-foreground">
            {lang === "zhHant" ? `媒體 ${event.media_outlets} 間` : `${event.media_outlets} media outlets`}
          </span>
        </p>
        <p className="sr-only">{c.seenLine(event.seen, event.total, event.media_outlets)}</p>
        <p className="text-sm leading-6">
          <span className="block text-xs tracking-[0.12em] text-muted-foreground">{c.latestPublished}</span>
          {event.latest_published_at ? (
            <HongKongTime iso={event.latest_published_at} lang={lang} withRelative />
          ) : (
            c.noPublished
          )}
          <span className="text-muted-foreground"> · {c.hongKong}</span>
        </p>
      </header>
      <ol className="headline-stack">
        {event.headlines.filter((item) => item.source_id !== lead?.sourceId).map((item) => (
          <li key={item.source_id} className="headline-item space-y-1">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <SourceTypeBadge type={item.source_type} lang={lang} />
              <span className="font-medium">{textOf(lang, item.name)}</span>
            </p>
            {item.language === "en" ? (
              <FoldText label={c.englishTitleLabel}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="reader-link block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <span lang={item.language} className="headline-text block font-serif leading-snug tracking-tight">
                    <HighlightedText text={item.title} phrases={item.highlights} />
                  </span>
                </a>
              </FoldText>
            ) : (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="reader-link block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span lang={item.language} className="headline-text block font-serif leading-snug tracking-tight">
                  <HighlightedText text={item.title} phrases={item.highlights} />
                </span>
              </a>
            )}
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
            {item.zh_summary ? (
              <FoldText label={c.zhSummaryLabel}>
                <p className="text-sm leading-6">{item.zh_summary}</p>
              </FoldText>
            ) : null}
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
            >
              {c.openOriginal}
              <span aria-hidden="true"> ↗</span>
            </a>
          </li>
        ))}
      </ol>
      <div className="event-card-foot space-y-3">
        <CoverageMarks counts={event} lang={lang} seenOnly />
        <p className="flex flex-wrap items-center gap-3">
          <Link href={`/events/${event.id}#headlines`} className="compare-cta">
            {c.compareAll}
            <span aria-hidden="true">→</span>
          </Link>
          {extra > 0 ? <span className="text-sm text-muted-foreground">{c.moreHeadlines(extra)}</span> : null}
        </p>
      </div>
    </article>
  );
}
