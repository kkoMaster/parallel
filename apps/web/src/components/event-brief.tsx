"use client";

import type { ReaderBrief } from "@parallel/shared";
import { FoldText } from "@/components/fold-text";
import { HighlightedText } from "@/components/highlighted-text";
import { copy, textOf, type Copy, type Lang } from "@/lib/reader-copy";

export function EventBrief({
  brief,
  lang,
  compact = false,
}: {
  brief: ReaderBrief;
  lang: Lang;
  compact?: boolean;
}) {
  const c = copy[lang];
  return (
    <section className={compact ? "event-brief event-brief-compact" : "event-brief"} aria-label={c.summaryTitle}>
      <p className="page-kicker">{c.summaryTitle}</p>
      <p className="event-brief-basis">{basisNote(brief, c)}</p>
      {brief.accounts.some((account) => account.highlights.length > 0) ? <p className="claim-diff-legend">{c.highlightNote}</p> : null}
      {brief.basis === "excerpts" ? <BriefLine text={brief.text} language={brief.language} translation={brief.zh_translation} highlights={brief.accounts[0]?.highlights ?? []} copy={c} /> : null}
      {brief.basis === "differ" || brief.basis === "headlines" ? (
        <ul className="event-brief-accounts">
          {(compact ? brief.accounts.slice(0, 2) : brief.accounts).map((account) => (
            <li key={`${account.source_id}-${account.url}`}>
              <p className="text-sm font-medium">{textOf(lang, account.name)}</p>
              <BriefLine text={account.text} language={account.language} translation={account.zh_translation} highlights={account.highlights} copy={c} />
              <a href={account.url} target="_blank" rel="noopener noreferrer" className="reader-link inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4">
                {c.openOriginal}
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {brief.basis === "excerpts"
        ? brief.accounts.slice(0, 1).map((account) => (
            <a
              key={account.url}
              href={account.url}
              target="_blank"
              rel="noopener noreferrer"
              className="reader-link inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4"
            >
              {textOf(lang, account.name)} · {c.openOriginal}
              <span aria-hidden="true"> ↗</span>
            </a>
          ))
        : null}
      {compact && brief.accounts.length > 2 && (brief.basis === "differ" || brief.basis === "headlines") ? (
        <p className="text-sm text-muted-foreground">{c.briefMore(brief.accounts.length - 2)}</p>
      ) : null}
    </section>
  );
}

function BriefLine({
  text,
  language,
  translation,
  highlights,
  copy: c,
}: {
  text: string;
  language: "zh-Hant" | "en" | null;
  translation: string | null;
  highlights: readonly string[];
  copy: Copy;
}) {
  if (language === "en") {
    return (
      <div className="space-y-2">
        <FoldText label={c.originalWording}>
          <p className="claim-quote text-sm" lang="en">
            <HighlightedText text={text} phrases={highlights} />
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
  return (
    <FoldText label={c.zhOriginalLabel}>
      <p className="claim-quote">
        <HighlightedText text={text} phrases={highlights} />
      </p>
    </FoldText>
  );
}

function basisNote(brief: ReaderBrief, c: Copy): string {
  if (brief.basis === "excerpts") return c.briefFromExcerpt;
  if (brief.basis === "differ") return c.briefDiffer;
  if (brief.basis === "headlines") return c.briefFromHeadlines;
  return c.briefInsufficient;
}
