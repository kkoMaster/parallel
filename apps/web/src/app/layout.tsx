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
    "Self-hosted starter for comparing original headlines across sources you choose. Sample data only. 自託管的新聞對照起步專案，這一版只有樣本資料。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" className={cn("h-full antialiased", "font-sans", geist.variable)}>
      <body className="min-h-full bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
