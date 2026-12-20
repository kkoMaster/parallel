import { sourceTypeLabel, type SourceType } from "@parallel/shared";
import type { Lang } from "@/lib/reader-copy";

export function SourceTypeBadge({ type, lang }: { type: SourceType; lang: Lang }) {
  return <span className={`type-tag type-${type}`}>{sourceTypeLabel[type][lang]}</span>;
}
