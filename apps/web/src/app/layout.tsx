import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  fallback: [
    "PingFang TC",
    "Noto Sans CJK TC",
    "Noto Sans TC",
    "Microsoft JhengHei",
    "WenQuanYi Micro Hei",
    "sans-serif",
  ],
});

export const metadata: Metadata = {
  title: "並報 Parallel",
  description:
    "We are students from tertiary institutions. Parallel places original headlines side by side so readers can observe the news more carefully. 我們是來自大專院校的學生。並報把同一事件的原標題並排呈現，幫助讀者更仔細地觀察新聞，並回到原文核對。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" className={cn("h-full antialiased", "font-sans", geist.variable)}>
      <body className="min-h-full bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
