"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { BackToTopButton, RouteProgressBar } from "@/components/route-chrome";
import { copy, ownerGithubUrl } from "@/lib/reader-copy";
import { useCatalogMode } from "@/lib/use-catalog-mode";
import { useLang } from "@/lib/use-lang";

const catalogFile = "services/api/src/catalog.ts";
const rosterFile = "docs/sources.yaml";
const appVersionLabel = "Beta 0.2";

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
        <div className="site-mast-inner">
          <div className="site-mast-copy">
            <h1 className="brand-lockup">
              <Link href="/" className="brand-lockup-link rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4">
                <BrandMark />
                <span className="brand-wordmark">
                  <span className="brand-name">並報</span>
                  <span className="brand-latin">PARALLEL</span>
                </span>
              </Link>
            </h1>
            <p className="brand-intro">{c.introLine}</p>
          </div>
          <div className="site-mast-tools">
            <span className="version-pill">{appVersionLabel}</span>
            {mode === "unknown" ? null : (
              <span className={`mode-pill ${sample ? "is-sample" : "is-live"}`}>
                {!sample ? <span className="mode-dot" aria-hidden="true" /> : null}
                {sample ? c.samplePill : c.livePill}
              </span>
            )}
            <div role="group" aria-label={c.langLabel} className="lang-switch">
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
        </div>
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
      </div>
      <main id="main" className="page-stage site-main">
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner space-y-2.5 text-sm leading-6 text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="footer-version-tag">{appVersionLabel}</span>
            <p>{c.footer}</p>
          </div>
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
          <p>
            <a
              href={ownerGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="reader-link underline decoration-border underline-offset-4"
            >
              {ownerGithubUrl}
            </a>
          </p>
        </div>
      </footer>
      <BackToTopButton label={c.backToTop} />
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
    { href: "/", label: events, current: pathname === "/" || pathname.startsWith("/events") || pathname === "/single" },
    { href: "/following", label: following, current: pathname.startsWith("/following") },
    { href: "/sources", label: sources, current: pathname === "/sources" },
    { href: "/about", label: about, current: pathname === "/about" },
    { href: "/settings/sources", label: settings, current: pathname.startsWith("/settings") },
  ];

  return (
    <nav aria-label={label} className="site-nav flex flex-wrap gap-x-1.5 gap-y-1 sm:gap-x-2">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.current ? "page" : undefined}
          className={`reader-link nav-chip inline-flex min-h-11 items-center text-sm ${
            link.current ? "font-semibold text-foreground" : "text-muted-foreground"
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
