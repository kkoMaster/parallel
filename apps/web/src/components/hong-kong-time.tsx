"use client";

import { useEffect, useState } from "react";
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
  // Relative wording depends on the current clock. Keep the first paint on the
  // absolute Hong Kong time so the server HTML and the browser HTML match.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!withRelative || dateOnly) return;
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, [withRelative, dateOnly]);

  const relative = withRelative && !dateOnly && now ? formatHongKongRelative(iso, lang, now) : null;

  return (
    <time dateTime={iso}>
      <span className="tabular-nums">{absolute}</span>
      {relative ? <span className="text-muted-foreground"> · {relative}</span> : null}
    </time>
  );
}
