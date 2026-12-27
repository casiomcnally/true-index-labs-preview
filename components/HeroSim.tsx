"use client";

import { useEffect, useState } from "react";
import { SimCanvas } from "@/components/SimCanvas";
import { useSimClock } from "@/components/useSimClock";
import { loadSim } from "@/lib/load";
import { sampleScenario } from "@/lib/playback";
import type { SimFile } from "@/lib/types";

export function HeroSim() {
  const [data, setData] = useState<SimFile | null>(null);
  useEffect(() => {
    loadSim("venue-cep-evac.json").then(setData).catch(() => undefined);
  }, []);
  const duration = data?.scenario.playback.duration_s ?? 22;
  const clock = useSimClock(duration, true);
  if (!data) {
    return <div className="panel panel-pad muted">Loading live telemetry canvas…</div>;
  }
  const sample = sampleScenario(data.scenario, clock.time);
  return (
    <div className="panel">
      <div className="panel-pad" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div className="kicker">Live telemetry canvas</div>
          <strong>{sample.discrete.title}</strong>
        </div>
        <span className="badge badge-amber">{data.scenario.display_label}</span>
      </div>
      <SimCanvas scenario={data.scenario} mode="venue" time={clock.time} showCep showRoutes showHazards />
      <div className="sim-hud">
        <span className="mono">t+{clock.time.toFixed(1)}s</span>
        <span className="muted">{sample.discrete.caption}</span>
      </div>
    </div>
  );
}
