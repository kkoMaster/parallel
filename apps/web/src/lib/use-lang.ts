"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/copy";

const langKey = "parallel-lang";
const langListeners = new Set<() => void>();

function subscribeLang(listener: () => void) {
  langListeners.add(listener);
  return () => {
    langListeners.delete(listener);
  };
}

function readLang(): Lang {
  const saved = window.localStorage.getItem(langKey);
  return saved === "en" ? "en" : "zhHant";
}

export function useLang(): { lang: Lang; choose: (next: Lang) => void } {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "zhHant" as Lang);

  function choose(next: Lang) {
    window.localStorage.setItem(langKey, next);
    for (const listener of langListeners) listener();
  }

  return { lang, choose };
}
