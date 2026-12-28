import {
  getLevelY,
  sampleRouteAtTime,
  type EnvironmentConfig,
  type GraphNode,
  type HazardPlacement,
  type RouteSample,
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
