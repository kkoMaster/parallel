"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { KeptTail } from "@/components/kept-tail";
import { copy, type Lang } from "@/lib/reader-copy";
import { useLang } from "@/lib/use-lang";

const about: Record<Lang, { title: string; sections: { heading: string; body: string }[]; note: string }> = {
  zhHant: {
    title: "關於並報",
    sections: [
      {
        heading: "願景",
        body: "仔細地觀察新聞，始於看見同一事件是如何被寫下。並報把各家的標題並排呈現，把標題中不一樣的地方重點標示，同時提及已經有什麼報章有作報道、哪些尚未看見，並請讀者回到內容的審視。對於新聞的觀察亦由此展開。",
      },
      {
        heading: "我們是誰",
        body: "我們是來自大專院校的學生。並報（Parallel）是一個志願開源的新聞對照項目，希望幫助讀者更仔細地觀察新聞。",
      },
    ],
    note: "一般讀者列表不展示已過濾的軟文。一般使用者可在事件頁打開進階選項，查看標題與原文連結。營運者與自行架設者可在來源設定查看。這裡不另開「已隱藏」內容流，也不存放全文。",
  },
  en: {
    title: "About Parallel",
    sections: [
      {
        heading: "Vision",
        body: "Parallel holds that careful observation begins with seeing how the same event was written. Original headlines sit side by side, sources with a report and sources not yet received are marked, and readers are asked to return to the original articles.",
      },
      {
        heading: "Who we are",
        body: "We are students from tertiary institutions. Parallel is an unpaid volunteer, open-source news comparison project. The site exists to help people observe the news more carefully. It offers no paid roles and does not speak for any one school.",
      },
    ],
    note: "The general reader list does not show filtered advertorials. A general reader can open Advanced on an event to see the title and the link. Operators and self-hosters can read them in source settings. There is no separate hidden-items feed, and the page does not store the article.",
  },
};

export function AboutPage() {
  const { lang } = useLang();
  const page = about[lang];
  const c = copy[lang];

  return (
    <article className="reader-panel about-page max-w-4xl space-y-8 px-4 py-6 sm:px-8 sm:py-8">
      <header className="space-y-3 border-b border-border pb-5">
        <div className="about-brand">
          <BrandMark />
          <div>
            <h2 className="font-serif text-[2.1rem] font-semibold sm:text-4xl">{page.title}</h2>
            <p className="mt-2 text-base leading-7"><KeptTail text={c.introLine} /></p>
          </div>
        </div>
      </header>
      {page.sections[0] ? (
        <section className="about-vision space-y-3">
          <p className="page-kicker">{page.sections[0].heading}</p>
          <h3 className="about-vision-lead"><KeptTail text={page.sections[0].body} /></h3>
        </section>
      ) : null}
      {page.sections[1] ? (
        <section className="about-who space-y-2">
          <h3 className="font-serif text-2xl">{page.sections[1].heading}</h3>
          <p className="text-base leading-7"><KeptTail text={page.sections[1].body} /></p>
        </section>
      ) : null}
      <p className="border-l-2 border-border pl-4 text-sm leading-6 text-muted-foreground">{page.note}</p>
      <p className="text-sm">
        <Link href="/sources" className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4">
          {c.navSources}
        </Link>
      </p>
    </article>
  );
}
