"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type Theme = "day" | "night";
export type ToyTab = "rainbow" | "telemetry" | "sound" | "challenge";

export type CommandState = {
  theme: Theme;
  rainbow: boolean;
  toybox: boolean;
  toyTab: ToyTab;
  telemetry: boolean;
};

const initial: CommandState = {
  theme: "day",
  rainbow: false,
  toybox: false,
  toyTab: "rainbow",
  telemetry: false,
};
let state: CommandState = initial;
const listeners = new Set<() => void>();

export function getCommandState() {
  return state;
}

export function setCommandState(patch: Partial<CommandState>) {
  state = { ...state, ...patch };
  if (typeof window !== "undefined") {
    if (patch.theme) {
      document.documentElement.dataset.theme = patch.theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute("content", patch.theme === "night" ? "#151C26" : "#F1EDE4");
    }
    window.dispatchEvent(new CustomEvent("til:command-change", { detail: state }));
  }
  listeners.forEach((l) => l());
}

export function subscribeCommand(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useCommand() {
  return useSyncExternalStore(subscribeCommand, getCommandState, () => initial);
}

export function toggleTheme() {
  setCommandState({ theme: state.theme === "day" ? "night" : "day" });
}

export function openToybox(tab?: ToyTab) {
  setCommandState({ toybox: true, ...(tab ? { toyTab: tab } : {}) });
}

export type Telemetry = {
  id: string;
  venue: string;
  venueId: string;
  scenario: string;
  time: number;
  floor: string;
  redFloor: string;
  red: number;
  blue: number;
  saved: number;
  savedPct: number;
  events: number;
  activeEvents: number;
  alerts: number;
  playing: boolean;
  hero: boolean;
  updated: number;
};

export const telemetryStore = new Map<string, Telemetry>();
export const frameStore = new Map<string, { fps: number; at: number }>();

export const DOCK_VENUES = [
  { id: "building", label: "High-Rise", short: "High-Rise" },
  { id: "arena", label: "Stadium", short: "Stadium" },
  { id: "hospital", label: "Hospital", short: "Hospital" },
  { id: "ship", label: "Ship", short: "Ship" },
  { id: "museum", label: "Museum", short: "Museum" },
  { id: "daycare", label: "Daycare", short: "Daycare" },
] as const;

export function clockText(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `T+${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function durationText(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}

function readActiveTelemetry(): Telemetry | null {
  if (typeof document === "undefined") return null;
  let best: Telemetry | null = null;
  let bestScore = -Infinity;
  const mid = window.innerHeight / 2;
  for (const t of telemetryStore.values()) {
    const el = document.querySelector<HTMLElement>(`[data-command-id="${t.id}"]`);
    if (!el) continue;
    const stage = el.querySelector(".command-stage") || el;
    const r = stage.getBoundingClientRect();
    const panel = el.getBoundingClientRect();
    const visible = Math.max(0, Math.min(window.innerHeight, panel.bottom) - Math.max(0, panel.top));
    if (visible <= 0) continue;
    const stageVisible = Math.max(0, Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top));
    const score = stageVisible * 3 + visible - Math.abs((r.top + r.bottom) / 2 - mid) * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export function useLiveTelemetry(enabled = true) {
  const [data, setData] = useState<{ t: Telemetry | null; fps: number | null }>({ t: null, fps: null });
  useEffect(() => {
    if (!enabled) return;
    let last: Telemetry | null = null;
    const tick = () => {
      const current = readActiveTelemetry();
      if (current) last = current;
      else if (last && !telemetryStore.has(last.id)) last = null;
      else if (last) last = telemetryStore.get(last.id) || null;
      const f = last ? frameStore.get(last.id) : undefined;
      setData({ t: last ? { ...last } : null, fps: f && performance.now() - f.at < 2500 ? f.fps : null });
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [enabled]);
  return data;
}
