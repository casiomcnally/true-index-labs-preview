"use client";

import { useEffect, useState } from "react";
import type { EnvironmentConfig, EnvironmentId, FacilityConfig, GraphNode } from "@/lib/buildingGraph";
import type { EmergencyIconId } from "@/lib/emergencyCatalog";

export type Sim120mBucket = [
  clearBaseSec: number,
  clearPierceSec: number,
  meetBaseSec: number,
  meetPierceSec: number,
  trials: number,
];

export type VenueSim120mDataset = {
  schema: string;
  total_trials: number;
  trials_per_venue: number;
  seed: string;
  checksum: string;
  wall_clock_sec: number;
  emergencies: string[];
  dims: { emergencies: number; bands: number; stacks: number; groups: number };
  models: Record<string, Sim120mBucket[]>;
};

let cachedDataset: VenueSim120mDataset | null = null;
let inflightPromise: Promise<VenueSim120mDataset | null> | null = null;

function fetchDataset(): Promise<VenueSim120mDataset | null> {
  if (cachedDataset) return Promise.resolve(cachedDataset);
  if (!inflightPromise) {
    inflightPromise = fetch("/data/venue_3d_sim_120m.json", { cache: "force-cache" })
      .then((res) => (res.ok ? (res.json() as Promise<VenueSim120mDataset>) : null))
      .then((data) => {
        if (data && data.models) cachedDataset = data;
        return cachedDataset;
      })
      .catch(() => null);
  }
  return inflightPromise;
}

export function useVenueSim120m(): VenueSim120mDataset | null {
  const [data, setData] = useState<VenueSim120mDataset | null>(cachedDataset);
  useEffect(() => {
    if (cachedDataset) {
      setData(cachedDataset);
      return;
    }
    let alive = true;
    fetchDataset().then((d) => {
      if (alive && d) setData(d);
    });
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

export function classifyZoneBand(
  envId: EnvironmentId,
  node: Pick<GraphNode, "level" | "zone" | "x"> | null | undefined,
  maxLevel: number,
): number {
  if (!node) return 1;
  if (envId === "building") {
    if (node.level < 0 || node.zone === "garage") return 0;
    const frac = maxLevel > 0 ? node.level / maxLevel : 0;
    if (frac <= 0.34) return 1;
    if (frac <= 0.67) return 2;
    return 3;
  }
  if (envId === "ship") {
    if (node.zone === "port" || node.zone === "exterior") return 3;
    if (node.level <= 3) return 0;
    if (node.level <= 6) return 1;
    return 2;
  }
  if (envId === "hospital") {
    if (node.zone === "garage" || node.zone === "exterior") return 3;
    if (node.level <= 0) return 0;
    if (node.level <= 2) return 1;
    return 2;
  }
  if (envId === "arena") {
    if (node.zone === "exterior") return 3;
    if (node.level <= 0) return 0;
    if (node.level === 1) return 1;
    return 2;
  }
  if (envId === "museum") {
    if (node.zone === "exterior") return 3;
    if (node.level <= 0) return 0;
    if (node.level === 1) return 1;
    return 2;
  }
  // daycare
  if (node.zone === "exterior") return 3;
  if (node.x < -0.3) return 0;
  if (node.x <= 0.3) return 1;
  return 2;
}

const DEFAULT_BASE_CLEAR: Record<EnvironmentId, number> = {
  building: 12.9,
  ship: 25.9,
  hospital: 20.0,
  arena: 21.2,
  museum: 18.4,
  daycare: 6.8,
};

export type Scenario120mLookupResult = {
  clearBaseSec: number;
  clearPierceSec: number;
  meetBaseSec: number;
  meetPierceSec: number;
  improvementPct: number;
  bucketTrials: number;
  totalTrials: number;
  emergencyKey: string;
  zoneBand: number;
  stackTier: number;
  groupTier: number;
};

function readBucket(
  dataset: VenueSim120mDataset,
  modelKey: string,
  emIdx: number,
  band: number,
  stackTier: number,
  groupTier: number,
): Sim120mBucket | null {
  const arr = dataset.models[modelKey];
  if (!arr) return null;
  const { bands, stacks, groups } = dataset.dims;
  const idx = ((emIdx * bands + band) * stacks + stackTier) * groups + groupTier;
  return arr[idx] ?? null;
}

export function lookupScenario120m(
  dataset: VenueSim120mDataset | null,
  params: {
    envId: EnvironmentId;
    env: EnvironmentConfig;
    facilityConfig: FacilityConfig;
    primaryKind: EmergencyIconId | "none";
    primaryNodeId?: string;
    stackCount: number;
    groupSize: number;
  },
): Scenario120mLookupResult | null {
  if (!dataset) return null;

  const emIdx = Math.max(0, dataset.emergencies.indexOf(params.primaryKind));
  const maxLevel = params.env.nodes.reduce((m, n) => (n.level > m ? n.level : m), 1);
  const targetNode = params.primaryNodeId
    ? params.env.nodes.find((n) => n.id === params.primaryNodeId)
    : null;
  const zoneBand = classifyZoneBand(params.envId, targetNode, maxLevel);
  const stackTier = params.primaryKind === "none" ? 0 : params.stackCount >= 3 ? 2 : params.stackCount === 2 ? 1 : 0;
  const groupTier = params.groupSize <= 1 ? 0 : params.groupSize <= 4 ? 1 : params.groupSize <= 7 ? 2 : 3;

  let cb = 0;
  let cp = 0;
  let mb = 0;
  let mp = 0;
  let trials = 0;

  if (params.envId === "building") {
    const floors = Math.max(1, params.facilityConfig.buildingFloors);
    const b0 = readBucket(dataset, "building_0", emIdx, zoneBand, stackTier, groupTier);
    const b1 = readBucket(dataset, "building_1", emIdx, zoneBand, stackTier, groupTier);
    const b2 = readBucket(dataset, "building_2", emIdx, zoneBand, stackTier, groupTier);
    if (!b0 || !b1 || !b2) return null;

    if (floors === 6) {
      [cb, cp, mb, mp, trials] = b0;
    } else if (floors === 25) {
      [cb, cp, mb, mp, trials] = b1;
    } else if (floors === 75) {
      [cb, cp, mb, mp, trials] = b2;
    } else if (floors < 6) {
      const ratio = Math.max(0.65, params.env.baseClearMin / 12.9);
      cb = Math.round(b0[0] * ratio);
      cp = Math.round(b0[1] * ratio);
      mb = Math.round(b0[2] * (0.85 + 0.15 * ratio));
      mp = Math.round(b0[3] * (0.85 + 0.15 * ratio));
      trials = b0[4];
    } else if (floors < 25) {
      const t = (floors - 6) / (25 - 6);
      cb = Math.round(b0[0] + (b1[0] - b0[0]) * t);
      cp = Math.round(b0[1] + (b1[1] - b0[1]) * t);
      mb = Math.round(b0[2] + (b1[2] - b0[2]) * t);
      mp = Math.round(b0[3] + (b1[3] - b0[3]) * t);
      trials = b0[4] + b1[4];
    } else if (floors < 75) {
      const t = (floors - 25) / (75 - 25);
      cb = Math.round(b1[0] + (b2[0] - b1[0]) * t);
      cp = Math.round(b1[1] + (b2[1] - b1[1]) * t);
      mb = Math.round(b1[2] + (b2[2] - b1[2]) * t);
      mp = Math.round(b1[3] + (b2[3] - b1[3]) * t);
      trials = b1[4] + b2[4];
    } else {
      const ratio = params.env.baseClearMin / 51.5;
      cb = Math.round(b2[0] * ratio);
      cp = Math.round(b2[1] * ratio);
      mb = Math.round(b2[2] * (0.75 + 0.25 * ratio));
      mp = Math.round(b2[3] * (0.75 + 0.25 * ratio));
      trials = b2[4];
    }
  } else if (params.envId === "arena") {
    const tier = params.facilityConfig.arenaScale === "compact" ? 0 : params.facilityConfig.arenaScale === "mega" ? 2 : 1;
    const b = readBucket(dataset, `arena_${tier}`, emIdx, zoneBand, stackTier, groupTier);
    if (!b) return null;
    [cb, cp, mb, mp, trials] = b;
  } else {
    const b = readBucket(dataset, `${params.envId}_0`, emIdx, zoneBand, stackTier, groupTier);
    if (!b) return null;
    const defBase = DEFAULT_BASE_CLEAR[params.envId];
    const ratio = Math.abs(params.env.baseClearMin - defBase) < 0.05 ? 1 : params.env.baseClearMin / defBase;
    cb = Math.round(b[0] * ratio);
    cp = Math.round(b[1] * ratio);
    mb = Math.round(b[2] * (0.85 + 0.15 * ratio));
    mp = Math.round(b[3] * (0.85 + 0.15 * ratio));
    trials = b[4];
  }

  const totalBase = cb + mb;
  const totalPierce = cp + mp;
  const improvementPct = totalBase > 0 ? Math.round(((totalBase - totalPierce) / totalBase) * 100) : 0;

  return {
    clearBaseSec: cb,
    clearPierceSec: cp,
    meetBaseSec: mb,
    meetPierceSec: mp,
    improvementPct,
    bucketTrials: trials,
    totalTrials: dataset.total_trials,
    emergencyKey: params.primaryKind,
    zoneBand,
    stackTier,
    groupTier,
  };
}
