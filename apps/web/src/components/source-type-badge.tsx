import { sourceTypeLabel, type SourceType } from "@parallel/shared";
import { Badge } from "@/components/ui/badge";
import type { Lang } from "@/lib/copy";

const tone: Record<SourceType, string> = {
  government: "h-auto min-h-6 bg-stone-200 py-0.5 text-stone-900 hover:bg-stone-200",
  public_broadcaster: "h-auto min-h-6 bg-sky-100 py-0.5 text-sky-950 hover:bg-sky-100",
  newspaper: "h-auto min-h-6 bg-amber-100 py-0.5 text-amber-950 hover:bg-amber-100",
  independent_media: "h-auto min-h-6 bg-emerald-100 py-0.5 text-emerald-950 hover:bg-emerald-100",
};

export function SourceTypeBadge({ type, lang }: { type: SourceType; lang: Lang }) {
  return (
    <Badge variant="secondary" className={tone[type]}>
      {sourceTypeLabel[type][lang]}
    </Badge>
  );
}
