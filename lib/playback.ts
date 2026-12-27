import type { Keyframe, KeyframeActor, Scenario, Vec3 } from "./types";

export function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function dist(a: Vec3, b: Vec3) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.hypot(dx, dy, dz);
}

export function pointOnPath(path: Vec3[], u: number): Vec3 {
  if (!path.length) return [0, 0, 0];
  if (path.length === 1) return path[0];
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = dist(path[i - 1], path[i]);
    segs.push(d);
    total += d;
  }
  if (total === 0) return path[path.length - 1];
  let remain = clamp(u, 0, 1) * total;
  for (let i = 0; i < segs.length; i++) {
    if (remain <= segs[i] || i === segs.length - 1) {
      const t = segs[i] === 0 ? 1 : remain / segs[i];
      const a = path[i];
      const b = path[i + 1];
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }
    remain -= segs[i];
  }
  return path[path.length - 1];
}

export function surroundingKeyframes(scenario: Scenario, time: number) {
  const kfs = scenario.keyframes;
  const t = clamp(time, 0, scenario.playback.duration_s);
  let i = 0;
  while (i < kfs.length - 1 && kfs[i + 1].t <= t) i++;
  const prev = kfs[i];
  const next = kfs[Math.min(i + 1, kfs.length - 1)];
  const span = Math.max(0.0001, next.t - prev.t);
  const u = next.t === prev.t ? 1 : clamp((t - prev.t) / span, 0, 1);
  return { prev, next, u, discrete: prev };
}

export function interpolateActor(
  prev: KeyframeActor | undefined,
  next: KeyframeActor | undefined,
  u: number,
): KeyframeActor | null {
  if (!next && !prev) return null;
  if (!prev) return next!;
  if (!next) return prev;
  const path = next.path_from_previous?.length ? next.path_from_previous : [prev.position, next.position];
  return {
    position: pointOnPath(path, u),
    path_from_previous: path,
    cep_m: lerp(prev.cep_m, next.cep_m, u),
    status: u < 1 ? prev.status : next.status,
  };
}

export function sampleScenario(scenario: Scenario, time: number) {
  const { prev, next, u, discrete } = surroundingKeyframes(scenario, time);
  const actors: Record<string, KeyframeActor> = {};
  for (const actor of scenario.actors) {
    const sampled = interpolateActor(prev.actors[actor.id], next.actors[actor.id], u);
    if (sampled) actors[actor.id] = sampled;
  }
  const cep50 =
    prev.cep_readout && next.cep_readout
      ? lerp(prev.cep_readout.cep50_m, next.cep_readout.cep50_m, u)
      : discrete.cep_readout?.cep50_m;
  const cep90 =
    prev.cep_readout && next.cep_readout
      ? lerp(prev.cep_readout.cep90_m, next.cep_readout.cep90_m, u)
      : discrete.cep_readout?.cep90_m;
  const list =
    prev.list_deg != null && next.list_deg != null ? lerp(prev.list_deg, next.list_deg, u) : discrete.list_deg ?? 0;
  const trim =
    prev.trim_deg != null && next.trim_deg != null ? lerp(prev.trim_deg, next.trim_deg, u) : discrete.trim_deg ?? 0;
  return { discrete, prev, next, u, actors, cep50, cep90, list, trim, time };
}

export function formatMetric(value: number | number[], unit: string) {
  if (Array.isArray(value)) {
    return `${value[0]}–${value[1]} ${unit}`;
  }
  const n = Number.isInteger(value) ? value.toLocaleString("en-US") : value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (unit === "percent") return `${n}%`;
  if (unit === "minutes") return `${n} min`;
  if (unit === "meters") return `${n} m`;
  if (unit === "hours") return `${n} h`;
  return `${n} ${unit}`;
}
