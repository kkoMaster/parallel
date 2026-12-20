"use client";

import { useEffect, useState } from "react";

export type CatalogMode = "sample" | "feeds" | "unknown";

export function useCatalogMode(): CatalogMode {
  const [mode, setMode] = useState<CatalogMode>("unknown");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/backend/health", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== "object") return;
        const value = (payload as { mode?: unknown }).mode;
        if (value === "sample" || value === "feeds") setMode(value);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  return mode;
}
