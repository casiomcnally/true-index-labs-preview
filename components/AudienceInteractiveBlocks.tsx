"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ConstellationCard,
  MeetupCard,
  ResponderCard,
  type Mode,
} from "@/components/PierceFeatureStrip";
import { PierceOverlayStudio } from "@/components/PierceOverlayStudio";
import { HeroSim } from "@/components/HeroSim";
import { openToybox, setCommandState, useCommand } from "@/lib/commandUi";

export function FamiliesInteractiveDemo() {
  const [mode, setMode] = useState<Mode>("everyday");
  return (
    <section className="section" aria-label="Interactive family demos">
      <div className="shell">
        <div className="fs-header" style={{ marginBottom: 18 }}>
          <div>
            <div className="kicker">Interactive Demo · Same App Every Day &amp; In Emergencies</div>
            <h2 style={{ margin: "6px 0 4px" }}>Try Everyday Mode vs. Emergency Mode</h2>
            <p className="muted" style={{ margin: 0 }}>
              Switch modes to see how Pierce Pass (everyday) becomes Pierce Thru (emergency) in one tap on iOS.
            </p>
          </div>
          <div className="fs-mode-switch" role="group" aria-label="Pierce mode">
            <button
              type="button"
              className="fs-mode-btn"
              data-mode="everyday"
              aria-pressed={mode === "everyday"}
              onClick={() => setMode("everyday")}
            >
              Everyday (Pierce Pass)
            </button>
            <button
              type="button"
              className="fs-mode-btn"
              data-mode="emergency"
              aria-pressed={mode === "emergency"}
              onClick={() => setMode("emergency")}
            >
              Emergency (Pierce Thru)
            </button>
          </div>
        </div>
        <div className="fs-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
          <MeetupCard mode={mode} />
          <ConstellationCard mode={mode} />
        </div>
      </div>
    </section>
  );
}

function CollapsibleDrawer({
  id,
  kicker,
  title,
  summary,
  openLabel,
  closeLabel,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  summary: string;
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="as-drawer" id={id} data-open={open} data-testid={"drawer-" + id} aria-labelledby={id + "-title"}>
      <div className="shell">
        <div className="as-drawer-card">
          <div className="as-drawer-head">
            <div className="as-drawer-copy">
              <div className="kicker">{kicker}</div>
              <h2 id={id + "-title"}>{title}</h2>
              <p>{summary}</p>
            </div>
            <button
              type="button"
              className={"btn " + (open ? "" : "btn-primary")}
              aria-expanded={open}
              aria-controls={id + "-panel"}
              data-testid={"drawer-toggle-" + id}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? closeLabel : openLabel}
              <span aria-hidden="true" className="as-drawer-chevron">{open ? " ▴" : " ▾"}</span>
            </button>
          </div>
          <div id={id + "-panel"} className="as-drawer-panel" hidden={!open}>
            {open ? children : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function VenuesDrawers() {
  return (
    <>
      <CollapsibleDrawer
        id="blueprint-demo"
        kicker="Blueprint Onboarding Preview"
        title="See how we map your venue blueprint"
        summary="Inspect sample fictional floor plans—from museums to high-rises and vessels—and how Pierce turns static drawings into an offline indoor routing graph."
        openLabel="Open Blueprint Demo"
        closeLabel="Hide Blueprint Demo"
      >
        <HeroSim />
      </CollapsibleDrawer>
      <CollapsibleDrawer
        id="overlay-studio"
        kicker="Live Pierce Overlay Studio"
        title="Preview the Pierce Overlay on a venue app"
        summary="Toggle everyday guest wayfinding and emergency exit guidance inside an interactive venue overlay preview."
        openLabel="Open Overlay Studio"
        closeLabel="Hide Overlay Studio"
      >
        <PierceOverlayStudio />
      </CollapsibleDrawer>
    </>
  );
}

export function RespondersInteractiveDemo() {
  const [mode, setMode] = useState<Mode>("emergency");
  return (
    <section className="section" aria-label="Interactive Super Sky responder demo">
      <div className="shell">
        <div className="fs-header" style={{ marginBottom: 18 }}>
          <div>
            <div className="kicker">Super Sky Command · Interactive Preview</div>
            <h2 style={{ margin: "6px 0 4px" }}>Live Zone Headcount, Evac &amp; AED, and Maritime Muster</h2>
            <p className="muted" style={{ margin: 0 }}>
              Test responder actions in a fictional incident—100% offline over peer-to-peer mesh on iOS.
            </p>
          </div>
          <div className="fs-mode-switch" role="group" aria-label="Command mode">
            <button
              type="button"
              className="fs-mode-btn"
              data-mode="emergency"
              aria-pressed={mode === "emergency"}
              onClick={() => setMode("emergency")}
            >
              Emergency Command
            </button>
            <button
              type="button"
              className="fs-mode-btn"
              data-mode="everyday"
              aria-pressed={mode === "everyday"}
              onClick={() => setMode("everyday")}
            >
              Everyday Standby
            </button>
          </div>
        </div>
        <ResponderCard mode={mode} />
        <div style={{ marginTop: 18, display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Link href="/demo" className="btn btn-primary" data-testid="responders-to-demo">
            Open the live 3D Venue Simulation →
          </Link>
        </div>
      </div>
    </section>
  );
}

export function DemoToolsRow() {
  const cmd = useCommand();
  return (
    <div className="shell" style={{ marginTop: 14 }}>
      <div className="as-venue-tools" data-testid="venue-tools-inline" role="group" aria-label="Demo lab tools">
        <span className="as-venue-tools-label">Lab tools</span>
        <button type="button" className="btn" onClick={() => openToybox()} aria-haspopup="dialog" aria-expanded={cmd.toybox}>
          Lab Toybox
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => setCommandState({ telemetry: !cmd.telemetry })}
          aria-pressed={cmd.telemetry}
        >
          {cmd.telemetry ? "Hide Live Telemetry" : "Live Telemetry"}
        </button>
      </div>
    </div>
  );
}
