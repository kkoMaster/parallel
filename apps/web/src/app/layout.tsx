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
    "Original headlines and this instance's coverage. Unpaid volunteer, open-source project; check the original articles. 並報（Parallel）是未付費志願、開源的新聞對照項目。請核對原文。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" className={cn("h-full antialiased", "font-sans", geist.variable)}>
      <body className="min-h-full bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
