"use client";

import { useEffect, useRef, useState } from "react";
import { StableText } from "@/components/StableText";
import { InstrumentGate } from "@/components/InstrumentGate";
import { SimCanvas } from "@/components/SimCanvas";
import { useSimClock } from "@/components/useSimClock";
import { loadSim } from "@/lib/load";
import { sampleScenario } from "@/lib/playback";
import type { SimFile } from "@/lib/types";

function HeroMap() {
  const [data, setData] = useState<SimFile | null>(null);
  useEffect(() => {
    loadSim("venue-cep-evac.json").then(setData).catch(() => undefined);
  }, []);
  const duration = data?.scenario.playback.duration_s ?? 22;
  const root = useRef<HTMLDivElement>(null);
  const clock = useSimClock(duration, true, root);
  if (!data) {
    return <div className="panel panel-pad muted hero-loading">Loading live telemetry canvas…</div>;
  }
  const sample = sampleScenario(data.scenario, clock.time);
  return (
    <div className="hero-map" ref={root}>
      <div className="hero-map-stage">
        <SimCanvas scenario={data.scenario} mode="venue" time={clock.time} showCep showRoutes showHazards />
      </div>
      <div className="sim-hud">
        <strong><StableText alternatives={data.scenario.keyframes.map((k) => k.title)}>{sample.discrete.title}</StableText></strong>
        <span className="muted"><StableText alternatives={data.scenario.keyframes.map((k) => k.caption)}>{sample.discrete.caption}</StableText></span>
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
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Museum blueprint</button>
        </div>
        <span>{view === "3d" ? "Drag to orbit" : "Tap to explore"} · Illustrative simulation</span>
      </div>
    </div>
  );
}
