import { SOURCE_TYPES, sourceTypeLabel, type ReaderCoverageCounts } from "@parallel/shared";
import { countPair, textOf, type Lang } from "@/lib/reader-copy";

export function CoverageMarks({
  counts,
  lang,
}: {
  counts: ReaderCoverageCounts;
  lang: Lang;
}) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {SOURCE_TYPES.map((type) => (
        <li key={type} className="tabular-nums">
          <span>{textOf(lang, sourceTypeLabel[type])}</span>{" "}
          <span>{countPair(lang, counts.by_type[type].seen, counts.by_type[type].total)}</span>
        </li>
      ))}
    </ul>
  );
}
