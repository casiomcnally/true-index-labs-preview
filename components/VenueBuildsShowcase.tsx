"use client";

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
      "Configurable 2–100 floors with casino, convention, and theater podium wings, embedded medical clinic & daycare, sky lobbies, rooftop helipad, and a clickable/draggable 1–8 deck parking garage (E/W/S/N) with auto-rebuilt glass skybridge.",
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
    id: "ship",
    anchor: "venue-ship",
    navLabel: "Ship & Dock",
    number: "04 / 06",
    title: "Ship & Port Dock",
    subtitle:
      "Configurable 3–20 deck commercial vessel with promenade, pool deck, lifeboat davits, and aft helipad — docked via articulated passenger gangways to a two-story cruise terminal, port parking, shuttle bays, and shoreline muster.",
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

export function VenueBuildsShowcase() {
  return (
    <div className="venue-showcase">
      <nav className="venue-jump-nav" aria-label="Jump to 3D Venue Build">
        <span className="venue-jump-label mono">6 Configurable 3D Builds</span>
        <div className="venue-jump-pills">
          {SIX_VENUES.map((v) => (
            <a key={v.id} href={"#" + v.anchor} className="venue-jump-pill">
              <span className="mono venue-jump-num">{v.number.slice(0, 2)}</span>
              {v.navLabel}
            </a>
          ))}
        </div>
      </nav>

      <div className="venue-stack">
        {SIX_VENUES.map((v) => (
          <div key={v.id} id={v.anchor} className="venue-card-anchor">
            <InstrumentGate
              lockedEnvId={v.id}
              venueNumber={v.number}
              venueTitle={v.title}
              venueSubtitle={v.subtitle}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
