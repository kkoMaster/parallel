"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { copy, type Lang } from "@/lib/reader-copy";
import { useLang } from "@/lib/use-lang";

const about: Record<Lang, { title: string; sections: { heading: string; body: string }[]; note: string }> = {
  zhHant: {
    title: "關於並報",
    sections: [
      {
        heading: "我們是誰",
        body: "我們是來自大專院校的學生。製作並報，是希望幫助大家更仔細地觀察新聞：同一事件的原標題並排閱讀，並回到原文核對。",
      },
      {
        heading: "這個項目",
        body: "並報（Parallel）是未付費志願、開源的新聞對照項目。把同一事件的各家原標題放在一起，標明這個執行個體有沒有收到，摘要連回原文。",
      },
      {
        heading: "摘要",
        body: "摘要由未付費志願項目整理，請以原文為準。頁面不以長文代替閱讀，也不把來源數寫成質素評分。",
      },
      {
        heading: "如何閱讀覆蓋",
        body: "「已見」指這個執行個體已收到該來源的原標題。「未見報道」只表示已核對而尚未收到，不表示該來源選擇沉默。「無法核對」表示這次未能檢查該來源。覆蓋只算已啟用的來源，不代表全網。",
      },
      {
        heading: "來源類型",
        body: "來源類型為：政府稿、公共廣播、商業廣播、報章、數碼新聞平台、獨立媒體、轉載／聚合。分類只描述發布形式，不是政治傾向。",
      },
      {
        heading: "英文來源",
        body: "英文來源並列英文原標題，並附上繁體中文翻譯。翻譯會標明是譯文，不是來源自己的中文標題。譯不出來時照實說明。若短摘本來就是中文，仍顯示該繁體摘要。",
      },
      {
        heading: "自行架設",
        body: "此為自行架設實例，來源由架設者設定。公開營運網站與自行架設共用同一套讀者頁。預設讀者名單來自 docs/sources.yaml 已記錄的出口與公開供應。樣本模式仍可改回虛構的山城市，供測試或自行架設使用。",
      },
    ],
    note: "一般讀者列表不展示已過濾的軟文。一般使用者可在事件頁打開進階選項，查看標題與原文連結。營運者與自行架設者可在來源設定查看。這裡不另開「已隱藏」內容流，也不存放全文。",
  },
  en: {
    title: "About Parallel",
    sections: [
      {
        heading: "Who we are",
        body: "We are students from tertiary institutions. We made Parallel to help people observe the news more carefully: read the original headlines for the same event side by side, then check the original articles.",
      },
      {
        heading: "The project",
        body: "Parallel is an unpaid volunteer, open-source project for comparing news. It places each outlet's original headline for the same event side by side, shows whether this instance received it, and links the summary back to the original.",
      },
      {
        heading: "Summaries",
        body: "Summaries are prepared by an unpaid volunteer project. The original is the article. This site does not replace reading with a long account, and a source count is not a quality score.",
      },
      {
        heading: "How to read coverage",
        body: "Seen means this instance received that source's original headline. Not received means it checked and has not received one. It does not mean the outlet chose silence. Could not verify means this instance could not check that source. Coverage counts enabled sources on this instance, not the whole web.",
      },
      {
        heading: "Source types",
        body: "The types are government release, public broadcaster, commercial broadcaster, newspaper, digital news platform, independent media, and reprint or aggregation. A type names the publishing form. It is not a political leaning.",
      },
      {
        heading: "English-language sources",
        body: "An English-language source keeps its English original title and adds a Traditional Chinese translation. The translation is labeled as a translation, not as the outlet's own Chinese headline. If a line cannot be translated, the page says so. When the excerpt is already Chinese, that Traditional Chinese summary is still shown.",
      },
      {
        heading: "Self-hosting",
        body: "This is a self-hosted instance. Sources are set by the person who runs it. A public site and a self-hosted instance share the same reader pages. The default reader list uses the outlets and public feeds recorded in docs/sources.yaml. Sample mode can still serve fictional Hilltown for tests or a self-hosted demo.",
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
    <article className="reader-panel about-page max-w-3xl space-y-8 px-4 py-6 sm:px-8 sm:py-8">
      <header className="space-y-3 border-b border-border pb-5">
        <p className="page-kicker">{c.navAbout}</p>
        <div className="about-brand">
          <BrandMark />
          <div>
            <h2 className="font-serif text-[2.1rem] tracking-tight sm:text-4xl">{page.title}</h2>
            <p className="mt-2 text-base leading-7">{c.introLine}</p>
          </div>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">{c.volunteerLine}</p>
      </header>
      {page.sections.map((section) => (
        <section key={section.heading} className="space-y-2">
          <h3 className="font-serif text-xl">{section.heading}</h3>
          <p className="text-base leading-7">{section.body}</p>
        </section>
      ))}
      <p className="border-l-2 border-border pl-4 text-sm leading-6 text-muted-foreground">{page.note}</p>
      <p className="text-sm">
        <Link href="/sources" className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4">
          {c.navSources}
        </Link>
      </p>
    </article>
  );
}
