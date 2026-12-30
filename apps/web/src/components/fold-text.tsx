"use client";

import type { ReactNode } from "react";

export function FoldText({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details open className="fold-text">
      <summary className="fold-summary">{label}</summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
