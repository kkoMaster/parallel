"use client";

import { useEffect, useState } from "react";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; data: T };

export function useReader<T>(
  path: string | null,
  guard: (value: unknown) => value is T,
  attempt: number,
  initialData?: T,
): LoadState<T> {
  const [state, setState] = useState<LoadState<T>>(
    initialData ? { status: "ready", data: initialData } : { status: "loading" },
  );

  useEffect(() => {
    if (!path) return;

    const requestPath = path;
    const controller = new AbortController();

    async function load() {
      setState((current) => (current.status === "ready" ? current : { status: "loading" }));
      for (let tryIndex = 0; tryIndex < 4; tryIndex += 1) {
        try {
          const response = await fetch(requestPath, {
            signal: controller.signal,
            cache: "no-store",
          });
          if (response.status === 404) {
            setState({ status: "not_found" });
            return;
          }
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const payload: unknown = await response.json();
          if (!guard(payload)) throw new Error("shape");
          setState({ status: "ready", data: payload });
          return;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
          if (tryIndex === 3) {
            setState({ status: "error" });
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [path, guard, attempt]);

  if (!path) return { status: "not_found" };
  return state;
}
