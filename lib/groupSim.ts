
import {
  buildingFloorTag, findVenuePath, getLevelY,
  type EmergencyType, type EnvironmentConfig, type GraphNode,
  type HazardPlacement, type SolvedRoute,
} from "@/lib/buildingGraph";

export const MAX_GROUP_SIZE = 10;
export const GROUP_COLORS = [
  "#2563eb", "#0f766e", "#a855a8", "#c26a16", "#7c4dcc",
  "#be4565", "#3d7f35", "#a17a0b", "#0e7490", "#9a4f32",
];

export type GroupSelection = { count: number; friends: string[] };

export function clampGroupSize(n: number) {
  return Math.max(1, Math.min(MAX_GROUP_SIZE, Math.round(n) || 1));
}

export function memberName(i: number) {
  return i === 0 ? "You" : "Member " + (i + 1);
}

export function nodeFloor(env: EnvironmentConfig, n: GraphNode) {
  if (n.zone === "exterior") return "Outside";
  if (env.id === "building") return buildingFloorTag(n.level);
  if (env.id === "ship") return "Deck " + (n.level + 1);
  if (env.id === "arena") return "Level " + (n.level + 1);
  return "Floor " + (n.level + 1);
}

export function scatterLocations(env: EnvironmentConfig, startId: string, seed = 0): string[] {
  const hazard = env.hazards.find((h) => h.id === env.defaultHazard);
  const blocked = new Set([...(hazard?.blockedNodes ?? []), ...(hazard?.wideStandOffNodes ?? [])]);
  let candidates = env.nodes.filter((n) => n.id !== startId && n.zone !== "exterior" && !blocked.has(n.id));
  if (!candidates.length) candidates = env.nodes.filter((n) => n.id !== startId && !blocked.has(n.id));
  if (!candidates.length) candidates = env.nodes.filter((n) => n.id !== startId);
  const levels = [...new Set(candidates.map((n) => n.level))].sort((a, b) => b - a);
  const chosen: GraphNode[] = [];
  let s = (seed * 9301 + 49297) >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < MAX_GROUP_SIZE - 1; i++) {
    const level = levels.length ? levels[(i + seed) % levels.length] : 0;
    let pool = candidates.filter((n) => n.level === level && !chosen.includes(n));
    if (!pool.length) pool = candidates.filter((n) => !chosen.includes(n));
    if (!pool.length) pool = candidates;
    if (!pool.length) break;
    let best = pool[0];
    let bestScore = -Infinity;
    for (const n of pool) {
      const refs = [env.nodes.find((x) => x.id === startId), ...chosen].filter(Boolean) as GraphNode[];
      const separation = refs.length ? Math.min(...refs.map((r) => Math.hypot(r.x - n.x, r.z - n.z) + Math.abs(r.level - n.level) * 0.3)) : 1;
      const score = seed === 0 ? separation : separation * 0.35 + rnd() * 2;
      if (score > bestScore) { bestScore = score; best = n; }
    }
    chosen.push(best);
  }
  return chosen.map((n) => n.id);
}

type PathData = { nodes: GraphNode[]; cumulative: number[]; distance: number };

const edgeMaps = new WeakMap<EnvironmentConfig, Map<string, EnvironmentConfig["edges"][number]>>();
const scaleCache = new WeakMap<EnvironmentConfig, number>();
function venueScale(env: EnvironmentConfig) {
  const cached = scaleCache.get(env);
  if (cached !== undefined) return cached;
  let graphFt = 0, graphUnits = 0;
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  for (const e of env.edges) {
    const a = map.get(e.from), b = map.get(e.to);
    if (!a || !b || a.level !== b.level) continue;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d > 0.05) { graphFt += e.distFt; graphUnits += d; }
  }
  const value = graphUnits > 0 ? graphFt / graphUnits : 40;
  scaleCache.set(env, value);
  return value;
}

function edgeMap(env: EnvironmentConfig) {
  let result = edgeMaps.get(env);
  if (!result) {
    result = new Map();
    for (const e of env.edges) {
      result.set(e.from + "|" + e.to, e);
      result.set(e.to + "|" + e.from, e);
    }
    edgeMaps.set(env, result);
  }
  return result;
}

function pathData(ids: string[], map: Map<string, GraphNode>, env: EnvironmentConfig): PathData {
  const nodes = ids.map((id) => map.get(id)).filter(Boolean) as GraphNode[];
  const cumulative = [0];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1], b = nodes[i];
    const e = edgeMap(env).get(a.id + "|" + b.id);
    const d = e ? e.distFt : Math.hypot(a.x - b.x, a.z - b.z) * 40 + Math.abs(a.level - b.level) * 15;
    cumulative.push(cumulative[i - 1] + Math.max(0.01, d));
  }
  return { nodes, cumulative, distance: cumulative[cumulative.length - 1] ?? 0 };
}

export type GroupMember = {
  index: number;
  name: string;
  color: string;
  startId: string;
  blue: PathData;
  red: PathData;
  blueArrival: number;
  redArrival: number;
  redDelayStart: number;
  redDelayEnd: number;
  redSplit: number;
};

export type GroupSimulation = {
  env: EnvironmentConfig;
  members: GroupMember[];
  target: GraphNode;
  targetLabel: string;
  blueFinish: number;
  redFinish: number;
};

export function buildGroupSimulation(
  env: EnvironmentConfig,
  route: SolvedRoute,
  startId: string,
  selection: GroupSelection,
  emergency: EmergencyType,
  hazard: HazardPlacement,
): GroupSimulation {
  const map = new Map(env.nodes.map((n) => [n.id, n]));
  const count = clampGroupSize(selection.count);
  const target = map.get(route.targetNodeId) ?? env.nodes[0];
  const blocked = new Set<string>(emergency === "none" ? [] :
    emergency === "fire" || emergency === "threat" ? hazard.wideStandOffNodes : hazard.blockedNodes);
  const noElevators = emergency === "fire" || emergency === "structural" || emergency === "threat";
  const blueMax = Math.max(1, route.timeline.withPierceSec);
  const redMax = Math.max(blueMax, route.timeline.withoutPierceSec);

  const ids = [startId, ...selection.friends.slice(0, count - 1)];
  while (ids.length < count) ids.push(env.defaultStart);

  const raw = ids.map((rawId, i) => {
    const id = map.has(rawId) ? rawId : env.defaultStart;
    let blueIds: string[];
    let redIds: string[];
    if (i === 0) {
      blueIds = route.safeNodeIds;
      redIds = route.baselineNodeIds;
    } else {
      let safe = findVenuePath(env, id, target.id, blocked, noElevators);
      if (!safe) {
        const hard = new Set(emergency === "none" ? [] : hazard.blockedNodes);
        safe = findVenuePath(env, id, target.id, hard, noElevators);
      }
      if (!safe) {
        for (const m of env.musterNodeIds) {
          safe = findVenuePath(env, id, m, blocked, noElevators);
          if (safe) break;
        }
      }
      const direct = findVenuePath(env, id, target.id, new Set(), false);
      blueIds = safe?.path ?? direct?.path ?? [id];
      redIds = direct?.path ?? blueIds;
    }

    // Without coordinated guidance, baseline members first head toward a
    // congested area, pause there, and then continue to the rally point.
    let redPath = pathData(redIds, map, env);
    let split = 0;
    if (emergency !== "none") {
      const nearby = env.nodes
        .filter((n) => n.id !== id && n.id !== target.id)
        .map((n) => ({ n, d: Math.hypot(n.x - hazard.x, n.z - hazard.z) + Math.abs(n.level - hazard.level) * 0.65 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 5);
      for (let k = 0; k < nearby.length; k++) {
        const candidate = nearby[(i + k) % nearby.length].n;
        const first = findVenuePath(env, id, candidate.id, new Set(), false);
        const second = findVenuePath(env, candidate.id, target.id, new Set(), false);
        if (first && second) {
          const combined = [...first.path, ...second.path.slice(1)];
          redPath = pathData(combined, map, env);
          split = pathData(first.path, map, env).distance;
          break;
        }
      }
    }
    return { id, blue: pathData(blueIds, map, env), red: redPath, split };
  });

  const longestBlue = Math.max(1, ...raw.map((r) => r.blue.distance));
  const longestRed = Math.max(1, ...raw.map((r) => r.red.distance));
  const members: GroupMember[] = raw.map((r, i) => {
    const blueArrival = r.blue.distance === 0 ? 0 : blueMax * (0.55 + 0.45 * r.blue.distance / longestBlue);
    const redArrival = r.red.distance === 0 ? 0 :
      emergency === "none" ? blueArrival * 1.05 :
      redMax * (0.72 + 0.28 * r.red.distance / longestRed);
    return {
      index: i,
      name: memberName(i),
      color: GROUP_COLORS[i],
      startId: r.id,
      blue: r.blue,
      red: r.red,
      blueArrival,
      redArrival,
      redDelayStart: redArrival * 0.28,
      redDelayEnd: redArrival * (emergency === "none" ? 0.28 : 0.48 + (i % 3) * 0.03),
      redSplit: r.split,
    };
  });
  return {
    env, members, target, targetLabel: route.targetLabel,
    blueFinish: Math.max(0, ...members.map((m) => m.blueArrival)),
    redFinish: Math.max(0, ...members.map((m) => m.redArrival)),
  };
}

export type GroupSample = {
  index: number;
  name: string;
  color: string;
  position: [number, number, number];
  level: number;
  floor: string;
  location: string;
  remainingFt: number;
  arrived: boolean;
  status: string;
  separationFt: number;
};

function along(path: PathData, distance: number) {
  if (path.nodes.length === 0) throw new Error("Empty group path");
  if (path.nodes.length === 1) return { a: path.nodes[0], b: path.nodes[0], f: 0 };
  const d = Math.max(0, Math.min(path.distance, distance));
  let i = 1;
  while (i < path.nodes.length - 1 && path.cumulative[i] < d) i++;
  const a = path.nodes[i - 1], b = path.nodes[i];
  const len = path.cumulative[i] - path.cumulative[i - 1];
  return { a, b, f: len > 0 ? Math.max(0, Math.min(1, (d - path.cumulative[i - 1]) / len)) : 0 };
}

export function sampleGroup(
  sim: GroupSimulation, t: number, explode: number, total: number, track: "blue" | "red" = "blue",
): GroupSample[] {
  const samples = sim.members.map((m) => {
    const path = track === "blue" ? m.blue : m.red;
    const arrival = track === "blue" ? m.blueArrival : m.redArrival;
    let distance = 0;
    let delayed = false;
    if (track === "blue" || m.redSplit <= 0) {
      distance = arrival <= 0 ? path.distance : path.distance * Math.max(0, Math.min(1, t / arrival));
    } else if (t < m.redDelayStart) {
      distance = m.redSplit * Math.max(0, t) / Math.max(0.001, m.redDelayStart);
    } else if (t < m.redDelayEnd) {
      distance = m.redSplit;
      delayed = true;
    } else {
      const f = Math.max(0, Math.min(1, (t - m.redDelayEnd) / Math.max(0.001, arrival - m.redDelayEnd)));
      distance = m.redSplit + (path.distance - m.redSplit) * f;
    }
    const { a, b, f } = along(path, distance);
    const ya = getLevelY(sim.env.id, a.level, explode, total);
    const yb = getLevelY(sim.env.id, b.level, explode, total);
    const node = f < 0.5 ? a : b;
    const arrived = t + 1e-6 >= arrival;
    const angle = m.index * 2.399;
    const spread = m.index === 0 ? 0 : 0.055;
    const position: [number, number, number] = [
      a.x + (b.x - a.x) * f + Math.cos(angle) * spread,
      ya + (yb - ya) * f + 0.2,
      a.z + (b.z - a.z) * f + Math.sin(angle) * spread,
    ];
    return {
      index: m.index,
      name: m.name,
      color: m.color,
      position,
      level: node.level,
      floor: nodeFloor(sim.env, node),
      location: node.label,
      remainingFt: Math.max(0, Math.round(path.distance - distance)),
      arrived,
      status: arrived ? "At rally point" : delayed ? "Delayed · searching" : a.level !== b.level ? "On stairs" : "Moving to rally point",
      separationFt: 0,
    };
  });

  // Estimate separation between each member and You from the venue graph scale.
  const ftPerUnit = venueScale(sim.env);
  const you = samples[0];
  for (const s of samples) {
    s.separationFt = Math.round(
      Math.hypot(s.position[0] - you.position[0], s.position[2] - you.position[2]) * ftPerUnit
      + Math.abs(s.level - you.level) * 12,
    );
  }
  return samples;
}
