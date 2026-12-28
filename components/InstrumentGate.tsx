"use client";

import dynamic from "next/dynamic";
import type { InstrumentModelProps } from "@/components/InstrumentModel";

const InstrumentModel = dynamic(
  () => import("@/components/InstrumentModel").then((m) => m.InstrumentModel),
  {
    ssr: false,
    loading: () => (
      <div className="panel panel-pad muted" style={{ minHeight: 360 }}>
        Loading interactive 3D venue build…
      </div>
    ),
  },
);

export function InstrumentGate(props: InstrumentModelProps = {}) {
  return <InstrumentModel {...props} />;
}
