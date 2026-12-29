"use client";
import { isPageScrolling } from "@/lib/scrollActivity";

import { useEffect, useRef } from "react";
import { sampleScenario } from "@/lib/playback";
import type { Scenario, Vec3 } from "@/lib/types";
import { BlueprintSimCanvas } from "@/components/BlueprintSimCanvas";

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
  onRoutesChange?: (show: boolean) => void;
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

function mapActorColor(raw?: string): string {
  if (!raw) return "#1D4ED8";
  const lower = raw.toLowerCase();
  if (lower === "#22d3ee" || lower === "#38bdf8" || lower === "#06b6d4") return "#1D4ED8";
  if (lower === "#10b981" || lower === "#34d399") return "#059669";
  if (lower === "#f59e0b" || lower === "#fbbf24") return "#B45309";
  if (lower === "#fb7185" || lower === "#f43f5e" || lower === "#ef4444") return "#DC2626";
  if (lower === "#f8fafc" || lower === "#e2e8f0" || lower === "#ffffff") return "#111315";
  return raw;
}

function drawHudTag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  const night = document.documentElement.dataset.theme === "night";
  ctx.font = "500 11px Geist Mono, ui-monospace, monospace";
  const metrics = ctx.measureText(text);
  const padX = 8;
  const boxH = 22;
  const boxW = metrics.width + padX * 2;
  ctx.fillStyle = night ? "rgba(29, 38, 52, 0.94)" : "rgba(249, 246, 240, 0.94)";
  ctx.fillRect(x, y - 15, boxW, boxH);
  ctx.strokeStyle = night ? "rgba(232,229,220,0.12)" : "#D9D2C5";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y - 15, boxW, boxH);
  ctx.fillStyle = night
    ? ({ "#111315": "#F3F4F6", "#1D4ED8": "#83AEFF", "#B45309": "#F5C46B" } as Record<string, string>)[color] || color
    : color;
  ctx.fillText(text, x + padX, y);
}

export function SimCanvas(props: Props) {
  if (props.mode === "venue") return <BlueprintSimCanvas {...props} />;
  return <LegacySimCanvas {...props} />;
}

function LegacySimCanvas({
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
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cachedWidth = canvas.clientWidth;
    const ro = new ResizeObserver(() => { cachedWidth = canvas.clientWidth; });
    ro.observe(canvas);
    let lastDraw = 0;
    const sync = () => {
      if (visible.current && !document.hidden) {
        if (!frame.current) frame.current = requestAnimationFrame(draw);
      } else if (frame.current) {
        cancelAnimationFrame(frame.current);
        frame.current = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      sync();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", sync);

    const draw = (now: number) => {
      frame.current = 0;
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
      if (!visible.current || document.hidden) return;
      const mobile = window.innerWidth < 800;
      if (mobile && now - lastDraw < (isPageScrolling() ? 100 : 1000 / 30)) {
        frame.current = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      const cssW = cachedWidth || 640;
      const cssH = canvas.closest(".hero-map-stage") ? (cssW < 720 ? 420 : 520) : Math.round(cssW * (2 / 3));
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = cssW;
      const h = cssH;
      const pad = 20;
      const sample = sampleScenario(scenario, time);

      ctx.clearRect(0, 0, w, h);
      const night = document.documentElement.dataset.theme === "night";
      ctx.fillStyle = night ? "#151C26" : "#F1EDE4";
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      if (mode === "maritime") {
        ctx.translate(w / 2, h / 2);
        ctx.rotate(((sample.list || 0) * Math.PI) / 180 / 6);
        ctx.translate(-w / 2, -h / 2);
      }

      // Architectural CAD drafting grid
      for (let x = 0; x <= 120; x += 10) {
        const a = project([x, 0, 0], w, h, pad);
        const b = project([x, 80, 0], w, h, pad);
        ctx.strokeStyle = night ? (x % 20 === 0 ? "rgba(232,229,220,0.09)" : "rgba(232,229,220,0.04)") : x % 20 === 0 ? "rgba(17, 19, 21, 0.10)" : "rgba(17, 19, 21, 0.045)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let y = 0; y <= 80; y += 10) {
        const a = project([0, y, 0], w, h, pad);
        const b = project([120, y, 0], w, h, pad);
        ctx.strokeStyle = night ? (y % 20 === 0 ? "rgba(232,229,220,0.09)" : "rgba(232,229,220,0.04)") : y % 20 === 0 ? "rgba(17, 19, 21, 0.10)" : "rgba(17, 19, 21, 0.045)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (scenario.hull) {
        poly(ctx, scenario.hull.outline, w, h, pad);
        ctx.fillStyle = "rgba(15, 23, 42, 0.045)";
        ctx.fill();
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (mode === "fec" && showPerimeters && scenario.zones) {
        const colors = [
          "rgba(5, 150, 105, 0.09)",
          "rgba(180, 83, 9, 0.08)",
          "rgba(29, 78, 216, 0.07)",
        ];
        scenario.zones.forEach((z, i) => {
          poly(ctx, z.polygon, w, h, pad);
          ctx.fillStyle = colors[i] || colors[2];
          ctx.fill();
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 1.1;
          ctx.stroke();
        });
      }

      if (showHazards) {
        for (const hz of scenario.hazards) {
          if (!(sample.discrete.active_hazards || []).includes(hz.id)) continue;
          poly(ctx, hz.polygon, w, h, pad);
          ctx.fillStyle = "rgba(220, 38, 38, 0.14)";
          ctx.fill();
          ctx.strokeStyle = "#DC2626";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      for (const b of scenario.barriers) {
        if (!(sample.discrete.active_barriers || []).includes(b.id) && mode !== "cuas") continue;
        if (b.polygon) {
          poly(ctx, b.polygon, w, h, pad);
          ctx.fillStyle = "rgba(15, 23, 42, 0.11)";
          ctx.fill();
          ctx.strokeStyle = "#1E293B";
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        if (b.line) {
          const a = project(b.line[0], w, h, pad);
          const c = project(b.line[1], w, h, pad);
          ctx.strokeStyle = "#DC2626";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = "rgba(51, 65, 85, 0.28)";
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
          ctx.strokeStyle = baseline ? "#64748B" : night ? "#6EA0FF" : "#1D4ED8";
          ctx.lineWidth = baseline ? 2 : 2.6;
          if (baseline) ctx.setLineDash([5, 4]);
          ctx.beginPath();
          r.points.forEach((pt, i) => {
            const p = project(pt, w, h, pad);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
          ctx.setLineDash([]);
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
          ctx.fillStyle = "rgba(29, 78, 216, 0.09)";
          ctx.fill();
          ctx.strokeStyle = "rgba(29, 78, 216, 0.55)";
          ctx.lineWidth = 1.25;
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
        ctx.fillStyle =
          n.type === "exit" || n.type === "lifeboat" || n.type === "muster"
            ? "#059669"
            : n.type === "receiver"
              ? "#1D4ED8"
              : "#64748B";
        ctx.beginPath();
        ctx.arc(p.x, p.y, n.type === "receiver" ? 5 : 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (mode === "fec" && scenario.sensors) {
        for (const s of scenario.sensors) {
          const p = project(s.position, w, h, pad);
          ctx.strokeStyle = "#1D4ED8";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
        }
      }

      if (mode === "cuas") {
        for (const n of scenario.nodes.filter((n) => n.type === "candidate")) {
          const selected = sample.discrete.disambiguation?.selected_candidate_id === n.id;
          const inGate = sample.discrete.disambiguation?.candidate_ids.includes(n.id);
          const p = project(n.position, w, h, pad);
          ctx.fillStyle = selected ? "#059669" : inGate ? "#B45309" : "#64748B";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#F7F4ED";
          ctx.lineWidth = 1.5;
          ctx.stroke();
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
          ctx.fillStyle = "rgba(29, 78, 216, 0.06)";
          ctx.fill();
          ctx.strokeStyle = "rgba(29, 78, 216, 0.48)";
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        ctx.fillStyle = mapActorColor(actor.color);
        ctx.beginPath();
        ctx.arc(p.x, p.y, commandView && actor.id === "responder" ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F7F4ED";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (constellation) {
        ctx.strokeStyle = "#059669";
        ctx.lineWidth = 1.5;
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

      drawHudTag(ctx, sample.discrete.title, 12, 24, "#111315");
      if (mode === "maritime") {
        drawHudTag(
          ctx,
          `LIST ${sample.list.toFixed(1)}°  ·  TRIM ${sample.trim.toFixed(1)}°`,
          12,
          h - 14,
          "#B45309",
        );
      }
      if (mode === "cuas") {
        drawHudTag(ctx, "PASSIVE RECEIVE-ONLY  ·  RF TX 0", 12, h - 14, "#1D4ED8");
      }
      frame.current = requestAnimationFrame(draw);
    };

    frame.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div className="sim-stage">
      <canvas ref={ref} aria-label={scenario.title} role="img" />
    </div>
  );
}
