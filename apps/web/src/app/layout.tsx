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
    "We are students from tertiary institutions. Parallel places original headlines side by side so readers can observe the news more carefully. 我們是來自大專院校的學生。並報把同一事件的原標題並排呈現，幫助讀者更仔細地觀察新聞，並回到原文核對。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" className={cn("h-full antialiased", sans.variable, serif.variable)}>
      <body className="min-h-full bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
