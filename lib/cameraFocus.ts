import {
  formatMinSec,
  type EncounterAlertState,
  type EmergencyType,
  type EnvironmentConfig,
  type EnvironmentId,
  type GraphNode,
  type SolvedRoute,
  type TimelineEvent,
} from "@/lib/buildingGraph";
import type { ResolvedEncounter } from "@/lib/simDevices";

export type FocusTrack = "red" | "blue";
export type CameraFocus = {
  key: string;
  kind: "incident" | "person" | "responder" | "exit" | "node" | "point" | "encounter" | "event" | "finish" | "group";
  memberIndex?: number;
  label: string;
  track?: FocusTrack;
  time?: number;
  encounterId?: string;
  eventId?: string;
  nodeId?: string;
  point?: [number, number, number];
  level?: number;
  auto?: boolean;
};

export type Alerts = Record<string, { state: EncounterAlertState; timeSec: number }>;

export const clampCam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type ResponsePhase = {
  id: string;
  start: number;
  end: number;
  encounter?: ResolvedEncounter;
};

export function responsePhases(
  route: SolvedRoute,
  emergency: EmergencyType,
  encounters: ResolvedEncounter[],
  alerts: Alerts,
): ResponsePhase[] {
  const blue = Math.max(20, route.timeline.withPierceSec);
  const phases: ResponsePhase[] = [];
  if (emergency !== "none") {
    const start = Math.min(8, blue * 0.04);
    phases.push({ id: "initial", start, end: start + Math.max(12, blue * 0.28) });
  }
  for (const enc of encounters) {
    const al = alerts[enc.id];
    const start = al && al.state !== "idle" ? Math.min(enc.encounterTimeSec, al.timeSec) : enc.encounterTimeSec;
    phases.push({
      id: enc.id,
      start,
      end: start + Math.max(10, Math.min(36, blue * 0.12)),
      encounter: enc,
    });
  }
  return phases.sort((a, b) => a.start - b.start);
}

export function responseStatus(
  route: SolvedRoute,
  emergency: EmergencyType,
  encounters: ResolvedEncounter[],
  alerts: Alerts,
  t: number,
): string {
  const phases = responsePhases(route, emergency, encounters, alerts);
  const active = phases.filter((p) => p.start <= t + 1e-6).pop();
  if (!active) {
    const next = phases[0];
    if (!next) return "Responder on standby";
    return next.encounter
      ? "Responder on standby"
      : "Responder preparing to dispatch";
  }
  const dest = active.encounter ? active.encounter.venueSpot : "the incident";
  if (t >= active.end) return active.encounter ? `Responder assisting at ${dest}` : "Responder on scene";
  return active.encounter
    ? "Responder en route via Pierce Blue path"
    : "Responder en route via Pierce Blue path";
}

export type Hotspot = { key: string; label: string; nodeId: string };

const HOTSPOTS: Record<EnvironmentId, { label: string; match: RegExp[] }[]> = {
  building: [
    { label: "Casino / Lobby", match: [/casino/i, /lobby/i] },
    { label: "Medical Clinic", match: [/clinic|medical/i] },
    { label: "Parking Garage", match: [/garage|parking/i, /loading/i] },
  ],
  ship: [
    { label: "Dock / Gangway", match: [/gangway/i, /dock|pier/i] },
    { label: "Cruise Terminal", match: [/terminal/i] },
    { label: "Pool Deck", match: [/pool/i, /promenade/i] },
  ],
  hospital: [
    { label: "Emergency Department", match: [/\bER\b|emergency|ambulance/i] },
    { label: "Hospital Lobby", match: [/lobby|atrium|entrance/i] },
    { label: "Inpatient Ward", match: [/inpatient|ward|nurs/i, /icu|surgery/i] },
  ],
  arena: [
    { label: "Bowl / Concourse", match: [/concourse/i, /bowl/i] },
    { label: "Field / Court", match: [/court|field|floor/i] },
    { label: "Main Gate", match: [/gate|entrance|lobby/i] },
  ],
  museum: [
    { label: "Atrium", match: [/rotunda|atrium/i] },
    { label: "Planetarium", match: [/planetarium|dome/i] },
    { label: "Exhibition Gallery", match: [/gallery|exhibit|dinosaur/i] },
  ],
  daycare: [
    { label: "Lobby / Custody Door", match: [/check-in|pickup|custody|reception|lobby/i] },
    { label: "Courtyard", match: [/courtyard|play/i] },
    { label: "Nap Room", match: [/nap|infant/i, /classroom/i] },
  ],
};

export function venueHotspots(env: EnvironmentConfig): Hotspot[] {
  const used = new Set<string>();
  const out: Hotspot[] = [];
  HOTSPOTS[env.id].forEach((h, i) => {
    let node: GraphNode | undefined;
    for (const re of h.match) {
      node = env.nodes.find((n) => !used.has(n.id) && re.test(`${n.label} ${n.zone}`));
      if (node) break;
    }
    if (!node) {
      const candidates = env.nodes.filter((n) => !used.has(n.id));
      node = candidates[Math.min(candidates.length - 1, Math.floor((candidates.length * (i + 1)) / 4))];
    }
    if (node) {
      used.add(node.id);
      out.push({ key: "hotspot-" + i, label: h.label, nodeId: node.id });
    }
  });
  return out;
}

export function primaryExitNode(env: EnvironmentConfig, route: SolvedRoute): GraphNode | undefined {
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  for (const id of route.safeNodeIds) {
    const edge = env.edges.find(
      (e) => (e.from === id || e.to === id) && (e.kind === "stairs" || e.kind === "exit") &&
        route.safeNodeIds.includes(e.from) && route.safeNodeIds.includes(e.to),
    );
    if (edge) {
      const n = map.get(id);
      if (n) return n;
    }
  }
  return map.get(route.targetNodeId) ?? env.nodes[0];
}

export function timelineFocus(ev: TimelineEvent, track: FocusTrack): CameraFocus {
  const encMatch = ev.id.match(/^[rb]-enc-(.+)$/);
  if (encMatch) {
    return {
      key: `encounter-${track}-${encMatch[1]}`,
      kind: "encounter",
      label: ev.title,
      track,
      time: ev.startSec,
      encounterId: encMatch[1],
      eventId: ev.id,
    };
  }
  return {
    key: `event-${track}-${ev.id}`,
    kind: "event",
    label: `${ev.startFloorLabel ? ev.startFloorLabel + " · " : ""}${ev.title}`,
    track,
    time: ev.startSec,
    eventId: ev.id,
  };
}

export function encounterFocus(enc: ResolvedEncounter, track: FocusTrack): CameraFocus {
  return {
    key: `encounter-${track}-${enc.id}`,
    kind: "encounter",
    label: `${track === "red" ? enc.redFloor : enc.venueSpot} · ${enc.shortLabel}`,
    track,
    time: track === "red" ? enc.redEventTimeSec : enc.encounterTimeSec,
    encounterId: enc.id,
  };
}

export type ExtraTimelineEvent = {
  id: string;
  timeSec: number;
  label: string;
  focus: CameraFocus;
};

export function extraTimelineEvents(
  route: SolvedRoute,
  emergency: EmergencyType,
  encounters: ResolvedEncounter[],
  alerts: Alerts,
): ExtraTimelineEvent[] {
  const out: ExtraTimelineEvent[] = [];
  for (const p of responsePhases(route, emergency, encounters, alerts)) {
    const enc = p.encounter;
    out.push({
      id: "dispatch-" + p.id,
      timeSec: p.start,
      label: enc ? `Responder dispatched · ${enc.shortLabel}` : "Responder dispatched",
      focus: {
        key: "dispatch-" + p.id,
        kind: enc ? "encounter" : "incident",
        label: enc ? `${enc.venueSpot} · Responder dispatched` : "Responder dispatched",
        track: "blue",
        time: p.start,
        encounterId: enc?.id,
      },
    });
    out.push({
      id: "arrival-" + p.id,
      timeSec: p.end,
      label: enc ? `Responder arrives · ${enc.shortLabel}` : "Responder reaches incident",
      focus: {
        key: "arrival-" + p.id,
        kind: enc ? "encounter" : "incident",
        label: enc ? `${enc.venueSpot} · Responder arrived` : "Responder at incident",
        track: "blue",
        time: p.end,
        encounterId: enc?.id,
      },
    });
  }
  if (route.fn === "pass" || route.fn === "meetup") {
    const t = route.timeline.withPierceSec;
    const label = route.fn === "pass" ? "Custody handoff" : "Meet up";
    out.push({
      id: "handoff",
      timeSec: t,
      label,
      focus: { key: "handoff", kind: "finish", label: `${route.targetLabel} · ${label}`, track: "blue", time: t },
    });
  }
  const max = Math.max(route.timeline.withPierceSec, route.timeline.withoutPierceSec);
  return out.filter((e) => e.timeSec <= max).sort((a, b) => a.timeSec - b.timeSec);
}

export function focusText(f: CameraFocus | null): string {
  if (!f) return "Overview · Full venue";
  return `Focused: ${f.label}${f.time !== undefined ? ` (${formatMinSec(f.time)})` : ""}`;
}

export function autoFocusAt(
  route: SolvedRoute,
  emergency: EmergencyType,
  encounters: ResolvedEncounter[],
  alerts: Alerts,
  t: number,
): CameraFocus {
  const extras = extraTimelineEvents(route, emergency, encounters, alerts);
  // Prefer the guided Blue timeline, while showing significant Red incidents
  // when they are the most recent notable event.
  const candidates: { t: number; priority: number; f: CameraFocus }[] = [];
  for (const ev of route.timeline.blueEvents) {
    candidates.push({ t: ev.startSec, priority: 1, f: timelineFocus(ev, "blue") });
  }
  for (const ev of route.timeline.redEvents) {
    if (ev.kind === "blockage" || ev.kind === "bottleneck" || ev.id.startsWith("r-enc-") ||
        (ev.startSec > route.timeline.withPierceSec && ev.kind !== "alert")) {
      candidates.push({ t: ev.startSec, priority: 2, f: timelineFocus(ev, "red") });
    }
  }
  for (const enc of encounters) {
    candidates.push({ t: enc.encounterTimeSec, priority: 4, f: encounterFocus(enc, "blue") });
  }
  for (const ex of extras) {
    if (ex.id === "handoff" || ex.id.startsWith("arrival-")) {
      candidates.push({ t: ex.timeSec, priority: 3, f: ex.focus });
    }
  }
  if (t >= route.timeline.withPierceSec) {
    candidates.push({
      t: route.timeline.withPierceSec,
      priority: 5,
      f: {
        key: "finish-blue",
        kind: "finish",
        label: route.fn === "pass" ? "Custody handoff" : route.targetLabel,
        track: "blue",
        time: route.timeline.withPierceSec,
      },
    });
  }
  if (t >= route.timeline.withoutPierceSec && t >= route.timeline.withPierceSec) {
    candidates.push({
      t: route.timeline.withoutPierceSec,
      priority: 6,
      f: { key: "finish-red", kind: "finish", label: "All arrivals complete", track: "red", time: route.timeline.withoutPierceSec },
    });
  }
  let best: (typeof candidates)[number] | undefined;
  for (const c of candidates) {
    if (c.t > t + 1e-6) continue;
    if (!best || c.t > best.t || (c.t === best.t && c.priority >= best.priority)) best = c;
  }
  if (best) return { ...best.f, auto: true };
  return { key: "person", kind: "person", label: "Your Person", track: "blue", auto: true };
}
