"use client";

import { useEffect, useState } from "react";
import { InstrumentGate } from "@/components/InstrumentGate";
import { SimCanvas } from "@/components/SimCanvas";
import { useSimClock } from "@/components/useSimClock";
import { loadSim } from "@/lib/load";
import { sampleScenario } from "@/lib/playback";
import { clockText } from "@/lib/commandUi";
import type { SimFile } from "@/lib/types";

function HeroMap() {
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
    <div className="hero-map">
      <div className="hero-map-stage">
        <SimCanvas scenario={data.scenario} mode="venue" time={clock.time} showCep showRoutes showHazards />
        <div className="stage-hud">
          <div className="stage-hud-top">
            <span className="hud-pill hud-clock"><i className={clock.playing ? "is-live" : ""} />{clockText(clock.time)}</span>
            <span className="hud-pill">{data.scenario.display_label}</span>
          </div>
        </div>
      </div>
      <div className="sim-hud">
        <strong>{sample.discrete.title}</strong>
        <span className="muted">{sample.discrete.caption}</span>
      </div>
    </div>
  );
}

export function HeroSim() {
  const [view, setView] = useState<"3d" | "map">("3d");
  return (
    <div className="hero-visual">
      {view === "3d" ? <InstrumentGate hero /> : <HeroMap />}
      <div className="hero-view-switch">
        <div className="hero-view-segment" role="group" aria-label="Hero visualization">
          <button type="button" aria-pressed={view === "3d"} onClick={() => setView("3d")}>3D view</button>
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Telemetry map</button>
        </div>
        <span>Drag to orbit · Illustrative simulation</span>
      </div>
    </div>
  );
}
