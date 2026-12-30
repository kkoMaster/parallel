import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import { cn } from "@/lib/utils";
import "./globals.css";

const sans = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sans",
  display: "swap",
  fallback: ["PingFang TC", "Noto Sans CJK TC", "Microsoft JhengHei", "WenQuanYi Micro Hei", "sans-serif"],
});

const serif = Noto_Serif_TC({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-noto-serif",
  display: "swap",
  fallback: ["Songti TC", "Noto Serif CJK TC", "PMingLiU", "serif"],
});

export const metadata: Metadata = {
  title: "並報 Parallel",
  description:
    "We are students from tertiary institutions. Parallel places the original headlines of the same news event side by side, helping readers observe more easily and more carefully what news content the newspapers mean to give readers. It also brings readers back to the main point of the article. 我們是來自大專院校的學生。並報把同一的新聞事件原本標題並排呈現，幫助讀者更容易，更仔細地觀察報章們想帶給讀者什麼的新聞內容。並把讀者帶回文章的主旨。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" className={cn("h-full antialiased", sans.variable, serif.variable)}>
      <body className="min-h-full bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
