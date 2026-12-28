"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StableText } from "@/components/StableText";
import type { ExtraTimelineEvent } from "@/lib/cameraFocus";
import {
  formatDuration,
  formatMinSec,
  type EvacuationTimeline,
  type TimelineEvent,
} from "@/lib/buildingGraph";

type Track = "red" | "blue";
type Side = "above" | "below";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function conciseTimelineLabel(ev: TimelineEvent): string {
  switch (ev.id) {
    case "r-alarm": return "Alarm & reaction";
    case "r-approach": return ev.title.startsWith("Enter") ? "Enter primary route" : "Walk primary corridor";
    case "r-corridor": return "Approach hazard";
    case "r-blockage": return "Find blockage";
    case "r-bottleneck": return "Crowd-flood bottleneck";
    case "r-wander": return "Backtrack & wander";
    case "r-exit": return "Exit via secondary route";
    case "b-alert": return "Offline reroute";
    case "b-enter": return ev.title.includes("corridor") ? "Take clear corridor" : "Enter clear stairwell";
    case "b-bypass": return "Bypass blocked zone";
    case "r-orient": return "Check map & signage";
    case "r-walk": return "Walk primary corridor";
    case "b-walk": return "Follow direct route";
    case "r-arrive": return "Reach destination";
    case "b-arrive": return ev.detail.includes("muster") ? "Arrive at muster" : "Reach destination";
    default:
      return ev.title.replace(" flights of stairs", " flights").replace(" smoothly", "");
  }
}

export function timelineEventAt(events: TimelineEvent[], t: number): TimelineEvent | undefined {
  return events.find((e) => t >= e.startSec && t < e.endSec) ?? events[events.length - 1];
}

function eventColor(track: Track, ev: TimelineEvent): string {
  if (track === "blue") return ev.kind === "muster" ? "#059669" : "#1D4ED8";
  if (ev.kind === "blockage" || ev.kind === "bottleneck") return "#DC2626";
  if (ev.kind === "wander") return "#D97706";
  return "#A77F86";
}

type Rect = { x: number; y: number; w: number; h: number };
type Seg = { x1: number; y1: number; x2: number; y2: number };

function rectsOverlap(a: Rect, b: Rect, gap = 6) {
  return a.x < b.x + b.w + gap && a.x + a.w + gap > b.x &&
    a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
}

function segHitsRect(s: Seg, r: Rect) {
  const minX = Math.min(s.x1, s.x2), maxX = Math.max(s.x1, s.x2);
  const minY = Math.min(s.y1, s.y2), maxY = Math.max(s.y1, s.y2);
  return maxX > r.x + 1 && minX < r.x + r.w - 1 &&
    maxY > r.y + 1 && minY < r.y + r.h - 1;
}

type Callout = {
  key: string;
  ev?: TimelineEvent;
  x: number;
  left: number;
  side: Side;
  lane: number;
  w: number;
  h: number;
  top: number;
  finish?: boolean;
};

type TrackLayout = {
  callouts: Callout[];
  rail: number;
  height: number;
  savedTop: number;
  savedHeight: number;
};

function layoutTrack(
  events: TimelineEvent[],
  track: Track,
  width: number,
  maxSec: number,
  timeline: EvacuationTimeline,
): TrackLayout {
  const cardW = width < 720 ? 142 : Math.min(166, Math.max(150, width / 5.5));
  const cardH = 56;
  const laneGap = 12;
  const pitch = cardH + laneGap;
  const baseGap = 20;
  const finishX = clamp(timeline.withPierceSec / maxSec, 0, 1) * width;
  const savedWidth = Math.max(0, width - finishX);
  const savedHeight = savedWidth >= 270 ? 38 : savedWidth >= 120 ? 52 : 68;
  const belowOffset = track === "blue" && timeline.savedSec > 0 ? savedHeight + 16 : 0;

  const placed: Callout[] = [];

  const relativeTop = (side: Side, lane: number, h: number) =>
    side === "above"
      ? -baseGap - lane * pitch - h
      : baseGap + belowOffset + lane * pitch;

  const connector = (c: Callout): Seg[] => {
    const cx = clamp(c.x, c.left + 12, c.left + c.w - 12);
    const edge = c.side === "above" ? c.top + c.h : c.top;
    const elbow = c.side === "above" ? edge + 6 : edge - 6;
    return [
      { x1: c.x, y1: 0, x2: c.x, y2: elbow },
      { x1: c.x, y1: elbow, x2: cx, y2: elbow },
      { x1: cx, y1: elbow, x2: cx, y2: edge },
    ];
  };
  const rect = (c: Callout): Rect => ({ x: c.left, y: c.top, w: c.w, h: c.h });

  const place = (key: string, x: number, w: number, h: number, ev?: TimelineEvent, finish = false, index = 0) => {
    let best: Callout | null = null;
    let bestScore = Infinity;
    const desired = finish ? clamp(x - w, 0, width - w) : clamp(x - w / 2, 0, width - w);
    const maxLanes = events.length + 2;

    for (let lane = 0; lane < maxLanes; lane++) {
      for (const side of ["above", "below"] as Side[]) {
        if (finish && side !== "above") continue;
        const top = relativeTop(side, lane, h);
        const laneItems = placed.filter((p) => p.side === side && p.lane === lane);
        const candidates = new Set<number>([desired, 0, width - w, clamp(x - w / 2, 0, width - w)]);
        for (const p of laneItems) {
          candidates.add(clamp(p.left + p.w + 8, 0, width - w));
          candidates.add(clamp(p.left - w - 8, 0, width - w));
        }
        // Also consider positions aligned with the pin edges.
        candidates.add(clamp(x - 14, 0, width - w));
        candidates.add(clamp(x - w + 14, 0, width - w));

        for (const left of candidates) {
          const c: Callout = { key, ev, x, left, side, lane, w, h, top, finish };
          const r = rect(c);
          if (placed.some((p) => rectsOverlap(r, rect(p)))) continue;
          const lines = connector(c);
          let crossings = 0;
          for (const p of placed) {
            if (lines.some((l) => segHitsRect(l, rect(p)))) crossings++;
            if (connector(p).some((l) => segHitsRect(l, r))) crossings++;
          }
          const anchor = clamp(x, left + 8, left + w - 8);
          const distance = Math.abs(anchor - x);
          const centerDistance = Math.abs(left + w / 2 - x);
          const preferred: Side = index % 2 === 0 ? "above" : "below";
          const score =
            lane * 125 +
            distance * 1.15 +
            centerDistance * 0.12 +
            crossings * 1000 +
            (side === preferred ? 0 : 12);
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }
      }
      // Deeper lanes cannot beat a nearby, non-crossing placement.
      if (best && bestScore < (lane + 1) * 125) break;
    }
    if (best) placed.push(best);
  };

  if (track === "blue") {
    const fw = Math.min(width, 190);
    place("finish", finishX, fw, 30, undefined, true, 0);
  }
  events.forEach((ev, i) => {
    place(ev.id, clamp(ev.startSec / maxSec, 0, 1) * width, cardW, cardH, ev, false, i);
  });

  // The finish flag is shorter than a card; keep it close to the rail.
  const minTop = Math.min(-baseGap, ...placed.map((p) => p.top));
  const rail = -minTop + 8;
  const savedTop = rail + 12;
  let bottom = rail + 18;
  if (track === "blue" && timeline.savedSec > 0) bottom = Math.max(bottom, savedTop + savedHeight);
  const callouts = placed.map((p) => ({ ...p, top: p.top + rail }));
  for (const c of callouts) bottom = Math.max(bottom, c.top + c.h);
  return { callouts, rail, height: bottom + 10, savedTop, savedHeight };
}

export type TimelineEncounterPin = {
  id: string;
  timeSec: number;
  redTimeSec: number;
  label: string;
  redDelaySec: number;
  alerted: boolean;
  acknowledged: boolean;
};

type Props = {
  timeline: EvacuationTimeline;
  simTimeSec: number;
  playing: boolean;
  onToggle: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  encounterPins?: TimelineEncounterPin[];
  onInspectEvent?: (ev: TimelineEvent, track: Track) => void;
  onInspectEncounter?: (id: string, track: Track) => void;
  onInspectFinish?: (track: Track) => void;
  extraEvents?: ExtraTimelineEvent[];
  onInspectExtra?: (ev: ExtraTimelineEvent) => void;
};

export function SimPlaybackControls({
  timeline, simTimeSec, playing, onToggle, onRestart,
}: Omit<Props, "onSeek">) {
  const maxSec = Math.max(1, timeline.withoutPierceSec, timeline.withPierceSec, timeline.durationSec ?? 0);
  return (
    <div className="dt-controls">
      <button type="button" className="dt-btn dt-btn-primary" onClick={onToggle}>
        {playing ? "Pause" : simTimeSec >= maxSec ? "Play again" : "Play"}
      </button>
      <button type="button" className="dt-btn" onClick={onRestart}>Restart</button>
      <span className="dt-clock mono" aria-label="Simulated time">
        T+ {formatMinSec(simTimeSec)} <span>/ {formatMinSec(maxSec)}</span>
      </span>
    </div>
  );
}

export function StackedEvacuationTimeline(props: Props) {
  const { timeline, simTimeSec, onSeek, encounterPins = [] } = props;
  const scrollRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [width, setWidth] = useState(830);
  const [scrollable, setScrollable] = useState(false);
  const [inspected, setInspected] = useState<{ track: Track; id: string } | null>(null);

  useEffect(() => {
    const plot = plotRef.current;
    const scroll = scrollRef.current;
    if (!plot || !scroll) return;
    const measure = () => {
      const w = plot.clientWidth;
      if (w > 0) setWidth(w);
      setScrollable(scroll.scrollWidth > scroll.clientWidth + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(plot);
    ro.observe(scroll);
    return () => ro.disconnect();
  }, []);

  useEffect(() => setInspected(null), [timeline]);

  const maxSec = Math.max(1, timeline.withoutPierceSec, timeline.withPierceSec, timeline.durationSec ?? 0);
  const red = useMemo(() => layoutTrack(timeline.redEvents, "red", width, maxSec, timeline), [timeline, width, maxSec]);
  const blue = useMemo(() => layoutTrack(timeline.blueEvents, "blue", width, maxSec, timeline), [timeline, width, maxSec]);

  const ticks = useMemo(() => {
    const options = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1200, 1800, 3600, 7200];
    const target = Math.max(3, Math.min(6, Math.floor(width / 140)));
    const step = options.find((o) => maxSec / o <= target) ?? options[options.length - 1];
    const out: number[] = [0];
    for (let t = step; t < maxSec; t += step) {
      if (((maxSec - t) / maxSec) * width >= 58) out.push(t);
    }
    out.push(maxSec);
    return out;
  }, [maxSec, width]);

  const headerH = 34;
  const rulerH = 52;
  const redHeader = rulerH;
  const redTop = redHeader + headerH;
  const blueHeader = redTop + red.height + 8;
  const blueTop = blueHeader + headerH;
  const totalH = blueTop + blue.height;

  const seekFromClientX = (clientX: number) => {
    const el = plotRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onSeek(clamp((clientX - r.left) / Math.max(1, r.width), 0, 1) * maxSec);
  };

  const inspectedEvent = inspected
    ? (inspected.track === "red" ? timeline.redEvents : timeline.blueEvents).find((e) => e.id === inspected.id)
    : undefined;
  const currentRed = timelineEventAt(timeline.redEvents, simTimeSec);
  const currentBlue = timelineEventAt(timeline.blueEvents, simTimeSec);
  const detailTrack: Track = inspected?.track ?? "red";
  const detailEvent = inspectedEvent ?? currentRed;

  const renderTrack = (track: Track, layout: TrackLayout, top: number) => {
    const events = track === "red" ? timeline.redEvents : timeline.blueEvents;
    const endSec = track === "red" ? timeline.withoutPierceSec : timeline.withPierceSec;
    const endX = clamp(endSec / maxSec, 0, 1) * width;
    const active = timelineEventAt(events, simTimeSec);

    return (
      <div
        className={"dt-track dt-track-" + track}
        style={{ top, height: layout.height }}
        role="group"
        aria-label={track === "red" ? "Red timeline without Pierce" : "Blue timeline with Pierce"}
      >
        <div className="dt-rail" style={{ top: layout.rail - 5, width: endX }}>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="dt-segment"
              data-testid={"timeline-segment-" + track}
              onClick={(e) => {
                if (!props.onInspectEvent) return;
                e.stopPropagation();
                setInspected({ track, id: ev.id });
                props.onInspectEvent(ev, track);
              }}
              style={{
                left: (ev.startSec / Math.max(1, endSec)) * 100 + "%",
                width: (ev.durationSec / Math.max(1, endSec)) * 100 + "%",
                background: eventColor(track, ev),
              }}
            />
          ))}
        </div>

        {encounterPins.length > 0 ? (
          <div className="dt-encounter-pin-wrap" style={{ top: layout.rail - 26 }}>
            {encounterPins.map((pin, idx) => {
              const tVal = track === "red" ? pin.redTimeSec : pin.timeSec;
              const pinX = clamp(tVal / maxSec, 0, 1) * width;
              const pinW = track === "red" ? 172 : 186;
              const pinLeft = clamp(pinX - pinW / 2, 4, Math.max(4, width - pinW - 4));
              const staggerY = (idx % 2) * -22;
              const pinClass =
                track === "red"
                  ? "dt-encounter-pin is-red-delay"
                  : pin.acknowledged
                    ? "dt-encounter-pin is-confirmed"
                    : pin.alerted
                      ? "dt-encounter-pin is-alerted"
                      : "dt-encounter-pin";
              const shortText =
                track === "red"
                  ? `+${formatDuration(pin.redDelaySec)} · ${pin.label.replace("Encounter: ", "")}`
                  : `· ${pin.label}`;
              return (
                <div key={`${track}-${pin.id}`}>
                  <span
                    onClick={(e) => {
                      if (!props.onInspectEncounter) return;
                      e.stopPropagation();
                      props.onInspectEncounter(pin.id, track);
                    }}
                    className={"dt-encounter-dot" + (track === "red" ? " is-red" : pin.acknowledged ? " is-confirmed" : pin.alerted ? " is-alerted" : "")}
                    style={{ left: pinX }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    className={pinClass}
                    style={{ left: pinLeft, top: -6 + staggerY }}
                    data-testid={track === "blue" ? "blue-timeline-encounter-pin" : "red-timeline-encounter-pin"}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (props.onInspectEncounter) props.onInspectEncounter(pin.id, track);
                      else onSeek(tVal);
                    }}
                    title={`Jump to T+${formatMinSec(tVal)} · ${pin.label}`}
                  >
                    <span className="mono">{formatMinSec(tVal)}</span>
                    <span>{shortText}</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {track === "blue" && timeline.savedSec > 0 ? (
          <div
            className="dt-saved"
            style={{
              left: endX,
              width: Math.max(0, width - endX),
              top: layout.savedTop,
              height: layout.savedHeight,
            }}
          >
            <span>
              {width - endX >= 270
                ? `◀ ${formatDuration(timeline.savedSec)} SAVED · ${timeline.savedPct}% FASTER ▶`
                : `TIME SAVED: ${formatDuration(timeline.savedSec)} · ${timeline.savedPct}% FASTER`}
            </span>
          </div>
        ) : null}

        <svg className="dt-connectors" width={width} height={layout.height} aria-hidden="true">
          {layout.callouts.map((c) => {
            const cx = clamp(c.x, c.left + 12, c.left + c.w - 12);
            const edge = c.side === "above" ? c.top + c.h : c.top;
            const elbow = c.side === "above" ? edge + 6 : edge - 6;
            const color = c.finish ? "#059669" : c.ev ? eventColor(track, c.ev) : "#999";
            return (
              <path
                key={c.key}
                d={`M ${c.x} ${layout.rail} L ${c.x} ${elbow} L ${cx} ${elbow} L ${cx} ${edge}`}
                fill="none"
                stroke={color}
                strokeWidth="1.2"
              />
            );
          })}
        </svg>

        {layout.callouts.map((c) => {
          if (c.finish) {
            return (
              <div key={c.key}>
                <div
                  className={"dt-pin dt-pin-finish" + (props.onInspectFinish ? " dt-pin-clickable" : "")}
                  style={{ left: c.x, top: layout.rail }}
                  onClick={(e) => { if (props.onInspectFinish) { e.stopPropagation(); props.onInspectFinish("blue"); } }}
                />
                <div
                  className={"dt-finish" + (props.onInspectFinish ? " dt-pin-clickable" : "")}
                  style={{ left: c.left, top: c.top, width: c.w, height: c.h }}
                  role={props.onInspectFinish ? "button" : undefined}
                  tabIndex={props.onInspectFinish ? 0 : undefined}
                  onClick={(e) => { if (props.onInspectFinish) { e.stopPropagation(); props.onInspectFinish("blue"); } }}
                  onKeyDown={(e) => {
                    if (props.onInspectFinish && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      props.onInspectFinish("blue");
                    }
                  }}
                >
                  ✓ {timeline.suiteMode ? "ARRIVED" : "SAFE AT MUSTER"} · {formatMinSec(timeline.withPierceSec)}
                </div>
              </div>
            );
          }
          const ev = c.ev!;
          const color = eventColor(track, ev);
          const isActive = active?.id === ev.id && simTimeSec < endSec;
          const isInspected = inspected?.track === track && inspected.id === ev.id;
          return (
            <div key={c.key}>
              <div
                className={"dt-pin" + (isActive ? " is-active" : "") + (props.onInspectEvent ? " dt-pin-clickable" : "")}
                style={{ left: c.x, top: layout.rail, background: color }}
                title={formatMinSec(ev.startSec) + " · " + ev.title}
                onClick={(e) => {
                  if (!props.onInspectEvent) return;
                  e.stopPropagation();
                  setInspected({ track, id: ev.id });
                  props.onInspectEvent(ev, track);
                }}
              />
              <button
                type="button"
                data-testid={"timeline-event-" + track}
                className={"dt-callout" + (isActive ? " is-active" : "") + (isInspected ? " is-inspected" : "")}
                style={{ left: c.left, top: c.top, width: c.w, height: c.h, borderTopColor: color }}
                title={`${formatMinSec(ev.startSec)}–${formatMinSec(ev.endSec)} · ${ev.title}. ${ev.detail}`}
                onMouseEnter={() => setInspected({ track, id: ev.id })}
                onFocus={() => setInspected({ track, id: ev.id })}
                onClick={(e) => {
                  e.stopPropagation();
                  setInspected({ track, id: ev.id });
                  if (props.onInspectEvent) props.onInspectEvent(ev, track);
                  else onSeek(ev.startSec);
                }}
              >
                <span className="dt-callout-top">
                  <span className="mono">{formatMinSec(ev.startSec)}</span>
                  <b className="dt-dur mono">+{formatDuration(ev.durationSec)}</b>
                </span>
                <span className="dt-callout-name">{conciseTimelineLabel(ev)}</span>
              </button>
            </div>
          );
        })}
        {track === "red" ? (
          <div
                  onClick={(e) => { if (props.onInspectFinish) { e.stopPropagation(); props.onInspectFinish("red"); } }}
                  className={"dt-pin dt-pin-red-end" + (props.onInspectFinish ? " dt-pin-clickable" : "")}
                  style={{ left: endX, top: layout.rail }} title={`Without Pierce arrival · ${formatMinSec(endSec)}`} />
        ) : (
          <div className="dt-finish-stem" style={{ left: endX, top: layout.rail, height: layout.savedTop + layout.savedHeight - layout.rail }} />
        )}
      </div>
    );
  };

  const playX = clamp(simTimeSec / maxSec, 0, 1) * width;

  return (
    <div className="dt-root">
      <div className="dt-toolbar dt-playback-header" role="group" aria-label="Timeline playback controls">
        <SimPlaybackControls {...props} />
        <span className={"device-time mono " + (props.playing ? "is-playing" : "is-paused")}>{props.playing ? "PLAYING" : "PAUSED"}</span>
        <span className="dt-hint">Click or drag along either timeline to scrub simulated time</span>
        {scrollable ? <span className="dt-swipe">Swipe timeline →</span> : null}
      </div>

      <div
        className="dt-scroll"
        ref={scrollRef}
        tabIndex={scrollable ? 0 : undefined}
        aria-label={scrollable ? "Scrollable evacuation timelines" : undefined}
      >
        <div className="dt-canvas">
          <div
            className="dt-plot"
            ref={plotRef}
            style={{ height: totalH }}
            data-sim-time={simTimeSec.toFixed(2)}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || e.button !== 0) return;
              if ((e.target as HTMLElement).closest("button")) return;
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              seekFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (dragging.current) seekFromClientX(e.clientX);
            }}
            onPointerUp={(e) => {
              if (!dragging.current) return;
              dragging.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            }}
            onPointerCancel={() => { dragging.current = false; }}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("button")) return;
              seekFromClientX(e.clientX);
            }}
          >
            <div className="dt-ruler" style={{ height: rulerH }}>
              {ticks.map((t, i) => (
                <span
                  key={t}
                  className="dt-tick mono"
                  style={{
                    left: (t / maxSec) * width,
                    transform: i === 0 ? "none" : i === ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
                  }}
                >
                  {formatMinSec(t)}
                </span>
              ))}
            </div>
            {ticks.map((t) => (
              <div key={t} className="dt-gridline" style={{ left: (t / maxSec) * width, top: rulerH - 5, height: totalH - rulerH + 5 }} />
            ))}

            <div className="dt-track-title dt-title-red" style={{ top: redHeader, height: headerH }}>
              <span>RED TIMELINE · WITHOUT PIERCE</span>
              <span className="dt-track-total">Current Conditions · Total {formatDuration(timeline.withoutPierceSec)}</span>
            </div>
            {renderTrack("red", red, redTop)}

            <div className="dt-track-title dt-title-blue" style={{ top: blueHeader, height: headerH }}>
              <span>BLUE TIMELINE · WITH PIERCE</span>
              <span className="dt-track-total">{timeline.suiteMode ? "Pierce Route" : "Expedited Safe Route"} · Total {formatDuration(timeline.withPierceSec)}</span>
            </div>
            {renderTrack("blue", blue, blueTop)}

            <div className="dt-playhead" style={{ left: 0, transform: "translate3d(" + (playX - 1) + "px, 0, 0)", top: 22, height: totalH - 22 }} aria-hidden="true">
              <span
                className="dt-playhead-label mono"
                style={{
                  transform: playX < 30 ? "translateX(0)" : playX > width - 30 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {formatMinSec(simTimeSec)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <label className="dt-scrub">
        <span className="dt-sr">Scrub simulated evacuation time</span>
        <input
          type="range"
          min={0}
          max={maxSec}
          step={1}
          value={Math.min(maxSec, Math.round(simTimeSec))}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Scrub simulated evacuation time"
          aria-valuetext={formatMinSec(simTimeSec)}
        />
      </label>

      {props.extraEvents && props.extraEvents.length > 0 ? (
        <div className="dt-extra-events" role="group" aria-label="Response and handoff events">
          <span className="dt-extra-title">Response &amp; handoffs</span>
          {props.extraEvents.map((ev) => (
            <button
              type="button"
              key={ev.id}
              className={"dt-extra-event" + (Math.abs(simTimeSec - ev.timeSec) < 0.5 ? " is-active" : "")}
              data-testid="timeline-response-event"
              onClick={() => props.onInspectExtra?.(ev)}
              title={"Show in 3D at T+" + formatMinSec(ev.timeSec)}
            >
              <span className="mono">{formatMinSec(ev.timeSec)}</span>
              {ev.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="dt-status" title={detailEvent ? `${detailEvent.title}: ${detailEvent.detail}` : undefined}>
<StableText alternatives={[...timeline.redEvents.map((ev) => ({ev, label: "Without Pierce"})), ...timeline.blueEvents.map((ev) => ({ev, label: "With Pierce"}))].map(({ev, label}) => (
          <><b>{label} · {formatMinSec(ev.startSec)}–{formatMinSec(ev.endSec)}</b><span> · <strong>{ev.title}</strong> — {ev.detail}</span></>
        ))}>
        {detailEvent ? (
          <>
            <b className={detailTrack === "red" ? "dt-red-text" : "dt-blue-text"}>
              {detailTrack === "red" ? "Without Pierce" : "With Pierce"} · {formatMinSec(detailEvent.startSec)}–{formatMinSec(detailEvent.endSec)}
            </b>
            <span> · <strong>{detailEvent.title}</strong> — {detailEvent.detail}</span>
          </>
        ) : null}
</StableText>
      </div>
      <div className="dt-live">
        <span><i style={{ background: "#DC2626" }} /><StableText alternatives={timeline.redEvents.map((ev) => "Without Pierce: " + conciseTimelineLabel(ev)).concat("Without Pierce: Arrived")}>Without Pierce: {simTimeSec >= timeline.withoutPierceSec ? "Arrived" : currentRed ? conciseTimelineLabel(currentRed) : ""}</StableText></span>
        <span><i style={{ background: simTimeSec >= timeline.withPierceSec ? timeline.suiteMode ? "Arrived · " + formatMinSec(timeline.withPierceSec) : "#059669" : "#1D4ED8" }} /><StableText alternatives={timeline.blueEvents.map((ev) => "With Pierce: " + conciseTimelineLabel(ev)).concat("With Pierce: Safe at muster · " + formatMinSec(timeline.withPierceSec))}>With Pierce: {simTimeSec >= timeline.withPierceSec ? `Safe at muster · ${formatMinSec(timeline.withPierceSec)}` : currentBlue ? conciseTimelineLabel(currentBlue) : ""}</StableText></span>
      </div>
      <div className="evac-gantt-legend">
        <span><i style={{ background: "#A77F86" }} />Alarm / Move / Stairs</span>
        <span><i style={{ background: "#DC2626" }} />Blockage &amp; Crowd-Flood Bottleneck</span>
        <span><i style={{ background: "#D97706" }} />Backtrack &amp; Wander</span>
        <span><i style={{ background: "#1D4ED8" }} />Pierce Clear Route</span>
        <span><i style={{ background: "#059669" }} />Time Saved</span>
      </div>
    </div>
  );
}
