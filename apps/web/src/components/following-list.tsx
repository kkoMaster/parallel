"use client";

import Link from "next/link";
import { useState } from "react";
import { FoldText } from "@/components/fold-text";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy } from "@/lib/reader-copy";
import { isFollowList } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function FollowingList() {
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const state = useReader("/backend/v1/following", isFollowList, attempt);

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "error" || state.status === "not_found") {
    return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (state.data.threads.length === 0) {
    return <EmptyBlock title={c.followingTitle} body={c.followingEmpty} />;
  }

  return (
    <section aria-labelledby="following-heading" className="space-y-6">
      <header className="max-w-3xl space-y-2">
        <p className="page-kicker">{c.navFollowing}</p>
        <h2 id="following-heading" className="font-serif text-[2.15rem] tracking-tight sm:text-[2.6rem]">
          {c.followingTitle}
        </h2>
        <details className="reader-details reading-notes">
          <summary className="fold-summary">{c.readingNotes}</summary>
          <div className="reading-notes-body">
            <p>{c.followingNote}</p>
            <p>{c.translationNote}</p>
            <p>{c.activityNote}</p>
          </div>
        </details>
      </header>
      <ol className="space-y-4">
        {state.data.threads.map((thread) => (
          <li key={thread.id} className="event-card space-y-3" style={{ ["--stagger" as string]: "0" }}>
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="status-mark status-seen">
                <span className="status-glyph" aria-hidden="true" />
                {thread.status === "following" ? c.followingStatus : c.concludedStatus}
              </span>
              <span className="text-muted-foreground">{c.itemCount(thread.item_count)}</span>
            </p>
            {thread.latest_language === "en" && thread.latest_zh_translation ? (
              <>
                <p className="brief-translation-label">{c.translationLabel}</p>
                <p lang="zh-Hant" className="font-serif text-[1.45rem] leading-snug tracking-tight sm:text-[1.7rem]">
                  {thread.latest_zh_translation}
                </p>
                <FoldText label={c.englishTitleLabel}>
                  <p lang="en" className="text-sm leading-6">
                    {thread.latest_title}
                  </p>
                </FoldText>
              </>
            ) : thread.latest_language === "en" ? (
              <FoldText label={c.englishTitleLabel}>
                <p lang="en" className="font-serif text-[1.45rem] leading-snug tracking-tight sm:text-[1.7rem]">
                  {thread.latest_title}
                </p>
              </FoldText>
            ) : (
              <p lang={thread.latest_language} className="font-serif text-[1.45rem] leading-snug tracking-tight sm:text-[1.7rem]">
                {thread.latest_title}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {c.latestPublished}{" "}
              {thread.latest_published_at ? (
                <HongKongTime iso={thread.latest_published_at} lang={lang} withRelative />
              ) : (
                c.noPublished
              )}
            </p>
            <p>
              <Link href={`/following/${thread.id}`} className="compare-cta">
                {c.openFollow}
                <span aria-hidden="true">→</span>
              </Link>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
