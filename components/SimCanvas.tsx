"use client";

import { useEffect, useRef } from "react";
import { sampleScenario } from "@/lib/playback";
import type { Scenario, Vec3 } from "@/lib/types";

type Mode = "venue" | "maritime" | "fec" | "cuas";

type Props = {
  scenario: Scenario;
  mode: Mode;
  time: number;
  showCep: boolean;
  showRoutes: boolean;
  showHazards: boolean;
  baseline?: boolean;
  deck?: "all" | 1 | 2 | 3;
  showCapacity?: boolean;
  showPerimeters?: boolean;
  commandView?: boolean;
  constellation?: boolean;
};

function project(p: Vec3 | number[], w: number, h: number, pad: number) {
  const x = Array.isArray(p) ? p[0] : 0;
  const y = Array.isArray(p) ? p[1] : 0;
  const sx = pad + (x / 120) * (w - pad * 2);
  const sy = pad + (y / 80) * (h - pad * 2);
  return { x: sx, y: sy };
}

function poly(ctx: CanvasRenderingContext2D, pts: number[][], w: number, h: number, pad: number) {
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const p = project(pt, w, h, pad);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

export function SimCanvas({
  scenario,
  mode,
  time,
  showCep,
  showRoutes,
  showHazards,
  baseline = false,
  deck = "all",
  showCapacity = true,
  showPerimeters = true,
  commandView = false,
  constellation = false,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const visible = useRef(true);
  const propsRef = useRef({
    scenario,
    mode,
    time,
    showCep,
    showRoutes,
    showHazards,
    baseline,
    deck,
    showCapacity,
    showPerimeters,
    commandView,
    constellation,
  });
  propsRef.current = {
    scenario,
    mode,
    time,
    showCep,
    showRoutes,
    showHazards,
    baseline,
    deck,
    showCapacity,
    showPerimeters,
    commandView,
    constellation,
  };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const io = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
    });
    io.observe(canvas);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const {
        scenario,
        mode,
        time,
        showCep,
        showRoutes,
        showHazards,
        baseline,
        deck,
        showPerimeters,
        commandView,
        constellation,
      } = propsRef.current;
      if (!visible.current || document.hidden) {
        frame.current = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2);
      const cssW = canvas.clientWidth || 640;
      const cssH = Math.round(cssW * (2 / 3));
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = cssW;
      const h = cssH;
      const pad = 18;
      const sample = sampleScenario(scenario, time);

      ctx.clearRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0b1220");
      g.addColorStop(1, "#070b14");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      if (mode === "maritime") {
        ctx.translate(w / 2, h / 2);
        ctx.rotate(((sample.list || 0) * Math.PI) / 180 / 6);
        ctx.translate(-w / 2, -h / 2);
      }

      ctx.strokeStyle = "rgba(148,176,214,0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= 120; x += 10) {
        const a = project([x, 0, 0], w, h, pad);
        const b = project([x, 80, 0], w, h, pad);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let y = 0; y <= 80; y += 10) {
        const a = project([0, y, 0], w, h, pad);
        const b = project([120, y, 0], w, h, pad);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (scenario.hull) {
        poly(ctx, scenario.hull.outline, w, h, pad);
        ctx.fillStyle = "rgba(34,211,238,0.05)";
        ctx.fill();
        ctx.strokeStyle = "rgba(34,211,238,0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (mode === "fec" && showPerimeters && scenario.zones) {
        const colors = ["rgba(16,185,129,0.10)", "rgba(245,158,11,0.08)", "rgba(34,211,238,0.06)"];
        scenario.zones.forEach((z, i) => {
          poly(ctx, z.polygon, w, h, pad);
          ctx.fillStyle = colors[i] || colors[2];
          ctx.fill();
          ctx.strokeStyle = "rgba(248,250,252,0.18)";
          ctx.stroke();
        });
      }

      if (showHazards) {
        for (const hz of scenario.hazards) {
          if (!(sample.discrete.active_hazards || []).includes(hz.id)) continue;
          poly(ctx, hz.polygon, w, h, pad);
          ctx.fillStyle = "rgba(245,158,11,0.18)";
          ctx.fill();
          ctx.strokeStyle = "#F59E0B";
          ctx.stroke();
        }
      }

      for (const b of scenario.barriers) {
        if (!(sample.discrete.active_barriers || []).includes(b.id) && mode !== "cuas") continue;
        if (b.polygon) {
          poly(ctx, b.polygon, w, h, pad);
          ctx.fillStyle = "rgba(148,163,184,0.12)";
          ctx.fill();
          ctx.strokeStyle = "rgba(248,250,252,0.28)";
          ctx.stroke();
        }
        if (b.line) {
          const a = project(b.line[0], w, h, pad);
          const c = project(b.line[1], w, h, pad);
          ctx.strokeStyle = "#F59E0B";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = "rgba(148,176,214,0.22)";
      ctx.lineWidth = 1;
      for (const e of scenario.edges) {
        const aN = scenario.nodes.find((n) => n.id === e.from);
        const bN = scenario.nodes.find((n) => n.id === e.to);
        if (!aN || !bN) continue;
        const a = project(aN.position, w, h, pad);
        const b = project(bN.position, w, h, pad);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (showRoutes) {
        const active = baseline
          ? scenario.routes.slice(0, 1).map((r) => r.id)
          : sample.discrete.active_routes || [];
        for (const r of scenario.routes) {
          if (!active.includes(r.id)) continue;
          ctx.strokeStyle = baseline ? "rgba(148,163,184,0.85)" : "#22D3EE";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          r.points.forEach((pt, i) => {
            const p = project(pt, w, h, pad);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        }
      }

      if (mode === "cuas" && sample.discrete.cones) {
        for (const cone of sample.discrete.cones) {
          const origin = project(cone.origin, w, h, pad);
          const rangePx = (cone.range_m / 120) * (w - pad * 2);
          const bearing = ((cone.bearing_deg - 90) * Math.PI) / 180;
          const half = (cone.half_angle_deg * Math.PI) / 180;
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y);
          ctx.arc(origin.x, origin.y, rangePx, bearing - half, bearing + half);
          ctx.closePath();
          ctx.fillStyle = "rgba(34,211,238,0.10)";
          ctx.fill();
          ctx.strokeStyle = "rgba(34,211,238,0.45)";
          ctx.stroke();
        }
      }

      for (const n of scenario.nodes) {
        if (mode === "maritime" && deck !== "all") {
          const z = n.position[2];
          const deckZ = deck === 1 ? 0 : deck === 2 ? 3 : 6;
          if (n.type !== "lifeboat" && n.type !== "reference" && Math.abs(z - deckZ) > 0.1) continue;
        }
        const p = project(n.position, w, h, pad);
        ctx.fillStyle = n.type === "exit" || n.type === "lifeboat" || n.type === "muster" ? "#10B981" : n.type === "receiver" ? "#22D3EE" : "#94A3B8";
        ctx.beginPath();
        ctx.arc(p.x, p.y, n.type === "receiver" ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (mode === "fec" && scenario.sensors) {
        for (const s of scenario.sensors) {
          const p = project(s.position, w, h, pad);
          ctx.strokeStyle = "#22D3EE";
          ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
        }
      }

      if (mode === "cuas") {
        for (const n of scenario.nodes.filter((n) => n.type === "candidate")) {
          const selected = sample.discrete.disambiguation?.selected_candidate_id === n.id;
          const inGate = sample.discrete.disambiguation?.candidate_ids.includes(n.id);
          const p = project(n.position, w, h, pad);
          ctx.fillStyle = selected ? "#10B981" : inGate ? "#F59E0B" : "#64748B";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const actor of scenario.actors) {
        const state = sample.actors[actor.id];
        if (!state) continue;
        if (mode === "maritime" && deck !== "all") {
          const deckZ = deck === 1 ? 0 : deck === 2 ? 3 : 6;
          if (Math.abs(state.position[2] - deckZ) > 1.6 && state.status !== "embarked") continue;
        }
        const offset = actor.render_offset || [0, 0, 0];
        const p = project(
          [state.position[0] + offset[0], state.position[1] + offset[1], state.position[2]],
          w,
          h,
          pad,
        );
        if (showCep) {
          const r = (state.cep_m / 120) * (w - pad * 2);
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(8, r), 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(34,211,238,0.35)";
          ctx.stroke();
        }
        ctx.fillStyle = actor.color || "#22D3EE";
        ctx.beginPath();
        ctx.arc(p.x, p.y, commandView && actor.id === "responder" ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (constellation) {
        ctx.strokeStyle = "rgba(16,185,129,0.7)";
        ctx.setLineDash([4, 4]);
        const pts = scenario.actors
          .map((a) => sample.actors[a.id])
          .filter(Boolean)
          .map((s) => project(s!.position, w, h, pad));
        if (pts.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      ctx.restore();

      ctx.fillStyle = "rgba(248,250,252,0.78)";
      ctx.font = "11px Geist Mono, ui-monospace, monospace";
      ctx.fillText(sample.discrete.title, 16, 20);
      if (mode === "maritime") {
        ctx.fillStyle = "#F59E0B";
        ctx.fillText(`LIST ${sample.list.toFixed(1)}°   TRIM ${sample.trim.toFixed(1)}°`, 16, h - 14);
      }
      if (mode === "cuas") {
        ctx.fillStyle = "#22D3EE";
        ctx.fillText("PASSIVE RECEIVE-ONLY  ·  RF TX 0", 16, h - 14);
      }
      frame.current = requestAnimationFrame(draw);
    };

    frame.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame.current);
  }, []);

  return (
    <div className="sim-stage">
      <canvas ref={ref} aria-label={scenario.title} role="img" />
    </div>
  );
}
