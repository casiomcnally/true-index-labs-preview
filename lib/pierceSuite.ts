import {
  buildCustomHazard, computeNodeCumulativeFractions, facilityClearance, formatMinSec, MID_ROUTE_ENCOUNTERS, solveScenario,
  type EmergencyType,
  type ActiveEncounterType, type EnvironmentConfig, type GraphEdge, type GraphNode,
  type HazardPlacement, type RouteStep, type ScheduledEncounter, type SolvedRoute,
  type TimelineEvent, type TimelineEventKind,
} from "@/lib/buildingGraph";
import type { ResolvedEncounter } from "@/lib/simDevices";
import { GROUP_COLORS } from "@/lib/groupSim";
import { EMERGENCY_ICONS, emergencyLocation, type TrayScenario } from "@/lib/emergencyCatalog";

export type SuiteMode = "normal" | "emergency";
export type NormalFunction = "constellation" | "meetup" | "drop" | "custody" | "restroom" | "food" | "access" | "discover";
export type EmergencyFunction = "fire" | "medical" | "missing" | "blocked" | "security" | "shelter";
export type SuiteFunction = NormalFunction | EmergencyFunction;

export const NORMAL_FUNCTIONS: { id: NormalFunction; label: string }[] = [
  { id: "constellation", label: "Constellation" },
  { id: "meetup", label: "Scheduled Meet-Up" },
  { id: "drop", label: "Spatial Drop" },
  { id: "custody", label: "QR Custody Handoff" },
  { id: "restroom", label: "Nearest Restroom" },
  { id: "food", label: "Nearest Food / Café" },
  { id: "access", label: "Accessible Elevator / Ramp" },
  { id: "discover", label: "Interesting Stuff Near Me" },
];
export const EMERGENCY_FUNCTIONS: { id: EmergencyFunction; label: string }[] = [
  { id: "fire", label: "Fire & Smoke" },
  { id: "medical", label: "Medical Emergency" },
  { id: "missing", label: "Missing Child / Custody Alert" },
  { id: "blocked", label: "Blocked Exit / Structural Hazard" },
  { id: "security", label: "Active Security Threat" },
  { id: "shelter", label: "Severe Weather / Shelter-in-Place" },
];
export const isEmergencyFunction = (f: SuiteFunction): f is EmergencyFunction =>
  EMERGENCY_FUNCTIONS.some((e) => e.id === f);
export const isPoiFunction = (f: SuiteFunction): f is "restroom" | "food" | "access" | "discover" =>
  f === "restroom" || f === "food" || f === "access" || f === "discover";
export const functionLabel = (f: SuiteFunction) =>
  [...NORMAL_FUNCTIONS, ...EMERGENCY_FUNCTIONS].find((e) => e.id === f)?.label ?? f;

export type Star = { id: number; name: string; nodeId: string };
export const STAR_NAMES = ["You", "Alex", "Sam", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery", "Quinn"];

export type SuiteOptions = {
  meetup: string;
  minutes: 5 | 10 | 15;
  drop: string;
  dropItem: string;
  recipient: number;
  handoff: string;
  guardianA: number;
  guardianB: number;
  child: number;
  poi: string;
  incident: string;
  medical: "cardiac" | "fall";
  tray?: TrayScenario;
};
export const DEFAULT_SUITE_OPTIONS: SuiteOptions = {
  meetup: "", minutes: 5, drop: "", dropItem: "jacket", recipient: 1,
  handoff: "", guardianA: 0, guardianB: 1, child: 2, poi: "", incident: "", medical: "cardiac",
};

export type Path = { nodes: string[]; cost: number };
export type Restrictions = {
  blocked?: Set<string>;
  blockedEdges?: Set<string>;
  noElevators?: boolean;
  noStairs?: boolean;
};
export const edgeKey = (a: string, b: string) => a < b ? a + "|" + b : b + "|" + a;

type Index = { nodes: Map<string, GraphNode>; adj: Map<string, { to: string; edge: GraphEdge }[]>; edges: Map<string, GraphEdge> };
const indexes = new WeakMap<EnvironmentConfig, Index>();
export function graphIndex(env: EnvironmentConfig): Index {
  let ix = indexes.get(env);
  if (ix) return ix;
  ix = { nodes: new Map(env.nodes.map((n) => [n.id, n])), adj: new Map(), edges: new Map() };
  for (const n of env.nodes) ix.adj.set(n.id, []);
  for (const e of env.edges) {
    if (!ix.nodes.has(e.from) || !ix.nodes.has(e.to)) continue;
    ix.adj.get(e.from)!.push({ to: e.to, edge: e });
    ix.adj.get(e.to)!.push({ to: e.from, edge: e });
    const k = edgeKey(e.from, e.to);
    const old = ix.edges.get(k);
    if (!old || e.distFt < old.distFt) ix.edges.set(k, e);
  }
  indexes.set(env, ix);
  return ix;
}
export function edgeBetween(env: EnvironmentConfig, a: string, b: string) {
  return graphIndex(env).edges.get(edgeKey(a, b));
}

let restrictionCache = new WeakMap<Restrictions, WeakMap<EnvironmentConfig, Map<string, { dist: Map<string, number>; prev: Map<string, string> }>>>();
let cacheEnabled = false;

export function distances(env: EnvironmentConfig, start: string, r: Restrictions = {}) {
  const ix = graphIndex(env);
  const cacheKey = restrictionCache.get(r);
  const cached = cacheKey?.get(env)?.get(start);
  if (cached) return cached;
  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  if (!ix.nodes.has(start)) return { dist, prev };
  dist.set(start, 0);
  const done = new Set<string>();
  const heap: { id: string; d: number }[] = [{ id: start, d: 0 }];
  const push = (id: string, d: number) => {
    let i = heap.length;
    heap.push({ id, d });
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].d <= d) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = { id, d };
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1, right = left + 1;
        if (left >= heap.length) break;
        const child = right < heap.length && heap[right].d < heap[left].d ? right : left;
        if (heap[child].d >= last.d) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  while (heap.length) {
    const { id: u } = pop();
    if (done.has(u)) continue;
    done.add(u);
    const best = dist.get(u)!;
    for (const { to, edge } of ix.adj.get(u) ?? []) {
      if (r.blocked?.has(to) || r.blockedEdges?.has(edgeKey(u, to))) continue;
      if (r.noElevators && edge.kind === "elevator") continue;
      if (r.noStairs && edge.kind === "stairs") continue;
      const nd = best + edge.distFt;
      if (nd < (dist.get(to) ?? Infinity)) {
        dist.set(to, nd);
        prev.set(to, u);
        push(to, nd);
      }
    }
  }
  const result = { dist, prev };
  // Cache only within the current synchronous build; restrictions may change between builds.
  let byEnv = restrictionCache.get(r);
  if (!byEnv) { byEnv = new WeakMap(); restrictionCache.set(r, byEnv); }
  let byStart = byEnv.get(env);
  if (!byStart) { byStart = new Map(); byEnv.set(env, byStart); }
  if (cacheEnabled) byStart.set(start, result);
  return result;
}

export function pathFrom(d: ReturnType<typeof distances>, goal: string): Path | null {
  const cost = d.dist.get(goal);
  if (cost === undefined) return null;
  const nodes = [goal];
  let cur = goal;
  while (d.prev.has(cur)) {
    cur = d.prev.get(cur)!;
    nodes.unshift(cur);
  }
  return { nodes, cost };
}
export function findPath(env: EnvironmentConfig, start: string, goal: string, r: Restrictions = {}): Path | null {
  return pathFrom(distances(env, start, r), goal);
}
export function nearestPath(env: EnvironmentConfig, start: string, goals: string[], r: Restrictions = {}): Path | null {
  const d = distances(env, start, r);
  let best: string | null = null;
  for (const g of goals) {
    if (r.blocked?.has(g)) continue;
    const c = d.dist.get(g);
    if (c !== undefined && (best === null || c < d.dist.get(best)!)) best = g;
  }
  return best === null ? null : pathFrom(d, best);
}

export type Poi = { id: string; nodeId: string; label: string; category: "restroom" | "food" | "access" | "discover"; kind: string };

const VENUE_AMENITIES: Record<EnvironmentConfig["id"], { food: string; discover: string[] }> = {
  building: { food: "Lobby Café", discover: ["Founders' Historical Marker", "Architecture Walking Tour Stop", "Guest Services Desk"] },
  ship: { food: "Deck Café", discover: ["Maritime Historical Marker", "Vessel Walking Tour Stop", "Guest Services Desk"] },
  hospital: { food: "Visitor Cafeteria", discover: ["Healing Garden Historical Marker", "Campus Walking Tour Stop", "Family Information Desk"] },
  arena: { food: "Concourse Food Court", discover: ["Championship Historical Marker", "Arena Walking Tour Stop", "Family Services Desk"] },
  museum: { food: "Museum Café", discover: ["Historical Marker", "Science Exhibit", "Walking Tour Stop"] },
  daycare: { food: "Family Snack Kitchen", discover: ["Nature Discovery Exhibit", "Garden Walking Tour Stop", "Family Services Desk"] },
};

export function interiorNodes(env: EnvironmentConfig) {
  return env.nodes.filter((n) => n.zone !== "exterior" && n.zone !== "port");
}
export function locationText(env: EnvironmentConfig, id: string) {
  const n = graphIndex(env).nodes.get(id);
  if (!n) return "";
  return n.label.startsWith(n.floorTag) ? n.label : n.floorTag + " · " + n.label;
}
export function shortLabel(s: string, max = 34) {
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

export function venuePois(env: EnvironmentConfig): Poi[] {
  const ix = graphIndex(env);
  const inside = interiorNodes(env);
  const floors = Array.from(new Set(inside.map((n) => n.level))).sort((a, b) => a - b);
  const out: Poi[] = [];
  const names = VENUE_AMENITIES[env.id];
  const add = (nodeId: string, label: string, category: Poi["category"], kind: string) => {
    out.push({ id: category + "-" + out.length, nodeId, label, category, kind });
  };
  floors.forEach((level, fi) => {
    const floor = inside.filter((n) => n.level === level);
    const publicNodes = floor.filter((n) => !/stair|elevator|lift/i.test(n.label));
    const list = publicNodes.length ? publicNodes : floor;
    const candidates = list.filter((n) => n.id !== env.defaultStart);
    const amenityList = candidates.length ? candidates : list;
    const rest = amenityList[fi % amenityList.length];
    add(rest.id, rest.floorTag + " Restroom", "restroom", "Restroom");
    if (list.length > 3) {
      const second = list[(fi + 2) % list.length];
      add(second.id, second.floorTag + " Family Restroom", "restroom", "Restroom");
    }
    const food = floor.find((n) => /caf[eé]|food|cafeteria|restaurant|dining|ballroom|pool|lido/i.test(n.label));
    if (food) {
      add(food.id, /caf[eé]|food|cafeteria|restaurant|dining/i.test(food.label) ? food.label : names.food + " · " + food.floorTag, "food", "Food & Café");
    } else if (fi === 0 || fi % 2 === 1 || env.id === "daycare") {
      const n = list[(fi + 1) % list.length];
      add(n.id, (fi === 0 ? names.food : "Snack & Coffee Kiosk") + " · " + n.floorTag, "food", "Food & Café");
    }
    const disc = amenityList[(fi + 2) % amenityList.length];
    add(disc.id, names.discover[fi % names.discover.length] + " · " + disc.floorTag, "discover", "Nearby highlight");
  });
  const access = new Set<string>();
  for (const e of env.edges) {
    if (e.kind === "elevator" || e.kind === "ramp") {
      access.add(e.from);
      access.add(e.to);
    }
  }
  for (const id of access) {
    const n = ix.nodes.get(id)!;
    const isElev = (ix.adj.get(id) ?? []).some((a) => a.edge.kind === "elevator");
    add(id, (isElev ? "Accessible Elevator" : "Accessible Ramp") + " · " + n.floorTag, "access", isElev ? "Elevator" : "Ramp");
  }
  if (access.size === 0) {
    for (const e of env.edges.filter((e) => e.kind === "exit")) {
      const n = ix.nodes.get(e.from)!;
      const m = ix.nodes.get(e.to)!;
      const anchor = n.zone === "exterior" ? m : n;
      if (!out.some((p) => p.category === "access" && p.nodeId === anchor.id))
        add(anchor.id, "Step-Free Ramp · " + (e.label || anchor.label), "access", "Ramp");
    }
  }
  return out;
}

const amenityEnvs = new WeakMap<EnvironmentConfig, EnvironmentConfig>();
const amenityPois = new WeakMap<EnvironmentConfig, Poi[]>();

// Amenity stops sit on existing mapped corridors, preserving the venue's walkable geometry.
export function suiteEnvironment(env: EnvironmentConfig): EnvironmentConfig {
  const cached = amenityEnvs.get(env);
  if (cached) return cached;
  const base = venuePois(env);
  const ix = graphIndex(env);
  const nodes = env.nodes.map((n) => ({ ...n }));
  let edges = env.edges.map((e) => ({ ...e }));
  const pois: Poi[] = [];
  const used = new Set<string>();

  for (const poi of base) {
    const anchor = ix.nodes.get(poi.nodeId)!;
    if (poi.category === "access") {
      // Accessible destinations remain at the actual elevator or ramp.
      pois.push(poi);
      continue;
    }
    const candidates = env.edges.filter((e) => {
      const a = ix.nodes.get(e.from), b = ix.nodes.get(e.to);
      return a && b && a.level === b.level && e.kind === "corridor" &&
        (e.from === anchor.id || e.to === anchor.id);
    });
    const edge = candidates.find((e) => !used.has(edgeKey(e.from, e.to))) ?? candidates[0];
    if (!edge) { pois.push(poi); continue; }
    const key = edgeKey(edge.from, edge.to);
    used.add(key);
    // Find the current segment nearest the anchor along this original corridor.
    const other = edge.from === anchor.id ? edge.to : edge.from;
    let current = edges.find((e) => (e.from === anchor.id && e.to === other) || (e.to === anchor.id && e.from === other));
    if (!current) {
      current = edges.find((e) => (e.from === anchor.id || e.to === anchor.id) &&
        (e.from.startsWith("amenity_") || e.to.startsWith("amenity_")) &&
        e.label === "amenity-corridor:" + key);
    }
    if (!current) { pois.push(poi); continue; }
    const nextId = current.from === anchor.id ? current.to : current.from;
    const next = nodes.find((n) => n.id === nextId)!;
    const id = "amenity_" + poi.id;
    const fraction = 0.5;
    const dist = Math.max(2, Math.round(current.distFt));
    const first = Math.max(1, Math.round(dist * fraction));
    nodes.push({
      id, label: poi.label, zone: anchor.zone, level: anchor.level, floorTag: anchor.floorTag,
      x: anchor.x + (next.x - anchor.x) * fraction,
      z: anchor.z + (next.z - anchor.z) * fraction,
    });
    edges = edges.filter((e) => e !== current);
    edges.push(
      { from: anchor.id, to: id, kind: "corridor", distFt: first, label: "amenity-corridor:" + key },
      { from: id, to: nextId, kind: "corridor", distFt: Math.max(1, dist - first), label: "amenity-corridor:" + key },
    );
    pois.push({ ...poi, nodeId: id });
  }

  // Venues without elevators use step-free ramp stops along their existing exit corridors.
  if (!env.edges.some((e) => e.kind === "elevator" || e.kind === "ramp")) {
    for (let i = 0; i < pois.length; i++) {
      const poi = pois[i];
      if (poi.category !== "access") continue;
      const edge = edges.find((e) => e.kind === "exit" && (e.from === poi.nodeId || e.to === poi.nodeId));
      if (!edge) continue;
      const anchor = nodes.find((n) => n.id === poi.nodeId)!;
      const otherId = edge.from === anchor.id ? edge.to : edge.from;
      const other = nodes.find((n) => n.id === otherId)!;
      const id = "amenity_" + poi.id;
      nodes.push({ ...anchor, id, label: poi.label, x: anchor.x + (other.x - anchor.x) * 0.5, z: anchor.z + (other.z - anchor.z) * 0.5 });
      edges = edges.filter((e) => e !== edge);
      const half = Math.max(1, Math.round(edge.distFt / 2));
      edges.push(
        { from: anchor.id, to: id, kind: "corridor", distFt: half },
        { from: id, to: otherId, kind: "exit", distFt: Math.max(1, edge.distFt - half), label: edge.label },
      );
      pois[i] = { ...poi, nodeId: id };
    }
  }

  // The synthetic arena provides accessible ramps alongside its existing level transitions.
  if (env.id === "arena") {
    edges = edges.map((e) => e.kind === "stairs"
      ? { ...e, kind: "ramp" as const, label: (e.label || "Arena") + " Accessible Ramp" }
      : e);
  }
  const result = { ...env, nodes, edges };
  amenityEnvs.set(env, result);
  amenityEnvs.set(result, result);
  amenityPois.set(result, pois);
  return result;
}

export function defaultStars(env: EnvironmentConfig, count = 4, you?: string): Star[] {
  const inside = interiorNodes(env).filter((n) => !n.id.startsWith("amenity_"));
  const publicNodes = inside.filter((n) => !/stair|elevator|lift/i.test(n.label));
  const list = publicNodes.length ? publicNodes : inside;
  const first = you && graphIndex(env).nodes.has(you) ? you : env.defaultStart;
  const out: Star[] = [{ id: 0, name: "You", nodeId: first }];
  const others = list.filter((n) => n.id !== first);
  // Spread the initial group across different floors before filling remaining zones.
  const ordered: GraphNode[] = [];
  const levels = Array.from(new Set(others.map((n) => n.level)));
  for (let round = 0; ordered.length < others.length; round++) {
    let added = false;
    for (const level of levels) {
      const floor = others.filter((n) => n.level === level);
      if (floor[round]) { ordered.push(floor[round]); added = true; }
    }
    if (!added) break;
  }
  for (let i = 1; i < Math.max(1, Math.min(10, count)); i++) {
    const n = ordered.length ? ordered[(i - 1) % ordered.length] : ixNode(env, first);
    out.push({ id: i, name: STAR_NAMES[i], nodeId: n.id });
  }
  return out;
}
function ixNode(env: EnvironmentConfig, id: string) {
  return graphIndex(env).nodes.get(id) ?? env.nodes[0];
}

// Every moving segment follows one existing corridor, stair, elevator, ramp, or exit edge.
export type Leg = {
  start: number; end: number;
  a: string; b: string;
  ua: number; ub: number;
  title: string;
  kind: TimelineEventKind;
};
export type Track = { legs: Leg[]; start: string; target: string; targetLabel: string; arrived: number; held?: boolean };
export type Position = {
  x: number; z: number; level: number;
  floor: string; location: string; nodeId: string;
  a: string; b: string; u: number;
  leg: Leg; index: number;
  remainingFt: number; remainingSec: number; arrived: boolean;
};

const SPEED = 4;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

class TrackBuilder {
  legs: Leg[] = [];
  t = 0;
  node: string;
  held = false;
  constructor(public env: EnvironmentConfig, public start: string) { this.node = start; }
  wait(duration: number, title: string, kind: TimelineEventKind = "alert") {
    if (duration <= 0.0001) return;
    this.legs.push({ start: this.t, end: this.t + duration, a: this.node, b: this.node, ua: 0, ub: 0, title, kind });
    this.t += duration;
  }
  until(time: number, title: string, kind: TimelineEventKind = "alert") {
    if (time > this.t) this.wait(time - this.t, title, kind);
  }
  segment(a: string, b: string, ua = 0, ub = 1, speed = SPEED) {
    if (a === b || Math.abs(ub - ua) < 1e-8) { this.node = ub >= 0.5 ? b : a; return; }
    const ix = graphIndex(this.env);
    const e = ix.edges.get(edgeKey(a, b));
    if (!e) throw new Error("No corridor between " + a + " and " + b);
    const from = ix.nodes.get(ub >= ua ? a : b)!;
    const to = ix.nodes.get(ub >= ua ? b : a)!;
    let title = "Walk to " + to.label;
    let kind: TimelineEventKind = "move";
    if (e.kind === "stairs" || e.kind === "elevator" || e.kind === "ramp") {
      kind = "stairs";
      title = (e.kind === "elevator" ? "Take elevator" : e.kind === "ramp" ? "Follow ramp" : to.level > from.level ? "Take stairs up" : "Take stairs down") + " to " + to.floorTag;
    } else if (e.kind === "exit") {
      title = "Use " + (e.label || "exit") + " to " + to.label;
      kind = "muster";
    } else if (e.kind === "skybridge" || e.kind === "breezeway") {
      title = "Cross to " + to.label;
    }
    const duration = Math.max(0.25, (e.distFt * Math.abs(ub - ua)) / speed);
    this.legs.push({ start: this.t, end: this.t + duration, a, b, ua, ub, title, kind });
    this.t += duration;
    this.node = ub === 1 ? b : ub === 0 ? a : this.node;
  }
  walk(p: Path | string[] | null, speed = SPEED) {
    if (!p) { this.held = true; return false; }
    const nodes = Array.isArray(p) ? p : p.nodes;
    if (nodes[0] !== this.node) throw new Error("Disconnected route at " + this.node + " -> " + nodes[0]);
    for (let i = 1; i < nodes.length; i++) this.segment(nodes[i - 1], nodes[i], 0, 1, speed);
    return true;
  }
  finish(label?: string): Track {
    const n = graphIndex(this.env).nodes.get(this.node)!;
    return { legs: this.legs, start: this.start, target: this.node, targetLabel: label ?? n.label, arrived: this.t, held: this.held };
  }
}

function legDistance(env: EnvironmentConfig, l: Leg) {
  if (l.a === l.b) return 0;
  return (edgeBetween(env, l.a, l.b)?.distFt ?? 0) * Math.abs(l.ub - l.ua);
}

export function sampleTrack(env: EnvironmentConfig, tr: Track, time: number): Position {
  const ix = graphIndex(env);
  const t = Math.max(0, time);
  let index = tr.legs.findIndex((l) => t < l.end);
  if (index < 0) index = tr.legs.length - 1;
  const fallback: Leg = { start: 0, end: 0, a: tr.start, b: tr.start, ua: 0, ub: 0, title: "At " + tr.targetLabel, kind: "muster" };
  const leg = index >= 0 ? tr.legs[index] : fallback;
  const f = leg.end > leg.start ? clamp((t - leg.start) / (leg.end - leg.start)) : 1;
  const u = leg.ua + (leg.ub - leg.ua) * f;
  const a = ix.nodes.get(leg.a) ?? env.nodes[0];
  const b = ix.nodes.get(leg.b) ?? a;
  const near = u < 0.5 ? a : b;
  let remainingFt = legDistance(env, leg) * (1 - f);
  for (let i = index + 1; i < tr.legs.length; i++) remainingFt += legDistance(env, tr.legs[i]);
  return {
    x: a.x + (b.x - a.x) * u,
    z: a.z + (b.z - a.z) * u,
    level: a.level + (b.level - a.level) * u,
    floor: near.floorTag,
    location: near.label,
    nodeId: near.id,
    a: leg.a, b: leg.b, u, leg, index,
    remainingFt: Math.round(remainingFt),
    remainingSec: Math.max(0, Math.ceil(tr.arrived - t)),
    arrived: t + 1e-6 >= tr.arrived && !tr.held,
  };
}

export function positionDistance(env: EnvironmentConfig, p: Position, q: Position) {
  // Approximate physical separation for the live readout; routing distances use graph edges.
  const ix = graphIndex(env);
  let ratio = 40;
  let sum = 0, count = 0;
  for (const e of env.edges) {
    const a = ix.nodes.get(e.from)!, b = ix.nodes.get(e.to)!;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (a.level === b.level && d > 0.1) { sum += e.distFt / d; count++; }
  }
  if (count) ratio = sum / count;
  return Math.round(Math.hypot((p.x - q.x) * ratio, (p.z - q.z) * ratio, (p.level - q.level) * 12));
}

export function trackDirections(env: EnvironmentConfig, tr: Track): string[] {
  const ix = graphIndex(env);
  const out: string[] = [];
  for (const l of tr.legs) {
    if (l.a === l.b) continue;
    const e = edgeBetween(env, l.a, l.b);
    if (!e) continue;
    const a = ix.nodes.get(l.ua <= l.ub ? l.a : l.b)!;
    const b = ix.nodes.get(l.ua <= l.ub ? l.b : l.a)!;
    if (a.level !== b.level || e.kind === "elevator" || e.kind === "ramp" || e.kind === "stairs") {
      const prev = out[out.length - 1];
      const name = e.label || (e.kind === "elevator" ? "Elevator" : e.kind === "ramp" ? "Ramp" : "Stairs");
      const dir = b.level >= a.level ? "up" : "down";
      const text = "Take " + name + " " + dir + " from " + a.floorTag + " to " + b.floorTag;
      if (prev && prev.startsWith("Take " + name + " " + dir + " from ")) {
        const origin = prev.slice(("Take " + name + " " + dir + " from ").length).split(" to ")[0];
        out[out.length - 1] = "Take " + name + " " + dir + " from " + origin + " to " + b.floorTag;
      } else out.push(text);
    }
  }
  return out;
}

export type SuiteEvent = { time: number; title: string; detail: string; nodeId: string; track?: "red" | "blue" | "both" };
export type SuiteActor = { id: number; name: string; blue: Track; red: Track; color: string };
export type Responder = { name: string; startNode: string; track: Track };

export type SuiteSim = {
  env: EnvironmentConfig;
  fn: SuiteFunction;
  mode: SuiteMode;
  title: string;
  description: string;
  options: SuiteOptions;
  stars: Star[];
  actors: SuiteActor[];
  responders: Responder[];
  target: string;
  targetLabel: string;
  incident: string;
  hazard: HazardPlacement;
  blocked: string[];
  blockedEdges: string[];
  changeTime: number | null;
  initialBlocked: string[];
  handoffTime: number;
  guardianA: number;
  guardianB: number;
  child: number;
  recipient: number;
  dropUnlock: number;
  proximityFt: number;
  pois: Poi[];
  selectedPoi: Poi | null;
  events: SuiteEvent[];
  duration: number;
  route: SolvedRoute;
  encounters: ResolvedEncounter[];
  primary: number;
  medicalCorridor: string[];
  tray?: TrayScenario;
};

const COLORS = GROUP_COLORS;

function valid(env: EnvironmentConfig, id: string, fallback: string) {
  return graphIndex(env).nodes.has(id) ? id : fallback;
}
function centralNode(env: EnvironmentConfig) {
  const inside = interiorNodes(env);
  return (inside.find((n) => /lobby|atrium|rotunda|check-in|central activity|center court/i.test(n.label)) ?? inside[0] ?? env.nodes[0]).id;
}
function shelterNodes(env: EnvironmentConfig) {
  const inside = interiorNodes(env);
  const central = inside.filter((n) =>
    !/pool|deck promenade|helipad|terrace|courtyard|skylight|glass|balcony|promenade|window/i.test(n.label) &&
    (/center|core|rotunda|central|atrium|_mid|court|hall/i.test(n.id + " " + n.label)));
  if (central.length) return central.map((n) => n.id);
  return [centralNode(env)];
}
function shelterLabel(env: EnvironmentConfig, id: string) {
  const n = graphIndex(env).nodes.get(id)!;
  return "Interior Reinforced Shelter · " + n.floorTag;
}

export function dropDescription(o: SuiteOptions, env: EnvironmentConfig, node: string) {
  const n = graphIndex(env).nodes.get(node);
  const place = n?.label ?? "selected location";
  switch (o.dropItem) {
    case "stroller": return "Left stroller pass at " + place;
    case "keys": return "Left spare keys at " + place;
    case "snack": return "Left a snack bag at " + place;
    default: return "Left your jacket at " + place;
  }
}

function cloneBuilder(env: EnvironmentConfig, tr: Track): TrackBuilder {
  const b = new TrackBuilder(env, tr.start);
  b.legs = tr.legs.map((l) => ({ ...l }));
  b.t = tr.legs.length ? tr.legs[tr.legs.length - 1].end : 0;
  b.node = tr.target;
  b.held = !!tr.held;
  return b;
}

// Interrupt a track at a given time and continue along the current corridor edge.
function rerouteAt(
  env: EnvironmentConfig, tr: Track, time: number, goals: string[], r: Restrictions,
  labelFor?: (id: string) => string,
): Track {
  if (time >= tr.arrived || tr.legs.length === 0) {
    const b = cloneBuilder(env, tr);
    b.until(time, "Waiting for update");
    const p = nearestPath(env, b.node, goals, r);
    if (p) b.walk(p); else b.held = true;
    return b.finish(p && labelFor ? labelFor(b.node) : undefined);
  }
  const pos = sampleTrack(env, tr, time);
  const b = new TrackBuilder(env, tr.start);
  b.legs = tr.legs.slice(0, pos.index).map((l) => ({ ...l }));
  const l = pos.leg;
  if (time > l.start) b.legs.push({ ...l, end: time, ub: pos.u });
  b.t = time;

  const candidates: { node: string; cost: number; partial: number }[] = [];
  if (l.a === l.b || pos.u <= 1e-7 || pos.u >= 1 - 1e-7) {
    const node = l.a === l.b || pos.u <= 1e-7 ? l.a : l.b;
    candidates.push({ node, cost: 0, partial: pos.u });
  } else {
    const e = edgeBetween(env, l.a, l.b)!;
    candidates.push({ node: l.a, cost: e.distFt * pos.u, partial: 0 });
    candidates.push({ node: l.b, cost: e.distFt * (1 - pos.u), partial: 1 });
  }
  let best: { node: string; cost: number; partial: number; path: Path } | null = null;
  for (const c of candidates) {
    if (r.blocked?.has(c.node) && !(l.a === l.b && c.node === l.a)) continue;
    if (l.a !== l.b && r.blockedEdges?.has(edgeKey(l.a, l.b))) continue;
    const p = nearestPath(env, c.node, goals, r);
    if (p && (!best || c.cost + p.cost < best.cost)) best = { ...c, path: p };
  }
  if (!best) {
    // If the current edge itself was closed, retreat to the endpoint behind the walker.
    if (l.a !== l.b) {
      const back = l.ub >= l.ua ? 0 : 1;
      const node = back === 0 ? l.a : l.b;
      if (Math.abs(pos.u - back) > 1e-7) b.segment(l.a, l.b, pos.u, back);
      b.node = node;
    } else b.node = l.a;
    const p = nearestPath(env, b.node, goals, r);
    if (p) b.walk(p); else b.held = true;
  } else {
    if (l.a !== l.b && Math.abs(pos.u - best.partial) > 1e-7 && pos.u > 1e-7 && pos.u < 1 - 1e-7) {
      b.segment(l.a, l.b, pos.u, best.partial);
    }
    b.node = best.node;
    b.walk(best.path);
  }
  return b.finish(labelFor ? labelFor(b.node) : undefined);
}

function simpleTrack(env: EnvironmentConfig, start: string, p: Path | null, delay = 3, label?: string, speed = SPEED): Track {
  const b = new TrackBuilder(env, start);
  b.wait(delay, "Guidance received over local mesh");
  if (p) b.walk(p, speed); else b.held = true;
  return b.finish(label);
}

function insertDelays(tr: Track, delays: { time: number; duration: number; title: string; kind: TimelineEventKind; id: string }[]) {
  let legs = tr.legs.map((l) => ({ ...l }));
  let shift = 0;
  const actual: number[] = [];
  for (const d of delays) {
    const end = legs.length ? legs[legs.length - 1].end : 0;
    if (end <= 0) { actual.push(0); continue; }
    const t = clamp(d.time + shift, 0.5, Math.max(0.5, end - 0.25));
    let idx = legs.findIndex((l) => t < l.end);
    if (idx < 0) idx = legs.length - 1;
    const l = legs[idx];
    const f = clamp((t - l.start) / Math.max(1e-6, l.end - l.start));
    const u = l.ua + (l.ub - l.ua) * f;
    const before = { ...l, end: t, ub: u };
    const pause: Leg = { ...l, start: t, end: t + d.duration, ua: u, ub: u, title: d.title, kind: d.kind };
    const after = { ...l, start: t + d.duration, end: l.end + d.duration, ua: u };
    const rest = legs.slice(idx + 1).map((x) => ({ ...x, start: x.start + d.duration, end: x.end + d.duration }));
    legs = [...legs.slice(0, idx), ...(before.end > before.start + 1e-6 ? [before] : []), pause, ...(after.end > after.start + 1e-6 ? [after] : []), ...rest];
    actual.push(t);
    shift += d.duration;
  }
  return { track: { ...tr, legs, arrived: legs.length ? legs[legs.length - 1].end : 0 }, actual };
}

// Convert a continuous track into the existing timeline representation.
function trackToTimeline(env: EnvironmentConfig, tr: Track, prefix: "b" | "r") {
  const nodes: string[] = [tr.start];
  const addNode = (id: string) => { if (nodes[nodes.length - 1] !== id) nodes.push(id); };
  // Build a polyline with explicit vertices at every leg boundary, including mid-edge turns.
  const vertices: { a: string; b: string; u: number }[] = [{ a: tr.start, b: tr.start, u: 0 }];
  const ix = graphIndex(env);
  const coord = (v: { a: string; b: string; u: number }) => {
    const a = ix.nodes.get(v.a)!, b = ix.nodes.get(v.b)!;
    return { x: a.x + (b.x - a.x) * v.u, z: a.z + (b.z - a.z) * v.u, level: a.level + (b.level - a.level) * v.u };
  };
  const same = (p: typeof vertices[0], q: typeof vertices[0]) => {
    const a = coord(p), b = coord(q);
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z) + Math.abs(a.level - b.level) < 1e-7;
  };
  const ranges: [number, number][] = [];
  for (const l of tr.legs) {
    const p = { a: l.a, b: l.b, u: l.ua };
    const q = { a: l.a, b: l.b, u: l.ub };
    const i = vertices.length - 1;
    if (!same(p, q)) vertices.push(q);
    ranges.push([i, vertices.length - 1]);
  }
  // Existing renderers consume graph-node polylines. Preserve exact partial segments by
  // recording the full traversed edges; partial turnarounds are represented by their endpoints.
  for (const l of tr.legs) {
    if (l.a === l.b || Math.abs(l.ub - l.ua) < 1e-7) continue;
    const dest = l.ub >= l.ua ? l.b : l.a;
    const origin = l.ub >= l.ua ? l.a : l.b;
    if (nodes[nodes.length - 1] !== origin) addNode(origin);
    addNode(dest);
  }
  return { nodes, vertices, ranges };
}

export type SuitePolyline = { x: number; z: number; level: number };
export function trackVertices(env: EnvironmentConfig, tr: Track): SuitePolyline[] {
  const ix = graphIndex(env);
  const out: SuitePolyline[] = [];
  const push = (aId: string, bId: string, u: number) => {
    const a = ix.nodes.get(aId)!, b = ix.nodes.get(bId)!;
    const p = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, level: a.level + (b.level - a.level) * u };
    const last = out[out.length - 1];
    if (!last || Math.abs(last.x - p.x) + Math.abs(last.z - p.z) + Math.abs(last.level - p.level) > 1e-7) out.push(p);
  };
  push(tr.start, tr.start, 0);
  for (const l of tr.legs) push(l.a, l.b, l.ub);
  return out;
}

function makeEvents(env: EnvironmentConfig, tr: Track, prefix: "b" | "r", emergency: boolean): TimelineEvent[] {
  const ix = graphIndex(env);
  const total = tr.legs.reduce((s, l) => s + legDistance(env, l), 0);
  // Use geometric fractions consistent with the existing sampler.
  const tot = Math.max(1, env.nodes.reduce((m, n) => Math.max(m, n.level + 1), 1));
  void tot;
  const geo = (l: Leg) => {
    const a = ix.nodes.get(l.a)!, b = ix.nodes.get(l.b)!;
    return Math.hypot(a.x - b.x, a.z - b.z, (a.level - b.level) * 0.4) * Math.abs(l.ub - l.ua);
  };
  const geoTotal = tr.legs.reduce((s, l) => s + geo(l), 0);
  const events: TimelineEvent[] = [];
  let acc = 0;
  tr.legs.forEach((l, i) => {
    const from = geoTotal ? acc / geoTotal : 0;
    acc += geo(l);
    const to = geoTotal ? acc / geoTotal : 0;
    const a = ix.nodes.get(l.ua < 0.5 ? l.a : l.b)!;
    const b = ix.nodes.get(l.ub < 0.5 ? l.a : l.b)!;
    const prev = events[events.length - 1];
    const prevLeg = tr.legs[i - 1];
    const merge = prev && prevLeg && i > 0 &&
      prev.kind === l.kind &&
      ((l.a !== l.b && prevLeg.a !== prevLeg.b && l.kind === "move") ||
       (l.a !== l.b && prevLeg.a !== prevLeg.b && l.kind === "stairs")) &&
      prev.durationSec < 35 &&
      !l.title.startsWith("Reroute");
    if (merge) {
      prev.endSec = l.end;
      prev.durationSec = prev.endSec - prev.startSec;
      prev.pathEndFrac = to;
      prev.endFloorLabel = b.floorTag;
      if (l.kind === "stairs") prev.title = l.title;
      prev.detail = "Continue along mapped corridors to " + b.label + ".";
      return;
    }
    events.push({
      id: prefix + "-suite-" + i,
      startSec: l.start, endSec: l.end, durationSec: l.end - l.start,
      kind: l.kind, title: l.title,
      detail: l.a === l.b ? l.title : "Follow mapped corridors · " + Math.round(legDistance(env, l)) + " ft.",
      pathStartFrac: from, pathEndFrac: to,
      startFloorLabel: a.floorTag, endFloorLabel: b.floorTag,
    });
  });
  void total;
  if (!events.length) {
    const n = ix.nodes.get(tr.start)!;
    events.push({ id: prefix + "-suite-0", startSec: 0, endSec: 1, durationSec: 1, kind: "muster", title: "At " + tr.targetLabel, detail: tr.targetLabel, pathStartFrac: 0, pathEndFrac: 1, startFloorLabel: n.floorTag, endFloorLabel: n.floorTag });
  }
  const last = events[events.length - 1];
  if (!tr.held) {
    last.detail = (emergency ? "Arrive safely at " : "Arrive at ") + tr.targetLabel + ".";
  }
  return events;
}

function makeSteps(env: EnvironmentConfig, tr: Track): RouteStep[] {
  const ix = graphIndex(env);
  const steps: RouteStep[] = [];
  for (const l of tr.legs) {
    if (l.a === l.b || Math.abs(l.ub - l.ua) < 1e-7) continue;
    const forward = l.ub >= l.ua;
    const a = ix.nodes.get(forward ? l.a : l.b)!;
    const b = ix.nodes.get(forward ? l.b : l.a)!;
    const e = edgeBetween(env, a.id, b.id);
    const icon: RouteStep["icon"] = e?.kind === "elevator" ? "elevator" :
      e?.kind === "stairs" || e?.kind === "ramp" ? (b.level < a.level ? "stairs-down" : "stairs-up") :
      e?.kind === "exit" ? "exit" : "straight";
    steps.push({ index: steps.length, fromId: a.id, toId: b.id, icon, instruction: l.title, distanceFt: Math.round(legDistance(env, l)), floorLabel: a.floorTag === b.floorTag ? a.floorTag : a.floorTag + " → " + b.floorTag });
  }
  return steps;
}

export function normalizeCustody(stars: Star[], o: SuiteOptions) {
  const ids = stars.map((s) => s.id);
  if (ids.length < 3) return { guardianA: ids[0], guardianB: ids[1] ?? ids[0], child: ids[2] ?? ids[0], possible: false };
  const guardianA = ids.includes(o.guardianA) ? o.guardianA : ids[0];
  const guardianB = ids.includes(o.guardianB) && o.guardianB !== guardianA ? o.guardianB : ids.find((i) => i !== guardianA)!;
  const child = ids.includes(o.child) && o.child !== guardianA && o.child !== guardianB ? o.child : ids.find((i) => i !== guardianA && i !== guardianB)!;
  return { guardianA, guardianB, child, possible: true };
}

function buildSuiteInternal(
  env: EnvironmentConfig, fn: SuiteFunction, inputStars: Star[], options: SuiteOptions,
  scheduled: ScheduledEncounter[] = [],
): SuiteSim {
  const ix = graphIndex(env);
  const stars = inputStars.slice(0, 10).map((s) => ({ ...s, nodeId: valid(env, s.nodeId, env.defaultStart) }));
  if (!stars.length) stars.push(...defaultStars(env, 1));
  const mode: SuiteMode = isEmergencyFunction(fn) ? "emergency" : "normal";
  const emergency = mode === "emergency";
  const pois = amenityPois.get(env) ?? venuePois(env);
  const center = centralNode(env);
  const you = stars[0];
  const custody = normalizeCustody(stars, options);
  const recipient = stars.some((s) => s.id === options.recipient) ? options.recipient : (stars[1]?.id ?? 0);
  const child = stars.length > 1 ? (stars.some((s) => s.id === options.child && s.id !== 0) ? options.child : stars[Math.min(2, stars.length - 1)].id) : 0;
  const events: SuiteEvent[] = [];
  const responders: Responder[] = [];
  let target = center;
  let targetLabel = ix.nodes.get(target)!.label;
  let description = "";
  let incident = center;
  let blocked = new Set<string>();
  let initialBlocked = new Set<string>();
  let blockedEdges = new Set<string>();
  let changeTime: number | null = null;
  let handoffTime = 0;
  let dropUnlock = Infinity;
  let selectedPoi: Poi | null = null;
  let primary = 0;
  let medicalCorridor: string[] = [];
  const blue = new Map<number, Track>();
  const red = new Map<number, Track>();
  const noElev: Restrictions = { noElevators: true };
  const exits = env.musterNodeIds.filter((id) => ix.nodes.has(id));
  const ev = (time: number, title: string, detail: string, nodeId: string, track: SuiteEvent["track"] = "both") => {
    events.push({ time, title, detail, nodeId, track });
  };

  const setBlue = (s: Star, p: Path | null, delay = 3, label?: string) => {
    blue.set(s.id, simpleTrack(env, s.nodeId, p, delay, label));
  };
  const stationary = (s: Star, title = "Sharing location with Constellation"): Track => {
    const b = new TrackBuilder(env, s.nodeId);
    b.wait(1, title, "move");
    return { ...b.finish(), arrived: 0 };
  };

  // Choose a default incident on the user's normal evacuation path so avoidance is visible.
  const userExit = nearestPath(env, you.nodeId, exits, noElev);
  const defaultIncident = (() => {
    if (userExit) {
      const candidates = userExit.nodes.slice(1).filter((id) => !exits.includes(id) && id !== you.nodeId);
      if (candidates.length) return candidates[Math.min(candidates.length - 1, Math.floor(candidates.length / 2))];
    }
    const h = env.hazards.find((h) => h.id === env.defaultHazard) ?? env.hazards[0];
    return h?.blockedNodes.find((id) => ix.nodes.has(id)) ?? center;
  })();
  incident = valid(env, options.incident, defaultIncident);

  const addResponders = (destination: string, r: Restrictions = {}, count = 1, delay = 4) => {
    const candidates = Array.from(new Set([...exits, center, ...interiorNodes(env).filter((_, i) => i % 4 === 0).map((n) => n.id)]));
    const eligible = candidates.filter((id) => id !== destination && !r.blocked?.has(id));
    let ranked: { id: string; p: Path }[];
    if (env.id === "building") {
      // The building graph is undirected: one reverse search replaces a search from every candidate.
      const reverse = r.blocked?.has(destination) ? null : distances(env, destination, r);
      ranked = [];
      if (reverse) {
        for (const id of eligible) {
          const p = pathFrom(reverse, id);
          if (p) ranked.push({ id, p: { nodes: p.nodes.reverse(), cost: p.cost } });
        }
      }
      ranked.sort((a, b) => a.p.cost - b.p.cost);
    } else {
      ranked = eligible
        .map((id) => ({ id, p: findPath(env, id, destination, r) }))
        .filter((x): x is { id: string; p: Path } => !!x.p)
        .sort((a, b) => a.p.cost - b.p.cost);
    }
    const chosen = ranked.slice(0, count);
    chosen.forEach((c, i) => {
      const name = fn === "medical" ? "Medical Team " + (i + 1) : fn === "missing" ? "Venue Staff " + (i + 1) : "Response Team " + (i + 1);
      responders.push({ name, startNode: c.id, track: simpleTrack(env, c.id, c.p, delay, ix.nodes.get(destination)!.label, 5) });
    });
  };

  if (fn === "constellation") {
    description = "Live positions of your Constellation, shared over the offline local mesh.";
    target = center;
    targetLabel = ix.nodes.get(center)!.label;
    for (const s of stars) {
      const neighbors = (ix.adj.get(s.nodeId) ?? []).filter((a) => a.edge.kind === "corridor" || a.edge.kind === "breezeway");
      const b = new TrackBuilder(env, s.nodeId);
      b.wait(2 + s.id % 3, "Local-mesh heartbeat");
      if (neighbors.length) {
        const n = neighbors[s.id % neighbors.length].to;
        b.segment(s.nodeId, n, 0, 1, 2.5);
        b.wait(8, "Browsing nearby area", "move");
        b.segment(s.nodeId, n, 1, 0, 2.5);
      } else b.wait(20, "Sharing location with Constellation", "move");
      const tr = b.finish(ix.nodes.get(s.nodeId)!.label);
      blue.set(s.id, tr);
      red.set(s.id, tr);
    }
  } else if (fn === "meetup") {
    target = valid(env, options.meetup, center);
    targetLabel = ix.nodes.get(target)!.label;
    description = "Everyone in your Constellation meets at " + targetLabel + " in " + options.minutes + " minutes.";
    for (const s of stars) {
      const p = findPath(env, s.nodeId, target);
      setBlue(s, p, 3, targetLabel);
      red.set(s.id, simpleTrack(env, s.nodeId, p, 25, targetLabel, 3.2));
    }
  } else if (fn === "drop") {
    const rec = stars.find((s) => s.id === recipient)!;
    let fallback = center;
    if (rec.nodeId === fallback) {
      const other = (ix.adj.get(rec.nodeId) ?? []).find((a) => ix.nodes.get(a.to)?.zone !== "exterior");
      if (other) fallback = other.to;
    }
    target = valid(env, options.drop, fallback);
    targetLabel = ix.nodes.get(target)!.label;
    description = dropDescription(options, env, target) + " for " + rec.name + ".";
    primary = rec.id;
    for (const s of stars) {
      if (s.id === rec.id) {
        const p = findPath(env, s.nodeId, target);
        setBlue(s, p, 3, targetLabel);
        red.set(s.id, simpleTrack(env, s.nodeId, p, 30, targetLabel, 3.2));
      } else {
        blue.set(s.id, stationary(s));
        red.set(s.id, stationary(s));
      }
    }
  } else if (fn === "custody") {
    target = valid(env, options.handoff, center);
    targetLabel = ix.nodes.get(target)!.label;
    if (!custody.possible) {
      description = "Add family members to your Constellation so two guardians and one child can complete a custody handoff.";
      for (const s of stars) { blue.set(s.id, stationary(s)); red.set(s.id, stationary(s)); }
    } else {
      const A = stars.find((s) => s.id === custody.guardianA)!;
      const B = stars.find((s) => s.id === custody.guardianB)!;
      const C = stars.find((s) => s.id === custody.child)!;
      description = "Guardian " + A.name + " transfers " + C.name + " to Guardian " + B.name + " at " + targetLabel + ".";
      // Guardian A first collects the child if they are apart, then both walk to the handoff zone.
      const collect = findPath(env, A.nodeId, C.nodeId);
      const a = new TrackBuilder(env, A.nodeId);
      a.wait(3, "Guardian A confirms custody");
      a.walk(collect);
      const collected = a.t;
      a.walk(findPath(env, C.nodeId, target));
      const c = new TrackBuilder(env, C.nodeId);
      c.wait(collected, "With Guardian " + A.name, "move");
      c.walk(findPath(env, C.nodeId, target));
      const b = simpleTrack(env, B.nodeId, findPath(env, B.nodeId, target), 3, targetLabel);
      const at = a.finish(targetLabel), ct = c.finish(targetLabel);
      handoffTime = Math.ceil(Math.max(at.arrived, ct.arrived, b.arrived)) + 8;
      for (const s of stars) {
        let tr: Track;
        if (s.id === A.id) tr = at;
        else if (s.id === B.id) tr = b;
        else if (s.id === C.id) tr = ct;
        else tr = stationary(s);
        if ([A.id, B.id, C.id].includes(s.id)) {
          const bb = cloneBuilder(env, tr);
          bb.until(handoffTime, "Verify QR custody handoff", "move");
          if (s.id === B.id || s.id === C.id) {
            const next = (ix.adj.get(target) ?? []).find((e) => e.edge.kind === "corridor");
            if (next) bb.segment(target, next.to, 0, 1, SPEED);
          }
          tr = bb.finish();
        }
        blue.set(s.id, tr);
        red.set(s.id, tr);
      }
      primary = C.id;
    }
  } else if (isPoiFunction(fn)) {
    const list = pois.filter((p) => p.category === fn);
    const restrictions: Restrictions = fn === "access" ? { noStairs: true } : {};
    const d = distances(env, you.nodeId, restrictions);
    const requested = list.find((p) => p.id === options.poi && d.dist.has(p.nodeId));
    const ranked = list.filter((p) => d.dist.has(p.nodeId)).sort((a, b) => d.dist.get(a.nodeId)! - d.dist.get(b.nodeId)!);
    // If already standing at an amenity, still show that amenity as the nearest.
    selectedPoi = requested ?? ranked[0] ?? null;
    target = selectedPoi?.nodeId ?? you.nodeId;
    targetLabel = selectedPoi?.label ?? ix.nodes.get(target)!.label;
    description = "Nearest reachable " + (fn === "restroom" ? "restroom" : fn === "food" ? "food and café" : fn === "access" ? "step-free elevator or ramp" : "highlight") + " from your location, measured along mapped corridors.";
    if (requested) description = "Walking route to the selected nearby destination.";
    for (const s of stars) {
      if (s.id === 0) {
        const p = pathFrom(d, target);
        setBlue(s, p, 3, targetLabel);
        red.set(s.id, simpleTrack(env, s.nodeId, p, 28, targetLabel, 3.2));
      } else {
        blue.set(s.id, stationary(s));
        red.set(s.id, stationary(s));
      }
    }
  } else {
    const inc = ix.nodes.get(incident)!;
    let restrictions: Restrictions = { noElevators: true };
    let goalsFor = (_s: Star): string[] => exits;
    let labelFor: ((id: string) => string) | undefined;

    if (fn === "fire") {
      blocked.add(incident);
      description = "Fire and smoke at " + locationText(env, incident) + ". Avoid the affected corridors and elevators.";
    } else if (fn === "medical") {
      if (!options.incident) {
        const patient = stars[1] ?? stars[0];
        incident = patient.nodeId;
        if (options.medical === "fall") {
          const stair = interiorNodes(env).find((n) => n.level === ix.nodes.get(patient.nodeId)!.level && (ix.adj.get(n.id) ?? []).some((e) => e.edge.kind === "stairs"));
          if (stair) incident = stair.id;
        }
      }
      description = (options.medical === "cardiac" ? "Cardiac medical emergency" : "Fall on stairs") + " at " + locationText(env, incident) + ". The nearest responder is dispatched and the corridor is cleared.";
      restrictions = {};
    } else if (fn === "missing") {
      if (!options.incident) incident = stars.find((s) => s.id === child)!.nodeId;
      target = incident;
      targetLabel = "Last known location · " + ix.nodes.get(incident)!.label;
      description = "Perimeter doorline alert active. Sweeping the last-known local-mesh location at " + locationText(env, incident) + ".";
      restrictions = {};
      goalsFor = () => [incident];
    } else if (fn === "security") {
      blocked.add(incident);
      description = "Silent directional guidance away from " + locationText(env, incident) + ". Do not approach the threat zone.";
    } else if (fn === "shelter") {
      incident = valid(env, options.incident, center);
      description = "Severe weather: move to an interior reinforced shelter away from exterior glass and remain there.";
      restrictions = {};
      const shelters = shelterNodes(env);
      goalsFor = () => shelters;
      labelFor = (id) => shelterLabel(env, id);
    } else if (fn === "blocked") {
      description = "Primary egress closed. The entire Constellation is rerouted through alternate safe stairs and exits.";
    }

    // Close every edge entering the primary muster area, leaving other exits available.
    let closedExit = "";
    const tray = options.tray && EMERGENCY_ICONS[options.tray.primary]?.base === fn ? options.tray : undefined;
    if (tray && options.incident && ix.nodes.has(options.incident)) {
      const def = EMERGENCY_ICONS[tray.primary];
      incident = options.incident;
      if (tray.primary !== "fire") description = def.label + " at " + emergencyLocation(env, ix.nodes.get(incident)!) + ". " + def.guidance;
      if (fn === "missing") {
        target = incident;
        targetLabel = "Last known location · " + ix.nodes.get(incident)!.label;
      }
    }
    if (fn === "blocked" && tray && options.incident && ix.nodes.has(options.incident)) {
      closedExit = options.incident;
      incident = closedExit;
      blocked.add(closedExit);
    } else if (fn === "blocked") {
      const primaryExit = options.incident && exits.includes(options.incident)
        ? options.incident
        : userExit?.nodes[userExit.nodes.length - 1] ?? exits[0];
      closedExit = primaryExit;
      const closing = env.edges.filter((e) => e.from === primaryExit || e.to === primaryExit);
      for (const e of closing) blockedEdges.add(edgeKey(e.from, e.to));
      const inner = closing.map((e) => e.from === primaryExit ? e.to : e.from)[0];
      incident = primaryExit;
      if (inner && ix.nodes.get(primaryExit)!.zone === "exterior") {
        // Keep the marker at the actual doorway.
      }
      blocked.add(primaryExit);
    }

    if (tray) {
      for (const extra of tray.stacked) {
        const def = EMERGENCY_ICONS[extra.kind];
        if (!def?.hazard || !ix.nodes.has(extra.nodeId)) continue;
        if (fn !== "medical" && fn !== "missing") {
          const trial = new Set(blocked);
          trial.add(extra.nodeId);
          const goals = fn === "shelter" ? shelterNodes(env).filter((id) => !trial.has(id)) : exits.filter((id) => !trial.has(id));
          // Keep the stacked hazard visible even when blocking it would leave no route.
          if (stars.every((st) => st.nodeId === extra.nodeId || nearestPath(env, st.nodeId, goals, { ...restrictions, blocked: trial, blockedEdges }))) {
            blocked.add(extra.nodeId);
          }
        }
      }
    }

    restrictions = { ...restrictions, blocked, blockedEdges };

    if (fn === "security") {
      const threat = ix.nodes.get(incident)!;
      const safeExits = exits.filter((id) => !blocked.has(id));
      const ranked = [...safeExits].sort((a, b) => {
        const A = ix.nodes.get(a)!, B = ix.nodes.get(b)!;
        return Math.hypot(B.x - threat.x, B.z - threat.z) - Math.hypot(A.x - threat.x, A.z - threat.z);
      });
      const opposite = ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 2)));
      goalsFor = () => [...opposite, ...shelterNodes(env).filter((id) => {
        const n = ix.nodes.get(id)!;
        return !blocked.has(id) && (Math.abs(n.level - threat.level) >= 1 || Math.hypot(n.x - threat.x, n.z - threat.z) > 1.2);
      })];
      // Prefer opposite egress; use interior shelter only when no opposite egress is reachable.
      goalsFor = () => opposite;
    }

    const routePerson = (start: string, s: Star, r: Restrictions): Path | null => {
      let p = nearestPath(env, start, goalsFor(s), r);
      if (!p && fn === "security") p = nearestPath(env, start, shelterNodes(env).filter((id) => !r.blocked?.has(id)), r);
      if (!p && fn !== "medical" && fn !== "missing") {
        const fallback = interiorNodes(env).filter((n) => !r.blocked?.has(n.id)).map((n) => n.id);
        // Hold at a reachable adjacent location only if all designated destinations are unreachable.
        const d = distances(env, start, r);
        const reachable = fallback.filter((id) => d.dist.has(id) && id !== start);
        reachable.sort((a, b) => d.dist.get(b)! - d.dist.get(a)!);
        if (reachable.length) p = pathFrom(d, reachable[0]);
      }
      return p;
    };

    if (fn === "medical") {
      addResponders(incident, {}, 1, 3);
      medicalCorridor = responders[0]?.track ? trackToTimeline(env, responders[0].track, "b").nodes : [];
      const corridor = new Set(medicalCorridor);
      for (const s of stars) {
        if (s.nodeId === incident) {
          const b = new TrackBuilder(env, s.nodeId);
          b.wait(3, "Stay with patient and keep corridor clear", "alert");
          blue.set(s.id, { ...b.finish("With patient · " + ix.nodes.get(incident)!.label), arrived: 0 });
        } else {
          // Move bystanders to a nearby waiting area off the responder corridor.
          const d = distances(env, s.nodeId, { blocked: new Set([incident]) });
          const candidates = interiorNodes(env).filter((n) => n.id !== incident && !corridor.has(n.id) && d.dist.has(n.id));
          candidates.sort((a, b) => d.dist.get(a.id)! - d.dist.get(b.id)!);
          let p = candidates.length ? pathFrom(d, candidates[0].id) : null;
          if (!p) p = { nodes: [s.nodeId], cost: 0 };
          setBlue(s, p, 3, "Clear waiting area · " + ix.nodes.get(p.nodes[p.nodes.length - 1])!.label);
        }
      }
      target = incident;
      targetLabel = ix.nodes.get(incident)!.label;
    } else {
      for (const s of stars) {
        if (fn === "missing" && s.id === child && stars.length > 1) {
          // The child is represented by the last-known marker until staff arrive.
          const b = new TrackBuilder(env, incident);
          b.wait(1, "Last-known local-mesh location", "alert");
          blue.set(s.id, { ...b.finish(targetLabel), arrived: 0 });
          continue;
        }
        let p = routePerson(s.nodeId, s, restrictions);
        if (fn === "fire" || fn === "blocked") {
          // Begin on the pre-change route, then reroute when conditions change.
          const before = nearestPath(env, s.nodeId, exits, tray ? restrictions : fn === "fire" ? { noElevators: true, blocked: new Set([incident]) } : noElev);
          if (before) p = before;
        }
        const dest = p?.nodes[p.nodes.length - 1] ?? s.nodeId;
        setBlue(s, p, 3, labelFor ? labelFor(dest) : fn === "missing" ? targetLabel : undefined);
      }
    }

    if (fn === "fire") {
      initialBlocked = new Set(blocked);
      const lead = blue.get(0)!;
      // Spread smoke onto a corridor ahead of the user, if an alternate route exists.
      let spread = "";
      const moving = lead.legs.filter((l) => l.a !== l.b);
      for (let i = 1; i < moving.length; i++) {
        const node = moving[i].b;
        if (exits.includes(node) || blocked.has(node) || node === you.nodeId) continue;
        const test = new Set(blocked); test.add(node);
        const at = Math.max(3.5, moving[0].start + Math.min(4, (moving[0].end - moving[0].start) * 0.35));
        if (moving[i].start <= at + 1) continue;
        const trial = rerouteAt(env, lead, at, exits, { ...restrictions, blocked: test });
        if (!trial.held) { spread = node; changeTime = at; break; }
      }
      if (spread && changeTime !== null) {
        blocked.add(spread);
        restrictions = { ...restrictions, blocked };
        for (const s of stars) {
          const tr = blue.get(s.id)!;
          blue.set(s.id, rerouteAt(env, tr, changeTime, exits, restrictions));
        }
        ev(changeTime, "Smoke spreading · reroute", "Smoke reached " + locationText(env, spread) + ". Routes updated around the new blockage.", spread, "blue");
      } else {
        // If no secondary spread leaves an alternate route, show the initial approach
        // and the moment Pierce redirects each Star away from the fire.
        const original = nearestPath(env, you.nodeId, exits, noElev);
        if (original && original.nodes.length > 1) {
          const firstEdge = edgeBetween(env, original.nodes[0], original.nodes[1])!;
          const at = 3 + Math.min(3, firstEdge.distFt / SPEED * 0.25);
          const trialInitial = simpleTrack(env, you.nodeId, original, 3);
          const trial = rerouteAt(env, trialInitial, at, exits, restrictions);
          if (!trial.held) {
            changeTime = at;
            for (const st of stars) {
              const initial = nearestPath(env, st.nodeId, exits, noElev);
              if (!initial) continue;
              const tr = simpleTrack(env, st.nodeId, initial, 3);
              const next = rerouteAt(env, tr, at, exits, restrictions);
              if (!next.held) blue.set(st.id, next);
            }
            ev(at, "Fire detected · reroute", "Pierce redirects the Constellation around " + locationText(env, incident) + ".", incident, "blue");
          }
        }
      }
    }

    if (fn === "blocked") {
      const lead = blue.get(0)!;
      const first = lead.legs.find((l) => l.a !== l.b);
      changeTime = first ? first.start + Math.min(4, (first.end - first.start) * 0.35) : 4;
      const alternate = exits.filter((id) => id !== closedExit);
      for (const s of stars) {
        const tr = blue.get(s.id)!;
        let personRestrictions = restrictions;
        // A Star already at the closed muster area may leave it for an alternate muster area.
        if (s.nodeId === closedExit) {
          const edges = new Set(blockedEdges);
          for (const e of env.edges) {
            if (e.from === closedExit || e.to === closedExit) edges.delete(edgeKey(e.from, e.to));
          }
          personRestrictions = { ...restrictions, blockedEdges: edges };
        }
        let next = rerouteAt(env, tr, changeTime, alternate, personRestrictions);
        if (next.held) {
          // If an alternate exit cannot be reached, direct the person to an interior safe area.
          next = rerouteAt(env, tr, changeTime, shelterNodes(env).filter((id) => !blocked.has(id)), restrictions, (id) => shelterLabel(env, id));
        }
        blue.set(s.id, next);
      }
      ev(changeTime, "Primary exit closed", locationText(env, closedExit) + " is closed. All Stars use alternate safe routes.", closedExit, "both");
    }

    if (fn === "missing") {
      addResponders(incident, {}, 2, 3);
      // Reunification occurs when the child and parents/staff have reached the last-known location.
      const foundAt = Math.ceil(Math.max(
        ...responders.map((r) => r.track.arrived),
        ...stars.filter((s) => s.id !== child).map((s) => blue.get(s.id)!.arrived),
      ));
      for (const s of stars) {
        if (s.id === child && stars.length > 1) {
          const b = new TrackBuilder(env, incident);
          b.wait(Math.max(1, foundAt), "Sweeping last-known location", "alert");
          blue.set(s.id, b.finish(targetLabel));
        }
      }
      ev(foundAt, "Child reunited", "Parents and staff converged at the last-known location.", incident, "blue");
    } else if (fn !== "medical") {
      if (fn === "security") {
        // Responders stage at a safe perimeter rather than sending visitors toward the threat.
        const safe = exits.find((id) => !blocked.has(id));
        if (safe) {
          const start = exits.find((id) => id !== safe && !blocked.has(id)) ?? safe;
          const p = findPath(env, start, safe, restrictions);
          if (p) responders.push({ name: "Security Team", startNode: start, track: simpleTrack(env, start, p, 4, ix.nodes.get(safe)!.label, 5) });
        }
      } else {
        const dest = fn === "shelter" ? blue.get(0)!.target : blue.get(0)!.target;
        addResponders(dest, restrictions, 1, 4);
      }
    }

    for (const s of stars) {
      const bt = blue.get(s.id)!;
      let baseline: Path | null;
      if (fn === "medical" || fn === "missing" || fn === "shelter") {
        baseline = findPath(env, s.nodeId, bt.target);
      } else {
        baseline = nearestPath(env, s.nodeId, exits);
      }
      const b = new TrackBuilder(env, s.nodeId);
      b.wait(fn === "security" ? 30 : 22, fn === "security" ? "No silent guidance · delayed awareness" : "Waiting for general instructions", "alert");
      if (baseline) {
        let delayed = false;
        for (let i = 1; i < baseline.nodes.length; i++) {
          const a = baseline.nodes[i - 1], n = baseline.nodes[i];
          const bad = blocked.has(n) || blockedEdges.has(edgeKey(a, n)) || (fn === "medical" && medicalCorridor.includes(n));
          if (bad && !delayed) {
            b.wait(fn === "medical" ? 35 : 65, fn === "medical" ? "Congestion delays responder access" : "Encountered hazard or closed route", "blockage");
            delayed = true;
            if (fn !== "medical") {
              const alt = nearestPath(env, b.node, goalsFor(s), restrictions) ?? routePerson(b.node, s, restrictions);
              if (alt) { b.walk(alt, 3.2); break; }
            }
          }
          b.segment(a, n, 0, 1, 3.2);
        }
        if (!delayed) b.wait(fn === "shelter" ? 30 : 20, "Checking signs and asking for directions", "wander");
      } else b.held = true;
      red.set(s.id, b.finish(ix.nodes.get(b.node)!.label));
    }

    if (fn !== "medical" && fn !== "missing") {
      target = blue.get(0)!.target;
      targetLabel = blue.get(0)!.targetLabel;
    }
    ev(0, tray ? EMERGENCY_ICONS[tray.primary].label : functionLabel(fn), description, incident, "both");
    if (tray) {
      for (const extra of tray.stacked) {
        const n = ix.nodes.get(extra.nodeId);
        if (!n) continue;
        const def = EMERGENCY_ICONS[extra.kind];
        ev(0, "Stacked · " + def.label, def.label + " at " + emergencyLocation(env, n) + ". " + def.guidance, n.id, "both");
      }
    }
    void inc;
  }

  // Stacked mid-route encounters delay both tracks, with a shorter assisted delay on Blue.
  const encounters: ResolvedEncounter[] = [];
  const activeScheduled = emergency ? [...scheduled].sort((a, b) => a.timeSec - b.timeSec) : [];
  if (activeScheduled.length) {
    const delays = (kind: "red" | "blue") => activeScheduled.map((e, i) => {
      const opt = MID_ROUTE_ENCOUNTERS.find((m) => m.id === e.type)!;
      const base = encounterDelays(e.type);
      return { time: e.timeSec, duration: kind === "red" ? base.red : base.blue, title: kind === "red" ? opt.shortLabel + " · delayed" : "Assisted · " + opt.shortLabel, kind: (kind === "red" ? "blockage" : "move") as TimelineEventKind, id: String(i) };
    });
    const originalBlue = blue.get(primary)!;
    const originalRed = red.get(primary)!;
    const bd = insertDelays(originalBlue, delays("blue"));
    const rd = insertDelays(originalRed, delays("red"));
    blue.set(primary, bd.track);
    red.set(primary, rd.track);
    activeScheduled.forEach((e, i) => {
      const opt = MID_ROUTE_ENCOUNTERS.find((m) => m.id === e.type)!;
      const bp = sampleTrack(env, bd.track, bd.actual[i]);
      const rp = sampleTrack(env, rd.track, rd.actual[i]);
      const dl = encounterDelays(e.type);
      encounters.push({
        id: e.id, type: e.type, dropdownLabel: opt.label, shortLabel: opt.shortLabel, pinLabel: opt.pinLabel,
        encounterTimeSec: bd.actual[i], redEventTimeSec: rd.actual[i],
        encounterFrac: 0, redFrac: 0,
        position3D: [bp.x, bp.level, bp.z], redPosition3D: [rp.x, rp.level, rp.z],
        floor: bp.floor, redFloor: rp.floor, venueSpot: bp.location,
        redDelaySec: dl.red, blueDelaySec: dl.blue,
        redImpactTitle: opt.shortLabel, redImpactDetail: "Delayed without coordinated assistance.",
        blueActionTitle: "Assisted · " + opt.shortLabel, blueActionDetail: "Local-mesh assistance keeps the group moving.",
        phoneReport: opt.label + " at " + bp.location, phoneGuidance: "Wait for the responding team and follow its instructions.",
        responderIncidentType: opt.shortLabel, responderTeam: "Venue Response Team",
        etaText: "Local response", interceptRoute: bp.location,
      });
      ev(bd.actual[i], opt.shortLabel, "Mid-route encounter at " + bp.location + ". Pierce-assisted delay " + dl.blue + "s; without Pierce " + dl.red + "s.", bp.nodeId, "both");
    });
  }

  const proximityFt = 25;
  if (fn === "drop") {
    const tr = blue.get(recipient)!;
    const dest = ix.nodes.get(target)!;
    // Determine the first time the recipient enters the proximity radius.
    for (let t = 0; t <= tr.arrived + 0.001; t += 0.25) {
      const p = sampleTrack(env, tr, t);
      if (dropDistance(env, p, dest.id) <= proximityFt) { dropUnlock = t; break; }
    }
    if (!Number.isFinite(dropUnlock)) dropUnlock = tr.arrived;
    const rec = stars.find((s) => s.id === recipient)!;
    ev(0, "Spatial drop saved", description, target, "blue");
    ev(dropUnlock, "Proximity unlock", rec.name + " entered the pickup area.", target, "blue");
    ev(tr.arrived, "Pickup confirmed", rec.name + " collected the item at " + targetLabel + ".", target, "blue");
  }

  if (fn === "meetup") {
    ev(0, "Meet-up scheduled", description, target, "blue");
    for (const s of stars) ev(blue.get(s.id)!.arrived, s.name + " arrived", s.name + " reached " + targetLabel + ".", target, "blue");
    ev(options.minutes * 60, "Scheduled meet-up time", "Meet-up at " + targetLabel + ".", target, "both");
  }
  if (fn === "custody" && custody.possible) {
    const A = stars.find((s) => s.id === custody.guardianA)!;
    const B = stars.find((s) => s.id === custody.guardianB)!;
    const C = stars.find((s) => s.id === custody.child)!;
    ev(0, "Custody with " + A.name, C.name + " is in the care of " + A.name + ".", C.nodeId, "blue");
    ev(handoffTime, "QR custody transferred", A.name + " → " + B.name + " · " + C.name + " · " + targetLabel, target, "blue");
  }
  if (fn === "constellation") ev(0, "Constellation connected", stars.length + " Stars sharing live local-mesh heartbeats.", you.nodeId, "blue");
  if (isPoiFunction(fn)) {
    ev(0, "Nearby destination found", targetLabel, target, "blue");
    ev(blue.get(0)!.arrived, "Destination reached", targetLabel, target, "blue");
  }
  for (const r of responders) ev(r.track.arrived, r.name + " arrived", r.name + " reached " + r.track.targetLabel + ".", r.track.target, "blue");
  if (emergency && fn !== "missing") {
    const last = Math.max(...stars.map((s) => blue.get(s.id)!.arrived));
    ev(last, fn === "medical" ? "Group cleared the medical corridor" : "Constellation accounted for", stars.length + " of " + stars.length + " Stars reached their assigned destinations.", target, "blue");
  }

  const activeTray = emergency && options.tray && EMERGENCY_ICONS[options.tray.primary]?.base === fn ? options.tray : undefined;
  if (activeTray) {
    const primaryDef = EMERGENCY_ICONS[activeTray.primary];
    for (const e of events) {
      if (activeTray.primary !== "fire" && fn === "fire") {
        e.title = e.title.replace("Fire detected", primaryDef.label + " detected");
        e.detail = e.detail.replace("away from the fire", "away from the incident");
      }
      if (fn === "blocked" && activeTray.primary !== "blocked" && e.title === "Primary exit closed") {
        e.title = primaryDef.label + " · reroute";
      }
    }
    const stacked = activeTray.stacked.filter((x) => ix.nodes.has(x.nodeId));
    if (stacked.length) {
      const leadBlue = blue.get(primary)!;
      const leadRed = red.get(primary)!;
      // Apply a short coordination delay to the unassisted route; assisted routes remain direct.
      const rd = insertDelays(leadRed, stacked.map((x, i) => ({
        time: Math.max(1, Math.min(8 + i * 4, leadRed.arrived * 0.5)),
        duration: 12,
        title: EMERGENCY_ICONS[x.kind].label + " · delayed",
        kind: "blockage" as TimelineEventKind,
        id: "tray-" + i,
      })));
      red.set(primary, rd.track);
      stacked.forEach((x, i) => {
        const n = ix.nodes.get(x.nodeId)!;
        const def = EMERGENCY_ICONS[x.kind];
        const loc = emergencyLocation(env, n);
        encounters.push({
          id: "tray-stacked-" + i + "-" + x.kind, type: def.encounter,
          dropdownLabel: def.label, shortLabel: def.label, pinLabel: def.short,
          encounterTimeSec: 0, redEventTimeSec: rd.actual[i] ?? 0,
          encounterFrac: 0, redFrac: 0,
          position3D: [n.x, n.level, n.z], redPosition3D: [n.x, n.level, n.z],
          floor: n.floorTag, redFloor: n.floorTag, venueSpot: loc,
          redDelaySec: 12, blueDelaySec: 0,
          redImpactTitle: def.label, redImpactDetail: "Additional incident without coordinated assistance.",
          blueActionTitle: def.label, blueActionDetail: def.guidance,
          phoneReport: def.label + " at " + loc, phoneGuidance: def.guidance,
          responderIncidentType: def.label, responderTeam: "Venue Response Team",
          etaText: "Local response", interceptRoute: loc,
        });
      });
      void leadBlue;
      description += " Additional emergencies: " + stacked.map((x) => EMERGENCY_ICONS[x.kind].label + " at " + emergencyLocation(env, ix.nodes.get(x.nodeId)!)).join("; ") + ".";
    }
  }

  const actors: SuiteActor[] = stars.map((s, i) => ({ id: s.id, name: s.name, blue: blue.get(s.id)!, red: red.get(s.id)!, color: COLORS[i % COLORS.length] }));
  const lead = actors.find((a) => a.id === primary) ?? actors[0];
  const blueEnd = Math.max(1, lead.blue.arrived);
  const redEnd = Math.max(1, lead.red.arrived);
  const groupEnd = Math.max(blueEnd, redEnd, ...actors.map((a) => Math.max(a.blue.arrived, a.red.arrived)), ...responders.map((r) => r.track.arrived), handoffTime);
  const duration = Math.ceil(groupEnd + 8);

  const base = solveScenario(env, "guidance", you.nodeId, env.defaultGuidanceDest, "none", env.defaultHazard);
  const blueEvents = makeEvents(env, lead.blue, "b", emergency);
  const redEvents = makeEvents(env, lead.red, "r", emergency);
  const saved = Math.max(0, Math.round(redEnd - blueEnd));
  const incNode = ix.nodes.get(!emergency && (fn === "meetup" || fn === "custody") ? target : incident)!;
  const trayTitle = activeTray ? EMERGENCY_ICONS[activeTray.primary].label : functionLabel(fn);
  const hazard: HazardPlacement = {
    id: "suite-" + fn, label: emergency ? trayTitle + " · " + incNode.label : functionLabel(fn),
    level: incNode.level, floorTag: incNode.floorTag, x: incNode.x, z: incNode.z,
    size: [0.8, 0.4, 0.8], blockedNodes: Array.from(blocked), wideStandOffNodes: Array.from(blocked), bottleneckPenaltyMin: 0,
  };
  // Use the existing full-facility model for the active emergency and any stacked incidents.
  let facility = {};
  if (emergency) {
    const mapEmergency = (f: SuiteFunction): EmergencyType =>
      f === "fire" ? "fire" :
      f === "medical" ? "medical" :
      f === "security" || f === "missing" ? "threat" :
      f === "blocked" || f === "shelter" ? "structural" : "none";
    const incidents = [
      { fn: fn as SuiteFunction, node: incNode },
      ...(activeTray?.stacked ?? [])
        .filter((x) => ix.nodes.has(x.nodeId) && EMERGENCY_ICONS[x.kind])
        .map((x) => ({ fn: EMERGENCY_ICONS[x.kind].base as SuiteFunction, node: ix.nodes.get(x.nodeId)! })),
    ];
    facility = facilityClearance(env, incidents.map((item) => ({
      emergencyType: mapEmergency(item.fn),
      penaltyMin: buildCustomHazard(env, {
        x: item.node.x, z: item.node.z, level: item.node.level,
        floorTag: item.node.floorTag, zoneLabel: item.node.label,
      }).bottleneckPenaltyMin,
    })));
  }

  const route: SolvedRoute = {
    ...base,
    fn: fn === "meetup" ? "meetup" : fn === "custody" ? "pass" : "guidance",
    baselineNodeIds: trackToTimeline(env, lead.red, "r").nodes,
    safeNodeIds: trackToTimeline(env, lead.blue, "b").nodes,
    steps: makeSteps(env, lead.blue),
    totalDistFt: Math.round(lead.blue.legs.reduce((s, l) => s + legDistance(env, l), 0)),
    estWalkSec: Math.round(blueEnd),
    rerouted: emergency && (blocked.size > 0 || blockedEdges.size > 0),
    avoidedElevator: fn === "fire" || fn === "blocked" || fn === "security",
    targetNodeId: lead.blue.target,
    targetLabel: lead.blue.targetLabel,
    meetupRedirected: false,
    partnerName: undefined, partnerNodeId: undefined,
    metrics: {
      ...base.metrics,
      ...facility,
      individualWithoutSec: Math.round(redEnd), individualWithSec: Math.round(blueEnd),
      individualSavedSec: saved, individualSavedPct: Math.round(saved / redEnd * 100),
      impactNote: description,
    },
    timeline: {
      ...base.timeline, redEvents, blueEvents,
      withoutPierceSec: Math.max(redEnd, duration),
      withPierceSec: blueEnd,
      savedSec: saved, savedPct: Math.round(saved / redEnd * 100),
      hazardLabel: hazard.label,
      summaryNote: description + " Illustrative simulation.",
    },
  };
  // Keep the displayed baseline completion time accurate; the shared clock uses duration.
  route.timeline.withoutPierceSec = redEnd;
  route.timeline.durationSec = duration;
  route.timeline.suiteMode = mode;
  route.suite = { blue: lead.blue, red: lead.red, duration, emergency };

  events.sort((a, b) => a.time - b.time);
  return {
    env, fn, mode, title: trayTitle + (activeTray?.stacked.length ? " + " + activeTray.stacked.length + " more" : ""), tray: activeTray, description, options, stars, actors, responders,
    target, targetLabel, incident, hazard,
    blocked: Array.from(blocked), blockedEdges: Array.from(blockedEdges), changeTime,
    initialBlocked: Array.from(initialBlocked),
    handoffTime, guardianA: custody.guardianA, guardianB: custody.guardianB,
    child: fn === "custody" ? custody.child : child,
    recipient, dropUnlock, proximityFt, pois, selectedPoi, events, duration, route, encounters,
    primary, medicalCorridor,
  };
}

export function buildSuite(...args: Parameters<typeof buildSuiteInternal>): SuiteSim {
  restrictionCache = new WeakMap();
  cacheEnabled = true;
  try {
    return buildSuiteInternal(...args);
  } finally {
    cacheEnabled = false;
    restrictionCache = new WeakMap();
  }
}

function encounterDelays(type: ActiveEncounterType) {
  switch (type) {
    case "twisted-ankle": return { red: 70, blue: 18 };
    case "wheelchair-assist": return { red: 60, blue: 15 };
    case "secondary-smoke": return { red: 90, blue: 20 };
    case "separated-child": return { red: 100, blue: 22 };
    case "jammed-exit": return { red: 80, blue: 16 };
    case "medical-collapse": return { red: 110, blue: 25 };
  }
}

export function dropDistance(env: EnvironmentConfig, p: Position, target: string) {
  if (p.a === target || p.b === target) {
    if (p.a === p.b) return 0;
    const e = edgeBetween(env, p.a, p.b);
    if (e) return Math.round(e.distFt * (p.a === target ? p.u : 1 - p.u));
  }
  const n = graphIndex(env).nodes.get(target)!;
  const q: Position = { ...p, x: n.x, z: n.z, level: n.level };
  return positionDistance(env, p, q);
}

export function suiteDeviceSnapshot(env: EnvironmentConfig, tr: Track, t: number, emergency: boolean, track: "blue" | "red") {
  const p = sampleTrack(env, tr, t);
  const events = makeEvents(env, tr, track === "blue" ? "b" : "r", emergency);
  const activeEvent = events.find((e) => t >= e.startSec && t < e.endSec) ?? events[events.length - 1];
  let stepIndex = 0;
  for (let i = 0; i < Math.max(0, p.index); i++) {
    const l = tr.legs[i];
    if (l && l.a !== l.b && Math.abs(l.ub - l.ua) > 1e-7) stepIndex++;
  }
  const steps = makeSteps(env, tr);
  stepIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const arrived = p.arrived;
  const status = tr.held && t >= tr.arrived ? "Hold position · await staff" :
    arrived ? "Arrived at destination" :
    p.leg.kind === "blockage" ? "Delayed" : p.leg.kind === "stairs" ? "Changing floors" : "Following route";
  return {
    stepIndex,
    stepFraction: p.leg.end > p.leg.start ? clamp((t - p.leg.start) / (p.leg.end - p.leg.start)) : 1,
    location: p.location, floor: p.floor, status,
    instruction: arrived ? "You have arrived at " + tr.targetLabel + "." : p.leg.title,
    remainingFt: p.remainingFt, remainingSec: p.remainingSec,
    eventRemainingSec: Math.max(0, Math.ceil(activeEvent.endSec - t)),
    stepRemainingFt: 0,
    tracedPolylineFrac: activeEvent.pathStartFrac + (activeEvent.pathEndFrac - activeEvent.pathStartFrac) *
      (activeEvent.durationSec ? clamp((t - activeEvent.startSec) / activeEvent.durationSec) : 1),
    activeEvent, safe: arrived,
  };
}

export function suiteReceipt(sim: SuiteSim) {
  return "LM-" + sim.env.id.toUpperCase().slice(0, 3) + "-" + String(Math.round(sim.handoffTime)).padStart(4, "0") + "-" + sim.guardianA + sim.guardianB + sim.child;
}
export function suiteTime(t: number) { return "T+" + formatMinSec(t); }

// Kept for callers that need the geometric fraction of a graph-node path.
export function suiteNodeFractions(env: EnvironmentConfig, ids: string[]) {
  const ix = graphIndex(env);
  return computeNodeCumulativeFractions(ids.map((id) => ix.nodes.get(id)!).filter(Boolean), env.id);
}
