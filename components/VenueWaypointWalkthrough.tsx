"use client";

import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { ALERT_NOTICE, DISCLAIMERS } from "@/lib/copy";
import type { EnvironmentId } from "@/lib/buildingGraph";
import "@/app/waypoint-walkthrough.css";

export type LiveWalkthroughSync = {
  playing: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  simTimeSec: number;
  maxSimSec: number;
  onSeek: (sec: number, autoPlay?: boolean) => void;
  withoutPierceSec: number;
  withPierceSec: number;
  emergencyType: string;
  activeHazardLabel: string;
  trayItems: { kind: string; label: string }[];
  encounters: {
    shortLabel: string;
    venueSpot: string;
    redFloor: string;
    redDelaySec: number;
    blueDelaySec: number;
    blueActionTitle: string;
    phoneGuidance: string;
  }[];
  yourPhone: {
    floor: string;
    location: string;
    status: string;
    instruction: string;
    safe: boolean;
    remainingSec: number;
  };
  withoutPierceSnap: {
    floor: string;
    location: string;
    status: string;
    eventTitle: string;
    safe: boolean;
  };
  responderStatus: string;
  groupCount: number;
  targetLabel: string;
};

type VenueSceneMeta = {
  id: EnvironmentId;
  venueTitle: string;
  defaultRedSec: number;
  defaultBlueSec: number;
  defaultBlockedLabel: string;
  defaultClearLabel: string;
  defaultFireLabel: string;
  defaultReunionLabel: string;
  videoSrc: string;
};

const VENUE_META: Record<EnvironmentId, VenueSceneMeta> = {
  building: {
    id: "building",
    venueTitle: "High-Rise & Parking Garage",
    defaultRedSec: 228,
    defaultBlueSec: 135,
    defaultBlockedLabel: "Stairwell A Door Jammed",
    defaultClearLabel: "Pressurized Stairwell B · Clear Path",
    defaultFireLabel: "Lobby Fire & Smoke Ahead",
    defaultReunionLabel: "Safe Courtyard Reunion",
    videoSrc: "/media/waypoint-building.mp4",
  },
  ship: {
    id: "ship",
    venueTitle: "Ship & Port Dock",
    defaultRedSec: 250,
    defaultBlueSec: 152,
    defaultBlockedLabel: "Midships Watertight Door Sealed",
    defaultClearLabel: "Forward Stairwell · Clear Path",
    defaultFireLabel: "Midships Smoke & Fire Ahead",
    defaultReunionLabel: "Port Dockside Reunion",
    videoSrc: "/media/waypoint-ship.mp4",
  },
  arena: {
    id: "arena",
    venueTitle: "Sporting Stadium & Arena",
    defaultRedSec: 132,
    defaultBlueSec: 79,
    defaultBlockedLabel: "North Concourse Gate Jammed",
    defaultClearLabel: "South Ramp & Gate C · Clear Flow",
    defaultFireLabel: "Concession Fire & Smoke Ahead",
    defaultReunionLabel: "South Outer Plaza Reunion",
    videoSrc: "/media/waypoint-arena.mp4",
  },
  hospital: {
    id: "hospital",
    venueTitle: "Hospital Campus",
    defaultRedSec: 236,
    defaultBlueSec: 144,
    defaultBlockedLabel: "East Wing Containment Doors Sealed",
    defaultClearLabel: "Protected Transfer Corridor · Clear",
    defaultFireLabel: "Wing Fire & Smoke Ahead",
    defaultReunionLabel: "South Lawn Family Reunion",
    videoSrc: "/media/waypoint-hospital.mp4",
  },
  museum: {
    id: "museum",
    venueTitle: "Horizon Science Museum",
    defaultRedSec: 205,
    defaultBlueSec: 125,
    defaultBlockedLabel: "Atrium Rotunda Shutter Blocked",
    defaultClearLabel: "West Gallery Passage · Clear Path",
    defaultFireLabel: "Atrium Fire & Smoke Ahead",
    defaultReunionLabel: "South Lawn Family Reunion",
    videoSrc: "/media/waypoint-museum.mp4",
  },
  daycare: {
    id: "daycare",
    venueTitle: "Daycare & Youth Center",
    defaultRedSec: 222,
    defaultBlueSec: 135,
    defaultBlockedLabel: "Main Hallway Door Blocked",
    defaultClearLabel: "Pre-K Room C Side Corridor · Clear",
    defaultFireLabel: "Front Hall Fire & Smoke Ahead",
    defaultReunionLabel: "North Courtyard Parent Reunion",
    videoSrc: "/media/waypoint-daycare.mp4",
  },
};

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function fmtSaved(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${String(r).padStart(2, "0")}s` : `${r}s`;
}

function clamp(v: number, lo = 0, hi = 1): number {
  return Math.max(lo, Math.min(hi, v));
}

export function VenueWaypointWalkthrough({
  active,
  venues,
  onSelect,
  live,
}: {
  active: EnvironmentId;
  venues: { id: EnvironmentId; label: string }[];
  onSelect: (id: EnvironmentId) => void;
  live?: LiveWalkthroughSync;
}) {
  const meta = VENUE_META[active] ?? VENUE_META.building;
  const redSec = Math.max(10, Math.round(live?.withoutPierceSec ?? meta.defaultRedSec));
  const blueSec = Math.max(5, Math.min(redSec - 1, Math.round(live?.withPierceSec ?? meta.defaultBlueSec)));
  const savedSec = Math.max(0, redSec - blueSec);
  const pctFaster = Math.max(1, Math.round((savedSec / Math.max(1, redSec)) * 100));

  const maxSec = Math.max(redSec, live?.maxSimSec ?? redSec, 1);
  const simT = clamp(live?.simTimeSec ?? 0, 0, maxSec);
  const p = simT / maxSec;
  const playing = live?.playing ?? false;

  // Dynamic scenario labels from the customer's placed hazards & encounters
  const trayItems = live?.trayItems ?? [];
  const primaryTray = trayItems[0];
  const secondaryTray = trayItems[1];
  const primaryEnc = live?.encounters?.[0];
  const hasCustomScenario = trayItems.length > 0 || (live?.encounters?.length ?? 0) > 0;
  const scenarioSummary =
    trayItems.length > 1
      ? `${trayItems.length}-event custom stack: ${trayItems.map((t) => t.label).slice(0, 2).join(" + ")}`
      : primaryTray
        ? `Custom scenario: ${primaryTray.label}`
        : live?.activeHazardLabel && live.emergencyType !== "none"
          ? `Active scenario: ${live.activeHazardLabel}`
          : "Everyday mode · Drop any hazard above to see routes adapt live";

  const blockedHeadline = primaryTray
    ? `${primaryTray.label} · Blocked`
    : primaryEnc
      ? `${primaryEnc.shortLabel} at ${primaryEnc.redFloor}`
      : meta.defaultBlockedLabel;

  const secondaryHazardHeadline = secondaryTray
    ? `${secondaryTray.label} Ahead`
    : primaryTray && primaryTray.kind === "fire"
      ? `${primaryTray.label} Spreading`
      : live?.activeHazardLabel && live.emergencyType !== "none"
        ? `${live.activeHazardLabel} Ahead`
        : meta.defaultFireLabel;

  // Scene plate URLs
  const sceneNormal = `/media/scenes/${meta.id}-1-normal.jpg`;
  const sceneBlocked = `/media/scenes/${meta.id}-2-blocked.jpg`;
  const sceneStair = `/media/scenes/${meta.id}-3-stairwell.jpg`;
  const sceneFire = `/media/scenes/${meta.id}-4-fire.jpg`;
  const sceneReunion = `/media/scenes/${meta.id}-5-reunion.jpg`;

  // Timeline phases mapped cleanly to the shared simulator clock
  const isOpening = p < 0.06;
  const isEndCard = p >= 0.92;
  const isSplit = !isOpening && !isEndCard;

  const blueArrived = simT >= blueSec || Boolean(live?.yourPhone?.safe);
  const rightClockSec = blueArrived ? blueSec : simT;
  const blueArrivalFrac = clamp(blueSec / maxSec, 0.35, 0.86);

  // Left Panel (WITHOUT PIERCE) state
  let leftScene = sceneNormal;
  let leftBadge = "MAIN CORRIDOR · NO LIVE REROUTING";
  let leftTitle = live?.withoutPierceSnap
    ? `${live.withoutPierceSnap.floor} · ${live.withoutPierceSnap.location}`
    : "Heading down main corridor";
  let leftTone: "red" | "amber" | "neutral" = "neutral";
  let leftDelaySec: number | null = null;

  if (p >= 0.16 && p < 0.46) {
    leftScene = sceneBlocked;
    leftDelaySec = clamp((p - 0.16) / 0.30, 0, 1) * 8.0;
    leftBadge = `BLOCKED DOOR · DELAY +${leftDelaySec.toFixed(1)}s / 8.0s`;
    leftTitle = `${blockedHeadline} — Searching for alternate path...`;
    leftTone = "red";
  } else if (p >= 0.46 && p < 0.68) {
    leftScene = sceneStair;
    leftBadge = "BACKTRACKING · STAIRWELL CONGESTION";
    leftTitle = live?.withoutPierceSnap
      ? `${live.withoutPierceSnap.floor} · ${live.withoutPierceSnap.status}`
      : "Backtracking through crowded stairwell";
    leftTone = "amber";
  } else if (p >= 0.68) {
    leftScene = sceneFire;
    leftBadge = `${secondaryHazardHeadline.toUpperCase()} · REROUTING AGAIN`;
    leftTitle = `${secondaryHazardHeadline} — Still searching for clear exit...`;
    leftTone = "red";
  }

  // Right Panel (WITH PIERCE) state
  let rightScene = sceneNormal;
  let rightBadge = "PIERCE ALERT · INSTANT REROUTE · 0s DELAY";
  let rightTitle = live?.yourPhone?.instruction || `Avoid ${blockedHeadline} → ${meta.defaultClearLabel}`;
  let rightTone: "blue" | "green" = "blue";
  let showGuidanceArrow = true;

  if (blueArrived) {
    rightScene = sceneReunion;
    rightBadge = `SAFE & REUNITED · ${fmtClock(blueSec)} · ${pctFaster}% FASTER`;
    rightTitle = `${live?.targetLabel || meta.defaultReunionLabel} · Saved ${fmtSaved(savedSec)} vs. baseline`;
    rightTone = "green";
    showGuidanceArrow = false;
  } else if (p >= 0.15) {
    rightScene = sceneStair;
    rightBadge = "OFFLINE BLUE LINE · CLEAR PATH · 0s DELAY";
    rightTitle = live?.yourPhone
      ? `${live.yourPhone.floor} · ${live.yourPhone.instruction}`
      : meta.defaultClearLabel;
    rightTone = "blue";
    showGuidanceArrow = true;
  }

  // 4 Synced Waypoint Chapters
  const chapters = [
    {
      id: "ch1",
      label: "1. Normal Start",
      frac: 0.0,
      timeSec: 0,
      caption: `Clean everyday view of ${meta.venueTitle} before the incident begins.`,
    },
    {
      id: "ch2",
      label: "2. Blocked (+8s) vs. Reroute",
      frac: 0.22,
      timeSec: Math.round(maxSec * 0.22),
      caption: `Without Pierce stalls 8s at ${blockedHeadline}; Pierce routes around it with 0s delay.`,
    },
    {
      id: "ch3",
      label: "3. Hazard vs. Reunion",
      frac: Math.min(0.84, Math.max(blueArrivalFrac + 0.04, 0.68)),
      timeSec: Math.round(maxSec * Math.min(0.84, Math.max(blueArrivalFrac + 0.04, 0.68))),
      caption: `With Pierce is already safe and reunited at ${fmtClock(blueSec)} while the baseline clock keeps running.`,
    },
    {
      id: "ch4",
      label: "4. Tagline Finale",
      frac: 0.94,
      timeSec: Math.round(maxSec * 0.94),
      caption: `In an emergency, even seconds count. We can help you save minutes! (${pctFaster}% faster).`,
    },
  ];

  let activeChapterIdx = 0;
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (p + 0.005 >= chapters[i].frac) {
      activeChapterIdx = i;
      break;
    }
  }
  const activeChapter = chapters[activeChapterIdx] ?? chapters[0];

  const handleToggle = () => {
    if (live?.onTogglePlay) live.onTogglePlay();
  };

  const handleSeekFrac = (frac: number, autoPlay?: boolean) => {
    if (live?.onSeek) live.onSeek(clamp(frac, 0, 1) * maxSec, autoPlay);
  };

  return (
    <section
      className="wp-walkthrough"
      aria-labelledby="wp-walkthrough-heading"
      data-testid="venue-waypoint-walkthrough"
      data-walkthrough-venue={meta.id}
      data-walkthrough-playing={playing ? "true" : "false"}
      data-walkthrough-custom={hasCustomScenario ? "true" : "false"}
    >
      <div className="wp-walkthrough-head">
        <div className="wp-walkthrough-titles">
          <div className="wp-walkthrough-kicker">
            Synced Side-by-Side Walkthrough · {meta.venueTitle}
          </div>
          <h3 id="wp-walkthrough-heading">Without Pierce vs. With Pierce — Live in Lockstep</h3>
          <p className="wp-walkthrough-sub">{scenarioSummary}</p>
        </div>

        <div className="wp-head-actions">
          <button
            type="button"
            className={"wp-master-play" + (playing ? " is-playing" : "")}
            onClick={handleToggle}
            data-testid="wp-master-play"
            aria-label={playing ? "Pause 3D stage, side-by-side walkthrough, devices, and timeline" : "Play 3D stage, side-by-side walkthrough, devices, and timeline together"}
          >
            <span className="wp-master-icon" aria-hidden="true">
              {playing ? (
                <svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              ) : (
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
              )}
            </span>
            <span>{playing ? "Pause All" : "Play All Together"}</span>
          </button>

          <button
            type="button"
            className="wp-restart-btn"
            onClick={() => (live?.onRestart ? live.onRestart() : handleSeekFrac(0, true))}
            aria-label="Restart synchronized simulation"
          >
            Restart
          </button>
        </div>
      </div>

      {/* LIVE SIDE-BY-SIDE ANIMATED STAGE */}
      <div className="wp-stage-shell" data-phase={isOpening ? "opening" : isEndCard ? "endcard" : "split"}>
        {/* Phase 1: Full-Frame Clean Normal Scene */}
        {isOpening ? (
          <div className="wp-opening-frame">
            <img
              src={sceneNormal}
              alt={`${meta.venueTitle} normal everyday operations`}
              className={"wp-scene-img" + (playing ? " is-kb-slow" : "")}
            />
            <div className="wp-opening-grad-top" />
            <div className="wp-opening-grad-bot" />
            <div className="wp-opening-pill">
              <span className="wp-dot is-green" />
              <span>NORMAL OPERATIONS · EVERYDAY MODE</span>
            </div>
            <div className="wp-opening-copy">
              <div className="wp-opening-title">{meta.venueTitle}</div>
              <div className="wp-opening-meta">
                Without Pierce ({fmtClock(redSec)}) vs. With Pierce ({fmtClock(blueSec)}) · <strong>{pctFaster}% Faster</strong>
              </div>
            </div>
            {!playing ? (
              <button
                type="button"
                className="wp-play-overlay"
                onClick={handleToggle}
                aria-label={`Play ${meta.venueTitle} synchronized side-by-side comparison`}
                data-testid="wp-play-overlay"
              >
                <span className="wp-play-circle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false"><path d="M8 5.5v13l11-6.5z" /></svg>
                </span>
                <span className="wp-play-label">Play All Together</span>
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Phase 2: Synchronized Side-by-Side Split-Screen */}
        {isSplit ? (
          <div className="wp-split-wrap">
            {/* Shared Concurrent Top Clock Header */}
            <div className="wp-split-header">
              <div className="wp-hdr-side is-left">
                <div className="wp-hdr-title-row">
                  <span className="wp-dot is-red" />
                  <span className="wp-hdr-name">WITHOUT PIERCE</span>
                </div>
                <div className="wp-hdr-clock is-red mono" data-testid="wp-red-clock">
                  {fmtClock(simT)}
                </div>
              </div>

              <div className="wp-hdr-center">
                <span className="wp-hdr-center-kicker">CONCURRENT</span>
                <span className="wp-hdr-center-time mono">{fmtClock(simT)}</span>
              </div>

              <div className="wp-hdr-side is-right">
                <div className="wp-hdr-title-row">
                  <span className={"wp-dot " + (blueArrived ? "is-green" : "is-blue")} />
                  <span className="wp-hdr-name">WITH PIERCE</span>
                </div>
                <div
                  className={"wp-hdr-clock mono " + (blueArrived ? "is-green" : "is-blue")}
                  data-testid="wp-blue-clock"
                >
                  {fmtClock(rightClockSec)}
                </div>
              </div>
            </div>

            {/* Two Side-by-Side Illustrated Panels */}
            <div className="wp-split-panels">
              {/* LEFT PANEL: WITHOUT PIERCE */}
              <div className={"wp-panel is-left tone-" + leftTone} data-testid="wp-panel-left">
                <img
                  key={leftScene}
                  src={leftScene}
                  alt={`Without Pierce: ${leftTitle}`}
                  className={"wp-scene-img" + (playing ? " is-kb-left" : "") + (leftTone === "amber" ? " is-dimmed" : "")}
                />
                <div className="wp-panel-grad" />
                <div className={"wp-panel-pill tone-" + leftTone}>
                  <span className="wp-pill-dot" />
                  <span>{leftBadge}</span>
                </div>
                <div className="wp-panel-card">
                  <div className="wp-panel-card-title">{leftTitle}</div>
                  {leftDelaySec !== null ? (
                    <div className="wp-delay-row">
                      <div className="wp-delay-track">
                        <div className="wp-delay-fill is-red" style={{ width: `${(leftDelaySec / 8) * 100}%` }} />
                      </div>
                      <span className="wp-delay-num mono">+{leftDelaySec.toFixed(1)}s</span>
                    </div>
                  ) : (
                    <div className="wp-delay-row">
                      <div className="wp-delay-track">
                        <div className="wp-delay-fill is-red" style={{ width: `${clamp(p * 82, 8, 92)}%` }} />
                      </div>
                      <span className="wp-panel-card-sub">STILL IN TRANSIT</span>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT PANEL: WITH PIERCE */}
              <div className={"wp-panel is-right tone-" + rightTone} data-testid="wp-panel-right">
                <img
                  key={rightScene}
                  src={rightScene}
                  alt={`With Pierce: ${rightTitle}`}
                  className={"wp-scene-img" + (playing ? " is-kb-right" : "")}
                />
                <div className="wp-panel-grad" />
                <div className={"wp-panel-pill tone-" + rightTone}>
                  <span className="wp-pill-dot" />
                  <span>{rightBadge}</span>
                </div>
                {showGuidanceArrow ? (
                  <div className="wp-pierce-chevron" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M12 4l7 8h-4.5v8h-5v-8H5z" /></svg>
                  </div>
                ) : null}
                <div className="wp-panel-card">
                  <div className="wp-panel-card-title">{rightTitle}</div>
                  <div className="wp-delay-row">
                    <div className="wp-delay-track">
                      <div
                        className={"wp-delay-fill " + (blueArrived ? "is-green" : "is-blue")}
                        style={{ width: `${blueArrived ? 100 : clamp((simT / Math.max(1, blueSec)) * 100, 10, 98)}%` }}
                      />
                    </div>
                    <span className={"wp-panel-card-sub " + (blueArrived ? "is-green" : "is-blue")}>
                      {blueArrived ? `LOCKED AT ${fmtClock(blueSec)}` : "0s DELAY · OFFLINE"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Phase 3: Closing Tagline End-Card */}
        {isEndCard ? (
          <div className="wp-endcard" data-testid="wp-endcard">
            <img src={sceneReunion} alt="" aria-hidden="true" className="wp-endcard-bg" />
            <div className="wp-endcard-scrim" />
            <div className="wp-endcard-inner">
              <div className="wp-endcard-pill">PIERCE · {pctFaster}% FASTER TO SAFETY</div>
              <div className="wp-endcard-headline">
                In an emergency, even seconds count.
                <br />
                We can help you save minutes!
              </div>
              <div className="wp-endcard-rule" />
              <div className="wp-endcard-sub">
                Benefits compound during emergencies. Good every day, excellent when you need it most.
              </div>
              <div className="wp-endcard-stats mono">
                Without Pierce: {fmtClock(redSec)} · With Pierce: {fmtClock(blueSec)} · Saved {fmtSaved(savedSec)}
              </div>
              <div className="wp-endcard-brand">TRUE INDEX LABS</div>
            </div>
          </div>
        ) : null}
      </div>

      {/* SHARED TIMELINE SCRUBBER + STACKED RED/BLUE BARS + LIVE YOUR PHONE & RESPONDER DEVICE STRIP */}
      <div className="wp-sync-strip">
        <div className="wp-dual-bars" aria-label="Concurrent Red and Blue evacuation progress">
          <div className="wp-bar-row">
            <span className="wp-bar-label is-red">Without Pierce</span>
            <div className="wp-bar-track">
              <div className="wp-bar-fill is-red" style={{ width: `${clamp((simT / Math.max(1, redSec)) * 100, 2, 100)}%` }} />
            </div>
            <span className="wp-bar-time mono is-red">{fmtClock(Math.min(simT, redSec))} / {fmtClock(redSec)}</span>
          </div>
          <div className="wp-bar-row">
            <span className={"wp-bar-label " + (blueArrived ? "is-green" : "is-blue")}>With Pierce</span>
            <div className="wp-bar-track">
              <div
                className={"wp-bar-fill " + (blueArrived ? "is-green" : "is-blue")}
                style={{ width: `${blueArrived ? 100 : clamp((simT / Math.max(1, blueSec)) * 100, 2, 100)}%` }}
              />
            </div>
            <span className={"wp-bar-time mono " + (blueArrived ? "is-green" : "is-blue")}>
              {blueArrived ? `SAFE ${fmtClock(blueSec)}` : `${fmtClock(simT)} / ${fmtClock(blueSec)}`}
            </span>
          </div>
        </div>
        <div className="wp-scrubber-row">
          <span className="wp-scrub-time mono">{fmtClock(simT)}</span>
          <div className="wp-scrub-track-wrap">
            <input
              type="range"
              className="wp-scrub-range"
              min={0}
              max={maxSec}
              step={0.25}
              value={simT}
              onChange={(e) => live?.onSeek?.(Number(e.target.value))}
              aria-label="Scrub synchronized 3D stage, side-by-side walkthrough, devices, and timeline"
            />
            <span
              className="wp-scrub-marker is-blue"
              style={{ left: `${clamp(blueArrivalFrac * 100, 12, 94)}%` }}
              title={`With Pierce safe at ${fmtClock(blueSec)}`}
            >
              Pierce {fmtClock(blueSec)}
            </span>
          </div>
          <span className="wp-scrub-time mono">{fmtClock(maxSec)}</span>
        </div>

        <div className="wp-live-devices" data-testid="wp-live-devices">
          <div className={"wp-dev-card " + (blueArrived ? "is-green" : "is-blue")}>
            <div className="wp-dev-kicker">
              <span className={"wp-dot " + (blueArrived ? "is-green" : "is-blue")} />
              <span>Your Phone · Live</span>
              <span className="wp-dev-badge mono">
                {blueArrived ? "SAFE" : `${fmtClock(live?.yourPhone?.remainingSec ?? Math.max(0, blueSec - simT))} left`}
              </span>
            </div>
            <div className="wp-dev-body">
              <strong>{live?.yourPhone?.floor || "Active Floor"}:</strong>{" "}
              {live?.yourPhone?.instruction || meta.defaultClearLabel}
            </div>
          </div>

          <div className="wp-dev-card is-responder">
            <div className="wp-dev-kicker">
              <span className="wp-dot is-amber" />
              <span>Responder Device · Live</span>
              <span className="wp-dev-badge mono">
                {trayItems.length > 0 ? `${trayItems.length} pinned` : "Synced"}
              </span>
            </div>
            <div className="wp-dev-body">
              {live?.responderStatus || "Monitoring venue mesh and active exit throughput."}
            </div>
          </div>
        </div>
      </div>

      {/* 4 CLICKABLE WAYPOINT CHAPTERS */}
      <div className="wp-chapters" role="group" aria-label="Jump to waypoint chapter">
        {chapters.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            className={"wp-chapter-btn" + (idx === activeChapterIdx ? " is-active" : "")}
            onClick={() => handleSeekFrac(ch.frac, true)}
            data-testid={"wp-chapter-" + idx}
          >
            <span className="wp-chapter-meta">
              <span>Step 0{idx + 1}</span>
              <span>{fmtClock(ch.timeSec)}</span>
            </span>
            <span className="wp-chapter-label">{ch.label}</span>
          </button>
        ))}
      </div>

      <div className="wp-caption-bar">
        <p className="wp-caption-text">{activeChapter.caption}</p>
        <div className="wp-caption-right">
          <div className="wp-venue-pills" role="tablist" aria-label="Switch venue walkthrough">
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
          <a className="wp-mp4-link" href={meta.videoSrc} target="_blank" rel="noopener noreferrer">
            HD MP4 ↗
          </a>
        </div>
      </div>

      <CompactDisclaimer
        summary="Illustrative side-by-side comparison · Offline-capable advisory guidance*"
        label="Illustrative walkthrough & alert notice"
      >
        <p>{DISCLAIMERS[0]}</p>
        <p>{ALERT_NOTICE}</p>
      </CompactDisclaimer>
    </section>
  );
}
