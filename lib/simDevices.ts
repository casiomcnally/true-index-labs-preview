import type { EnvironmentConfig, GraphNode, SolvedRoute } from "@/lib/buildingGraph";

export type DeviceSnapshot = {
  stepIndex: number;
  stepFraction: number;
  location: string;
  floor: string;
  status: string;
  instruction: string;
  remainingFt: number;
  remainingSec: number;
  stepRemainingFt: number;
  safe: boolean;
};

function nodeDistance(a: GraphNode, b: GraphNode) {
  return Math.hypot(a.x - b.x, a.z - b.z, (a.level - b.level) * 0.5);
}

export function deviceSnapshot(route: SolvedRoute, env: EnvironmentConfig, t: number): DeviceSnapshot {
  const tl = route.timeline;
  const progress = Math.max(0, Math.min(1, t / Math.max(1, tl.withPierceSec)));
  const safe = t >= tl.withPierceSec;
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  const nodes = route.safeNodeIds.map((id) => map.get(id)).filter((n): n is GraphNode => !!n);

  let stepIndex = 0;
  let stepFraction = 0;
  let location = route.targetLabel;
  let floor = "";

  if (nodes.length) {
    location = nodes[0].label;
    floor = nodes[0].floorTag;
  }

  if (route.steps.length) {
    // Measure each turn-by-turn step along the solved safe route.
    const lengths = route.steps.map((step) => {
      const a = route.safeNodeIds.indexOf(step.fromId);
      const b = route.safeNodeIds.indexOf(step.toId);
      let len = 0;
      if (a >= 0 && b > a) {
        for (let i = a; i < b; i++) {
          const p = map.get(route.safeNodeIds[i]);
          const q = map.get(route.safeNodeIds[i + 1]);
          if (p && q) len += nodeDistance(p, q);
        }
      }
      return Math.max(0.001, len || step.distanceFt);
    });
    const total = lengths.reduce((a, b) => a + b, 0);
    let d = progress * total;
    stepIndex = route.steps.length - 1;
    for (let i = 0; i < lengths.length; i++) {
      if (d < lengths[i] || i === lengths.length - 1) {
        stepIndex = i;
        stepFraction = Math.max(0, Math.min(1, d / lengths[i]));
        break;
      }
      d -= lengths[i];
    }

    const step = route.steps[stepIndex];
    const a = route.safeNodeIds.indexOf(step.fromId);
    const b = route.safeNodeIds.indexOf(step.toId);
    let current = map.get(step.fromId);
    if (a >= 0 && b > a) {
      let remaining = stepFraction * lengths[stepIndex];
      for (let i = a; i < b; i++) {
        const p = map.get(route.safeNodeIds[i]);
        const q = map.get(route.safeNodeIds[i + 1]);
        if (!p || !q) continue;
        const len = nodeDistance(p, q);
        current = p;
        if (remaining <= len || i === b - 1) {
          const f = len > 0 ? Math.max(0, Math.min(1, remaining / len)) : 0;
          if (p.level !== q.level) {
            const level = Math.round(p.level + (q.level - p.level) * f);
            const same = env.nodes.find((n) => n.level === level && n.zone === p.zone);
            floor = f >= 0.999 ? q.floorTag : f <= 0.001 ? p.floorTag :
              level === p.level ? p.floorTag : level === q.level ? q.floorTag :
              same?.floorTag ?? (env.id === "ship" ? `Deck ${level + 1}` : `L${level + 1}`);
            location = f < 0.5 ? p.label : q.label;
          } else {
            floor = p.floorTag;
            location = f < 0.5 ? p.label : q.label;
          }
          break;
        }
        remaining -= len;
      }
    } else if (current) {
      location = current.label;
      floor = current.floorTag;
    }
  }

  const ev = tl.blueEvents.find((e) => t >= e.startSec && t < e.endSec) ?? tl.blueEvents[tl.blueEvents.length - 1];
  let status = "Following Blue Line";
  if (safe) {
    const target = map.get(route.targetNodeId);
    location = target?.label ?? route.targetLabel;
    floor = target?.floorTag ?? floor;
    status = route.fn === "guidance" ? "✓ Safe at Muster" : "✓ Arrived at Destination";
  } else if (ev?.id === "b-alert") {
    status = tl.redEvents.some((e) => e.kind === "blockage") ? "Rerouted Around Hazard" : "Offline Blue Line Guidance";
  } else if (ev?.kind === "stairs") {
    status = ev.title.startsWith("Ascend") ? "Ascending Clear Stairwell" : "Descending Clear Stairwell";
  } else if (ev?.id === "b-enter") {
    status = ev.title.includes("corridor") ? "Taking Clear Alternate Corridor" : "Entering Clear Stairwell";
  } else if (ev?.id === "b-bypass") {
    status = "Bypassing Hazard Zone";
  } else if (ev?.kind === "muster") {
    status = "Approaching Safe Muster";
  }

  const step = route.steps[stepIndex];
  return {
    stepIndex,
    stepFraction,
    location,
    floor,
    status,
    instruction: safe ? `You have arrived at ${route.targetLabel}.` : step?.instruction ?? `Proceed to ${route.targetLabel}.`,
    remainingFt: safe ? 0 : Math.max(0, Math.round(route.totalDistFt * (1 - progress))),
    remainingSec: safe ? 0 : Math.max(0, Math.ceil(tl.withPierceSec - t)),
    stepRemainingFt: safe || !step ? 0 : Math.max(0, Math.round(step.distanceFt * (1 - stepFraction))),
    safe,
  };
}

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
        if (p && q) len += nodeDistance(p, q);
      }
    }
    return Math.max(0.001, len || step.distanceFt);
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  const before = lengths.slice(0, index).reduce((a, b) => a + b, 0);
  return total > 0 ? (before / total) * route.timeline.withPierceSec + (index > 0 ? 0.001 : 0) : 0;
}
