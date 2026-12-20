"use client";

import type { ReaderFollowDetail, ReaderFollowItem } from "@parallel/shared";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";
import { isFollowDetail } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function FollowingDetail() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader(
    id ? `/backend/v1/following/${encodeURIComponent(id)}` : null,
    isFollowDetail,
    attempt,
  );

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "not_found") return <EmptyBlock title={c.notFoundTitle} body={c.notFoundBody} />;
  if (state.status === "error") return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;

  const thread = state.data;
  return (
    <article className="space-y-6">
      <header className="reader-panel detail-block space-y-3 px-4 py-4 sm:px-6 sm:py-5">
        <p>
          <Link href="/following" className="reader-link inline-flex min-h-11 items-center text-sm underline decoration-border underline-offset-4">
            {c.backToFollowing}
          </Link>
        </p>
        <p className="page-kicker">{thread.status === "following" ? c.followingStatus : c.concludedStatus}</p>
        <h2 lang={thread.latest_language} className="font-serif text-[1.7rem] leading-snug tracking-tight sm:text-3xl">
          {thread.latest_title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {c.latestPublished}{" "}
          {thread.latest_published_at ? <HongKongTime iso={thread.latest_published_at} lang={lang} withRelative /> : c.noPublished}
        </p>
        <p className="text-sm">
          <span className="text-muted-foreground">{c.activityLabel}</span>{" "}
          <span className="tabular-nums">{thread.activity.toFixed(2)}</span>
        </p>
        <p className="text-sm leading-6 text-muted-foreground">{c.activityNote}</p>
      </header>

      <Timeline title={c.timelineTitle} items={thread.timeline} lang={lang} copy={c} />
      <Coverage thread={thread} lang={lang} copy={c} />
      <Claims thread={thread} lang={lang} copy={c} />
      <Report thread={thread} lang={lang} copy={c} />
    </article>
  );
}

function usableExcerpt(excerpt: string): string | null {
  const text = excerpt.replaceAll("&mdash;", "—").replaceAll("&ndash;", "–").trim();
  if (!text || text === "（這個 feed 項目沒有短摘。）" || text === "(This feed item did not include an excerpt.)") {
    return null;
  }
  return text;
}

function Timeline({
  title,
  items,
  lang,
  copy: c,
}: {
  title: string;
  items: ReaderFollowItem[];
  lang: Lang;
  copy: Copy;
}) {
  return (
    <section className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6">
      <h2 className="font-serif text-3xl tracking-tight">{title}</h2>
      <ol className="divide-y divide-border">
        {items.map((item, index) => (
          <li key={`${item.source_id}-${item.url}`} className="grid gap-2 py-4 sm:grid-cols-[2.4rem_minmax(0,1fr)]">
            <p className="headline-index tabular-nums" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </p>
            <div className="space-y-2">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <SourceTypeBadge type={item.source_type} lang={lang} />
                <span className="font-medium">{textOf(lang, item.name)}</span>
                <HongKongTime iso={item.published_at} lang={lang} />
              </p>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="reader-link block font-serif text-[1.35rem] leading-snug">
                <span lang={item.language}>{item.title}</span>
              </a>
              {usableExcerpt(item.excerpt) ? <p className="claim-quote text-sm">{usableExcerpt(item.excerpt)}</p> : null}
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4">
                {c.openOriginal}
                <span aria-hidden="true"> ↗</span>
              </a>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Coverage({ thread, lang, copy: c }: { thread: ReaderFollowDetail; lang: Lang; copy: Copy }) {
  return (
    <section className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6">
      <h2 className="font-serif text-3xl tracking-tight">{c.coverageTitle}</h2>
      <ul className="divide-y divide-border">
        {thread.coverage.map((row) => (
          <li key={row.source_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>{textOf(lang, row.name)}</span>
            <span className={`status-mark status-${row.status}`}>
              <span className="status-glyph" aria-hidden="true" />
              {c.status[row.status]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Claims({ thread, lang, copy: c }: { thread: ReaderFollowDetail; lang: Lang; copy: Copy }) {
  return (
    <section className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6">
      <h2 className="font-serif text-3xl tracking-tight">{c.claimsTitle}</h2>
      {thread.claims.length === 0 ? (
        <p className="text-sm leading-6 text-muted-foreground">{c.claimsSlot}</p>
      ) : (
        <ul className="space-y-4">
          {thread.claims.map((claim) => (
            <li key={claim.id} className="space-y-2">
              <p className="claim-quote">{lang === "en" ? claim.text.en || claim.text.zhHant : claim.text.zhHant || claim.text.en}</p>
              <p className="text-sm text-muted-foreground">
                {claim.source_ids
                  .map((sourceId) => {
                    const item = thread.timeline.find((entry) => entry.source_id === sourceId);
                    return item ? textOf(lang, item.name) : sourceId;
                  })
                  .join("、")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportBody({ thread, lang, copy: c }: { thread: ReaderFollowDetail; lang: Lang; copy: Copy }) {
  const gaps = thread.coverage.filter((row) => row.status !== "seen");
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="font-serif text-2xl">{c.reportCourse}</h3>
        <ol className="space-y-4">
          {thread.report.timeline.map((item) => (
            <li key={`course-${item.url}`} className="space-y-1">
              <p className="text-sm text-muted-foreground">
                {textOf(lang, item.name)} · <HongKongTime iso={item.published_at} lang={lang} />
              </p>
              <p lang={item.language} className="font-serif text-xl leading-snug">
                {item.title}
              </p>
              {usableExcerpt(item.excerpt) ? <p className="claim-quote text-sm">{usableExcerpt(item.excerpt)}</p> : null}
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4">
                {c.openOriginal}
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
      <section className="space-y-3">
        <h3 className="font-serif text-2xl">{c.reportHeadlines}</h3>
        <ul className="space-y-2">
          {thread.report.timeline.map((item) => (
            <li key={`headline-${item.url}`} className="text-sm leading-6">
              <span className="font-medium">{textOf(lang, item.name)}</span>
              <span className="text-muted-foreground"> · </span>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="reader-link underline decoration-border underline-offset-4">
                <span lang={item.language}>{item.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h3 className="font-serif text-2xl">{c.claimsTitle}</h3>
        {thread.report.claims.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">{c.claimsSlot}</p>
        ) : (
          <ul className="space-y-3">
            {thread.report.claims.map((claim) => (
              <li key={`report-${claim.id}`} className="space-y-1">
                <p className="text-sm font-medium">
                  {claim.source_ids
                    .map((sourceId) => {
                      const item = thread.timeline.find((entry) => entry.source_id === sourceId);
                      return item ? textOf(lang, item.name) : sourceId;
                    })
                    .join("、")}
                </p>
                <p className="claim-quote">
                  {lang === "en" ? claim.text.en || claim.text.zhHant : claim.text.zhHant || claim.text.en}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h3 className="font-serif text-2xl">{c.reportGaps}</h3>
        {gaps.length === 0 ? (
          <p className="text-sm leading-6">{c.reportNoGap}</p>
        ) : (
          <ul className="space-y-2">
            {gaps.map((row) => (
              <li key={`gap-${row.source_id}`} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{textOf(lang, row.name)}</span>
                <span className={`status-mark status-${row.status}`}>
                  <span className="status-glyph" aria-hidden="true" />
                  {row.status === "not_seen" ? c.reportMissing : c.reportUnverified}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h3 className="font-serif text-2xl">{c.reportLater}</h3>
        {thread.report.later.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">{c.reportNoLater}</p>
        ) : (
          <ol className="space-y-3">
            {thread.report.later.map((item) => (
              <li key={`later-${item.url}`} className="space-y-1">
                <p className="text-sm text-muted-foreground">
                  {textOf(lang, item.name)} · <HongKongTime iso={item.published_at} lang={lang} />
                </p>
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="reader-link font-serif text-lg leading-snug underline decoration-border underline-offset-4">
                  <span lang={item.language}>{item.title}</span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="space-y-2">
        <h3 className="font-serif text-2xl">{c.reportLinks}</h3>
        <ul className="space-y-1">
          {thread.report.timeline.map((item) => (
            <li key={`link-${item.url}`}>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4">
                {textOf(lang, item.name)} · {item.title}
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Report({ thread, lang, copy: c }: { thread: ReaderFollowDetail; lang: Lang; copy: Copy }) {
  return (
    <section className="reader-panel detail-block space-y-3 px-4 py-5 sm:px-6">
      <h2 className="font-serif text-3xl tracking-tight">{c.reportTitle}</h2>
      <p className="text-sm leading-6 text-muted-foreground">{c.reportNote}</p>
      {thread.report.status === "waiting" ? <p className="text-sm leading-6">{c.reportWaiting}</p> : null}
      {thread.report.status === "insufficient" ? <p className="text-sm leading-6">{c.reportInsufficient}</p> : null}
      {thread.report.status === "ready" ? <ReportBody thread={thread} lang={lang} copy={c} /> : null}
    </section>
  );
}
