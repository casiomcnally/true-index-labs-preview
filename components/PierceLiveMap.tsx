"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from "react";
import { insidePolygon, type Graph, type GNode, type Pin, type Point, type Route, type Venue } from "@/lib/pierceLive";

export type Star = { id: string; name: string; node: string; color: string; child?: boolean; target?: string };
export type MapMode = "navigate" | "fire" | "pin";

type Props = {
  venue: Venue; graph: Graph; floor: number; view: "2d" | "3d";
  route: Route | null; baseline?: Route | null;
  extraRoutes?: { id: string; route: Route | null; color: string }[];
  you: Point | null; stars: Star[]; pins: Pin[]; fire: string | null;
  emergency: boolean; mode: MapMode; destination?: string;
  onNode: (id: string) => void;
  onPoint: (x: number, y: number) => void;
  onStar: (id: string) => void;
  compact?: boolean;
};

function splitLabel(name: string): string[] {
  if (name.length <= 12) return [name];
  const words = name.split(" ");
  if (words.length === 1) return [name];
  let best = 1, score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
    const s = Math.max(a.length, b.length);
    if (s < score) { score = s; best = i; }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

const ICONS: Partial<Record<GNode["category"], string>> = {
  restroom: "WC", food: "FOOD", aid: "+", exit: "EXIT", services: "INFO", attraction: "",
};

export function PierceLiveMap(props: Props) {
  const { venue: v, graph: g, floor, view, route, baseline, extraRoutes = [], you, stars, pins, fire, emergency, mode, destination, compact = false } = props;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const [cam, setCam] = useState({ tilt: view === "3d" ? 1 : 0, angle: view === "3d" ? -24 : 0 });
  const camRef = useRef(cam);
  camRef.current = cam;
  const [orbit, setOrbit] = useState({ angle: -24, tilt: 1 });
  const drag = useRef<{ x: number; y: number; angle: number; active: boolean; id: number } | null>(null);
  const suppress = useRef(false);

  useEffect(() => {
    if (view === "3d") setOrbit({ angle: -24, tilt: 1 });
  }, [view]);

  useEffect(() => {
    const from = camRef.current;
    const to = view === "3d" ? { tilt: orbit.tilt, angle: orbit.angle } : { tilt: 0, angle: 0 };
    if (drag.current?.active) {
      setCam(to);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || (from.tilt === to.tilt && from.angle === to.angle)) {
      setCam(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 380);
      const e = 1 - Math.pow(1 - t, 3);
      setCam({ tilt: from.tilt + (to.tilt - from.tilt) * e, angle: from.angle + (to.angle - from.angle) * e });
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view, orbit]);

  const rad = cam.angle * Math.PI / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const flat = 1 - 0.25 * cam.tilt;
  const cy = 160 - 8 * cam.tilt;
  let extentX = 1, extentY = 1;
  for (const [x, y] of v.outline) {
    const dx = x - 200, dy = y - 160;
    extentX = Math.max(extentX, Math.abs(dx * cos - dy * sin));
    extentY = Math.max(extentY, Math.abs(dx * sin + dy * cos));
  }
  const fit3d = Math.min(1.08, 184 / extentX, 116 / (extentY * 0.75));
  const blend = Math.min(1, cam.tilt);
  const scale = 1 + (fit3d - 1) * blend;

  function project(x: number, y: number, z = 0): [number, number] {
    const dx = x - 200, dy = y - 160;
    return [
      200 + (dx * cos - dy * sin) * scale,
      cy + (dx * sin + dy * cos) * scale * flat - z * cam.tilt,
    ];
  }
  function unproject(e: MouseEvent<SVGElement>): [number, number] | null {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(matrix.inverse());
    const rx = (p.x - 200) / scale;
    const ry = (p.y - cy) / (scale * flat);
    return [200 + rx * cos + ry * sin, 160 - rx * sin + ry * cos];
  }
  const pts = (arr: [number, number][], z = 0) => arr.map(([x, y]) => project(x, y, z).map(n => n.toFixed(2)).join(",")).join(" ");
  const line = (a: Point | [number, number], b: Point | [number, number], z = 0) => {
    const p = Array.isArray(a) ? project(a[0], a[1], z) : project(a.x, a.y, z);
    const q = Array.isArray(b) ? project(b[0], b[1], z) : project(b.x, b.y, z);
    return `M${p[0].toFixed(2)},${p[1].toFixed(2)} L${q[0].toFixed(2)},${q[1].toFixed(2)}`;
  };

  function routePath(r: Route | null | undefined) {
    if (!r) return "";
    let d = "";
    for (let i = 1; i < r.nodes.length; i++) {
      const a = g.nodes[r.nodes[i - 1]], b = g.nodes[r.nodes[i]];
      if (!a || !b || a.floor !== floor || b.floor !== floor) continue;
      const za = a.room ? 3 : 1, zb = b.room ? 3 : 1;
      const p = project(a.x, a.y, za), q = project(b.x, b.y, zb);
      d += `M${p[0].toFixed(2)},${p[1].toFixed(2)}L${q[0].toFixed(2)},${q[1].toFixed(2)}`;
    }
    return d;
  }

  function pointerDown(e: PointerEvent<SVGSVGElement>) {
    suppress.current = false;
    if (view !== "3d" || compact || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, angle: orbit.angle, active: false, id: e.pointerId };
  }
  function pointerMove(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      d.active = true;
      suppress.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.active) {
      const angle = d.angle + dx * 0.35;
      setOrbit(o => ({ ...o, angle }));
      setCam(c => ({ ...c, angle }));
    }
  }
  function pointerUp() { drag.current = null; }

  function mapClick(e: MouseEvent<SVGSVGElement>) {
    if (suppress.current) { suppress.current = false; e.stopPropagation(); return; }
    if (mode !== "pin") return;
    const p = unproject(e);
    if (p) props.onPoint(p[0], p[1]);
  }

  function activate(id: string, e?: { stopPropagation: () => void }) {
    if (suppress.current) { suppress.current = false; return; }
    if (mode === "pin") return; // Let the SVG handle the exact tapped coordinates.
    e?.stopPropagation();
    props.onNode(id);
  }
  function key(e: KeyboardEvent<SVGGElement>, id: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (mode === "pin") {
        const n = g.nodes[id];
        props.onPoint(n.x, n.y);
      } else props.onNode(id);
    }
  }

  const floorNodes = Object.values(g.nodes).filter(n => n.floor === floor);
  const rooms = floorNodes.filter(n => n.room).sort((a, b) => project(a.x, a.y)[1] - project(b.x, b.y)[1]);
  const corridors = g.edges.filter(e => e.kind === "walk" && g.nodes[e.a].floor === floor && g.nodes[e.b].floor === floor && !g.nodes[e.a].room && !g.nodes[e.b].room && g.nodes[e.a].category !== "pin" && g.nodes[e.b].category !== "pin");
  const is3d = cam.tilt > 0.01;

  function slab(outline: [number, number][], top: number, bottom: number, fill: string, side: string, stroke = "#BAE6FD") {
    return (
      <>
        {is3d && outline.map((a, i) => {
          const b = outline[(i + 1) % outline.length];
          return <polygon key={i} points={[project(a[0], a[1], top), project(b[0], b[1], top), project(b[0], b[1], bottom), project(a[0], a[1], bottom)].map(p => p.join(",")).join(" ")} fill={side} stroke={side} strokeWidth=".6" />;
        })}
        <polygon points={pts(outline, top)} fill={fill} stroke={stroke} strokeWidth={compact ? 1.5 : 1.8} strokeLinejoin="round" />
      </>
    );
  }

  function wall(a: [number, number], b: [number, number], h: number, fill: string, k: string) {
    const p = [project(a[0], a[1], 2), project(b[0], b[1], 2), project(b[0], b[1], h), project(a[0], a[1], h)];
    return <polygon key={k} points={p.map(q => q.join(",")).join(" ")} fill={fill} stroke="#BAE6FD" strokeWidth=".8" strokeOpacity=".8" />;
  }

  const fireNode = fire ? g.nodes[fire] : null;
  const transitions: { id: string; to: number }[] = [];
  if (route) {
    for (let i = 1; i < route.nodes.length; i++) {
      const a = g.nodes[route.nodes[i - 1]], b = g.nodes[route.nodes[i]];
      if (a.floor === floor && b.floor !== floor) transitions.push({ id: a.id, to: b.floor });
      if (b.floor === floor && a.floor !== floor) transitions.push({ id: b.id, to: a.floor });
    }
  }

  // Offset markers that share a location so each remains tappable.
  const markerCounts: Record<string, number> = {};
  function markerPosition(p: Point) {
    const k = `${Math.round(p.x / 8)}:${Math.round(p.y / 8)}`;
    const count = markerCounts[k] || 0;
    markerCounts[k] = count + 1;
    const offsets = [[0, 0], [17, 0], [-17, 0], [0, 17], [17, 17], [-17, 17], [30, -8], [-30, -8]];
    const o = offsets[count % offsets.length];
    const base = project(p.x, p.y, 5);
    return [base[0] + o[0], base[1] + o[1]] as [number, number];
  }

  return (
    <div className={"ppl-map" + (compact ? " ppl-map-compact" : "")}>
      <svg
        ref={svgRef}
        viewBox="0 0 400 320"
        className={"ppl-svg" + (view === "3d" ? " is-3d" : "") + (mode !== "navigate" ? " is-placing" : "")}
        role="group"
        aria-label={`${v.name}, ${v.floors[floor].short}, ${view === "3d" ? "3D cutaway" : "2D blueprint"}`}
        data-testid={compact ? "ppl-mini-map" : "ppl-map"}
        data-view={view}
        data-floor={floor}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        onClickCapture={e => {
          if (suppress.current) {
            suppress.current = false;
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onClick={mapClick}
      >
        <defs>
          <pattern id={`${uid}-grid`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" stroke="#BAE6FD" strokeOpacity=".12" strokeWidth=".7" />
          </pattern>
          <pattern id={`${uid}-major`} width="64" height="64" patternUnits="userSpaceOnUse">
            <rect width="64" height="64" fill={`url(#${uid}-grid)`} />
            <path d="M64 0H0V64" fill="none" stroke="#BAE6FD" strokeOpacity=".13" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="320" fill="var(--ppl-map-bg, #1d2634)" />
        <rect width="400" height="320" fill={`url(#${uid}-major)`} />

        {v.id === "harborview-district" && (
          <g pointerEvents="none" opacity=".55">
            {[40, 80, 120, 160, 200, 240, 280].map(y => (
              <path key={y} d={`M365 ${y} q8 -5 16 0 t16 0`} fill="none" stroke="#60A5FA" strokeWidth="1.2" />
            ))}
          </g>
        )}

        {is3d && floor > 0 && (
          <g opacity={cam.tilt * .65} pointerEvents="none">
            <polygon points={pts(v.outline, -30)} fill="#24364e" stroke="#60A5FA" strokeOpacity=".55" strokeWidth="1" />
            {v.outline.filter((_, i) => i % 2 === 0).map((p, i) => <path key={i} d={line(p, p, 0)} stroke="#60A5FA" />)}
            {[v.outline[1], v.outline[Math.floor(v.outline.length / 2)], v.outline[v.outline.length - 2]].map((p, i) => {
              const a = project(p[0], p[1], -30), b = project(p[0], p[1], -10);
              return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#60A5FA" strokeDasharray="2 3" />;
            })}
          </g>
        )}
        <g pointerEvents="none">{slab(v.outline, 0, -12, "#27445c", "#20344a", "#E0F2FE")}</g>

        <g pointerEvents="none">
          {corridors.map((e, i) => <path key={i} d={line(g.nodes[e.a], g.nodes[e.b])} stroke="#BAE6FD" strokeOpacity=".25" strokeWidth="1" strokeDasharray="3 3" fill="none" />)}
        </g>

        {rooms.map(n => {
          const r = n.room!;
          const corners: [number, number][] = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
          const selected = destination === n.id;
          const burning = emergency && fire === n.id;
          const fill = burning ? "#7f1d1d" : selected ? "#164e78" : n.category === "exit" ? "#0b3d4c" : "#0b3654";
          const edges = corners.map((a, i) => {
            const b = corners[(i + 1) % 4];
            return { a, b, depth: (project(a[0], a[1])[1] + project(b[0], b[1])[1]) / 2, i };
          }).sort((a, b) => a.depth - b.depth);
          const h = n.category === "exit" ? 13 : 21;
          return (
            <g key={n.id} className="ppl-room" role="button" tabIndex={compact ? -1 : 0}
              aria-label={`${mode === "fire" ? "Move fire to" : mode === "pin" ? "Drop pin at" : "Route to"} ${n.name}, ${v.floors[floor].short}`}
              data-testid={compact ? undefined : `ppl-room-${n.id}`}
              onClick={e => activate(n.id, e)} onKeyDown={e => key(e, n.id)}>
              <polygon points={pts(corners, 2)} fill={fill} stroke={selected ? "#60A5FA" : "#BAE6FD"} strokeWidth={selected ? 2 : 1} />
              {is3d && <g pointerEvents="none" opacity={Math.min(1, cam.tilt * 1.5)}>
                {edges.slice(0, 2).map(e => wall(e.a, e.b, h, burning ? "#991b1b" : "#164d70", `b${e.i}`))}
              </g>}
              <g pointerEvents="none">
                {n.name === "Central Rotunda" || n.name === "Main Pool" || n.name === "Midship Atrium" ? (
                  <polygon points={pts(Array.from({ length: 24 }, (_, i) => {
                    const a = i / 24 * Math.PI * 2;
                    return [n.x + Math.cos(a) * 34, n.y + Math.sin(a) * 36] as [number, number];
                  }), 3)} fill="none" stroke="#BAE6FD" strokeOpacity=".35" strokeWidth="1" />
                ) : null}
                {ICONS[n.category] && !compact && !is3d && (() => {
                  const p = project(n.x, r.y + 15, 4);
                  return <text x={p[0]} y={p[1]} textAnchor="middle" className="ppl-room-kind" fill={n.category === "exit" ? "#86efac" : "#93c5fd"}>{ICONS[n.category]}</text>;
                })()}
              </g>
              {is3d && <g pointerEvents="none" opacity={Math.min(1, cam.tilt * 1.5)}>
                {edges.slice(2).map(e => wall(e.a, e.b, 8, burning ? "#991b1b" : "#0e4263", `f${e.i}`))}
              </g>}
            </g>
          );
        })}

        <g>
          {corridors.map((e, i) => {
            const a = g.nodes[e.a], b = g.nodes[e.b];
            return <path key={i} d={line(a, b)} stroke="transparent" strokeWidth="13" fill="none" className="ppl-corridor"
              onClick={ev => {
                if (mode === "pin") return;
                ev.stopPropagation();
                const p = unproject(ev);
                let chosen = a;
                if (p) {
                  // Choose the nearest corridor node along this segment.
                  chosen = Math.hypot(p[0] - a.x, p[1] - a.y) <= Math.hypot(p[0] - b.x, p[1] - b.y) ? a : b;
                }
                activate(chosen.id);
              }}>
              <title>{a.name}</title>
            </path>;
          })}
        </g>

        {floorNodes.filter(n => n.category === "stairs" || n.category === "elevator").map(n => {
          const p = project(n.x, n.y, 3);
          return (
            <g key={n.id} role="button" tabIndex={compact ? -1 : 0}
              aria-label={`${mode === "fire" ? "Move fire to" : "Route to"} ${n.name}, ${v.floors[floor].short}`}
              data-testid={compact ? undefined : `ppl-node-${n.id}`}
              className="ppl-connector" onClick={e => activate(n.id, e)} onKeyDown={e => key(e, n.id)}>
              <rect x={p[0] - 9} y={p[1] - 9} width="18" height="18" rx="2"
                fill={emergency && n.category === "elevator" ? "#7f1d1d" : "#062348"} stroke="#E0F2FE" strokeWidth="1" />
              {n.category === "stairs" ? (
                <path d={`M${p[0] - 5} ${p[1] + 4}h3v-3h3v-3h3v-3h2`} fill="none" stroke="#E0F2FE" strokeWidth="1.2" pointerEvents="none" />
              ) : (
                <text x={p[0]} y={p[1] + 3} textAnchor="middle" fontSize="8" fill="#E0F2FE" pointerEvents="none">{emergency ? "×" : "↕"}</text>
              )}
            </g>
          );
        })}

        <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {emergency && baseline && <path d={routePath(baseline)} stroke="#f87171" strokeWidth="3" strokeDasharray="5 5" opacity=".95" data-testid={compact ? undefined : "ppl-baseline"} />}
          {extraRoutes.map(er => er.route && <path key={er.id} d={routePath(er.route)} stroke={er.color} strokeWidth="3.5" className="ppl-route" data-testid={compact ? "ppl-meetup-route" : undefined} />)}
          {route && <>
            <path d={routePath(route)} stroke="#062348" strokeWidth="8" opacity=".8" />
            <path d={routePath(route)} stroke="#60A5FA" strokeWidth="4" className="ppl-route" data-testid={compact ? undefined : "ppl-route"} data-nodes={route.nodes.join(",")} />
          </>}
          {transitions.map((t, i) => {
            const n = g.nodes[t.id], p = project(n.x, n.y, 4);
            return <circle key={i} cx={p[0]} cy={p[1]} r="12" stroke="#60A5FA" strokeWidth="2" />;
          })}
        </g>

        {emergency && fireNode && fireNode.floor === floor && (() => {
          const p = project(fireNode.x, fireNode.y, 5);
          return (
            <g pointerEvents="none" data-testid={compact ? undefined : "ppl-fire"} data-node={fireNode.id}>
              {fireNode.room && <polygon points={pts([[fireNode.room.x, fireNode.room.y], [fireNode.room.x + fireNode.room.w, fireNode.room.y], [fireNode.room.x + fireNode.room.w, fireNode.room.y + fireNode.room.h], [fireNode.room.x, fireNode.room.y + fireNode.room.h]], 4)} fill="#DC2626" fillOpacity=".4" stroke="#f87171" strokeWidth="2" />}
              <circle cx={p[0]} cy={p[1]} r="27" fill="#DC2626" fillOpacity=".32" stroke="#DC2626" strokeWidth="1.5" className="ppl-pulse" />
              <circle cx={p[0] - 9} cy={p[1] - 15} r="9" fill="#cbd5e1" opacity=".35" />
              <circle cx={p[0] + 2} cy={p[1] - 22} r="11" fill="#cbd5e1" opacity=".28" />
              <circle cx={p[0]} cy={p[1]} r="12" fill="#DC2626" stroke="#fee2e2" strokeWidth="1.5" />
              <path d={`M${p[0]} ${p[1] - 8}c2 5 7 6 6 11a6 6 0 0 1-12 0c0-4 3-5 3-8 2 2 2 3 3 3 1-2 0-4 0-6z`} fill="#fff7ed" />
            </g>
          );
        })()}

        <g pointerEvents="none">
          {rooms.map(n => {
            const center = project(n.x, n.y, 4);
            const labels = splitLabel(n.name);
            const width = Math.max(...labels.map(l => l.length)) * 5.8 + 8;
            const height = labels.length * 12 + 5;
            return (
              <g key={n.id}>
                <rect x={center[0] - width / 2} y={center[1] - 5 - height / 2} width={width} height={height} rx="3"
                  fill={emergency && fire === n.id ? "#7f1d1d" : destination === n.id ? "#164e78" : "#0b3654"} fillOpacity=".88" />
                {labels.map((l, i) => (
                  <text key={i} x={center[0]} y={center[1] - 5 + (i - (labels.length - 1) / 2) * 12}
                    textAnchor="middle" dominantBaseline="middle" className="ppl-room-label">{l}</text>
                ))}
              </g>
            );
          })}
        </g>

        {pins.filter(p => p.floor === floor).map(pin => {
          const p = project(pin.x, pin.y, 5);
          return (
            <g key={pin.id} role="button" tabIndex={compact ? -1 : 0} aria-label={`Route to pin ${pin.name}`} className="ppl-marker"
              data-testid={compact ? undefined : "ppl-map-pin"}
              onClick={e => { if (mode !== "pin") { e.stopPropagation(); props.onNode(pin.id); } }}
              onKeyDown={e => key(e, pin.id)}>
              <path d={`M${p[0]} ${p[1] + 3}c-2-5-10-9-10-15a10 10 0 0 1 20 0c0 6-8 10-10 15z`} fill="#fbbf24" stroke="#062348" strokeWidth="1.5" />
              <circle cx={p[0]} cy={p[1] - 12} r="3" fill="var(--ppl-map-bg, #1d2634)" />
              <title>{pin.name}</title>
            </g>
          );
        })}

        {you && you.floor === floor && (() => {
          const p = markerPosition(you.x === 93 || you.x === 199 || you.x === 305 ? (you.y === 91 || you.y === 229 ? { ...you, x: you.x - 25, y: you.y + 27 } : you) : you);
          return (
            <g pointerEvents="none" data-testid={compact ? undefined : "ppl-you"} data-x={you.x.toFixed(2)} data-y={you.y.toFixed(2)} data-floor={you.floor}>
              <circle cx={p[0]} cy={p[1]} r="13" fill="#60A5FA" opacity=".3" />
              <circle cx={p[0]} cy={p[1]} r="9" fill="#2563eb" stroke="#F7F4ED" strokeWidth="2" />
              <text x={p[0]} y={p[1] + 2.5} textAnchor="middle" fontSize="7" fontWeight="700" fill="#F7F4ED">YOU</text>
            </g>
          );
        })()}

        {stars.filter(s => g.nodes[s.node]?.floor === floor).map(s => {
          const n = g.nodes[s.node];
          // Place stationary stars below the room label to keep labels readable.
          const pos = n.room ? { x: n.x + 25, y: n.y + 27, floor: n.floor } : n;
          const p = markerPosition(pos);
          return (
            <g key={s.id} className="ppl-marker" role="button" tabIndex={compact ? -1 : 0}
              aria-label={`Route to ${s.name}`} data-testid={compact ? undefined : `ppl-map-star-${s.id}`}
              onClick={e => {
                if (mode === "pin") return;
                e.stopPropagation();
                if (mode === "fire") props.onNode(s.node);
                else props.onStar(s.id);
              }}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); props.onStar(s.id); } }}>
              <circle cx={p[0]} cy={p[1]} r="10" fill={s.color} stroke="#062348" strokeWidth="1.5" />
              <text x={p[0]} y={p[1] + 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#06152b" pointerEvents="none">{s.name.slice(0, 1).toUpperCase()}</text>
              <title>{[s.name, n.name].join(" · ")}</title>
            </g>
          );
        })}

        {!compact && <g pointerEvents="none">
          <text x="10" y="312" fill="#BAE6FD" fontSize="8" fontFamily="monospace">{v.floors[floor].short.toUpperCase()} · 100 FT</text>
          <text x="388" y="15" textAnchor="end" fill="#E0F2FE" fontSize="9" fontFamily="monospace">N ↑</text>
        </g>}
      </svg>
      {!compact && view === "3d" && (
        <div className="ppl-orbit" role="group" aria-label="3D camera controls">
          <button type="button" aria-label="Rotate left" onClick={() => setOrbit(o => ({ ...o, angle: o.angle - 30 }))}>↶</button>
          <button type="button" aria-label="Rotate right" onClick={() => setOrbit(o => ({ ...o, angle: o.angle + 30 }))}>↷</button>
          <button type="button" aria-label="Change tilt" onClick={() => setOrbit(o => ({ ...o, tilt: o.tilt === 1 ? .65 : o.tilt === .65 ? 1.15 : 1 }))}>Tilt</button>
        </div>
      )}
    </div>
  );
}

export function pointInsideVenue(v: Venue, x: number, y: number) {
  return insidePolygon(x, y, v.outline);
}
