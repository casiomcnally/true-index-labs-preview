"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { VenueBenchmark, type StageBenchmarkData } from "@/components/VenueBenchmark";
import { VenueWaypointWalkthrough } from "@/components/VenueWaypointWalkthrough";
import { VenueMiniatures } from "@/components/VenueMiniatures";
import { VenueStore } from "@/lib/venueStage";
import "@/app/unified-stage.css";

import { InstrumentGate } from "@/components/InstrumentGate";
import type { EnvironmentId } from "@/lib/buildingGraph";

type VenueSpec = {
  id: EnvironmentId;
  anchor: string;
  navLabel: string;
  number: string;
  title: string;
  subtitle: string;
};

const SIX_VENUES: VenueSpec[] = [
  {
    id: "building",
    anchor: "venue-building",
    navLabel: "High-Rise",
    number: "01 / 06",
    title: "High-Rise & Resort-Casino Tower",
    subtitle:
      "Choose 1–12, 15, 25, 50, 75, or 125 floors, plus three basement levels, with casino, convention, and theater podium wings, embedded medical clinic & daycare, sky lobbies, rooftop helipad, and a clickable/draggable 1–8 deck parking garage (E/W/S/N) with auto-rebuilt glass skybridge.",
  },
  {
    id: "ship",
    anchor: "venue-ship",
    navLabel: "Ship & Dock",
    number: "04 / 06",
    title: "Ship & Port Dock",
    subtitle:
      "Configurable 3–20 deck commercial vessel with promenade, pool deck, lifeboat davits, and aft helipad — docked via articulated passenger gangways to a two-story cruise terminal, port parking, shuttle bays, and shoreline muster.",
  },
  {
    id: "arena",
    anchor: "venue-arena",
    navLabel: "Stadium",
    number: "02 / 06",
    title: "Sporting Stadium & Arena",
    subtitle:
      "Configurable Compact (8k), Pro (15k), or Mega (22k) seating bowl with upper/lower concourses, event floor, vomitory exits, and balanced exterior plaza muster routing.",
  },
  {
    id: "hospital",
    anchor: "venue-hospital",
    navLabel: "Hospital",
    number: "03 / 06",
    title: "Hospital Campus",
    subtitle:
      "Configurable 3–12 floor clinical tower with West ER & ambulance bay, horizontal smoke-compartment refuge wings, rooftop medevac helipad, and visitor parking garage.",
  },
  {
    id: "museum",
    anchor: "venue-museum",
    navLabel: "Museum",
    number: "05 / 06",
    title: "Horizon Science Museum",
    subtitle:
      "Configurable 2–5 floor indoor museum with central atrium rotunda, orbital planetarium dome, family exhibit halls, and offline multi-floor wayfinding.",
  },
  {
    id: "daycare",
    anchor: "venue-daycare",
    navLabel: "Daycare",
    number: "06 / 06",
    title: "Daycare & Youth Center",
    subtitle:
      "Configurable Compact, Standard, or Multi-Wing classrooms with infant & toddler nap rooms, fenced courtyard, secure check-in/pickup gates, and offline Pierce Pass custody verification.",
  },
];

export function VenueBuildsShowcase({ benchmarks }: { benchmarks: StageBenchmarkData }) {
  const [active, setActive] = useState<EnvironmentId>("building");
  const [revision, setRevision] = useState(0);
  const [store] = useState(() => new VenueStore());
  const section = useRef<HTMLDivElement>(null);
  const current = SIX_VENUES.find((v) => v.id === active) ?? SIX_VENUES[0];
  const miniatures = useMemo(() => SIX_VENUES.map((v) => ({ id: v.id, label: v.navLabel })), []);

  useEffect(() => {
    const selectHash = () => {
      const hash = window.location.hash.slice(1);
      const match = SIX_VENUES.find((v) => v.anchor === hash);
      if (match) {
        store.flush?.();
        setActive(match.id);
        setRevision((n) => n + 1);
        section.current?.scrollIntoView({ block: "start" });
      }
    };
    selectHash();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const index = href.indexOf("#venue-");
      if (index < 0) return;
      const hash = href.slice(index + 1);
      const match = SIX_VENUES.find((v) => v.anchor === hash);
      if (match) {
        store.flush?.();
        setActive(match.id);
        setRevision((n) => n + 1);
      }
    };
    window.addEventListener("hashchange", selectHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", selectHash);
      document.removeEventListener("click", onClick);
    };
  }, [store]);

  const select = (id: EnvironmentId) => {
    store.flush?.();
    setActive(id);
    setRevision((n) => n + 1);
  };

  return (
    <div className="venue-showcase unified-showcase" ref={section} data-testid="unified-venue-stage" data-active-venue={active}>
      <VenueMiniatures active={active} title={current.title} venues={miniatures} store={store} onSelect={select} />
      <div key={active} id={current.anchor} className="venue-card-anchor">
        <InstrumentGate
          lockedEnvId={current.id}
          venueNumber={current.number}
          venueTitle={current.title}
          venueSubtitle={current.subtitle}
          unified={{ store }}
          waypointSlot={(live) => <VenueWaypointWalkthrough active={active} venues={miniatures} onSelect={select} live={live} />}
        />
      </div>
      <VenueBenchmark active={active} data={benchmarks} revision={revision} onSelect={select} />
    </div>
  );
}
