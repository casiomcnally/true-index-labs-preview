"use client";

import { InstrumentModel, type InstrumentModelProps } from "@/components/InstrumentModel";

// Render the complete layout in the initial HTML so loading the 3D scene
// cannot move the rest of the page.
export function InstrumentGate(props: InstrumentModelProps = {}) {
  return <InstrumentModel {...props} />;
}
