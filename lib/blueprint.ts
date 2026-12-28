export type P = [number, number];
export type Layer = "comms" | "plumbing" | "fire" | "power" | "animations" | "routes";
export type Layers = Record<Layer, boolean>;
export type Flow = "evacuation" | "meetup" | "crowd";
export type Info = { id: string; title: string; detail: string; x: number; y: number; layer?: Layer; kind?: string };

export const BW = 1440;
export const BH = 1080;
export const FT = 6;
export const L = 120, R = 1320, T = 108, B = 900;

export const LAYER_META: { id: Layer; label: string; color: string }[] = [
  { id: "comms", label: "Wi-Fi & Comms Relays", color: "#38BDF8" },
  { id: "plumbing", label: "Plumbing & Water Mains", color: "#2DD4BF" },
  { id: "fire", label: "Fire Suppression & Life Safety", color: "#FB7185" },
  { id: "power", label: "Power & HVAC", color: "#FBBF24" },
  { id: "animations", label: "Museum Animations", color: "#A3E635" },
  { id: "routes", label: "Live Routes · Always On", color: "#60A5FA" },
];

export type Room = { id: string; x: number; y: number; w: number; h: number; name: string; area?: string; detail: string };
export const ROOMS: Room[] = [
  { id: "a", x: 120, y: 108, w: 366, h: 294, name: "HALL A: COSMOS DOME", area: "3,600 SF", detail: "Planetarium dome and orbital exhibit. Pierce uses the hall boundaries, door widths, and exhibit clearances to guide visitors around installations." },
  { id: "atrium", x: 486, y: 108, w: 468, h: 294, name: "GRAND ATRIUM", area: "4,200 SF", detail: "Main visitor welcome area and designated family meet-up point. We ask for seating, reception desks, and accessible gathering locations." },
  { id: "b", x: 954, y: 108, w: 366, h: 294, name: "HALL B: LIVING REEF", area: "3,100 SF", detail: "Curved aquarium and ocean lab. Water connections, filtration equipment, and exhibit footprints help us plan safe visitor circulation." },
  { id: "c", x: 120, y: 450, w: 366, h: 282, name: "HALL C: DEEP TIME FOSSILS", area: "3,400 SF", detail: "Fossil gallery with a central T-Rex plinth. Display barriers and viewing paths are recorded so guided routes stay in open visitor space." },
  { id: "d", x: 954, y: 450, w: 366, h: 282, name: "HALL D: SPROUT DISCOVERY ZONE", area: "2,800 SF", detail: "Hall D · Sprout Discovery Zone — Pierce Pass Youth Custody perimeter + offline mesh relay R-05. A supervised discovery garden and storybook reading nook." },
  { id: "security", x: 486, y: 450, w: 180, h: 141, name: "SECURITY COMMAND", area: "480 SF", detail: "Security Command & Comms Rack. We ask for the communications room location, rack space, and backup power to connect the venue's local mesh." },
  { id: "mech", x: 486, y: 591, w: 180, h: 141, name: "MECH / RISER ROOM", area: "520 SF", detail: "Mechanical room, fire pump, sprinkler riser, and main water shutoffs. Facility teams use these locations to coordinate a Pierce venue buildout." },
  { id: "stairb", x: 774, y: 450, w: 180, h: 141, name: "STAIR B", detail: "Pressurized fire stair B. Stair locations, direction of travel, and protected doors are included in the venue egress plan." },
  { id: "elev", x: 774, y: 591, w: 180, h: 141, name: "ELEVATORS", detail: "Elevator shafts and accessible lift lobby. During a fire emergency, Pierce directs visitors to designated exits or staff-assisted refuge areas." },
  { id: "stairA", x: 120, y: 780, w: 180, h: 120, name: "STAIR A", detail: "Pressurized fire stair A at the southwest corner. We request stair enclosures and discharge points for every level." },
  { id: "cafe", x: 300, y: 780, w: 366, h: 120, name: "CAFE & RESTROOMS", area: "1,340 SF", detail: "Cafe, accessible restrooms, and plumbing chase. Restroom and service layouts help identify accessible facilities and avoid equipment conflicts." },
  { id: "loading", x: 774, y: 780, w: 366, h: 120, name: "LOADING / SERVICE", area: "1,340 SF", detail: "Loading and service area. We ask for delivery access, equipment staging space, and restricted staff-only routes." },
  { id: "stairC", x: 1140, y: 780, w: 180, h: 120, name: "STAIR C", detail: "Pressurized fire stair C at the southeast corner. Protected stairs provide a separate egress path for the east galleries." },
  { id: "north", x: 120, y: 402, w: 1200, h: 48, name: "NORTH CORRIDOR", detail: "Primary east–west circulation corridor leading to Exit A. Corridor widths and fire doors determine accessible evacuation paths." },
  { id: "south", x: 120, y: 732, w: 1200, h: 48, name: "SOUTH CORRIDOR", detail: "Secondary east–west circulation corridor leading to Exit B, providing an alternate route when another corridor closes." },
  { id: "main", x: 666, y: 450, w: 108, h: 282, name: "MAIN CONCOURSE", detail: "Central north–south concourse connecting the Grand Atrium to the south entrance and Exit C." },
  { id: "entry", x: 666, y: 780, w: 108, h: 120, name: "MAIN CONCOURSE", detail: "South entrance vestibule and Exit C. We ask for entrance widths, accessible thresholds, and exterior assembly points." },
];

type Door = { axis: "h" | "v"; fixed: number; c: number; w: number; swing?: 1 | -1; open?: boolean; exit?: string; double?: boolean };
type Wall = { axis: "h" | "v"; fixed: number; a: number; b: number; outer?: boolean };

export const DOORS: Door[] = [
  { axis: "v", fixed: 486, c: 348, w: 42, swing: -1 },
  { axis: "v", fixed: 954, c: 348, w: 42, swing: 1 },
  { axis: "h", fixed: 402, c: 450, w: 44, swing: -1 },
  { axis: "h", fixed: 402, c: 720, w: 108, open: true },
  { axis: "h", fixed: 402, c: 990, w: 44, swing: -1 },
  { axis: "h", fixed: 450, c: 450, w: 44, swing: 1 },
  { axis: "h", fixed: 450, c: 720, w: 108, open: true },
  { axis: "h", fixed: 450, c: 990, w: 44, swing: 1 },
  { axis: "h", fixed: 732, c: 450, w: 44, swing: -1 },
  { axis: "h", fixed: 732, c: 720, w: 108, open: true },
  { axis: "h", fixed: 732, c: 990, w: 44, swing: -1 },
  { axis: "h", fixed: 780, c: 720, w: 108, open: true },
  { axis: "v", fixed: 666, c: 520, w: 34, swing: -1 },
  { axis: "v", fixed: 666, c: 662, w: 34, swing: -1 },
  { axis: "v", fixed: 774, c: 520, w: 34, swing: 1 },
  { axis: "v", fixed: 774, c: 662, w: 34, swing: 1 },
  { axis: "h", fixed: 780, c: 210, w: 36, swing: 1 },
  { axis: "h", fixed: 780, c: 480, w: 40, swing: 1 },
  { axis: "h", fixed: 780, c: 960, w: 48, swing: 1, double: true },
  { axis: "h", fixed: 780, c: 1230, w: 36, swing: 1 },
  { axis: "v", fixed: 1320, c: 426, w: 40, swing: 1, exit: "EXIT A", double: true },
  { axis: "v", fixed: 120, c: 756, w: 40, swing: -1, exit: "EXIT B", double: true },
  { axis: "h", fixed: 900, c: 720, w: 64, swing: 1, exit: "EXIT C", double: true },
  { axis: "h", fixed: 108, c: 720, w: 56, swing: 1, exit: "NORTH ENTRY", double: true },
  { axis: "v", fixed: 1320, c: 840, w: 64, open: true, exit: "LOADING" },
  { axis: "v", fixed: 120, c: 426, w: 36, swing: -1, exit: "WEST ENTRY" },
];

export const WALLS: Wall[] = [
  { axis: "h", fixed: T, a: L, b: R, outer: true },
  { axis: "h", fixed: B, a: L, b: R, outer: true },
  { axis: "v", fixed: L, a: T, b: B, outer: true },
  { axis: "v", fixed: R, a: T, b: B, outer: true },
  { axis: "h", fixed: 402, a: L, b: R },
  { axis: "h", fixed: 450, a: L, b: R },
  { axis: "h", fixed: 732, a: L, b: R },
  { axis: "h", fixed: 780, a: L, b: R },
  { axis: "v", fixed: 486, a: T, b: 402 },
  { axis: "v", fixed: 954, a: T, b: 402 },
  { axis: "v", fixed: 486, a: 450, b: 732 },
  { axis: "v", fixed: 954, a: 450, b: 732 },
  { axis: "v", fixed: 666, a: 450, b: 732 },
  { axis: "v", fixed: 774, a: 450, b: 732 },
  { axis: "h", fixed: 591, a: 486, b: 666 },
  { axis: "h", fixed: 591, a: 774, b: 954 },
  { axis: "v", fixed: 300, a: 780, b: B },
  { axis: "v", fixed: 666, a: 780, b: B },
  { axis: "v", fixed: 774, a: 780, b: B },
  { axis: "v", fixed: 1140, a: 780, b: B },
];

export function wallSegments() {
  const out: { a: P; b: P; outer: boolean }[] = [];
  for (const w of WALLS) {
    const cuts = DOORS.filter(d => d.axis === w.axis && d.fixed === w.fixed && d.c >= w.a && d.c <= w.b)
      .map(d => [d.c - d.w / 2, d.c + d.w / 2]).sort((a, b) => a[0] - b[0]);
    let start = w.a;
    const add = (a: number, b: number) => {
      if (b - a < 0.1) return;
      out.push({ a: w.axis === "h" ? [a, w.fixed] : [w.fixed, a], b: w.axis === "h" ? [b, w.fixed] : [w.fixed, b], outer: !!w.outer });
    };
    for (const [a, b] of cuts) { add(start, a); start = Math.max(start, b); }
    add(start, w.b);
  }
  return out;
}

const info = (layer: Layer, kind: string, id: string, x: number, y: number, title: string, detail: string): Info =>
  ({ id, x, y, title, detail, layer, kind });

export const NODES: Info[] = [
  ...([
    [150, 174], [450, 174], [530, 174], [910, 174],
    [1290, 174], [150, 486], [1290, 486], [840, 756],
  ] as P[]).map(([x, y], i) => info("comms", "ap", `AP-0${i + 1}`, x, y, `AP-0${i + 1} · Wi-Fi Access Point`,
    "Commercial Wi-Fi access point. We ask for existing access-point locations, mounting heights, and available network connections before installing Pierce.")),
  ...([
    [282, 426], [720, 366], [1110, 426], [282, 756], [1290, 704], [510, 756],
  ] as P[]).map(([x, y], i) => info("comms", "relay", `R-0${i + 1}`, x, y, `R-0${i + 1} · Pierce Local-First Mesh Relay`,
    "Local-first mesh relay connected to the Security Command & Comms Rack. It helps the venue continue sharing guidance when the internet connection is unavailable.")),
  info("comms", "rack", "COMMS", 516, 562, "Security Command & Comms Rack", "Central communications rack for the venue backbone. We request rack space, cable pathways, and backup power."),

  info("plumbing", "valve", "V-1", 510, 704, "V-1 · Main Cold Water Shutoff", "Main domestic water shutoff valve. Facility plans identify isolation valves so installation work can be coordinated safely."),
  info("plumbing", "valve", "V-2", 640, 704, "V-2 · Hot Water Shutoff", "Hot water isolation valve serving the cafe and restrooms. We request water-main drawings to avoid conflicts with new equipment."),
  info("plumbing", "riser", "SP-1", 282, 876, "SP-1 · Vertical Standpipe Riser", "Vertical standpipe riser at Stair A. Riser locations are recorded for responder orientation and installation coordination."),
  info("plumbing", "riser", "SP-2", 1160, 876, "SP-2 · Vertical Standpipe Riser", "Vertical standpipe riser at Stair C. We ask for vertical service shafts across all floors."),
  info("plumbing", "filter", "FILTER", 1284, 366, "Reef Filtration Loop", "Aquarium filtration and return loop in Hall B. Water-dependent exhibits are marked as protected installations during a buildout."),

  ...([
    [408, 386], [1032, 386], [408, 466], [1032, 466], [660, 716], [1260, 716],
  ] as P[]).map(([x, y], i) => info("fire", "pull", `PULL-${i + 1}`, x, y, "Manual Fire Alarm Pull Station", "Manual alarm pull station near a circulation route. Pierce records existing alarm devices and keeps access to them clear.")),
  ...([
    [144, 386], [1296, 300], [144, 708], [1296, 540], [936, 700], [700, 888],
  ] as P[]).map(([x, y], i) => info("fire", "fe", `FE-${i + 1}`, x, y, `FE-${i + 1} · Fire Extinguisher Cabinet`, "Fire extinguisher cabinet. Existing life-safety equipment must remain visible and accessible after installation.")),
  ...([
    [438, 224], [888, 222], [990, 222], [438, 516], [990, 516], [900, 716],
  ] as P[]).map(([x, y], i) => info("fire", "strobe", `ST-${i + 1}`, x, y, `ST-0${i + 1} · 85 dB Alarm Strobe`, "Audible and visual emergency notification device, rated 85 dB. The strobe flashes here when the simulated emergency is active.")),
  info("fire", "pump", "FP-1", 510, 620, "Fire Pump / Sprinkler Riser Room", "Fire pump and sprinkler riser supplying the museum's sprinkler loop. We request suppression drawings before planning ceiling or wall installations."),
  info("fire", "damper", "SD-A", 234, 780, "Smoke Damper · Stair A", "Smoke damper at the protected stair entrance. Stairwell smoke-control equipment is part of the life-safety plans we request."),
  info("fire", "damper", "SD-B", 774, 548, "Smoke Damper · Stair B", "Smoke damper at the protected stair entrance. It helps keep the fire stair clear during an emergency."),
  info("fire", "damper", "SD-C", 1254, 780, "Smoke Damper · Stair C", "Smoke damper at the protected stair entrance. We coordinate device placement with existing dampers and fire doors."),

  info("power", "panel", "EP-1", 642, 474, "EP-1 · Emergency Backup Power", "Emergency power panel serving communications and life-safety equipment. We ask for available circuits and backup-power capacity."),
  info("power", "panel", "EP-2", 1110, 876, "EP-2 · Emergency Backup Power", "Emergency power panel in the service area. Backup distribution determines which Pierce devices remain powered during an outage."),
  info("power", "generator", "GEN", 1020, 876, "Generator Transfer Feed", "Standby generator and automatic transfer connection. We request the generator feed and transfer-switch location."),
  info("power", "ahu", "AHU-1", 576, 620, "AHU-1 · Air Handling Unit", "Main air-handling unit. HVAC trunk drawings help coordinate ceiling space and understand smoke-control zones."),
  info("power", "zone", "ZC-1", 180, 426, "ZC-1 · Smoke-Control Zone Damper", "West smoke-control zone damper. Zone boundaries help the venue describe which areas remain available during an incident."),
  info("power", "zone", "ZC-2", 720, 450, "ZC-2 · Smoke-Control Zone Damper", "Central smoke-control zone damper between the atrium and main concourse."),
  info("power", "zone", "ZC-3", 1240, 756, "ZC-3 · Smoke-Control Zone Damper", "East smoke-control zone damper serving the south corridor and discovery zone."),
];

export const EXHIBITS: Info[] = [
  { id: "ex-a", title: "Hall A · Cosmos & Planetarium Dome", detail: "A rocket drifts past the sun, moon, and twinkling stars beneath the planetarium dome. Exhibit dimensions and visitor viewing areas are included in the Pierce venue plan.", x: 300, y: 278, layer: "animations" },
  { id: "ex-b", title: "Hall B · Living Reef & Ocean Lab", detail: "Tap the curved aquarium to send bubbles rising past the whale, dolphin, turtle, and other ocean friends. We record tank footprints and water-service connections to keep visitor paths clear.", x: 1137, y: 278, layer: "animations" },
  { id: "ex-c", title: "Hall C · Deep Time Fossils", detail: "Tap the dinosaur to see a playful stomp on its museum plinth. Large exhibits and their viewing barriers are mapped as areas to walk around.", x: 294, y: 592, layer: "animations" },
  { id: "ex-d", title: "Hall D · Sprout Discovery Zone", detail: "Hall D · Sprout Discovery Zone — Pierce Pass Youth Custody perimeter + offline mesh relay R-05.", x: 1137, y: 592, layer: "animations" },
];

export function pathLength(path: P[]) {
  let n = 0;
  for (let i = 1; i < path.length; i++) n += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return n;
}
export function along(path: P[], u: number): P {
  if (!path.length) return [0, 0];
  let remain = Math.max(0, Math.min(1, u)) * pathLength(path);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remain <= d && d > 0) return [a[0] + (b[0] - a[0]) * remain / d, a[1] + (b[1] - a[1]) * remain / d];
    remain -= d;
  }
  return path[path.length - 1];
}

export const RED_EVAC: P[] = [[442, 326], [442, 419], [1352, 419]];
export const BLUE_NORMAL: P[] = [[458, 326], [458, 433], [1352, 433]];
export const BLUE_SOUTH: P[] = [[458, 326], [458, 433], [714, 433], [714, 934]];
export const BLUE_WEST: P[] = [[458, 326], [458, 433], [714, 433], [714, 750], [88, 750]];

export const RED_MEET: P[] = [[990, 690], [990, 750], [728, 750], [728, 419], [720, 419], [720, 300]];
export const BLUE_MEET: P[] = [[450, 690], [450, 433], [708, 433], [708, 300], [720, 300]];

export const CROWD: P[][] = [
  [[450, 326], [450, 426], [720, 426], [720, 756], [88, 756]],
  [[990, 326], [990, 426], [720, 426], [720, 756], [88, 756]],
  [[450, 690], [450, 762], [88, 762]],
  [[990, 690], [990, 762], [88, 762]],
];

export function routeSet(flow: Flow, time: number): { red: P[]; blue: P[]; extra: P[][] } {
  if (flow === "meetup") return { red: RED_MEET, blue: BLUE_MEET, extra: [] };
  if (flow === "crowd") return {
    red: [[442, 326], [442, 419], [1352, 419]],
    blue: BLUE_WEST,
    extra: CROWD.slice(1),
  };
  return { red: RED_EVAC, blue: time < 4 ? BLUE_NORMAL : time < 12 ? BLUE_SOUTH : BLUE_WEST, extra: [] };
}

export function actorPositions(flow: Flow, time: number): { red: P; blue: P; responder: P } {
  const t = Math.max(0, Math.min(22, time));
  if (flow === "meetup") {
    return {
      red: along(RED_MEET, t / 22),
      blue: along(BLUE_MEET, t / 14),
      responder: along([[1280, 426], [720, 426], [720, 330]], t / 18),
    };
  }
  if (flow === "crowd") {
    return {
      red: along(RED_EVAC, Math.min(t / 22, 0.62)),
      blue: along(BLUE_WEST, t / 20),
      responder: along([[88, 756], [720, 756], [720, 520]], t / 20),
    };
  }
  let blue: P;
  if (t < 4) blue = along([[458, 326], [458, 433], [560, 433]], t / 4);
  else if (t < 12) blue = along([[560, 433], [714, 433], [714, 750]], (t - 4) / 8);
  else blue = along([[714, 750], [88, 750]], (t - 12) / 8);
  return {
    red: along(RED_EVAC, Math.min(t / 12, 1) * (pathLength([[442, 326], [442, 419], [1040, 419]]) / pathLength(RED_EVAC))),
    blue,
    responder: along([[88, 756], [720, 756], [720, 520]], (t - 4) / 16),
  };
}

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const WHITE = "#E0F2FE";
const ICE = "#BAE6FD";

function line(c: Ctx, pts: P[], color = ICE, width = 1, dash: number[] = []) {
  if (!pts.length) return;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash); c.stroke(); c.setLineDash([]);
}
function rect(c: Ctx, x: number, y: number, w: number, h: number, fill?: string, stroke?: string, width = 1) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.strokeRect(x, y, w, h); }
}
function circle(c: Ctx, x: number, y: number, r: number, fill?: string, stroke?: string, width = 1) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, fill?: string, stroke?: string, rot = 0, width = 1) {
  c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function text(c: Ctx, s: string, x: number, y: number, size = 12, color = WHITE, align: CanvasTextAlign = "center", weight = 500, max?: number) {
  c.font = `${weight} ${size}px "Geist Mono", ui-monospace, monospace`;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
  if (max) c.fillText(s, x, y, max); else c.fillText(s, x, y);
}
function tag(c: Ctx, s: string, x: number, y: number, color = WHITE, size = 10, align: CanvasTextAlign = "center") {
  c.font = `600 ${size}px "Geist Mono", ui-monospace, monospace`;
  const w = c.measureText(s).width + 8;
  const left = align === "left" ? x - 4 : align === "right" ? x - w + 4 : x - w / 2;
  rect(c, left, y - size / 2 - 3, w, size + 6, "rgba(8,39,70,.88)");
  text(c, s, x, y, size, color, align, 600);
}
function polygon(c: Ctx, pts: P[], fill?: string, stroke?: string, width = 1) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function dimension(c: Ctx, a: P, b: P, label: string) {
  const col = "rgba(186,230,253,.72)";
  line(c, [a, b], col, .8);
  const vertical = a[0] === b[0];
  for (const p of [a, b]) {
    line(c, vertical ? [[p[0] - 6, p[1]], [p[0] + 6, p[1]]] : [[p[0], p[1] - 6], [p[0], p[1] + 6]], col, .8);
    line(c, [[p[0] - 4, p[1] + 4], [p[0] + 4, p[1] - 4]], WHITE, 1.3);
  }
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  c.save(); c.translate(x, y); if (vertical) c.rotate(-Math.PI / 2);
  tag(c, label, 0, 0, ICE, 10);
  c.restore();
}

function stairs(c: Ctx, r: Room) {
  const x = r.x + 14, y = r.y + 40, w = r.w - 28, h = r.h - 52;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  rect(c, x, y, w, h, "rgba(186,230,253,.035)", ICE);
  for (let i = -h; i < w + h; i += 11) line(c, [[x + i, y + h], [x + i + h * .45, y]], "rgba(186,230,253,.55)", 1);
  c.restore();
  rect(c, x, y, w, h, undefined, "rgba(186,230,253,.7)");
  line(c, [[x + 12, y + h / 2], [x + w - 14, y + h / 2]], WHITE, 1.6);
  line(c, [[x + w - 23, y + h / 2 - 5], [x + w - 14, y + h / 2], [x + w - 23, y + h / 2 + 5]], WHITE, 1.6);
  tag(c, "UP", x + 24, y + h / 2, WHITE, 9);
}

function drawDoor(c: Ctx, d: Door) {
  if (d.open) {
    if (d.exit) {
      const a: P = d.axis === "h" ? [d.c - d.w / 2, d.fixed] : [d.fixed, d.c - d.w / 2];
      const b: P = d.axis === "h" ? [d.c + d.w / 2, d.fixed] : [d.fixed, d.c + d.w / 2];
      line(c, [a, b], ICE, 2, [4, 3]);
    }
    return;
  }
  const leaves = d.double ? 2 : 1;
  const size = d.w / leaves;
  for (let i = 0; i < leaves; i++) {
    const dir = i === 0 ? 1 : -1;
    const hinge = i === 0 ? d.c - d.w / 2 : d.c + d.w / 2;
    const sw = d.swing || 1;
    const point = (u: number, v: number): P => d.axis === "h" ? [hinge + u * dir, d.fixed + v * sw] : [d.fixed + v * sw, hinge + u * dir];
    const h = point(0, 0), closed = point(size, 0), open = point(0, size);
    line(c, [h, open], WHITE, 1.5);
    const a0 = Math.atan2(closed[1] - h[1], closed[0] - h[0]);
    const a1 = Math.atan2(open[1] - h[1], open[0] - h[0]);
    let diff = a1 - a0;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    c.beginPath(); c.arc(h[0], h[1], size, a0, a1, diff < 0);
    c.strokeStyle = "rgba(186,230,253,.72)"; c.lineWidth = 1; c.stroke();
  }
}

export function drawBase(c: Ctx, compact = false) {
  const g = c.createLinearGradient(0, 0, BW, BH);
  g.addColorStop(0, "#0A2A4A"); g.addColorStop(.52, "#0D3B66"); g.addColorStop(1, "#0A2A4A");
  c.fillStyle = g; c.fillRect(0, 0, BW, BH);

  // Subtle drafting-paper variation, deterministic across renders.
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = i % 2 ? "rgba(255,255,255,.025)" : "rgba(0,15,40,.045)";
    c.fillRect(rnd() * BW, rnd() * BH, 1.5, 1.5);
  }

  for (let f = -20; f <= 220; f += 5) {
    const x = L + f * FT;
    if (x < 16 || x > BW - 16) continue;
    line(c, [[x, 16], [x, BH - 16]], f % 20 === 0 ? "rgba(125,211,252,.18)" : "rgba(125,211,252,.08)", 1);
  }
  for (let f = -15; f <= 165; f += 5) {
    const y = T + f * FT;
    if (y < 16 || y > BH - 16) continue;
    line(c, [[L * 0 + 16, y], [BW - 16, y]], f % 20 === 0 ? "rgba(125,211,252,.18)" : "rgba(125,211,252,.08)", 1);
  }
  rect(c, 14, 14, BW - 28, BH - 28, undefined, "rgba(224,242,254,.65)", 1.5);
  rect(c, 20, 20, BW - 40, BH - 40, undefined, "rgba(224,242,254,.25)", .7);

  // Structural column grid.
  for (let i = 0; i < 8; i++) {
    const x = L + (R - L) * i / 7;
    line(c, [[x, 54], [x, 916]], "rgba(186,230,253,.20)", .8, [12, 5, 2, 5]);
    circle(c, x, 41, 13, "#0B3157", ICE, 1.1);
    text(c, String.fromCharCode(65 + i), x, 41, 12, WHITE, "center", 600);
    for (const y of [T, 426, B]) {
      if (y === 426) continue;
      rect(c, x - 5, y - 5, 10, 10, "#D7F0FF", "#0A2A4A", 1);
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = T + (B - T) * i / 5;
    line(c, [[54, y], [1334, y]], "rgba(186,230,253,.20)", .8, [12, 5, 2, 5]);
    circle(c, 41, y, 13, "#0B3157", ICE, 1.1);
    text(c, String(i + 1), y * 0 + 41, y, 12, WHITE, "center", 600);
  }

  for (const r of ROOMS) {
    const corridor = ["north", "south", "main", "entry"].includes(r.id);
    rect(c, r.x, r.y, r.w, r.h, corridor ? "rgba(125,211,252,.075)" : r.id === "d" ? "rgba(110,231,183,.035)" : "rgba(3,25,52,.13)");
  }

  // Corridor centerlines.
  line(c, [[130, 426], [1310, 426]], "rgba(186,230,253,.20)", 1, [10, 8]);
  line(c, [[130, 756], [1310, 756]], "rgba(186,230,253,.20)", 1, [10, 8]);
  line(c, [[720, 410], [720, 890]], "rgba(186,230,253,.20)", 1, [10, 8]);

  // Grand atrium floor pattern and furnishings.
  circle(c, 720, 270, 88, "rgba(125,211,252,.035)", "rgba(186,230,253,.38)");
  circle(c, 720, 270, 78, undefined, "rgba(186,230,253,.22)");
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    line(c, [[720 + Math.cos(a) * 78, 270 + Math.sin(a) * 78], [720 + Math.cos(a) * 88, 270 + Math.sin(a) * 88]], "rgba(186,230,253,.45)");
  }
  polygon(c, [[720, 226], [732, 258], [764, 270], [732, 282], [720, 314], [708, 282], [676, 270], [708, 258]], "rgba(186,230,253,.08)", "rgba(186,230,253,.65)");
  circle(c, 720, 270, 12, "#0D3B66", WHITE);
  for (const x of [522, 858]) {
    for (const y of [220, 278]) {
      rect(c, x, y, 60, 16, "rgba(186,230,253,.06)", "rgba(186,230,253,.65)");
      line(c, [[x, y + 4], [x + 60, y + 4]], "rgba(186,230,253,.4)");
    }
  }
  c.beginPath(); c.moveTo(526, 354); c.lineTo(526, 378); c.quadraticCurveTo(570, 390, 614, 378); c.lineTo(614, 354);
  c.strokeStyle = ICE; c.lineWidth = 1.3; c.stroke();
  text(c, "RECEPTION", 570, 368, 9, ICE);
  text(c, "MEET-UP", 720, 340, 9, ICE);

  // Security consoles.
  for (let i = 0; i < 3; i++) {
    rect(c, 502 + i * 48, 502, 34, 15, "rgba(186,230,253,.06)", "rgba(186,230,253,.65)");
    circle(c, 519 + i * 48, 530, 7, undefined, "rgba(186,230,253,.45)");
  }
  rect(c, 498, 548, 38, 30, "rgba(186,230,253,.08)", ICE);
  for (let y = 554; y < 578; y += 6) line(c, [[502, y], [532, y]], "rgba(186,230,253,.6)");
  text(c, "COMMS RACK", 590, 564, 9, ICE);

  c.save(); c.translate(0, 18);
  // Mechanical equipment.
  for (const x of [502, 558]) {
    rect(c, x, 608, 42, 34, "rgba(186,230,253,.05)", "rgba(186,230,253,.65)");
    circle(c, x + 21, 625, 12, undefined, "rgba(186,230,253,.65)");
    line(c, [[x + 13, 617], [x + 29, 633]], ICE);
    line(c, [[x + 29, 617], [x + 13, 633]], ICE);
  }
  circle(c, 630, 624, 17, undefined, ICE);
  circle(c, 630, 624, 10, undefined, "rgba(186,230,253,.5)");

  c.restore();

  for (const r of ROOMS.filter(r => r.id.startsWith("stair"))) stairs(c, r);

  // Elevator cross-hatches.
  for (let i = 0; i < 2; i++) {
    const x = 792 + i * 76, y = 638, w = 64, h = 78;
    rect(c, x, y, w, h, "rgba(186,230,253,.04)", ICE, 1.2);
    line(c, [[x, y], [x + w, y + h]], "rgba(186,230,253,.65)");
    line(c, [[x + w, y], [x, y + h]], "rgba(186,230,253,.65)");
    rect(c, x + 7, y + 7, w - 14, h - 14, undefined, "rgba(186,230,253,.4)");
  }

  // Cafe tables and restroom fixtures.
  for (const [x, y] of [[336, 840], [394, 840], [336, 878], [394, 878]] as P[]) {
    circle(c, x, y, 11, undefined, "rgba(186,230,253,.7)");
    for (const dx of [-17, 17]) rect(c, x + dx - 3, y - 5, 6, 10, undefined, "rgba(186,230,253,.45)");
  }
  rect(c, 430, 866, 76, 20, undefined, "rgba(186,230,253,.6)");
  line(c, [[526, 780], [526, 792]], ICE, 1.5);
  line(c, [[526, 826], [526, 900]], ICE, 1.5);
  line(c, [[526, 792], [560, 792]], ICE, 1.2);
  c.beginPath(); c.arc(526, 792, 34, 0, Math.PI / 2); c.strokeStyle = "rgba(186,230,253,.65)"; c.lineWidth = 1; c.stroke();
  // Restroom doorway is drawn as part of the cafe partition below; fixtures remain schematic.
  for (let i = 0; i < 3; i++) {
    const x = 536 + i * 40;
    rect(c, x, 848, 32, 42, undefined, "rgba(186,230,253,.5)");
    ellipse(c, x + 16, 874, 8, 11, undefined, ICE);
    rect(c, x + 7, 856, 18, 6, undefined, ICE);
  }
  text(c, "WC", 590, 824, 10, ICE);

  // Loading area.
  for (const [x, y, w, h] of [[800, 826, 54, 44], [864, 826, 54, 44], [800, 872, 40, 18], [928, 834, 70, 48]] as number[][]) {
    rect(c, x, y, w, h, "rgba(186,230,253,.04)", "rgba(186,230,253,.65)");
    line(c, [[x, y], [x + w, y + h]], "rgba(186,230,253,.3)");
    line(c, [[x + w, y], [x, y + h]], "rgba(186,230,253,.3)");
  }
  for (let y = 812; y < 888; y += 12) line(c, [[1288, y], [1310, y + 10]], "rgba(251,191,36,.35)", 2);

  // Gallery perimeter display cases.
  for (const x of [138, 972]) {
    rect(c, x, 204, 12, 100, undefined, "rgba(186,230,253,.45)");
  }
  for (const x of [138, 1290]) {
    rect(c, x, 520, 12, 112, undefined, "rgba(186,230,253,.45)");
  }

  // Double-line structural walls.
  for (const s of wallSegments()) {
    line(c, [s.a, s.b], s.outer ? WHITE : ICE, s.outer ? 7 : 3.6);
    line(c, [s.a, s.b], s.outer ? "#0D3B66" : "#0C355D", s.outer ? 3.6 : 1.5);
  }
  for (const d of DOORS) drawDoor(c, d);

  // Structural columns at room corners.
  for (const x of [L, 486, 954, R]) for (const y of [T, 402, 450, 732, 780, B]) {
    rect(c, x - 4.5, y - 4.5, 9, 9, WHITE);
    rect(c, x - 2, y - 2, 4, 4, "#0D3B66");
  }

  // Exit arrows and labels outside the envelope.
  text(c, "EXIT A", 1378, 404, 11, "#A7F3D0", "center", 700);
  line(c, [[1332, 426], [1408, 426]], "#A7F3D0", 1.5);
  line(c, [[1400, 420], [1408, 426], [1400, 432]], "#A7F3D0", 1.5);
  text(c, "EXIT B", 86, 724, 10, "#A7F3D0", "center", 700);
  line(c, [[108, 756], [62, 756]], "#A7F3D0", 1.5);
  line(c, [[70, 750], [62, 756], [70, 762]], "#A7F3D0", 1.5);
  text(c, "EXIT C ↓", 720, 925, 11, "#A7F3D0", "center", 700);
  text(c, "NORTH ENTRY", 720, 96, 9, ICE);
  text(c, "SERVICE", 1376, 840, 10, ICE);
  text(c, "ENTRY", 88, 426, 9, ICE);

  // Dimensions.
  const xs = [120, 486, 954, 1320];
  for (let i = 0; i < xs.length - 1; i++) {
    dimension(c, [xs[i], 76], [xs[i + 1], 76], `${((xs[i + 1] - xs[i]) / FT).toFixed(0)}'-0"`);
  }
  dimension(c, [76, 108], [76, 402], "49'-0\"");
  dimension(c, [76, 402], [76, 732], "55'-0\"");
  dimension(c, [76, 732], [76, 900], "28'-0\"");
  dimension(c, [120, 928], [666, 928], "91'-0\"");
  dimension(c, [774, 928], [1320, 928], "91'-0\"");

  drawRoomLabels(c, compact);

  // Sheet footer: notes, north arrow, scale, and title block.
  text(c, "GENERAL NOTES", 44, 966, 12, WHITE, "left", 700);
  text(c, "01  ALL DIMENSIONS IN FEET · GRID 5 FT MINOR / 20 FT MAJOR", 44, 988, 10, ICE, "left");
  text(c, "02  BUILDING-SYSTEM OVERLAYS ARE ILLUSTRATIVE", 44, 1006, 10, ICE, "left");
  text(c, "03  FOLLOW STAFF DIRECTIONS DURING AN EMERGENCY", 44, 1024, 10, ICE, "left");
  text(c, "LEVEL 01 · PUBLIC GALLERIES", 44, 1048, 10, WHITE, "left", 600);

  circle(c, 530, 1004, 32, undefined, ICE, 1);
  polygon(c, [[530, 966], [542, 1020], [530, 1010], [518, 1020]], WHITE, WHITE);
  polygon(c, [[530, 966], [530, 1010], [542, 1020]], "#0D3B66", WHITE);
  text(c, "N", 530, 954, 13, WHITE, "center", 700);

  const sx = 600, sy = 1010;
  for (let i = 0; i < 4; i++) rect(c, sx + i * 60, sy, 60, 8, i % 2 ? "#0D3B66" : WHITE, WHITE, 1);
  for (const [v, dx] of [[0, 0], [10, 60], [20, 120], [40, 240]]) {
    text(c, String(v), sx + dx, sy - 12, 11, WHITE);
  }
  text(c, "FT", sx + 260, sy + 4, 11, WHITE);
  text(c, "GRAPHICAL SCALE", sx, sy + 28, 10, ICE, "left");

  const tx = 910, ty = 950, tw = 502, th = 108;
  rect(c, tx, ty, tw, th, "rgba(7,35,64,.85)", WHITE, 1.5);
  line(c, [[tx, ty + 34], [tx + tw, ty + 34]], ICE);
  line(c, [[tx, ty + 60], [tx + tw, ty + 60]], "rgba(186,230,253,.55)");
  line(c, [[tx, ty + 84], [tx + tw, ty + 84]], "rgba(186,230,253,.55)");
  text(c, "HORIZON SCIENCE MUSEUM", tx + 14, ty + 18, 21, WHITE, "left", 700);
  text(c, "A-101", tx + tw - 14, ty + 18, 14, ICE, "right", 600);
  text(c, "FICTIONAL PIERCE REFERENCE VENUE · SHEET A-101 · REV 2026", tx + 14, ty + 47, 11, ICE, "left", 500, tw - 28);
  text(c, "JOSHUA CARTER MANAGEMENT LLC d/b/a TRUE INDEX LABS", tx + 14, ty + 72, 11, ICE, "left", 500, tw - 28);
  text(c, "ILLUSTRATIVE FICTIONAL FLOORPLAN · NOT A REAL FACILITY", tx + 14, ty + 96, 11, WHITE, "left", 600, tw - 28);
}

export function drawRoomLabels(c: Ctx, compact = false) {
  for (const r of ROOMS) {
    const cx = r.x + r.w / 2;
    if (["north", "south"].includes(r.id)) {
      const x = r.id === "north" ? 600 : 1060;
      tag(c, r.name, x, r.y + r.h / 2, ICE, compact ? 15 : 10);
      continue;
    }
    if (r.id === "main") {
      c.save(); c.translate(748, 590); c.rotate(-Math.PI / 2);
      text(c, "MAIN CONCOURSE", 0, 0, compact ? 15 : 11, ICE, "center", 600);
      c.restore(); continue;
    }
    if (r.id === "entry") {
      text(c, "MAIN", cx, 826, 10, ICE);
      text(c, "ENTRY", cx, 840, 10, ICE);
      continue;
    }
    const major = ["a", "b", "c", "d", "atrium"].includes(r.id);
    if (major) {
      const size = compact ? 23 : 14;
      if (compact) {
        const short: Record<string, string> = { a: "HALL A: COSMOS", atrium: "GRAND ATRIUM", b: "HALL B: LIVING REEF", c: "HALL C: FOSSILS", d: "HALL D: SPROUTS" };
        tag(c, short[r.id], cx, r.y + (r.id === "atrium" ? 48 : 22), WHITE, size);
        tag(c, r.area || "", cx, r.y + (r.id === "atrium" ? 73 : 48), ICE, 17);
      } else tag(c, r.name + " · " + r.area, cx, r.y + (r.id === "atrium" ? 49 : 23), WHITE, size);
    } else {
      const size = compact ? 13 : 11;
      text(c, r.name, cx, r.y + 17, size, WHITE, "center", 600, r.w - 12);
      if (r.area) text(c, r.area, cx, r.y + 32, compact ? 12 : 10, ICE);
      else if (r.id.startsWith("stair")) text(c, "PRESSURIZED", cx, r.y + 31, 8, ICE);
    }
  }
}


export function phoneGuidance(flow: Flow, time: number) {
  const t = Math.max(0, Math.min(22, time));
  const p = actorPositions(flow, t).blue;
  const path = routeSet(flow, t).blue;
  let best = Infinity;
  let remaining = 0;
  const total = pathLength(path);
  let cumulative = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const len = Math.sqrt(len2);
    const u = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    const d = Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u);
    if (d < best) {
      best = d;
      remaining = total - cumulative - len * u;
    }
    cumulative += len;
  }
  const room = ROOMS.find(r => p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h);
  const zone = room?.name ?? (flow === "meetup" ? "GRAND ATRIUM" : "OUTSIDE ASSEMBLY POINT");
  const feet = Math.max(0, Math.round(remaining / FT));
  const arrived = feet <= 2;
  let destination = "Exit A";
  let instruction = "";
  if (flow === "meetup") {
    destination = "Grand Atrium";
    instruction = zone === "NORTH CORRIDOR" ? "Turn into the North Corridor and continue to the Grand Atrium." :
      zone === "GRAND ATRIUM" ? "Continue into the Grand Atrium to meet your group." :
      "Leave Hall C through the north doorway and head to the Grand Atrium.";
  } else if (flow === "crowd" || t >= 12) {
    destination = "Exit B";
    if (zone === "SOUTH CORRIDOR") instruction = "Continue west along the South Corridor to Exit B.";
    else if (zone === "MAIN CONCOURSE") instruction = "Follow the Main Concourse south, then turn right toward Exit B.";
    else if (zone === "NORTH CORRIDOR") instruction = "Turn south into the Main Concourse and continue toward Exit B.";
    else instruction = "Leave Hall A and follow the corridor to Exit B.";
  } else if (t >= 4) {
    destination = "Exit C";
    if (zone === "MAIN CONCOURSE") instruction = "Continue straight down the Main Concourse to Exit C.";
    else if (zone === "NORTH CORRIDOR") instruction = "Avoid the closed east corridor. Turn south into the Main Concourse.";
    else instruction = "Leave Hall A and head toward the Main Concourse.";
  } else {
    instruction = zone === "NORTH CORRIDOR" ? "Continue east along the North Corridor to Exit A." : "Leave Hall A and turn left into the North Corridor.";
  }
  if (arrived) instruction = flow === "meetup" ? "You have reached your group in the Grand Atrium." : "You have reached " + destination + ". Proceed to the outdoor assembly point.";
  let status = "Normal operations · Guidance delivered";
  if (flow === "meetup") status = "Family meet-up · Group location shared";
  else if (t >= 12) status = "Route updated · South entrance closed";
  else if (t >= 8) status = "Offline guidance active · Local delivery";
  else if (t >= 4) status = "Alert · Smoke in the North Corridor";
  if (flow === "crowd") status = t >= 4 ? "Crowd flow · Visitors directed to Exit B" : "Crowd flow · Guidance delivered";
  return {
    instruction, destination, zone, feet,
    eta: Math.ceil(feet / 4),
    status,
    alert: flow !== "meetup" && t >= 4,
    progress: total ? Math.max(0, Math.min(1, 1 - remaining / total)) : 1,
  };
}
