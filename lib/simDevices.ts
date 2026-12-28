import { suiteDeviceSnapshot } from "@/lib/pierceSuite";
import {
  formatDuration,
  getLevelY,
  MID_ROUTE_ENCOUNTERS,
  sampleRouteAtTime,
  type ActiveEncounterType,
  type ChaosPreset,
  type EncounterType,
  type EnvironmentConfig,
  type EnvironmentId,
  type EvacuationTimeline,
  type GraphNode,
  type HazardPlacement,
  type RouteSample,
  type ScheduledEncounter,
  type SolvedRoute,
  type TimelineEvent,
} from "@/lib/buildingGraph";

export type DeviceSnapshot = {
  stepIndex: number;
  stepFraction: number;
  location: string;
  floor: string;
  status: string;
  instruction: string;
  remainingFt: number;
  remainingSec: number;
  eventRemainingSec: number;
  stepRemainingFt: number;
  tracedPolylineFrac: number;
  activeEvent: TimelineEvent;
  safe: boolean;
};

export type ResolvedEncounter = {
  id: string;
  type: ActiveEncounterType;
  dropdownLabel: string;
  shortLabel: string;
  pinLabel: string;
  encounterTimeSec: number;
  redEventTimeSec: number;
  encounterFrac: number;
  redFrac: number;
  position3D: [number, number, number];
  redPosition3D: [number, number, number];
  floor: string;
  redFloor: string;
  venueSpot: string;
  redDelaySec: number;
  blueDelaySec: number;
  redImpactTitle: string;
  redImpactDetail: string;
  blueActionTitle: string;
  blueActionDetail: string;
  phoneReport: string;
  phoneGuidance: string;
  responderIncidentType: string;
  responderTeam: string;
  etaText: string;
  interceptRoute: string;
};

export const CHAOS_PRESETS: ChaosPreset[] = [
  {
    id: "cascading-crisis",
    label: "Cascading Crisis",
    tagline: "Smoke + Twisted Ankle + Jammed Exit",
    events: [
      { type: "secondary-smoke", fracOfBlue: 0.24 },
      { type: "twisted-ankle", fracOfBlue: 0.50 },
      { type: "jammed-exit", fracOfBlue: 0.76 },
    ],
  },
  {
    id: "stairwell-pileup",
    label: "Stairwell Pileup",
    tagline: "Wheelchair Assist + Fall on Stairs",
    events: [
      { type: "wheelchair-assist", fracOfBlue: 0.30 },
      { type: "twisted-ankle", fracOfBlue: 0.62 },
    ],
  },
  {
    id: "family-medical",
    label: "Family + Medical",
    tagline: "Missing Party + Medical Collapse",
    events: [
      { type: "separated-child", fracOfBlue: 0.28 },
      { type: "medical-collapse", fracOfBlue: 0.64 },
    ],
  },
];

export function buildPresetEncounters(preset: ChaosPreset, route: SolvedRoute): ScheduledEncounter[] {
  const blueTotal = Math.max(20, route.timeline.withPierceSec);
  return preset.events.map((ev, idx) => {
    const t = Math.max(8, Math.min(blueTotal - 6, Math.round(blueTotal * ev.fracOfBlue)));
    return {
      id: `${preset.id}-${idx}-${ev.type}`,
      type: ev.type,
      timeSec: t,
    };
  });
}

function nodesToPolyline3D(nodeIds: string[], env: EnvironmentConfig): [number, number, number][] {
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  const tot = Math.max(1, env.nodes.reduce((m, n) => Math.max(m, n.level + 1), 1));
  const pts: [number, number, number][] = [];
  for (const id of nodeIds) {
    const n = map.get(id);
    if (n) pts.push([n.x, getLevelY(env.id, n.level, 0, tot), n.z]);
  }
  return pts.length > 0 ? pts : [[0, 0, 0]];
}

function nodeDistance(a: GraphNode, b: GraphNode, env: EnvironmentConfig) {
  const tot = Math.max(1, env.nodes.reduce((m, n) => Math.max(m, n.level + 1), 1));
  const ay = getLevelY(env.id, a.level, 0, tot);
  const by = getLevelY(env.id, b.level, 0, tot);
  return Math.hypot(a.x - b.x, by - ay, a.z - b.z);
}

function sampleToSnapshot(sample: RouteSample): DeviceSnapshot {
  return {
    stepIndex: sample.activeStepIndex,
    stepFraction: sample.stepFraction,
    location: sample.currentLocationLabel,
    floor: sample.currentFloorLabel,
    status: sample.statusBadge,
    instruction: sample.instruction,
    remainingFt: sample.remainingFt,
    remainingSec: sample.remainingSec,
    eventRemainingSec: sample.eventRemainingSec,
    stepRemainingFt: sample.stepRemainingFt,
    tracedPolylineFrac: sample.tracedPolylineFrac,
    activeEvent: sample.activeEvent,
    safe: sample.safe,
  };
}

export function deviceSnapshot(route: SolvedRoute, env: EnvironmentConfig, t: number): DeviceSnapshot {
  if (route.suite) return suiteDeviceSnapshot(env, route.suite.blue, t, route.suite.emergency, "blue");
  const poly = nodesToPolyline3D(route.safeNodeIds, env);
  const sample = sampleRouteAtTime(route.timeline.blueEvents, poly, t, {
    track: "blue",
    totalDistFt: route.totalDistFt,
    steps: route.steps,
    nodeIds: route.safeNodeIds,
    env,
    targetLabel: route.targetLabel,
    fn: route.fn,
  });
  return sampleToSnapshot(sample);
}

export function redDeviceSnapshot(
  route: SolvedRoute,
  env: EnvironmentConfig,
  t: number,
  hazard?: HazardPlacement,
): DeviceSnapshot {
  if (route.suite) return suiteDeviceSnapshot(env, route.suite.red, t, route.suite.emergency, "red");
  const poly = nodesToPolyline3D(route.baselineNodeIds, env);
  const sample = sampleRouteAtTime(route.timeline.redEvents, poly, t, {
    track: "red",
    totalDistFt: route.totalDistFt,
    nodeIds: route.baselineNodeIds,
    env,
    targetLabel: route.targetLabel,
    fn: route.fn,
    hazardLabel: hazard?.label ?? route.timeline.hazardLabel,
  });
  return sampleToSnapshot(sample);
}

function venueSpotForEncounter(envId: EnvironmentId, floor: string, rawLocation: string): string {
  const cleanLoc = rawLocation ? rawLocation.replace(/\s*\([^)]*\)\s*$/g, "").trim() : "";
  switch (envId) {
    case "building":
      return `${cleanLoc && /stair|corridor|lobby|wing|core/i.test(cleanLoc) ? cleanLoc : "NW Pressurized Stair"} · ${floor}`;
    case "ship":
      return `${cleanLoc && /stair|deck|promenade|gangway|aft|fwd/i.test(cleanLoc) ? cleanLoc : "Aft Stairwell"} · ${floor}`;
    case "hospital":
      return `${cleanLoc && /stair|wing|corridor|icu|ward/i.test(cleanLoc) ? cleanLoc : "North Clinical Stair"} · ${floor}`;
    case "arena":
      return `${cleanLoc && /ramp|concourse|section|gate|stair/i.test(cleanLoc) ? cleanLoc : "Section 214 Ramp"} · ${floor}`;
    case "museum":
      return `${cleanLoc && /stair|gallery|atrium|wing/i.test(cleanLoc) ? cleanLoc : "West Atrium Stair"} · ${floor}`;
    case "daycare":
      return `${cleanLoc && /hall|room|corridor|wing|gate/i.test(cleanLoc) ? cleanLoc : "East Corridor"} · ${floor}`;
    default:
      return `${cleanLoc || "Primary Stairwell"} · ${floor}`;
  }
}

function interceptCoreForVenue(envId: EnvironmentId): string {
  switch (envId) {
    case "building": return "Service Core B";
    case "ship": return "Aft Crew Ladderway";
    case "hospital": return "East Clinical Service Core";
    case "arena": return "North Service Tunnel";
    case "museum": return "Staff Service Stair B";
    case "daycare": return "North Perimeter Door";
    default: return "Service Core B";
  }
}

function etaForVenue(envId: EnvironmentId, type: ActiveEncounterType): string {
  const fast = type === "medical-collapse" || type === "separated-child";
  switch (envId) {
    case "daycare": return fast ? "45s" : "1m 05s";
    case "museum": return fast ? "1m 10s" : "1m 30s";
    case "hospital": return fast ? "1m 00s" : "1m 25s";
    case "arena": return fast ? "1m 20s" : "1m 45s";
    case "ship": return fast ? "1m 30s" : "1m 55s";
    case "building":
    default:
      return fast ? "1m 30s" : "1m 45s";
  }
}

type EncounterSpec = {
  redDelaySec: number;
  blueDelaySec: number;
  redKind: TimelineEvent["kind"];
  redImpactTitle: string;
  redImpactDetail: (spot: string) => string;
  blueActionTitle: string;
  blueActionDetail: (spot: string) => string;
  phoneReport: (spot: string) => string;
  phoneGuidance: (floor: string) => string;
  responderIncidentType: string;
  responderTeam: string;
  interceptRoute: (core: string, floor: string, spot: string, hzAvoid: string) => string;
};

function getEncounterSpec(type: ActiveEncounterType): EncounterSpec {
  switch (type) {
    case "twisted-ankle":
      return {
        redDelaySec: 135,
        blueDelaySec: 18,
        redKind: "bottleneck",
        redImpactTitle: "Fall on stairs · Unlocated delay",
        redImpactDetail: (spot) => `Evacuee twists ankle at ${spot} with no exact floor pin; stairwell flow stalls while bystanders try to call for help.`,
        blueActionTitle: "1-Tap Assist: Twisted Ankle",
        blueActionDetail: (spot) => `1-tap offline mesh alert pins ${spot}; Responder Team B intercepts while trailing crowd routes cleanly around landing.`,
        phoneReport: (spot) => `Twisted Ankle / Fall — Needs Assist · ${spot}`,
        phoneGuidance: () => `Remain seated on the landing out of foot traffic. Responder Team B has your exact floor and stairwell.`,
        responderIncidentType: "Fall / Twisted Ankle — Mobility Assist Needed",
        responderTeam: "Responder Team B",
        interceptRoute: (core, floor, _spot, hzAvoid) => `Use ${core} → ${floor} Landing · ${hzAvoid}`,
      };
    case "wheelchair-assist":
      return {
        redDelaySec: 165,
        blueDelaySec: 20,
        redKind: "bottleneck",
        redImpactTitle: "Mobility wait · Stairwell jam",
        redImpactDetail: (spot) => `Mobility guest stranded at ${spot} without evac-chair dispatch; queue compresses behind landing.`,
        blueActionTitle: "1-Tap Evac-Chair Dispatch",
        blueActionDetail: (spot) => `Offline assist alert dispatches Evac-Chair Team A directly to ${spot} via clear service core.`,
        phoneReport: (spot) => `Mobility / Wheelchair Assist — Evac-Chair Required · ${spot}`,
        phoneGuidance: () => `Hold at the Area of Refuge landing. Evac-Chair Team has your exact floor and clear access route.`,
        responderIncidentType: "Mobility / Wheelchair Assist — Evac-Chair Carry Needed",
        responderTeam: "Evac-Chair Team A",
        interceptRoute: (core, floor, _spot, hzAvoid) => `Deploy evac-chair via ${core} → ${floor} Refuge · ${hzAvoid}`,
      };
    case "secondary-smoke":
      return {
        redDelaySec: 150,
        blueDelaySec: 14,
        redKind: "wander",
        redImpactTitle: "Secondary smoke · Blind detour",
        redImpactDetail: (spot) => `Smoke seeps into stairwell near ${spot}; unguided crowd retreats up stairs and wanders for an alternate exit.`,
        blueActionTitle: "Instant Reroute: Clear Stair",
        blueActionDetail: (spot) => `Pierce flags smoke at ${spot} immediately, switching evacuees to the pressurized clear stairwell and alerting Fire Recon.`,
        phoneReport: (spot) => `Secondary Smoke Seeping into Stairwell · ${spot}`,
        phoneGuidance: (floor) => `Stay low, cross to the opposite clear stairwell on ${floor}, and keep doors closed behind you.`,
        responderIncidentType: "Secondary Smoke Intrusion — Alternate Stairwell Reroute",
        responderTeam: "Fire Recon Crew",
        interceptRoute: (core, floor) => `Verify positive pressure via ${core} → ${floor} · Reroute trailing cohort`,
      };
    case "separated-child":
      return {
        redDelaySec: 140,
        blueDelaySec: 16,
        redKind: "wander",
        redImpactTitle: "Missing party · Against-flow search",
        redImpactDetail: (spot) => `Family stops and searches back against crowd flow near ${spot} without verified constellation status.`,
        blueActionTitle: "Constellation Alert & Sweep",
        blueActionDetail: (spot) => `Offline Pierce Pass alert shares last verified zone (${spot}) with Guardian Search Lead while group proceeds safely.`,
        phoneReport: (spot) => `Separated Child / Missing Party Member · Last verified at ${spot}`,
        phoneGuidance: () => `Proceed to safe muster while staff hold the last verified zone and check offline Pierce Pass tokens.`,
        responderIncidentType: "Separated Child / Missing Party — Constellation Check",
        responderTeam: "Guardian Search Lead",
        interceptRoute: (core, _floor, spot) => `Sweep ${spot} via ${core} · Cross-check offline custody roster`,
      };
    case "jammed-exit":
      return {
        redDelaySec: 125,
        blueDelaySec: 12,
        redKind: "blockage",
        redImpactTitle: "Jammed exit · Dead-end backtrack",
        redImpactDetail: (spot) => `Crowd hits locked/jammed door at ${spot}, backs up corridor, and backtracks to find another discharge.`,
        blueActionTitle: "Bypass Jammed Exit Door",
        blueActionDetail: (spot) => `Pierce dynamically bypasses jammed hardware at ${spot} and alerts Security Breach Team to clear latch.`,
        phoneReport: (spot) => `Locked / Jammed Exit Hardware · ${spot}`,
        phoneGuidance: () => `Follow the updated Blue detour to the nearest unlocked discharge while security clears the latch.`,
        responderIncidentType: "Locked / Jammed Exit Door — Breach & Reroute Required",
        responderTeam: "Security Breach Team",
        interceptRoute: (core, floor, _spot, hzAvoid) => `Unlock/breach via ${core} → ${floor} Exit · ${hzAvoid}`,
      };
    case "medical-collapse":
    default:
      return {
        redDelaySec: 180,
        blueDelaySec: 20,
        redKind: "bottleneck",
        redImpactTitle: "Medical collapse · Unlocated EMS wait",
        redImpactDetail: (spot) => `Medical emergency blocks stairwell at ${spot}; responders lack exact floor/core and stairwell backs up.`,
        blueActionTitle: "1-Tap Urgent EMS Intercept",
        blueActionDetail: (spot) => `1-tap offline alert routes EMS Rapid Team with AED straight to ${spot} while other evacuees stay clear.`,
        phoneReport: (spot) => `Medical Emergency (Chest Pain / Collapse) · ${spot}`,
        phoneGuidance: () => `Keep the person still and clear space around them. EMS Rapid Team has your exact floor and stairwell.`,
        responderIncidentType: "Urgent Medical Emergency — Chest Pain / Collapse",
        responderTeam: "EMS Rapid Team",
        interceptRoute: (core, floor, _spot, hzAvoid) => `Bring AED via ${core} → ${floor} Landing · ${hzAvoid}`,
      };
  }
}

function insertDelayEvent(
  events: TimelineEvent[],
  atSec: number,
  delaySec: number,
  injected: Omit<TimelineEvent, "startSec" | "endSec" | "durationSec" | "pathStartFrac" | "pathEndFrac">,
): { nextEvents: TimelineEvent[]; actualStartSec: number; actualFrac: number } {
  if (events.length === 0) {
    return { nextEvents: events, actualStartSec: atSec, actualFrac: 0.5 };
  }
  const totalEnd = events[events.length - 1].endSec;
  const clampedAt = Math.max(3, Math.min(Math.max(4, totalEnd - 3), Math.round(atSec)));

  const out: TimelineEvent[] = [];
  let inserted = false;
  let actualStartSec = clampedAt;
  let actualFrac = 0.5;

  for (const ev of events) {
    if (!inserted && clampedAt >= ev.startSec && clampedAt <= ev.endSec) {
      inserted = true;
      const span = Math.max(1, ev.endSec - ev.startSec);
      const u = Math.max(0, Math.min(1, (clampedAt - ev.startSec) / span));
      actualFrac = ev.pathStartFrac + (ev.pathEndFrac - ev.pathStartFrac) * u;
      actualStartSec = clampedAt;

      if (clampedAt - ev.startSec >= 1) {
        out.push({
          ...ev,
          id: `${ev.id}-pre-${injected.id}`,
          endSec: clampedAt,
          durationSec: clampedAt - ev.startSec,
          pathEndFrac: actualFrac,
        });
      }

      out.push({
        ...injected,
        startSec: clampedAt,
        endSec: clampedAt + delaySec,
        durationSec: delaySec,
        pathStartFrac: actualFrac,
        pathEndFrac: actualFrac,
      });

      if (ev.endSec - clampedAt >= 1) {
        out.push({
          ...ev,
          id: `${ev.id}-post-${injected.id}`,
          startSec: clampedAt + delaySec,
          endSec: ev.endSec + delaySec,
          durationSec: ev.endSec - clampedAt,
          pathStartFrac: actualFrac,
        });
      }
    } else if (inserted) {
      out.push({
        ...ev,
        startSec: ev.startSec + delaySec,
        endSec: ev.endSec + delaySec,
      });
    } else {
      out.push(ev);
    }
  }

  return { nextEvents: out, actualStartSec, actualFrac };
}

export function applyScheduledEncountersToRoute(
  baseRoute: SolvedRoute,
  scheduled: ScheduledEncounter[],
  env: EnvironmentConfig,
  hazard: HazardPlacement,
): { route: SolvedRoute; resolved: ResolvedEncounter[] } {
  if (scheduled.length === 0) {
    return { route: baseRoute, resolved: [] };
  }

  const sorted = [...scheduled].sort((a, b) => a.timeSec - b.timeSec);
  const bluePoly = nodesToPolyline3D(baseRoute.safeNodeIds, env);
  const redPoly = nodesToPolyline3D(baseRoute.baselineNodeIds, env);
  const core = interceptCoreForVenue(env.id);
  const hzAvoid = `Clear of ${hazard.floorTag} Hazard`;

  let redEvents: TimelineEvent[] = baseRoute.timeline.redEvents.map((e) => ({ ...e }));
  let blueEvents: TimelineEvent[] = baseRoute.timeline.blueEvents.map((e) => ({ ...e }));
  let cumulativeRedShift = 0;
  let cumulativeBlueShift = 0;
  const resolved: ResolvedEncounter[] = [];

  for (const item of sorted) {
    const opt = MID_ROUTE_ENCOUNTERS.find((m) => m.id === item.type);
    if (!opt) continue;
    const spec = getEncounterSpec(item.type);

    const blueTargetTime = Math.max(4, item.timeSec + cumulativeBlueShift);
    const blueSample = sampleRouteAtTime(blueEvents, bluePoly, blueTargetTime, {
      track: "blue",
      totalDistFt: baseRoute.totalDistFt,
      steps: baseRoute.steps,
      nodeIds: baseRoute.safeNodeIds,
      env,
      targetLabel: baseRoute.targetLabel,
      fn: baseRoute.fn,
    });

    const floor = blueSample.currentFloorLabel || "L2";
    const venueSpot = venueSpotForEncounter(env.id, floor, blueSample.currentLocationLabel);

    const blueIns = insertDelayEvent(blueEvents, blueTargetTime, spec.blueDelaySec, {
      id: `b-enc-${item.id}`,
      kind: "stairs",
      title: spec.blueActionTitle,
      detail: spec.blueActionDetail(venueSpot),
      startFloorLabel: floor,
      endFloorLabel: floor,
    });
    blueEvents = blueIns.nextEvents;
    cumulativeBlueShift += spec.blueDelaySec;

    // On Red track, inject at item.timeSec + cumulativeRedShift so each event compounds!
    const redTargetTime = Math.max(6, item.timeSec + cumulativeRedShift);
    const redSample = sampleRouteAtTime(redEvents, redPoly, redTargetTime, {
      track: "red",
      totalDistFt: baseRoute.totalDistFt,
      nodeIds: baseRoute.baselineNodeIds,
      env,
      targetLabel: baseRoute.targetLabel,
      fn: baseRoute.fn,
      hazardLabel: hazard.label,
    });
    const redFloor = redSample.currentFloorLabel || floor;
    const redSpot = venueSpotForEncounter(env.id, redFloor, redSample.currentLocationLabel);

    const redIns = insertDelayEvent(redEvents, redTargetTime, spec.redDelaySec, {
      id: `r-enc-${item.id}`,
      kind: spec.redKind,
      title: spec.redImpactTitle,
      detail: spec.redImpactDetail(redSpot),
      startFloorLabel: redFloor,
      endFloorLabel: redFloor,
    });
    redEvents = redIns.nextEvents;
    cumulativeRedShift += spec.redDelaySec;

    const eta = etaForVenue(env.id, item.type);
    resolved.push({
      id: item.id,
      type: item.type,
      dropdownLabel: opt.label,
      shortLabel: opt.shortLabel,
      pinLabel: opt.pinLabel,
      encounterTimeSec: blueIns.actualStartSec,
      redEventTimeSec: redIns.actualStartSec,
      encounterFrac: blueIns.actualFrac,
      redFrac: redIns.actualFrac,
      position3D: blueSample.position3D,
      redPosition3D: redSample.position3D,
      floor,
      redFloor,
      venueSpot,
      redDelaySec: spec.redDelaySec,
      blueDelaySec: spec.blueDelaySec,
      redImpactTitle: spec.redImpactTitle,
      redImpactDetail: spec.redImpactDetail(redSpot),
      blueActionTitle: spec.blueActionTitle,
      blueActionDetail: spec.blueActionDetail(venueSpot),
      phoneReport: spec.phoneReport(venueSpot),
      phoneGuidance: spec.phoneGuidance(floor),
      responderIncidentType: spec.responderIncidentType,
      responderTeam: spec.responderTeam,
      etaText: `Est. ${eta} to ${floor}`,
      interceptRoute: spec.interceptRoute(core, floor, venueSpot, hzAvoid),
    });
  }

  const withoutPierceSec = redEvents.length > 0 ? Math.round(redEvents[redEvents.length - 1].endSec) : baseRoute.timeline.withoutPierceSec;
  const withPierceSec = blueEvents.length > 0 ? Math.round(blueEvents[blueEvents.length - 1].endSec) : baseRoute.timeline.withPierceSec;
  const savedSec = Math.max(0, withoutPierceSec - withPierceSec);
  const savedPct = withoutPierceSec > 0 ? Math.round((savedSec / withoutPierceSec) * 100) : 0;

  const extraNote = `+${resolved.length} scheduled mid-route event${resolved.length === 1 ? "" : "s"} compounded Red by +${formatDuration(cumulativeRedShift)} vs. Blue +${formatDuration(cumulativeBlueShift)} adaptive response.`;

  const timeline: EvacuationTimeline = {
    ...baseRoute.timeline,
    redEvents,
    blueEvents,
    withoutPierceSec,
    withPierceSec,
    savedSec,
    savedPct,
    summaryNote: `${baseRoute.timeline.summaryNote} ${extraNote}`,
  };

  const route: SolvedRoute = {
    ...baseRoute,
    timeline,
    metrics: {
      ...baseRoute.metrics,
      individualWithoutSec: withoutPierceSec,
      individualWithSec: withPierceSec,
      individualSavedSec: savedSec,
      individualSavedPct: savedPct,
    },
  };

  return { route, resolved };
}

export function resolveEncounterDetails(
  encounterType: EncounterType,
  route: SolvedRoute,
  env: EnvironmentConfig,
  hazard: HazardPlacement,
): ResolvedEncounter | null {
  if (encounterType === "none") return null;
  const blueTotal = Math.max(10, route.timeline.withPierceSec);
  const t = Math.max(5, Math.min(blueTotal - 5, Math.round(blueTotal * 0.42)));
  const { resolved } = applyScheduledEncountersToRoute(
    route,
    [{ id: "single", type: encounterType, timeSec: t }],
    env,
    hazard,
  );
  return resolved[0] ?? null;
}

/**
 * Invert the Blue timeline's pathStartFrac..pathEndFrac mapping so clicking a step
 * seeks simTimeSec to the exact second where the Blue walker reaches that step.
 */
export function deviceStepTime(route: SolvedRoute, env: EnvironmentConfig, index: number): number {
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  const lengths = route.steps.map((step) => {
    const a = route.safeNodeIds.indexOf(step.fromId);
    const b = route.safeNodeIds.indexOf(step.toId);
    let len = 0;
    if (a >= 0 && b > a) {
      for (let i = a; i < b; i++) {
        const p = map.get(route.safeNodeIds[i]);
        const q = map.get(route.safeNodeIds[i + 1]);
        if (p && q) len += nodeDistance(p, q, env);
      }
    }
    return Math.max(0.001, len || step.distanceFt);
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  const before = lengths.slice(0, index).reduce((a, b) => a + b, 0);
  const targetFrac = total > 0 ? Math.max(0, Math.min(1, before / total)) : 0;

  if (index <= 0) return 0;

  const blueEvents = route.timeline.blueEvents;
  for (const ev of blueEvents) {
    const span = ev.pathEndFrac - ev.pathStartFrac;
    if (span <= 1e-6) continue;
    if (targetFrac >= ev.pathStartFrac - 1e-6 && targetFrac <= ev.pathEndFrac + 1e-6) {
      const u = Math.max(0, Math.min(1, (targetFrac - ev.pathStartFrac) / span));
      return ev.startSec + u * ev.durationSec + 0.05;
    }
  }
  return targetFrac * route.timeline.withPierceSec;
}
