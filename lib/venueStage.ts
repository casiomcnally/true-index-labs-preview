"use client";
import { useState, type Dispatch, type SetStateAction } from "react";
import type { EnvironmentConfig, EnvironmentId, EmergencyType, FacilityConfig, HazardPlacement } from "@/lib/buildingGraph";

export type VenuePreview = {
  env: EnvironmentId;
  cfg: FacilityConfig;
  total: number;
  explode: number;
  emergency: EmergencyType;
  hazard: HazardPlacement;
  time: number;
  duration: number;
  fnLabel: string;
  suiteFunction?: string;
  trayBadge?: string;
};

export type VenueRecord = {
  values: Map<string, unknown>;
  preview?: VenuePreview;
};

export class VenueStore {
  records = new Map<EnvironmentId, VenueRecord>();
  flush: (() => void) | null = null;
  record(id: EnvironmentId) {
    let r = this.records.get(id);
    if (!r) { r = { values: new Map() }; this.records.set(id, r); }
    return r;
  }
}

export type UnifiedStageProps = {
  store: VenueStore;
};

const startedAt = typeof performance !== "undefined" ? performance.now() : 0;
export const VENUE_ROTATION_RATE = 0.072;
export function sharedVenueAngle() {
  if (typeof window === "undefined") return 0.42;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0.42;
  return 0.42 + ((performance.now() - startedAt) / 1000) * VENUE_ROTATION_RATE;
}

const environmentCache = new WeakMap<FacilityConfig, Map<string, EnvironmentConfig>>();
export function cachedVenueEnvironment(cfg: FacilityConfig, key: string, create: () => EnvironmentConfig) {
  let entries = environmentCache.get(cfg);
  if (!entries) { entries = new Map(); environmentCache.set(cfg, entries); }
  let env = entries.get(key);
  if (!env) { env = create(); entries.set(key, env); }
  return env;
}

export function useVenueState<T>(
  store: VenueStore | undefined,
  id: EnvironmentId,
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  return useState<T>(() => {
    const record = store?.record(id);
    if (record?.values.has(key)) return record.values.get(key) as T;
    return typeof initial === "function" ? (initial as () => T)() : initial;
  });
}
