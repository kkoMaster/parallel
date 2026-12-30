export type ReaderLang = "zhHant" | "en";

const HONG_KONG = "Asia/Hong_Kong";

/** Hong Kong calendar date, used when the source published a date and no clock time. */
export function formatHongKongDate(iso: string, lang: ReaderLang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "zhHant" ? "zh-Hant-HK" : "en-GB", {
    year: "numeric",
    month: lang === "zhHant" ? "long" : "short",
    day: "numeric",
    timeZone: HONG_KONG,
  }).format(date);
}

/** Absolute Hong Kong wall time. Relative wording is a separate, optional line. */
export function formatHongKongAbsolute(iso: string, lang: ReaderLang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "zhHant" ? "zh-Hant-HK" : "en-GB", {
    year: "numeric",
    month: lang === "zhHant" ? "long" : "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: HONG_KONG,
  }).format(date);
}

/**
 * Secondary relative time.
 * 「剛剛」 / "Just now" is only for an age under one minute.
 * Anything older than about 60 minutes must not use that wording.
 * Future timestamps return null so the UI keeps the absolute time alone.
 */
export function formatHongKongRelative(iso: string, lang: ReaderLang, now: Date): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const deltaMs = now.getTime() - date.getTime();
  if (deltaMs < 0) return null;

  const minutes = Math.floor(deltaMs / 60_000);
  if (minutes < 1) return lang === "zhHant" ? "剛剛" : "Just now";
  if (minutes < 60) {
    return lang === "zhHant" ? `${minutes} 分鐘前` : `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return lang === "zhHant" ? `${hours} 小時前` : `${hours} hr ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return lang === "zhHant" ? `${days} 日前` : `${days} days ago`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return lang === "zhHant" ? `${months} 個月前` : `${months} months ago`;
  }

  const years = Math.floor(days / 365);
  return lang === "zhHant" ? `${years} 年前` : `${years} years ago`;
}
