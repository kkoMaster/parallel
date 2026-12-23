import { SOURCE_TYPES, sourceTypeLabel, type ReaderCoverageCounts } from "@parallel/shared";
import { countPair, textOf, type Lang } from "@/lib/reader-copy";

export function CoverageMarks({
  counts,
  lang,
  seenOnly = false,
}: {
  counts: ReaderCoverageCounts;
  lang: Lang;
  seenOnly?: boolean;
}) {
  return (
    <ul className="flex flex-wrap gap-2">
      {SOURCE_TYPES.map((type) => {
        const seen = counts.by_type[type].seen;
        const total = counts.by_type[type].total;
        if (total === 0 || (seenOnly && seen === 0)) return null;
        return (
          <li key={type} className="coverage-chip tabular-nums" data-seen={seen > 0 ? "true" : "false"}>
            <span className="chip-mark" aria-hidden="true" />
            <span>{textOf(lang, sourceTypeLabel[type])}</span>
            <span className="coverage-meter" aria-hidden="true">
              <span style={{ width: `${total === 0 ? 0 : Math.round((seen / total) * 100)}%` }} />
            </span>
            <span>{countPair(lang, seen, total)}</span>
          </li>
        );
      })}
    </ul>
  );
}
