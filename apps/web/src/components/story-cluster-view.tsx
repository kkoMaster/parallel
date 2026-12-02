import {
  SOURCE_TYPES,
  heatByType,
  sourceTypeLabel,
  type Catalog,
  type CoverageState,
  type StoryCluster,
} from "@parallel/shared";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SourceTypeBadge } from "@/components/source-type-badge";
import { copy, textOf, type Lang } from "@/lib/copy";
import { formatSampleTime } from "@/lib/format";

const catalogFile = "services/api/src/catalog.ts";

export function StoryClusterView({
  catalog,
  cluster,
  lang,
}: {
  catalog: Catalog;
  cluster: StoryCluster;
  lang: Lang;
}) {
  const c = copy[lang];
  const sources = catalog.sources;
  const byId = new Map(sources.map((source) => [source.id, source]));
  const items = [...cluster.items].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  const heat = heatByType(cluster, sources);
  const headlines = new Set(items.map((item) => item.headline[lang].trim()));
  const coveredIds = new Set(items.map((item) => item.sourceId));
  const stateById = new Map(cluster.coverage?.map((entry) => [entry.sourceId, entry.state]));
  const hasFiltered = cluster.filtered.length > 0;

  return (
    <article className="space-y-10">
      <header className="space-y-4">
        <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
          {c.samplePill}
        </p>
        <h2 className="max-w-3xl font-serif text-3xl leading-tight text-balance sm:text-4xl">
          {textOf(lang, cluster.title)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {c.updated}{" "}
          <time dateTime={cluster.updatedAt}>{formatSampleTime(cluster.updatedAt, lang)}</time>
          <span className="text-muted-foreground"> · UTC+8</span>
        </p>
        <p className="border-l-2 border-primary pl-3 text-sm text-muted-foreground">{c.fictional}</p>
        <p className="max-w-3xl text-base leading-7">{textOf(lang, cluster.summary)}</p>
        <p className="text-sm text-muted-foreground">{c.summaryNote}</p>
      </header>

      <section aria-labelledby="heat-heading" className="space-y-3">
        <SectionKicker index="01" id="heat-heading" title={c.heatTitle} />
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4 xl:grid-cols-7">
          {SOURCE_TYPES.map((type) => (
            <li key={type} className="bg-card px-3 py-3">
              <p className="text-xs text-muted-foreground">{textOf(lang, sourceTypeLabel[type])}</p>
              <p className="mt-1 font-serif text-3xl tabular-nums">{heat[type]}</p>
            </li>
          ))}
        </ul>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.heatNote}</p>
      </section>

      <section aria-labelledby="headlines-heading" className="space-y-3">
        <SectionKicker
          index="02"
          id="headlines-heading"
          title={`${c.headlinesTitle} · ${items.length}`}
        />
        {headlines.size > 1 ? (
          <p className="max-w-3xl text-sm leading-6">{c.headlinesDiffer}</p>
        ) : null}
        <p className="text-sm text-muted-foreground">{c.timeOrder}</p>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{c.none}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const source = byId.get(item.sourceId);
              if (!source) return null;
              const name = textOf(lang, source.name);
              return (
                <li key={item.sourceId}>
                  <Card className="h-full shadow-none">
                    <CardContent className="flex h-full flex-col gap-3 pt-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <SourceTypeBadge type={source.type} lang={lang} />
                        <span className="text-sm">{name}</span>
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        <time dateTime={item.publishedAt}>{formatSampleTime(item.publishedAt, lang)}</time>
                      </p>
                      <h4 className="font-serif text-xl leading-snug text-balance">
                        {textOf(lang, item.headline)}
                      </h4>
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        {c.excerptLabel}
                      </p>
                      <p className="text-sm leading-6 text-foreground/90">{textOf(lang, item.excerpt)}</p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${c.sampleOriginal}: ${name}`}
                        className="mt-auto inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
                      >
                        {c.sampleOriginal}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="coverage-heading" className="space-y-3">
        <SectionKicker index="03" id="coverage-heading" title={c.coverageTitle} />
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.coverageNote}</p>
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {SOURCE_TYPES.map((type) => {
            const ofType = sources.filter((source) => source.type === type);
            const namesFor = (state: CoverageState) =>
              ofType
                .filter((source) => coverageStateOf(source.id, stateById, coveredIds) === state)
                .map((source) => textOf(lang, source.name));
            return (
              <li key={type} className="grid gap-3 px-4 py-4 lg:grid-cols-[9rem_1fr_1fr_1fr] lg:items-start">
                <SourceTypeBadge type={type} lang={lang} />
                {ofType.length === 0 ? (
                  <p className="text-sm text-muted-foreground lg:col-span-3">{c.noneOfType}</p>
                ) : (
                  <>
                    <NameList label={c.seen} names={namesFor("seen")} empty={c.none} lang={lang} />
                    <NameList label={c.notSeen} names={namesFor("not_seen")} empty={c.none} lang={lang} />
                    <NameList label={c.unverified} names={namesFor("unverified")} empty={c.none} lang={lang} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {hasFiltered ? (
      <section aria-labelledby="filtered-heading" className="space-y-3">
        <SectionKicker index="04" id="filtered-heading" title={c.filteredTitle} />
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{c.filteredNote}</p>
        {cluster.filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">{c.filteredEmpty}</p>
        ) : (
          <ul className="space-y-3">
            {cluster.filtered.map((item) => {
              const source = byId.get(item.sourceId);
              const name = source ? textOf(lang, source.name) : item.sourceId;
              return (
                <li key={item.sourceId}>
                  <Card className="bg-muted/60 shadow-none">
                    <CardContent className="space-y-2 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{c.advertorial}</Badge>
                        {source ? <SourceTypeBadge type={source.type} lang={lang} /> : null}
                        <span className="text-sm">{name}</span>
                      </div>
                      <p className="font-serif text-lg leading-snug">{textOf(lang, item.headline)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        <time dateTime={item.publishedAt}>{formatSampleTime(item.publishedAt, lang)}</time>
                      </p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${c.sampleOriginal}: ${name}`}
                        className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
                      >
                        {c.sampleOriginal}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      ) : null}

      <Separator />

      <section aria-labelledby="sources-heading" className="space-y-3">
        <SectionKicker index={hasFiltered ? "05" : "04"} id="sources-heading" title={`${c.sourcesTitle} · ${sources.length}`} />
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          {c.sourcesNote}{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-[0.85em]">{catalogFile}</code>
        </p>
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {sources.map((source) => {
            const name = textOf(lang, source.name);
            return (
              <li key={source.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceTypeBadge type={source.type} lang={lang} />
                  <span className="text-sm">{name}</span>
                </div>
                <a
                  href={source.homepage}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${c.sampleHomepage}: ${name}`}
                  className="inline-flex min-h-11 items-center text-sm underline decoration-border underline-offset-4 hover:decoration-foreground"
                >
                  {c.sampleHomepage}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}

function coverageStateOf(
  sourceId: string,
  states: Map<string, CoverageState>,
  coveredIds: Set<string>,
): CoverageState {
  const listed = states.get(sourceId);
  if (listed) return listed;
  return coveredIds.has(sourceId) ? "seen" : "not_seen";
}

function SectionKicker({ index, id, title }: { index: string; id: string; title: string }) {
  return (
    <h3 id={id} className="flex items-baseline gap-3 font-serif text-2xl">
      <span className="text-sm tabular-nums text-muted-foreground">{index}</span>
      {title}
    </h3>
  );
}

function NameList({
  label,
  names,
  empty,
  lang,
}: {
  label: string;
  names: string[];
  empty: string;
  lang: Lang;
}) {
  const separator = lang === "zhHant" ? "、" : ", ";
  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 text-sm leading-6">{names.length > 0 ? names.join(separator) : empty}</p>
    </div>
  );
}
