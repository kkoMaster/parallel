"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { FoldText } from "@/components/fold-text";
import { KeptTail } from "@/components/kept-tail";
import { HongKongTime } from "@/components/hong-kong-time";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/reader-state";
import { copy, type Lang } from "@/lib/reader-copy";
import type { ReaderFollowSummary } from "@parallel/shared";
import { isFollowList } from "@/lib/reader-client";
import { useLang } from "@/lib/use-lang";
import { useReader } from "@/lib/use-reader";

export function FollowingList() {
  const { lang } = useLang();
  const c = copy[lang];
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const state = useReader("/backend/v1/following", isFollowList, attempt);

  if (state.status === "loading") return <LoadingBlock label={c.loading} />;
  if (state.status === "error" || state.status === "not_found") {
    return <ErrorBlock copy={c} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (state.data.threads.length === 0) {
    return <EmptyBlock title={c.followingTitle} body={c.followingEmpty} />;
  }

  const matched = state.data.threads.filter((thread) => followMatches(thread, query));

  return (
    <section aria-labelledby="following-heading" className="space-y-6">
      <header className="max-w-3xl space-y-2.5">
        <p className="page-kicker">{c.navFollowing}</p>
        <h2 id="following-heading" className="font-serif text-[2.15rem] font-semibold tracking-tight sm:text-[2.6rem]">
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
      <label className="event-search">
        <span className="sr-only">{c.searchLabel}</span>
        <Search className="event-search-icon size-4" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={c.searchPlaceholder}
        />
        {query.trim() ? (
          <button
            type="button"
            className="event-search-clear-icon"
            aria-label={c.searchClear}
            onClick={() => setQuery("")}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </label>
      <ol className="space-y-4">
        {matched.map((thread, index) => (
          <li
            key={thread.id}
            className={`event-card space-y-3 ${index < 6 ? "stagger-item" : ""}`}
            style={index < 6 ? ({ "--stagger": index } as CSSProperties) : undefined}
          >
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
                <p lang="zh-Hant" className="font-serif text-[1.45rem] leading-snug sm:text-[1.7rem]">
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
                <p lang="en" className="font-serif text-[1.45rem] leading-snug sm:text-[1.7rem]">
                  {thread.latest_title}
                </p>
              </FoldText>
            ) : (
              <p lang={thread.latest_language} className="font-serif text-[1.45rem] leading-snug sm:text-[1.7rem]">
                {thread.latest_title}
              </p>
            )}
            <FollowAccount thread={thread} lang={lang} />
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
                <span>{c.openFollow}</span>
                <ArrowRight className="cta-arrow size-4" aria-hidden="true" />
              </Link>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function followMatches(thread: ReaderFollowSummary, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  return [thread.latest_title, thread.latest_zh_translation ?? "", thread.latest_account ?? "", thread.latest_account_zh_translation ?? ""]
    .join("\n")
    .toLocaleLowerCase()
    .includes(needle);
}

function FollowAccount({ thread, lang }: { thread: ReaderFollowSummary; lang: Lang }) {
  const c = copy[lang];
  const text =
    thread.latest_account_language === "en" ? thread.latest_account_zh_translation : thread.latest_account;
  if (!text) return null;
  return (
    <p className="card-account" lang="zh-Hant">
      {thread.latest_account_language === "en" ? <span className="brief-translation-label">{c.translationLabel}</span> : null}
      <KeptTail text={shortFollowAccount(text)} />
    </p>
  );
}

function shortFollowAccount(text: string): string {
  const clean = text.trim();
  return clean.match(/^.*?[。！？.!?]/)?.[0]?.trim() ?? clean;
}
