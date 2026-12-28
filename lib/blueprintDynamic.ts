import { drawExhibitFootprints, drawMuseumSprites, type Sprites, type ExhibitEffect } from "./museumSprites";
import {
  along, BW, BH, CROWD, EXHIBITS, NODES, ROOMS, actorPositions, drawRoomLabels, routeSet,
  type Flow, type Info, type Layer, type Layers, type P,
} from "./blueprint";

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function line(c: C, p: P[], color: string, w = 1.5, dash: number[] = []) {
  c.beginPath(); p.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]));
  c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash); c.stroke(); c.setLineDash([]);
}
function circ(c: C, x: number, y: number, r: number, fill?: string, stroke?: string, w = 1) {
  c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
}
function ell(c: C, x: number, y: number, rx: number, ry: number, fill?: string, stroke?: string, rot = 0, w = 1) {
  c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
}
function txt(c: C, s: string, x: number, y: number, size = 10, color = "#E0F2FE", align: CanvasTextAlign = "center") {
  c.font = `600 ${size}px "Geist Mono", ui-monospace, monospace`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(s, x, y);
}
function label(c: C, s: string, x: number, y: number, color: string, size = 10) {
  c.font = `600 ${size}px "Geist Mono", ui-monospace, monospace`;
  const w = c.measureText(s).width + 6;
  c.fillStyle = "rgba(7,35,64,.9)"; c.fillRect(x - w / 2, y - size / 2 - 2, w, size + 4);
  txt(c, s, x, y, size, color);
}
function star(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2;
    const rr = i % 2 ? r * .28 : r;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fillStyle = color; c.fill();
}

function drawComms(c: C, t: number) {
  const col = "#38BDF8";
  c.save();
  // Backbone follows corridor and room service paths back to the communications rack.
  const trunk = "rgba(56,189,248,.72)";
  line(c, [[516, 562], [516, 540], [690, 540], [690, 414], [180, 414]], trunk, 1.5, [7, 5]);
  line(c, [[690, 414], [1300, 414]], trunk, 1.5, [7, 5]);
  line(c, [[690, 540], [690, 770], [180, 770], [180, 414]], trunk, 1.5, [7, 5]);
  line(c, [[690, 770], [1308, 770], [1308, 414]], trunk, 1.5, [7, 5]);
  for (const n of NODES.filter(n => n.layer === "comms" && n.kind !== "rack")) {
    const cy = n.y < 500 ? 414 : 770;
    line(c, [[n.x, n.y], [n.x, cy]], "rgba(56,189,248,.45)", 1.1, [4, 4]);
  }
  for (const [i, n] of NODES.filter(n => n.layer === "comms").entries()) {
    if (n.kind === "ap") {
      circ(c, n.x, n.y, 62, "rgba(56,189,248,.045)", "rgba(56,189,248,.25)", 1);
      for (let k = 0; k < 2; k++) {
        const u = (t * .45 + k * .5 + i * .13) % 1;
        circ(c, n.x, n.y, 12 + u * 53, undefined, `rgba(56,189,248,${(1 - u) * .65})`, 1.3);
      }
    }
  }
  c.restore();
}

function drawPlumbing(c: C) {
  const cold = "#2DD4BF", hot = "#5EEAD4";
  line(c, [[510, 704], [510, 744], [288, 744], [288, 888]], cold, 2.5);
  line(c, [[510, 744], [1160, 744], [1160, 876]], cold, 2.5);
  line(c, [[640, 704], [640, 770], [420, 770], [420, 866]], hot, 1.8, [8, 3]);
  line(c, [[510, 704], [498, 704], [498, 444], [1300, 444], [1300, 366], [1284, 366]], cold, 2.2);
  line(c, [[288, 888], [650, 888]], cold, 2);
  line(c, [[420, 866], [420, 882], [650, 882]], hot, 1.5, [6, 3]);
  c.save(); c.strokeStyle = cold; c.lineWidth = 1.5; c.setLineDash([3, 3]);
  c.strokeRect(530, 840, 126, 54); c.restore();
  label(c, "PLUMBING CHASE", 590, 810, cold, 9);
  c.save(); c.beginPath(); c.roundRect(998, 180, 282, 200, 55);
  c.strokeStyle = "rgba(45,212,191,.8)"; c.lineWidth = 1.8; c.setLineDash([10, 4]); c.stroke(); c.restore();
  line(c, [[1284, 366], [1304, 366], [1304, 180], [998, 180]], hot, 1.2, [3, 4]);
  label(c, "CW", 350, 744, cold, 9);
  label(c, "HW", 470, 770, hot, 9);
}

function drawFire(c: C) {
  const col = "rgba(251,113,133,.78)";
  c.save(); c.strokeStyle = col; c.lineWidth = 1.8;
  c.strokeRect(132, 120, 1176, 768);
  c.restore();
  line(c, [[510, 620], [510, 600], [480, 600], [480, 120]], col, 2);
  line(c, [[510, 620], [510, 726], [132, 726]], col, 1.6);
  for (const y of [198, 318, 510, 666, 846]) {
    line(c, [[132, y], [1308, y]], "rgba(251,113,133,.23)", 1);
    for (let x = 192; x < 1300; x += 120) {
      circ(c, x, y, 4.5, "rgba(10,42,74,.65)", "rgba(253,164,175,.8)", .8);
      line(c, [[x - 2.5, y - 2.5], [x + 2.5, y + 2.5]], "#FDA4AF", 1);
      line(c, [[x + 2.5, y - 2.5], [x - 2.5, y + 2.5]], "#FDA4AF", 1);
    }
  }
  label(c, "FIRE PUMP / SPRINKLER RISER", 576, 684, "#FDA4AF", 8.5);
}

function drawPower(c: C, t: number) {
  const gold = "#FBBF24";
  // Double-line HVAC trunks.
  const ducts: P[][] = [
    [[576, 620], [576, 606], [654, 606], [654, 438], [160, 438]],
    [[654, 438], [1280, 438]],
    [[654, 606], [654, 768], [160, 768]],
    [[654, 768], [1280, 768]],
    [[300, 438], [300, 384]],
    [[1140, 438], [1140, 384]],
    [[300, 768], [300, 716]],
    [[1140, 768], [1140, 716]],
  ];
  for (const d of ducts) {
    line(c, d, "rgba(251,191,36,.65)", 9);
    line(c, d, "#16436A", 6);
    line(c, d, "rgba(253,230,138,.65)", 1, [3, 9]);
  }
  line(c, [[1020, 876], [1110, 876], [1110, 890], [1314, 890], [1314, 114], [642, 114], [642, 474]], "rgba(251,191,36,.8)", 1.6, [9, 4]);
  line(c, [[642, 474], [642, 580], [1110, 580]], "rgba(251,191,36,.45)", 1.2, [5, 5]);
  for (const [x, y] of [[300, 384], [1140, 384], [300, 716], [1140, 716]] as P[]) {
    c.fillStyle = "#0D3B66"; c.fillRect(x - 13, y - 7, 26, 14);
    c.strokeStyle = gold; c.lineWidth = 1; c.strokeRect(x - 13, y - 7, 26, 14);
    for (let k = -8; k <= 8; k += 5) line(c, [[x + k, y - 5], [x + k, y + 5]], gold, 1);
  }
  label(c, "ATS", 1066, 876, gold, 9);
  void t;
}

function drawNode(c: C, n: Info, t: number, emergency: boolean, compact: boolean) {
  const { x, y } = n;
  const col = n.layer === "comms" ? "#7DD3FC" : n.layer === "plumbing" ? "#5EEAD4" : n.layer === "fire" ? "#FDA4AF" : "#FCD34D";
  c.save();
  if (n.kind === "strobe" && emergency) {
    const flash = .5 + .5 * Math.sin(t * 7);
    circ(c, x, y, 12 + flash * 13, `rgba(251,113,133,${.12 + flash * .28})`);
    circ(c, x, y, 10, flash > .45 ? "#FFF1F2" : "#FB7185", "#FDA4AF", 1.5);
  } else {
    circ(c, x, y, 10, "#082D50", col, 1.5);
  }
  if (n.kind === "ap") {
    circ(c, x, y + 4, 1.5, col);
    for (const r of [4, 7]) {
      c.beginPath(); c.arc(x, y + 4, r, Math.PI * 1.2, Math.PI * 1.8);
      c.strokeStyle = col; c.lineWidth = 1.3; c.stroke();
    }
  } else if (n.kind === "relay") {
    c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 6, y); c.lineTo(x, y + 6); c.lineTo(x - 6, y); c.closePath();
    c.fillStyle = col; c.fill();
  } else if (n.kind === "valve") {
    c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x + 6, y + 5); c.lineTo(x + 6, y - 5); c.lineTo(x - 6, y + 5); c.closePath();
    c.strokeStyle = col; c.lineWidth = 1.4; c.stroke();
  } else if (n.kind === "strobe") {
    star(c, x, y, 6, emergency && Math.sin(t * 7) > 0 ? "#E11D48" : col);
  } else if (n.kind === "damper" || n.kind === "zone") {
    line(c, [[x - 6, y - 5], [x + 6, y + 5], [x + 6, y - 5], [x - 6, y + 5], [x - 6, y - 5]], col, 1.2);
  } else if (n.kind === "panel" || n.kind === "generator") {
    line(c, [[x + 2, y - 7], [x - 4, y + 1], [x + 3, y + 1], [x - 2, y + 7]], col, 1.8);
  } else if (n.kind === "fe") {
    txt(c, "FE", x, y, 8, col);
  } else if (n.kind === "pull") {
    c.fillStyle = col; c.fillRect(x - 4, y - 4, 8, 8);
    c.fillStyle = "#082D50"; c.fillRect(x - 2, y - 1, 4, 3);
  } else {
    circ(c, x, y, 4, undefined, col, 1.5);
  }

  let name = n.id;
  if (n.kind === "pull") name = "PULL";
  if (n.kind === "fe") name = "FE";
  if (n.kind === "strobe") name = "85 dB";
  if (n.kind === "damper") name = "SD";
  if (n.kind === "filter") name = "FILTER";
  if (n.kind === "rack") name = "";
  if (name && !compact) {
    const size = compact ? 12 : 9;
    // Place labels toward the inside of the building at outer edges.
    let lx = x, ly = y + 19;
    if (n.layer === "comms" && (Math.abs(y - 426) < 2 || Math.abs(y - 756) < 2)) { lx = x + 29; ly = y; }
    if (n.kind === "ap" && y < 200) { ly = y - 19; }
    if (n.kind === "strobe") { lx = x; ly = y + 19; }
    if (n.kind === "pull" || n.kind === "fe") { ly = y - 18; }
    if (n.id === "R-05") { lx = x - 28; ly = y; }
    label(c, name, lx, ly, col, size);
  }
  c.restore();
}

function drawRoute(c: C, path: P[], color: string, width: number, dash: number[] = [], offset = 0) {
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  line(c, path, "rgba(4,25,48,.8)", width + 4);
  c.lineDashOffset = offset;
  line(c, path, color, width, dash);
  c.restore();
}

function arrow(c: C, path: P[], u: number, color: string) {
  const p = along(path, u), q = along(path, Math.min(1, u + .008));
  if (p[0] === q[0] && p[1] === q[1]) return;
  c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
  line(c, [[-6, -5], [1, 0], [-6, 5]], color, 2.2); c.restore();
}

export type Frame = {
  layers: Layers;
  time: number;
  anim: number;
  flow: Flow;
  rainbow: boolean;
  hazards: boolean;
  uncertainty: boolean;
  baseline: boolean;
  constellation: boolean;
  command: boolean;
  mobile: boolean;
  compact: boolean;
  selected: Info | null;
  sprites: Sprites;
  effects: ExhibitEffect[];
  now: number;
  reduced: boolean;
  opacity?: Partial<Record<Layer, number>>;
};

export function drawDynamic(c: C, f: Frame) {
  const { layers: l, time, anim: t } = f;
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  const emergency = time >= 4 && time < 22;

  if (!l.animations) drawExhibitFootprints(c);

  const opacity = (id: Layer) => f.opacity?.[id] ?? (l[id] ? 1 : 0);
  const overlay = (id: Layer, draw: () => void) => {
    const alpha = opacity(id);
    if (alpha <= .001) return;
    c.save(); c.globalAlpha = alpha; draw(); c.restore();
  };
  overlay("power", () => drawPower(c, t));
  overlay("plumbing", () => drawPlumbing(c));
  overlay("fire", () => drawFire(c));
  overlay("comms", () => drawComms(c, t));

  if (f.hazards && f.flow !== "meetup") {
    const hazard = (x: number, y: number, w: number, h: number, name: string) => {
      c.save();
      c.fillStyle = "rgba(244,63,94,.22)"; c.fillRect(x, y, w, h);
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      for (let k = -h; k < w; k += 12) line(c, [[x + k, y + h], [x + k + h, y]], "rgba(253,164,175,.35)", 2);
      c.restore();
      c.strokeStyle = "#FB7185"; c.lineWidth = 1.2; c.strokeRect(x, y, w, h);
      label(c, name, x + w / 2, y + h / 2, "#FFE4E6", 10);
    };
    if (time >= 4) {
      hazard(1070, 406, 150, 40, "SMOKE · CLOSED");
      line(c, [[1064, 404], [1064, 448]], "#FFF1F2", 4);
    }
    if (time >= 12 && f.flow === "evacuation") {
      hazard(670, 850, 100, 46, "CLOSED");
      line(c, [[668, 846], [772, 846]], "#FFF1F2", 4);
    }
  }

  { // Live routes remain visible regardless of optional layers.
    const routes = routeSet(f.flow, time);
    drawRoute(c, routes.red, f.baseline ? "#FDBA74" : "#FF6B6B", f.baseline ? 5 : 3.5, [10, 6], -t * 30);
    for (const p of routes.extra) drawRoute(c, p, "rgba(56,189,248,.65)", 2.5);
    if (f.rainbow) {
      c.save(); c.lineJoin = "round"; c.lineCap = "round";
      line(c, routes.blue, "rgba(4,25,48,.85)", 9);
      let distance = 0;
      for (let j = 1; j < routes.blue.length; j++) {
        const start = routes.blue[j - 1], end = routes.blue[j];
        const len = Math.hypot(end[0] - start[0], end[1] - start[1]);
        const steps = Math.max(1, Math.ceil(len / 12));
        for (let i = 0; i < steps; i++) {
          const u = i / steps, v = (i + 1) / steps;
          const a: P = [start[0] + (end[0] - start[0]) * u, start[1] + (end[1] - start[1]) * u];
          const b: P = [start[0] + (end[0] - start[0]) * v, start[1] + (end[1] - start[1]) * v];
          const hue = ((distance + len * u) * .3 + t * 65) % 360;
          line(c, [a, b], "hsl(" + hue + " 95% 65%)", 5);
        }
        distance += len;
      }
      c.restore();
    } else {
      c.save(); c.shadowColor = "#22D3EE"; c.shadowBlur = f.mobile ? 4 : 10;
      drawRoute(c, routes.blue, "#38E8FF", 4.5);
      c.restore();
      line(c, routes.blue, "rgba(255,255,255,.8)", 1.3, [3, 15]);
    }
    for (let i = 0; i < 5; i++) {
      const u = (t * .16 + i / 5) % 1;
      arrow(c, routes.red, u, "#FFE4E6");
      arrow(c, routes.blue, u, "#F0FDFF");
      for (const [path, color] of [[routes.red, "255,107,107"], [routes.blue, "56,232,255"]] as [P[], string][]) {
        const pulse = (u + .1) % 1;
        const p = along(path, pulse);
        circ(c, p[0], p[1], 8, "rgba(" + color + ",.20)");
        circ(c, p[0], p[1], 3.2, "rgba(255,255,255,.95)");
      }
    }

    if (f.flow === "crowd") {
      CROWD.forEach((p, j) => {
        const count = f.mobile ? 5 : 9;
        for (let i = 0; i < count; i++) {
          const pos = along(p, (time / 22 + i / count + j * .07) % 1);
          circ(c, pos[0], pos[1], 4, "#BAE6FD", "#075985", 1);
        }
      });
    }
    const actors = actorPositions(f.flow, time);
    if (f.constellation) {
      line(c, [actors.red, actors.blue, actors.responder], "rgba(167,243,208,.8)", 1.5, [5, 5]);
    }
    const actor = (p: P, color: string, name: string) => {
      if (f.uncertainty) circ(c, p[0], p[1], 17 + (time >= 8 && time < 12 ? 5 : 0), "rgba(186,230,253,.07)", "rgba(224,242,254,.45)", 1);
      const pulse = (t * .9) % 1;
      circ(c, p[0], p[1], 9 + pulse * 10, undefined, color, 1.2);
      circ(c, p[0], p[1], 7, color, "#FFFFFF", 2);
      if (name === "PIERCE" || name.startsWith("SUPER SKY")) label(c, name, p[0], p[1] - 23, color, f.compact ? 13 : 10);
    };
    actor(actors.red, "#FF6B6B", "BASELINE");
    actor(actors.blue, "#38E8FF", "PIERCE");
    if (f.command) actor(actors.responder, "#FDE68A", "SUPER SKY · RESPONDER");
    if (f.flow === "meetup") {
      circ(c, 720, 300, 22 + Math.sin(t * 3) * 3, undefined, "#A7F3D0", 2);
    }
  }

  for (const n of NODES) if (n.layer) overlay(n.layer, () => drawNode(c, n, t, emergency, f.compact));

  // Keep architectural room names above engineering linework.
  drawRoomLabels(c, f.compact);

  // Illustrated exhibits stay above engineering lines, markers, and labels.
  overlay("animations", () => drawMuseumSprites(c, f.sprites, t, f.now, f.effects, f.reduced, f.mobile));

  if (f.selected) {
    const s = f.selected;
    const room = ROOMS.find(r => r.id === s.id || "ex-" + r.id === s.id);
    if (room) {
      c.save();
      c.strokeStyle = "rgba(255,255,255,.85)";
      c.lineWidth = 2;
      c.setLineDash([8, 5]);
      c.strokeRect(room.x + 5, room.y + 5, room.w - 10, room.h - 10);
      c.restore();
    } else {
      circ(c, s.x, s.y, 17, undefined, "#FFFFFF", 2);
      circ(c, s.x, s.y, 23, undefined, "rgba(255,255,255,.35)", 1);
    }
  }
  c.restore();
}

export function hitTest(x: number, y: number, layers: Layers, tolerance = 18): Info | null {
  let best: Info | null = null, distance = tolerance;
  for (const n of NODES) {
    if (!n.layer || !layers[n.layer]) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < distance) { best = n; distance = d; }
  }
  return best;
}

export { BW, BH, EXHIBITS };
