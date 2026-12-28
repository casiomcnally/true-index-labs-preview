"use client";

import { useEffect, useRef, useState } from "react";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import type { EnvironmentId } from "@/lib/buildingGraph";
import "@/app/waypoint-walkthrough.css";

type Chapter = {
  id: string;
  label: string;
  timeSec: number;
  timeLabel: string;
  caption: string;
};

type VenueWalkthroughSpec = {
  id: EnvironmentId;
  venueTitle: string;
  subtitle: string;
  videoSrc: string;
  posterSrc: string;
  chapters: Chapter[];
};

const WALKTHROUGHS: Record<EnvironmentId, VenueWalkthroughSpec> = {
  building: {
    id: "building",
    venueTitle: "High-Rise & Parking Garage",
    subtitle: "Floor 4F desk alert → Stairwell B reroute → Lobby & garage bypass → Courtyard reunion.",
    videoSrc: "/media/waypoint-building.mp4",
    posterSrc: "/media/waypoint-building-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. 4F Desk Alert", timeSec: 0, timeLabel: "0:00", caption: "Floor 4F hazard locks out elevators and steers occupants away from smoke-impacted Stairwell A." },
      { id: "wp2", label: "2. Stairwell B", timeSec: 6, timeLabel: "0:06", caption: "Blue Line guides occupants down pressurized Stairwell B with zero-signal offline floor guidance." },
      { id: "wp3", label: "3. Lobby Bypass", timeSec: 12, timeLabel: "0:12", caption: "Clear exterior bypass avoids parking garage congestion and keeps fire apparatus lanes open." },
      { id: "wp4", label: "4. Courtyard Reunion", timeSec: 18, timeLabel: "0:18", caption: "Family and team reunite at the Safe Courtyard—41% faster than the Red Line baseline." },
    ],
  },
  ship: {
    id: "ship",
    venueTitle: "Ship & Port Dock",
    subtitle: "Deck 5 cabin alert → Clear Forward Stairwell → Muster Deck check-in → Dockside reunion.",
    videoSrc: "/media/waypoint-ship.mp4",
    posterSrc: "/media/waypoint-ship-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. Deck 5 Alert", timeSec: 0, timeLabel: "0:00", caption: "100% offline local-first mesh alerts guests inside steel decks and avoids midships blockage." },
      { id: "wp2", label: "2. Fwd Stairwell", timeSec: 6, timeLabel: "0:06", caption: "Guests descend the clear Forward Stairwell directly to Muster Deck 4 without backtracking." },
      { id: "wp3", label: "3. Muster Deck", timeSec: 12, timeLabel: "0:12", caption: "Offline Pierce Pass roster check-in keeps guests and vessel crew in lockstep." },
      { id: "wp4", label: "4. Dockside Reunion", timeSec: 18, timeLabel: "0:18", caption: "Constellation all-accounted-for at Port Terminal Shoreline Muster—39% faster than baseline." },
    ],
  },
  arena: {
    id: "arena",
    venueTitle: "Sporting Stadium & Arena",
    subtitle: "Upper Bowl alert → South Concourse reroute → Gate C exit flow → Outer Plaza meetup.",
    videoSrc: "/media/waypoint-arena.mp4",
    posterSrc: "/media/waypoint-arena-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. Seat Alert", timeSec: 0, timeLabel: "0:00", caption: "Section 312 fans receive instant offline alerts before North Concourse bottlenecks form." },
      { id: "wp2", label: "2. South Concourse", timeSec: 6, timeLabel: "0:06", caption: "Crowd-balanced aisle guidance steers foot traffic smoothly toward lower-density Gate C." },
      { id: "wp3", label: "3. Gate C Exit", timeSec: 12, timeLabel: "0:12", caption: "Balanced exit flow clears Gate C cleanly while venue ops monitors live gate throughput." },
      { id: "wp4", label: "4. Plaza Meetup", timeSec: 18, timeLabel: "0:18", caption: "Friends reunite at the South Outer Plaza in 1m 19s—40% faster overall stadium clearance." },
    ],
  },
  hospital: {
    id: "hospital",
    venueTitle: "Hospital Campus",
    subtitle: "4th-Floor wing containment → Protected transfer corridor → Ground triage → Family assembly.",
    videoSrc: "/media/waypoint-hospital.mp4",
    posterSrc: "/media/waypoint-hospital-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. 4F Wing Alert", timeSec: 0, timeLabel: "0:00", caption: "East Wing smoke containment triggers instant mobility-aware horizontal transfer guidance." },
      { id: "wp2", label: "2. Transfer Corridor", timeSec: 6, timeLabel: "0:06", caption: "Wide, stair-free horizontal refuge corridor bypasses the affected zone smoothly." },
      { id: "wp3", label: "3. Ground Triage", timeSec: 12, timeLabel: "0:12", caption: "Responder-synced wing clearance keeps ambulance lanes unobstructed at West Triage." },
      { id: "wp4", label: "4. Family Assembly", timeSec: 18, timeLabel: "0:18", caption: "Patients, staff, and visitors reunite at the South Family Assembly Point—39% faster." },
    ],
  },
  museum: {
    id: "museum",
    venueTitle: "Horizon Science Museum",
    subtitle: "Dino Hall alert → Cyanotype Gallery bypass → Courtyard exit → Constellation family reunion.",
    videoSrc: "/media/waypoint-museum.mp4",
    posterSrc: "/media/waypoint-museum-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. Dino Hall", timeSec: 0, timeLabel: "0:00", caption: "Instant offline notification inside Dino Hall routes families away from the Atrium Rotunda." },
      { id: "wp2", label: "2. Gallery Bypass", timeSec: 6, timeLabel: "0:06", caption: "Cyanotype architectural wayfinding guides stroller-friendly movement through West Gallery." },
      { id: "wp3", label: "3. Courtyard Exit", timeSec: 12, timeLabel: "0:12", caption: "Clear exit to the South Courtyard perimeter with zero Atrium congestion." },
      { id: "wp4", label: "4. Family Reunion", timeSec: 18, timeLabel: "0:18", caption: "Families from separate exhibit wings reunite on the South Lawn—39% faster than baseline." },
    ],
  },
  daycare: {
    id: "daycare",
    venueTitle: "Daycare & Youth Center",
    subtitle: "Classroom alert → Protected hallway bypass → Safe courtyard muster → Verified parent pickup.",
    videoSrc: "/media/waypoint-daycare.mp4",
    posterSrc: "/media/waypoint-daycare-poster.jpg",
    chapters: [
      { id: "wp1", label: "1. Classroom Alert", timeSec: 0, timeLabel: "0:00", caption: "Main Hallway smoke triggers a calm offline classroom alert with passive ceiling room sweep." },
      { id: "wp2", label: "2. Hallway Bypass", timeSec: 6, timeLabel: "0:06", caption: "Class follows the Blue Line through Pre-K Room C—completely bypassing the smoke-filled hallway." },
      { id: "wp3", label: "3. Courtyard Muster", timeSec: 12, timeLabel: "0:12", caption: "100% offline headcount verified in the North Courtyard in 2m 15s." },
      { id: "wp4", label: "4. Parent Pickup", timeSec: 18, timeLabel: "0:18", caption: "Cryptographic offline Pierce Pass guardian handoff at North Safe Gate—24/24 accounted for." },
    ],
  },
};

export function VenueWaypointWalkthrough({
  active,
  venues,
  onSelect,
}: {
  active: EnvironmentId;
  venues: { id: EnvironmentId; label: string }[];
  onSelect: (id: EnvironmentId) => void;
}) {
  const spec = WALKTHROUGHS[active] ?? WALKTHROUGHS.building;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    setActiveChapterIdx(0);
    setStarted(false);
    setPaused(true);
    const v = videoRef.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
      v.load();
    }
  }, [active]);

  const jumpTo = (idx: number, timeSec: number) => {
    setActiveChapterIdx(idx);
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = timeSec + 0.05;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime;
    const idx = Math.min(spec.chapters.length - 1, Math.max(0, Math.floor(t / 6)));
    if (idx !== activeChapterIdx) setActiveChapterIdx(idx);
  };

  const activeChapter = spec.chapters[activeChapterIdx] ?? spec.chapters[0];

  const startPlayback = () => {
    const v = videoRef.current;
    if (!v) return;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  return (
    <section
      className="wp-walkthrough"
      aria-labelledby="wp-walkthrough-heading"
      data-testid="venue-waypoint-walkthrough"
      data-walkthrough-venue={spec.id}
    >
      <div className="wp-walkthrough-head">
        <div className="wp-walkthrough-titles">
          <div className="wp-walkthrough-kicker">Synced Waypoint Walkthrough · {spec.venueTitle}</div>
          <h3 id="wp-walkthrough-heading">What you see at each waypoint</h3>
          <p className="wp-walkthrough-sub">{spec.subtitle}</p>
        </div>

        <div className="wp-venue-pills" role="tablist" aria-label="Select venue waypoint video">
          {venues.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={v.id === active}
              className={"wp-venue-pill" + (v.id === active ? " is-active" : "")}
              onClick={() => onSelect(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="wp-video-shell">
        <video
          ref={videoRef}
          key={spec.videoSrc}
          className="wp-video-el"
          src={spec.videoSrc}
          poster={spec.posterSrc}
          controls
          playsInline
          {...{ "webkit-playsinline": "true" }}
          preload="metadata"
          width={1280}
          height={720}
          onTimeUpdate={onTimeUpdate}
          onPlay={() => {
            setStarted(true);
            setPaused(false);
          }}
          onPause={() => setPaused(true)}
          onEnded={() => setPaused(true)}
          aria-label={spec.venueTitle + " waypoint walkthrough video"}
        />
        {!started && paused ? (
          <button
            type="button"
            className="wp-play-overlay"
            onClick={startPlayback}
            aria-label={"Play " + spec.venueTitle + " waypoint walkthrough video"}
            data-testid="wp-play-overlay"
          >
            <span className="wp-play-circle" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            <span className="wp-play-label">Play walkthrough</span>
          </button>
        ) : null}
      </div>

      <div className="wp-chapters" role="group" aria-label="Jump to waypoint chapter">
        {spec.chapters.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            className={"wp-chapter-btn" + (idx === activeChapterIdx ? " is-active" : "")}
            onClick={() => jumpTo(idx, ch.timeSec)}
            data-testid={"wp-chapter-" + idx}
          >
            <span className="wp-chapter-meta">
              <span>Waypoint 0{idx + 1}</span>
              <span>{ch.timeLabel}</span>
            </span>
            <span className="wp-chapter-label">{ch.label}</span>
          </button>
        ))}
      </div>

      <div className="wp-caption-bar">
        <p className="wp-caption-text" data-testid="wp-active-caption">
          <strong>{activeChapter.label}:</strong> {activeChapter.caption}
        </p>
        <CompactDisclaimer
          summary="Simulated waypoint walkthrough"
          title="Simulated waypoint walkthrough disclaimer"
          asteriskOnly
          label="Simulated waypoint walkthrough disclaimer"
        >
          <p>
            Illustrative waypoint walkthroughs based on True Index Labs&apos; synthetic 3D venue scenarios and 120,000,000-trial simulation suite.
          </p>
          <p>{ALERT_NOTICE}</p>
          <p>{DISCLAIMERS.join(" ")}</p>
        </CompactDisclaimer>
      </div>
    </section>
  );
}
