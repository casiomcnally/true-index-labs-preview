export type Category = "attraction" | "restroom" | "food" | "aid" | "exit" | "services" | "corridor" | "stairs" | "elevator" | "pin";
export type Point = { x: number; y: number; floor: number };
export type GNode = Point & { id: string; name: string; category: Category; room?: { x: number; y: number; w: number; h: number; side: "top" | "bottom" } };
export type Edge = { a: string; b: string; cost: number; kind: "walk" | "stairs" | "elevator" };
export type Floor = { short: string; name: string };
export type Pin = { id: string; name: string; floor: number; x: number; y: number; anchors: { id: string; cost: number }[] };
export type Venue = {
  id: string; short: string; name: string; category: string; floors: Floor[];
  outline: [number, number][]; nodes: Record<string, GNode>; edges: Edge[];
  start: string; defaultTarget: string; defaultFire: string; meetings: string[];
};
export type Route = { nodes: string[]; distance: number; seconds: number };
export type Graph = { nodes: Record<string, GNode>; edges: Edge[]; adj: Record<string, { to: string; edge: Edge }[]> };

type RoomDef = [string, Category];
const A = "attraction" as const;

const SHIP: [number, number][] = [[12, 100], [27, 30], [62, 10], [338, 10], [376, 34], [394, 160], [376, 286], [338, 310], [62, 310], [27, 290], [12, 220]];
const MUSEUM: [number, number][] = [[22, 38], [48, 12], [352, 12], [378, 38], [378, 282], [352, 308], [48, 308], [22, 282]];
const FUN: [number, number][] = [[18, 18], [382, 18], [382, 302], [18, 302]];
const HARBOR: [number, number][] = [[18, 12], [356, 12], [356, 62], [390, 62], [390, 258], [356, 258], [356, 308], [18, 308]];

const SCALE = 0.6;
export const COLS = [93, 199, 305];


function dist(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y) * SCALE + Math.abs(a.floor - b.floor) * 30;
}

function buildVenue(def: {
  id: string; short: string; name: string; category: string; outline: [number, number][];
  floors: { short: string; name: string; rooms: RoomDef[] }[];
  meetings: string[]; defaultTarget: string;
}): Venue {
  const nodes: Record<string, GNode> = {};
  const edges: Edge[] = [];
  const add = (id: string, name: string, category: Category, x: number, y: number, floor: number, room?: GNode["room"]) => {
    nodes[id] = { id, name, category, x, y, floor, room };
  };
  const link = (a: string, b: string, kind: Edge["kind"] = "walk") => {
    edges.push({ a, b, cost: dist(nodes[a], nodes[b]), kind });
  };
  const aft = def.id === "ocean-voyager";
  def.floors.forEach((f, fl) => {
    const p = (s: string) => `${fl}:${s}`;
    const xs = [38, 93, 146, 199, 252, 305, 358];
    xs.forEach((x, i) => {
      const stair = i === 0 || i === 6;
      add(p(`c${i}`), stair ? (aft ? (i === 0 ? "Aft stairs" : "Forward stairs") : (i === 0 ? "West stairs" : "East stairs")) : (i === 3 ? "Central corridor" : i < 3 ? (aft ? "Aft corridor" : "West corridor") : (aft ? "Forward corridor" : "East corridor")), stair ? "stairs" : "corridor", x, 160, fl);
      if (i > 0) link(p(`c${i - 1}`), p(`c${i}`));
    });
    for (const side of ["t", "b"] as const) {
      const y = side === "t" ? 29 : 291;
      xs.forEach((x, i) => {
        add(p(`${side}${i}`), side === "t" ? (aft ? "Port promenade" : "North passage") : (aft ? "Starboard promenade" : "South passage"), "corridor", x, y, fl);
        if (i > 0) link(p(`${side}${i - 1}`), p(`${side}${i}`));
      });
      for (const i of [0, 2, 4, 6]) {
        if (side === "t" && i === 4) continue;
        link(p(`${side}${i}`), p(`c${i}`));
      }
    }
    add(p("lift"), "Elevator", "elevator", 252, 94, fl);
    link(p("lift"), p("c4"));
    link(p("lift"), p("t4"));

    f.rooms.forEach(([name, category], i) => {
      const col = i % 3;
      const top = i < 3;
      const x = COLS[col];
      const y = top ? 91 : 229;
      const id = p(`r${i}`);
      add(id, name, category, x, y, fl, { x: x - 45, y: top ? 43 : 181, w: 90, h: 96, side: top ? "top" : "bottom" });
      link(id, p(`c${col * 2 + 1}`));
      link(id, p(`${top ? "t" : "b"}${col * 2 + 1}`));
    });
    if (fl > 0) {
      link(`${fl - 1}:c0`, p("c0"), "stairs");
      link(`${fl - 1}:c6`, p("c6"), "stairs");
      link(`${fl - 1}:lift`, p("lift"), "elevator");
    }
  });
  return {
    id: def.id, short: def.short, name: def.name, category: def.category,
    floors: def.floors.map(({ short, name }) => ({ short, name })),
    outline: def.outline, nodes, edges, start: "0:r3",
    defaultTarget: def.defaultTarget, defaultFire: "0:b3", meetings: def.meetings,
  };
}

export const VENUES: Venue[] = [
  buildVenue({
    id: "ocean-voyager", short: "Vessel", name: "Ocean Voyager", category: "Commercial Cruise Vessel", outline: SHIP,
    defaultTarget: "0:r2", meetings: ["1:r1", "1:r3", "2:r1"],
    floors: [
      { short: "Deck 4", name: "Promenade", rooms: [["Promenade Lounge", A], ["Restroom", "restroom"], ["First Aid", "aid"], ["Guest Services", "services"], ["Promenade Cafe", "food"], ["Aft Assembly", "exit"]] },
      { short: "Deck 6", name: "Midship Atrium", rooms: [["World Stage", A], ["Midship Atrium", A], ["Ocean Gallery", A], ["Atrium Coffee", "food"], ["Restroom", "restroom"], ["Midship Assembly", "exit"]] },
      { short: "Deck 8", name: "Pool & Muster", rooms: [["Main Pool", A], ["Pool Bar", "food"], ["Restroom", "restroom"], ["Aft Muster", "exit"], ["First Aid", "aid"], ["Forward Muster", "exit"]] },
    ],
  }),
  buildVenue({
    id: "horizon-science-museum", short: "Museum", name: "Horizon Science Museum", category: "Multi-level Science Museum", outline: MUSEUM,
    defaultTarget: "0:r2", meetings: ["0:r1", "0:r4", "1:r3"],
    floors: [
      { short: "Floor 1", name: "Central Rotunda", rooms: [["Dino Hall", A], ["Central Rotunda", A], ["First Aid", "aid"], ["Guest Services", "services"], ["Museum Cafe", "food"], ["Main Exit", "exit"]] },
      { short: "Floor 2", name: "Ocean Discovery", rooms: [["Ocean Hall", A], ["Maker Lab", A], ["Restroom", "restroom"], ["Skybridge", A], ["Garden Cafe", "food"], ["East Exit", "exit"]] },
      { short: "Floor 3", name: "Space Gallery", rooms: [["Space Hall", A], ["Planetarium", A], ["Restroom", "restroom"], ["Family Restroom", "restroom"], ["Terrace Cafe", "food"], ["North Exit", "exit"]] },
    ],
  }),
  buildVenue({
    id: "starlight-fun-center", short: "Fun Center", name: "Starlight Family Fun Center", category: "Multi-zone Family Entertainment", outline: FUN,
    defaultTarget: "0:r2", meetings: ["0:r1", "0:r4", "1:r3"],
    floors: [
      { short: "Floor 1", name: "Main Concourse", rooms: [["Arcade", A], ["Kid Zone", A], ["First Aid", "aid"], ["Guest Services", "services"], ["Food Court", "food"], ["Main Exit", "exit"]] },
      { short: "Floor 2", name: "Play Level", rooms: [["Laser Arena", A], ["Bowling", A], ["Family Restrooms", "restroom"], ["Party Rooms", A], ["Snack Bar", "food"], ["East Exit", "exit"]] },
      { short: "Floor 3", name: "Sky Play", rooms: [["Climbing Zone", A], ["Mini Golf", A], ["Restroom", "restroom"], ["Family Lounge", A], ["Juice Bar", "food"], ["West Exit", "exit"]] },
    ],
  }),
  buildVenue({
    id: "harborview-district", short: "City", name: "Harborview District", category: "Mixed-use Waterfront District", outline: HARBOR,
    defaultTarget: "0:r2", meetings: ["1:r1", "0:r1", "1:r0"],
    floors: [
      { short: "Level 1", name: "Waterfront", rooms: [["Transit Hub", A], ["Main Plaza", A], ["First Aid", "aid"], ["Guest Services", "services"], ["Waterfront Cafe", "food"], ["Main Exit", "exit"]] },
      { short: "Level 2", name: "Pier Concourse", rooms: [["Pier Pavilion", A], ["Main Pier", A], ["Restroom", "restroom"], ["Market Hall", A], ["Harbor Kitchen", "food"], ["Pier Exit", "exit"]] },
      { short: "Level 3", name: "Upper Terrace", rooms: [["Garden Terrace", A], ["Observation Deck", A], ["Restroom", "restroom"], ["Family Restroom", "restroom"], ["Terrace Cafe", "food"], ["North Exit", "exit"]] },
    ],
  }),
];

export function insidePolygon(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    const crosses = (yi > y) !== (yj > y);
    if (crosses && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function makePin(v: Venue, id: string, name: string, floor: number, x: number, y: number): Pin {
  const rooms = Object.values(v.nodes).filter(n => n.floor === floor && n.room);
  const room = rooms.find(n => {
    const r = n.room!;
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  });
  const point = { x, y, floor };
  if (room) return { id, name, floor, x, y, anchors: [{ id: room.id, cost: dist(point, room) }] };

  let best: { edge: Edge; x: number; y: number; d: number } | null = null;
  for (const e of v.edges) {
    if (e.kind !== "walk") continue;
    const a = v.nodes[e.a], b = v.nodes[e.b];
    if (a.floor !== floor || a.room || b.room) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len)) : 0;
    const px = a.x + t * dx, py = a.y + t * dy;
    const d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { edge: e, x: px, y: py, d };
  }
  if (!best) return { id, name, floor, x, y, anchors: [{ id: v.start, cost: 0 }] };
  const projected = { x: best.x, y: best.y, floor };
  return {
    id, name, floor, x, y,
    anchors: [best.edge.a, best.edge.b].map(id => ({ id, cost: dist(point, projected) + dist(projected, v.nodes[id]) })),
  };
}

export function makeGraph(v: Venue, pins: Pin[] = []): Graph {
  const nodes = { ...v.nodes };
  const edges = [...v.edges];
  for (const p of pins) {
    nodes[p.id] = { id: p.id, name: p.name, category: "pin", x: p.x, y: p.y, floor: p.floor };
    for (const a of p.anchors) edges.push({ a: p.id, b: a.id, cost: a.cost, kind: "walk" });
  }
  const adj: Graph["adj"] = {};
  for (const id of Object.keys(nodes)) adj[id] = [];
  for (const e of edges) {
    adj[e.a].push({ to: e.b, edge: e });
    adj[e.b].push({ to: e.a, edge: e });
  }
  return { nodes, edges, adj };
}

export function blockedNodes(g: Graph, fire: string | null): Set<string> {
  const blocked = new Set<string>();
  if (!fire || !g.nodes[fire]) return blocked;
  blocked.add(fire);
  // Pins located inside a burning room are also unavailable.
  for (const n of Object.values(g.nodes)) {
    if (n.category !== "pin") continue;
    const f = g.nodes[fire];
    if (f.room && n.floor === f.floor) {
      const r = f.room;
      if (n.x >= r.x && n.x <= r.x + r.w && n.y >= r.y && n.y <= r.y + r.h) blocked.add(n.id);
    }
  }
  return blocked;
}

export function edgeCost(e: Edge, emergency: boolean) {
  // Walking speed is approximately 4 feet per second; stairs are slower.
  return e.kind === "stairs" ? e.cost * 1.5 : e.kind === "elevator" ? e.cost + (emergency ? 0 : 12) : e.cost;
}

export function findRoute(g: Graph, start: string, targets: string | string[], fire: string | null = null, emergency = false): Route | null {
  if (!g.nodes[start]) return null;
  const goals = new Set(Array.isArray(targets) ? targets : [targets]);
  const blocked = blockedNodes(g, emergency ? fire : null);
  if (emergency) {
    for (const n of Object.values(g.nodes)) if (n.category === "elevator") blocked.add(n.id);
  }
  for (const b of blocked) goals.delete(b);
  if (!goals.size) return null;
  const costs: Record<string, number> = { [start]: 0 };
  const prev: Record<string, string> = {};
  const open = new Set([start]);
  const done = new Set<string>();
  while (open.size) {
    let current = "";
    let best = Infinity;
    for (const id of open) {
      if (costs[id] < best) { best = costs[id]; current = id; }
    }
    open.delete(current);
    if (done.has(current)) continue;
    done.add(current);
    if (goals.has(current)) {
      const path = [current];
      while (path[0] !== start) path.unshift(prev[path[0]]);
      let distance = 0, seconds = 0;
      for (let i = 1; i < path.length; i++) {
        const e = g.adj[path[i - 1]].find(n => n.to === path[i])!.edge;
        distance += e.cost;
        seconds += edgeCost(e, emergency) / 4;
      }
      return { nodes: path, distance: Math.round(distance), seconds: Math.round(seconds) };
    }
    for (const { to, edge } of g.adj[current] || []) {
      if (blocked.has(to) || done.has(to)) continue;
      if (emergency && edge.kind === "elevator") continue;
      const c = costs[current] + edgeCost(edge, emergency);
      if (c < (costs[to] ?? Infinity)) {
        costs[to] = c;
        prev[to] = current;
        open.add(to);
      }
    }
  }
  return null;
}

export function exitsOf(g: Graph) {
  return Object.values(g.nodes).filter(n => n.category === "exit").map(n => n.id);
}

export function eta(seconds: number) {
  if (seconds <= 0) return "Arrived";
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} sec`;
  const m = Math.floor(seconds / 60), s = Math.round(seconds % 60);
  return s ? `${m} min ${s} sec` : `${m} min`;
}

export function floorLabel(v: Venue, floor: number) {
  return `${v.floors[floor].short} · ${v.floors[floor].name}`;
}

export function routePoints(g: Graph, route: Route | null): Point[] {
  if (!route) return [];
  return route.nodes.map(id => g.nodes[id]);
}

export function positionAlong(g: Graph, route: Route | null, progress: number): (Point & { index: number }) | null {
  if (!route || !route.nodes.length) return null;
  const pts = route.nodes.map(id => g.nodes[id]);
  if (pts.length === 1) return { ...pts[0], index: 0 };
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const e = g.adj[pts[i - 1].id]?.find(n => n.to === pts[i].id)?.edge;
    const l = Math.max(0.01, e ? e.cost : dist(pts[i - 1], pts[i]));
    lengths.push(l);
    total += l;
  }
  let remaining = Math.max(0, Math.min(1, progress)) * total;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const t = Math.min(1, remaining / lengths[i]);
      const a = pts[i], b = pts[i + 1];
      if (a.floor !== b.floor) {
        return t < 0.5 ? { x: a.x, y: a.y, floor: a.floor, index: i } : { x: b.x, y: b.y, floor: b.floor, index: i };
      }
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, floor: a.floor, index: i };
    }
    remaining -= lengths[i];
  }
  return { ...pts[pts.length - 1], index: pts.length - 1 };
}

export function directions(v: Venue, g: Graph, route: Route | null): string[] {
  if (!route) return ["No safe route is available to this destination. Choose another location."];
  if (route.nodes.length < 2) return [`You are at ${g.nodes[route.nodes[0]].name}.`];
  const out: string[] = [];
  let prevDir: [number, number] | null = null;
  let i = 0;
  while (i < route.nodes.length - 1) {
    const a = g.nodes[route.nodes[i]], b = g.nodes[route.nodes[i + 1]];
    const edge = g.adj[a.id].find(n => n.to === b.id)!.edge;
    if (edge.kind !== "walk") {
      let j = i + 1;
      while (j < route.nodes.length - 1) {
        const next = g.adj[route.nodes[j]].find(n => n.to === route.nodes[j + 1])!.edge;
        if (next.kind !== edge.kind) break;
        j++;
      }
      const end = g.nodes[route.nodes[j]];
      out.push(`Take the ${edge.kind === "stairs" ? a.name.toLowerCase() : "elevator"} ${end.floor > a.floor ? "up" : "down"} to ${floorLabel(v, end.floor)}.`);
      prevDir = null;
      i = j;
      continue;
    }
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const dir: [number, number] = [dx / len, dy / len];
    let j = i + 1;
    let distance = edge.cost;
    while (j < route.nodes.length - 1) {
      const c = g.nodes[route.nodes[j]], d = g.nodes[route.nodes[j + 1]];
      const e = g.adj[c.id].find(n => n.to === d.id)!.edge;
      if (e.kind !== "walk") break;
      const l = Math.hypot(d.x - c.x, d.y - c.y) || 1;
      const dot = ((d.x - c.x) / l) * dir[0] + ((d.y - c.y) / l) * dir[1];
      if (dot < 0.98) break;
      distance += e.cost;
      j++;
    }
    const end = g.nodes[route.nodes[j]];
    let action = "Head";
    if (prevDir) {
      const cross = prevDir[0] * dir[1] - prevDir[1] * dir[0];
      const dot = prevDir[0] * dir[0] + prevDir[1] * dir[1];
      action = dot < -0.7 ? "Turn around and go" : cross > 0.3 ? "Turn right and go" : cross < -0.3 ? "Turn left and go" : "Continue";
    }
    const compass = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "east" : "west") : (dy > 0 ? "south" : "north");
    out.push(`${action} ${compass} ${Math.max(1, Math.round(distance))} ft to ${end.name}.`);
    prevDir = dir;
    i = j;
  }
  out.push(`Arrive at ${g.nodes[route.nodes[route.nodes.length - 1]].name}.`);
  return out;
}

export const CATEGORY_LABELS: Record<string, string> = {
  restroom: "Restrooms", food: "Food & Drink", aid: "First Aid", exit: "Exits / Muster", services: "Guest Services", attraction: "Attractions",
};
