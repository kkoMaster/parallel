"use client";

import { BrandMark } from "@/components/brand-mark";
import { KeptTail } from "@/components/kept-tail";
import { copy, ownerGithubUrl, type Lang } from "@/lib/reader-copy";
import { useLang } from "@/lib/use-lang";

const about: Record<
  Lang,
  {
    title: string;
    sections: { heading: string; body: string }[];
    madeByBefore: string;
    madeByAfter: string;
  }
> = {
  zhHant: {
    title: "關於並報",
    sections: [
      {
        heading: "願景",
        body: "仔細地觀察新聞，始於看見同一事件是如何被寫下。並報把各家的標題並排呈現，把標題中不一樣的地方重點標示，同時提及已經有什麼報章有作報道、哪些尚未看見，並請讀者回到內容的審視。對於新聞的觀察亦由此展開。",
      },
      {
        heading: "我們是誰",
        body: "我是來自香港的學生。並報（Parallel）是一個志願開源的新聞對照項目，希望幫助讀者更仔細地觀察新聞。",
      },
    ],
    madeByBefore: "PARALLEL由",
    madeByAfter: "構思和製作。",
  },
  en: {
    title: "About Parallel",
    sections: [
      {
        heading: "Vision",
        body: "Observing the news carefully begins with seeing how the same event is written. Parallel places each outlet's headlines side by side, highlights the differing parts of the headlines, and at the same time notes which newspapers have reported and which have not yet been seen, and asks readers to return to examining the content. Observation of the news also begins from here.",
      },
      {
        heading: "Who we are",
        body: "I am a student from Hong Kong. Parallel is a volunteer, open-source news comparison project that aims to help readers observe the news more carefully.",
      },
    ],
    madeByBefore: "PARALLEL was conceived and made by ",
    madeByAfter: ".",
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
          <p className="text-base leading-7">
            {page.madeByBefore}
            <a
              href={ownerGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="reader-link underline decoration-border underline-offset-4"
            >
              {ownerGithubUrl}
            </a>
            {page.madeByAfter}
          </p>
        </section>
      ) : null}
    </article>
  );
}
