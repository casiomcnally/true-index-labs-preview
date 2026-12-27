"use client";

import dynamic from "next/dynamic";

const InstrumentModel = dynamic(() => import("@/components/InstrumentModel").then((m) => m.InstrumentModel), {
  ssr: false,
  loading: () => <div className="panel panel-pad muted">Loading interactive model…</div>,
});

export function InstrumentGate() {
  return <InstrumentModel />;
}
