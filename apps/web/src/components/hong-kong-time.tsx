"use client";

import { formatHongKongAbsolute, formatHongKongRelative, type ReaderLang } from "@parallel/shared";

export function HongKongTime({
  iso,
  lang,
  withRelative = false,
}: {
  iso: string;
  lang: ReaderLang;
  withRelative?: boolean;
}) {
  const absolute = formatHongKongAbsolute(iso, lang);
  const relative = withRelative ? formatHongKongRelative(iso, lang, new Date()) : null;

  return (
    <time dateTime={iso}>
      <span className="tabular-nums">{absolute}</span>
      {relative ? <span className="ml-2 text-muted-foreground">{relative}</span> : null}
    </time>
  );
}
