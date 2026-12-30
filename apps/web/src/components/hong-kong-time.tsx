"use client";

import { formatHongKongAbsolute, formatHongKongDate, formatHongKongRelative, type ReaderLang } from "@parallel/shared";

export function HongKongTime({
  iso,
  lang,
  withRelative = false,
  dateOnly = false,
}: {
  iso: string;
  lang: ReaderLang;
  withRelative?: boolean;
  dateOnly?: boolean;
}) {
  const absolute = dateOnly ? formatHongKongDate(iso, lang) : formatHongKongAbsolute(iso, lang);
  const relative = withRelative && !dateOnly ? formatHongKongRelative(iso, lang, new Date()) : null;

  return (
    <time dateTime={iso}>
      <span className="tabular-nums">{absolute}</span>
      {relative ? <span className="text-muted-foreground"> · {relative}</span> : null}
    </time>
  );
}
