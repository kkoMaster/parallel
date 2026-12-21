"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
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
      <header className="site-mast">
        <div className="mast-kicker" aria-hidden="true">
          <span>原標題對照</span>
          <span>HEADLINE DESK</span>
        </div>
        <div className="site-mast-inner">
          <div className="site-mast-copy">
            <h1 className="flex items-center font-serif text-[2rem] leading-none tracking-tight sm:text-5xl">
              <span className="brand-mark" aria-hidden="true">
                <span />
                <span />
              </span>
              <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4">
                並報
              </Link>
              <span className="ml-3 align-middle font-sans text-[0.7rem] font-medium tracking-[0.28em] text-[color:var(--mast-muted)]">
                PARALLEL
              </span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[color:var(--mast-muted)] sm:mt-3">
              {lang === "zhHant" ? (
                <>
                  把各來源的原標題並排，
                  <br className="sm:hidden" />
                  並標明這個執行個體有沒有收到
                </>
              ) : (
                c.tagline
              )}
            </p>
            <p className="mt-1 text-sm leading-6 text-[color:var(--mast-muted)]">{c.volunteerLine}</p>
          </div>
          <div className="site-mast-tools">
            {mode === "unknown" ? null : (
              <span className="mode-pill">{sample ? c.samplePill : c.livePill}</span>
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
      </header>
      <div className="site-subhead">
        <div className="site-subhead-inner">
          <Suspense fallback={<div className="min-h-11" />}>
            <SiteNav
              label={c.navLabel}
              events={c.navEvents}
              following={c.navFollowing}
              sources={c.navSources}
              about={c.navAbout}
              settings={c.navSettings}
            />
          </Suspense>
          <div className="mast-rule" aria-hidden="true" />
        </div>
      </div>
      <main id="main" className="reveal site-main">
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner space-y-2 text-sm leading-6 text-muted-foreground">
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
  following,
  sources,
  about,
  settings,
}: {
  label: string;
  events: string;
  following: string;
  sources: string;
  about: string;
  settings: string;
}) {
  const pathname = usePathname();
  const links = [
    { href: "/", label: events, current: pathname === "/" || pathname.startsWith("/events") },
    { href: "/following", label: following, current: pathname.startsWith("/following") },
    { href: "/sources", label: sources, current: pathname === "/sources" },
    { href: "/about", label: about, current: pathname === "/about" },
    { href: "/settings/sources", label: settings, current: pathname.startsWith("/settings") },
  ];

  return (
    <nav aria-label={label} className="site-nav flex flex-wrap gap-x-6 gap-y-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.current ? "page" : undefined}
          className={`reader-link nav-chip inline-flex min-h-11 items-center text-sm ${
            link.current ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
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
    <button type="button" className="lang-btn" aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}
