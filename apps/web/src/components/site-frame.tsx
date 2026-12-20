"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { copy } from "@/lib/reader-copy";
import { useCatalogMode } from "@/lib/use-catalog-mode";
import { useLang } from "@/lib/use-lang";

const catalogFile = "services/api/src/catalog.ts";
const rosterFile = "docs/sources.yaml";

export function SiteFrame({ children }: { children: ReactNode }) {
  const { lang, choose } = useLang();
  const c = copy[lang];
  const mode = useCatalogMode();
  const sample = mode === "sample";

  useEffect(() => {
    document.documentElement.lang = lang === "zhHant" ? "zh-Hant" : "en";
  }, [lang]);

  return (
    <div className="min-h-full bg-background text-foreground">
      <a className="skip-link" href="#main">
        {c.skipToContent}
      </a>
      <header className="border-b border-border bg-card/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h1 className="flex items-center font-serif text-4xl leading-none tracking-tight">
              <span className="brand-mark" aria-hidden="true">
                <span />
                <span />
              </span>
              <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4">
                並報
              </Link>
              <span className="ml-3 align-middle font-sans text-xs font-medium tracking-[0.22em] text-muted-foreground">
                PARALLEL
              </span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">{c.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === "unknown" ? null : (
              <span className="rounded-full border border-border px-3 py-1 text-xs">
                {sample ? c.samplePill : c.livePill}
              </span>
            )}
            <div role="group" aria-label={c.langLabel} className="flex gap-2">
              <LangButton active={lang === "zhHant"} onClick={() => choose("zhHant")}>
                中文
              </LangButton>
              <LangButton active={lang === "en"} onClick={() => choose("en")}>
                English
              </LangButton>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 pb-4 sm:px-6">
          <Suspense fallback={<div className="min-h-11" />}>
            <SiteNav
              label={c.navLabel}
              events={c.navEvents}
              sources={c.navSources}
              about={c.navAbout}
              settings={c.navSettings}
            />
          </Suspense>
          <p className="text-sm text-muted-foreground">{c.volunteerLine}</p>
          <div className="mast-rule" aria-hidden="true" />
        </div>
      </header>
      <main id="main" className="reveal mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-6 text-sm leading-6 text-muted-foreground sm:px-6">
          <p>{c.footer}</p>
          {mode === "unknown" ? null : sample ? (
            <p>
              {c.footerSample}{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-[0.85em] text-foreground">{catalogFile}</code>
            </p>
          ) : (
            <p>
              {c.footerLive}{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-[0.85em] text-foreground">{rosterFile}</code>
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}

function SiteNav({
  label,
  events,
  sources,
  about,
  settings,
}: {
  label: string;
  events: string;
  sources: string;
  about: string;
  settings: string;
}) {
  const pathname = usePathname();
  const links = [
    { href: "/", label: events, current: pathname === "/" || pathname.startsWith("/events") },
    { href: "/sources", label: sources, current: pathname === "/sources" },
    { href: "/about", label: about, current: pathname === "/about" },
    { href: "/settings/sources", label: settings, current: pathname.startsWith("/settings") },
  ];

  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-5 gap-y-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.current ? "page" : undefined}
          className={`reader-link inline-flex min-h-11 items-center text-sm underline-offset-4 ${
            link.current ? "font-medium underline" : "text-muted-foreground hover:text-foreground hover:underline"
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

function LangButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "default" : "outline"}
      aria-pressed={active}
      className="min-h-11"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
