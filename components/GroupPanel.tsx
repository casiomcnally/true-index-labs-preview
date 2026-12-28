"use client";

import { useMemo, useState } from "react";
import { buildingFloorTag, formatMinSec, type EnvironmentConfig } from "@/lib/buildingGraph";
import {
  GROUP_COLORS, MAX_GROUP_SIZE, clampGroupSize, memberName, nodeFloor,
  type GroupSample, type GroupSelection, type GroupSimulation,
} from "@/lib/groupSim";
import "@/app/group.css";

function LocationSelect({
  env, value, onChange, label,
}: { env: EnvironmentConfig; value: string; onChange: (id: string) => void; label: string }) {
  const current = env.nodes.find((n) => n.id === value) ?? env.nodes[0];
  const levels = useMemo(() => [...new Set(env.nodes.map((n) => n.level))].sort((a, b) => a - b), [env]);
  const floorKey = (n: typeof current) => n.zone === "exterior" ? "outside" : String(n.level);
  const key = floorKey(current);
  const zones = env.nodes.filter((n) => floorKey(n) === key);
  const options = useMemo(() => levels.map((lv) => {
    const n = env.nodes.find((x) => x.level === lv && x.zone === "building")
      ?? env.nodes.find((x) => x.level === lv && x.zone !== "exterior");
    if (!n) return null;
    const text = env.id === "building"
      ? buildingFloorTag(lv) + (lv < 0 ? " · Basement" : "")
      : nodeFloor(env, n);
    return <option key={lv} value={String(lv)}>{text}</option>;
  }), [env, levels]);
  return (
    <div className="group-location">
      <select
        aria-label={label + " floor"}
        value={key}
        onChange={(e) => {
          const candidates = env.nodes.filter((n) => floorKey(n) === e.target.value);
          const next = env.id === "building"
            ? candidates.find((n) => n.zone === "building" && n.id.endsWith("_center")) ?? candidates.find((n) => n.zone === "building") ?? candidates[0]
            : candidates[0];
          if (next) onChange(next.id);
        }}
      >
        {options}
        {env.nodes.some((n) => n.zone === "exterior") ? <option value="outside">Outside</option> : null}
      </select>
      <select aria-label={label + " zone"} value={current.id} onChange={(e) => onChange(e.target.value)}>
        {zones.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
      </select>
    </div>
  );
}

export function GroupSelector({
  env, startId, selection, onStart, onChange, onScatter, onFocus,
}: {
  env: EnvironmentConfig;
  startId: string;
  selection: GroupSelection;
  onStart: (id: string) => void;
  onChange: (s: GroupSelection) => void;
  onScatter: () => void;
  onFocus: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="group-selector" data-testid="group-selector">
      <div className="group-selector-head">
        <div>
          <strong>Your group</strong>
          <span>Choose where everyone starts. Maximum {MAX_GROUP_SIZE} people, including you.</span>
        </div>
        <div className="group-size" role="group" aria-label="Family and friends group size">
          <span>Family &amp; friends</span>
          <button type="button" aria-label="Remove a group member" disabled={selection.count <= 1}
            onClick={() => onChange({ ...selection, count: clampGroupSize(selection.count - 1) })}>−</button>
          <output aria-label="Total people" data-testid="group-count">{selection.count}</output>
          <button type="button" aria-label="Add a group member" disabled={selection.count >= MAX_GROUP_SIZE}
            onClick={() => onChange({ ...selection, count: clampGroupSize(selection.count + 1) })}>+</button>
          <span className="group-size-total">/ {MAX_GROUP_SIZE}</span>
        </div>
      </div>
      <div className="group-row group-you">
        <button type="button" className="group-badge" style={{ background: GROUP_COLORS[0] }} onClick={() => onFocus(0)} aria-label="Focus on You">1</button>
        <span className="group-name">Where you are</span>
        <LocationSelect env={env} value={startId} onChange={onStart} label="Your" />
      </div>
      {selection.count > 1 ? (
        <>
          <div className="group-list-tools">
            <button type="button" className="group-text-btn" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
              {expanded ? "Hide" : "Show"} family &amp; friends ({selection.count - 1})
            </button>
            <button type="button" className="group-scatter" onClick={onScatter}>Scatter Group</button>
          </div>
          <div className="group-list" hidden={!expanded}>
            {selection.friends.slice(0, selection.count - 1).map((id, j) => {
              const i = j + 1;
              return (
                <div className="group-row" key={i}>
                  <button type="button" className="group-badge" style={{ background: GROUP_COLORS[i] }}
                    onClick={() => onFocus(i)} aria-label={"Focus on " + memberName(i)}>{i + 1}</button>
                  <span className="group-name">{memberName(i)}</span>
                  <LocationSelect env={env} value={id} label={memberName(i)}
                    onChange={(next) => {
                      const friends = [...selection.friends];
                      friends[j] = next;
                      onChange({ ...selection, friends });
                    }} />
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function GroupPhone({ blue, red }: { blue: GroupSample[]; red: GroupSample[] }) {
  const arrived = blue.filter((m) => m.arrived).length;
  const others = blue.slice(1).sort((a, b) => a.separationFt - b.separationFt);
  const nearest = others[0];
  const furthest = others[others.length - 1];
  const redArrived = red.filter((m) => m.arrived).length;
  return (
    <section className="group-phone" aria-label="Constellation group status" data-testid="phone-group" data-group-count={blue.length}>
      <div className="group-phone-head">
        <strong>Constellation · {blue.length} of {blue.length} accounted for</strong>
        <span>{arrived} of {blue.length} at rally point</span>
      </div>
      {nearest && furthest ? (
        <div className="group-phone-distances">
          <div><span>Nearest · {nearest.name}</span><b>{nearest.separationFt} ft · {nearest.floor}</b></div>
          <div><span>Furthest · {furthest.name}</span><b>{furthest.separationFt} ft · {furthest.floor}</b></div>
        </div>
      ) : <div className="group-phone-single">You · {blue[0]?.floor} · {blue[0]?.remainingFt} ft to rally point</div>}
      <details>
        <summary>All group members</summary>
        <ul>
          {blue.map((m) => (
            <li key={m.index}>
              <i style={{ background: m.color }}>{m.index + 1}</i>
              <span>{m.name}<small>{m.floor} · {m.status}</small></span>
              <b>{m.arrived ? "Arrived" : m.remainingFt + " ft"}</b>
            </li>
          ))}
        </ul>
      </details>
      <div className="group-phone-red">Without Pierce: {redArrived} of {red.length} at rally point</div>
    </section>
  );
}

export function GroupTimeline({
  sim, blue, red, time, onSeek, suiteTitle,
}: {
  suiteTitle?: string;
  sim: GroupSimulation;
  blue: GroupSample[];
  red: GroupSample[];
  time: number;
  onSeek: (time: number, track: "blue" | "red") => void;
}) {
  const max = Math.max(1, sim.redFinish, sim.blueFinish);
  const saved = Math.max(0, sim.redFinish - sim.blueFinish);
  return (
    <section className="group-timeline" aria-label="Group reunification timeline" data-testid="group-timeline">
      <div className="group-timeline-head">
        <strong>{suiteTitle ?? "Group reunification"} · {sim.members.length} {sim.members.length === 1 ? "person" : "people"}</strong>
        <span>{suiteTitle ? "Destination" : "Rally point"}: {sim.targetLabel}</span>
      </div>
      {(["red", "blue"] as const).map((track) => {
        const samples = track === "blue" ? blue : red;
        const arrived = samples.filter((s) => s.arrived).length;
        const finish = track === "blue" ? sim.blueFinish : sim.redFinish;
        return (
          <button type="button" key={track} className={"group-timeline-row is-" + track}
            onClick={() => onSeek(finish, track)}
            title={"Jump to when the whole group arrives " + (track === "blue" ? "with Pierce" : "without Pierce")}>
            <span className="group-timeline-label">{track === "blue" ? "With Pierce" : "Without Pierce"}</span>
            <span className="group-timeline-track">
              <span className="group-timeline-fill" style={{ width: (finish / max * 100) + "%" }} />
              {sim.members.map((m) => (
                <i key={m.index} style={{ left: ((track === "blue" ? m.blueArrival : m.redArrival) / max * 100) + "%" }} />
              ))}
              <span className="group-timeline-now" style={{ left: (Math.min(1, time / max) * 100) + "%" }} />
            </span>
            <span className="group-timeline-value">{arrived}/{samples.length} · {formatMinSec(finish)}</span>
          </button>
        );
      })}
      <p>
        {suiteTitle
          ? "Compare when each Constellation member completes this scenario with and without Pierce."
          : sim.members.length === 1
          ? "Add family or friends to compare how the group reunites."
          : saved > 0
            ? "Pierce brings the whole group together " + formatMinSec(saved) + " sooner. Without Pierce, members become separated and delayed while searching."
            : "Both routes bring the group to the same rally point."}
      </p>
    </section>
  );
}
