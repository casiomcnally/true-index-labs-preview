"use client";

import { useState, type ReactNode } from "react";
import { PierceBuild36Lookup } from "@/components/PierceBuild36Lookup";

export function AdditionalBenchmarkData({
  venues,
  total,
  summary,
  children,
}: {
  venues: { id: string; name: string; count: number }[];
  total: number;
  summary: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="b36-details vb-lower-toggle"
      data-testid="additional-benchmark-data"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>{summary}</summary>
      <div className="vb-lower-content">
        {open ? <PierceBuild36Lookup venues={venues} total={total} initialOpen /> : null}
        {children}
      </div>
    </details>
  );
}
