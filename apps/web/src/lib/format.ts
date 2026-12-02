import type { Lang } from "@/lib/copy";

const SAMPLE_ZONE = "Asia/Hong_Kong";

export function formatSampleTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "zhHant" ? "zh-Hant-HK" : "en-GB", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: SAMPLE_ZONE,
  }).format(date);
}
