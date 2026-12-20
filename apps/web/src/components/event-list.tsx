"use client";

import { type ReaderEventSummary } from "@parallel/shared";
import Link from "next/link";
import { useState } from "react";
import { CoverageMarks } from "@/components/coverage-marks";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, textOf } from "@/lib/reader-copy";
import { isEventList } from "@/lib/reader-client";
import { useCatalogMode } from "@/lib/use-catalog-mode";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function EventList() {
  const { lang } = useLang();
  const c = copy[lang];
  const mode = useCatalogMode();
  const [attempt, setAttempt] = useState(0);
  const state = useReader("/backend/v1/events", isEventList, attempt);
  const live = (state.status === "ready" ? state.data.origin : undefined) === "feeds" || mode === "feeds";
  const [visibleCount, setVisibleCount] = useState(40);

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "error" || state.status === "not_found") {
    return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (state.data.events.length === 0) {
    return <EmptyBlock title={c.noEventsTitle} body={live ? c.noEventsBodyLive : c.noEventsBody} />;
  }

  return (
    <section aria-labelledby="events-heading" className="space-y-6">
      <header className="max-w-3xl space-y-2">
        <h2 id="events-heading" className="font-serif text-3xl tracking-tight">
          {c.eventsTitle}
        </h2>
        <p className="text-sm leading-7 text-muted-foreground">{live ? c.liveNote : c.fictional}</p>
      </header>
      <div className="space-y-4">
        {state.data.events.slice(0, visibleCount).map((event) => (
          <EventCard key={event.id} event={event} lang={lang} />
        ))}
      </div>
      {visibleCount < state.data.events.length ? (
        <p>
          <button
            type="button"
            className="reader-link inline-flex min-h-11 items-center rounded-sm border border-border bg-card px-4 text-sm font-medium"
            onClick={() => setVisibleCount((count) => count + 40)}
          >
            {c.showMoreEvents}
          </button>
        </p>
      ) : null}
    </section>
  );
}

function EventCard({ event, lang }: { event: ReaderEventSummary; lang: "zhHant" | "en" }) {
  const c = copy[lang];
  const extra = event.headline_count - event.headlines.length;

  return (
    <article className="event-card space-y-4">
      <header className="space-y-3">
        <h3 className="text-base font-medium tabular-nums">
          {c.seenLine(event.seen, event.total, event.independent_seen)}
        </h3>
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
      <ol className="space-y-4">
        {event.headlines.map((item) => (
            <li key={item.source_id} className="space-y-1">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <SourceTypeBadge type={item.source_type} lang={lang} />
                <span className="font-medium">{textOf(lang, item.name)}</span>
              </p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="reader-link block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {item.language === "en" ? (
                  <span className="text-xs text-muted-foreground">{c.englishTitleLabel}</span>
                ) : null}
                <span lang={item.language} className="mt-1 block font-serif text-[1.35rem] leading-snug text-balance sm:text-2xl">
                  {item.title}
                </span>
                {item.zh_summary ? (
                  <span className="mt-2 block text-sm leading-6">
                    <span className="text-muted-foreground">{c.zhSummaryLabel}</span> {item.zh_summary}
                  </span>
                ) : null}
                <span className="mt-1 inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4">
                  {c.openOriginal}
                  <span aria-hidden="true"> ↗</span>
                </span>
              </a>
            </li>
        ))}
      </ol>
      <p>
        <Link
          href={`/events/${event.id}#headlines`}
          className="reader-link inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
        >
          {c.compareAll}
          {extra > 0 ? <span className="ml-2 font-normal text-muted-foreground">{c.moreHeadlines(extra)}</span> : null}
        </Link>
      </p>
    </article>
  );
}
