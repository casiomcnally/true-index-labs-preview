"use client";
import { CompactDisclaimer } from "@/components/CompactDisclaimer";
import { PierceFeatureStrip } from "@/components/PierceFeatureStrip";
import { ScenarioEstimates } from "@/components/ScenarioEstimates";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cachedVenueEnvironment, sharedVenueAngle, useVenueState, type UnifiedStageProps } from "@/lib/venueStage";
import { StablePanel } from "@/components/StablePanel";
import { EmergencyTray, type ActiveTrayItem, type EmergencyDropTarget } from "@/components/EmergencyTray";
import { defaultEmergencyNode, EMERGENCY_ICONS, emergencyLocation, type EmergencyIconId, type TrayScenario } from "@/lib/emergencyCatalog";
import { isMobileViewport, isPageScrolling } from "@/lib/scrollActivity";
import { registerWebGL, updateWebGL, type WebGLSlot } from "@/lib/webglPool";
import { clockText, durationText, frameStore, getCommandState, setCommandState, subscribeCommand, telemetryStore, useCommand } from "@/lib/commandUi";
import * as THREE from "three";
import { createArchitecturalVenues, floorName, hazardIntensity, type ArchitecturalVenues, type CutawayMode } from "@/components/ArchitecturalVenues";
import "@/app/architecture.css";
import "@/app/building-stories.css";
import { buildGroupSimulation, sampleGroup, scatterLocations, type GroupSelection } from "@/lib/groupSim";
import { createGroupLayer, type createGroupLayer as GroupLayerFactory } from "@/components/GroupLayer";
import { GroupSelector, GroupTimeline } from "@/components/GroupPanel";
import "@/app/camera-focus.css";
import {
  autoFocusAt, clampCam, encounterFocus, extraTimelineEvents, focusText,
  primaryExitNode, responsePhases, responseStatus, timelineFocus, venueHotspots,
  type CameraFocus, type FocusTrack,
} from "@/lib/cameraFocus";
import { VirtualPhone } from "@/components/VirtualPhone";
import {
  buildSuite, defaultStars, DEFAULT_SUITE_OPTIONS, graphIndex, isEmergencyFunction, sampleTrack,
  suiteEnvironment, positionDistance, functionLabel,
  type SuiteFunction, type SuiteOptions, type SuiteMode,
} from "@/lib/pierceSuite";
import { createSuiteScene, type SuiteScene } from "@/components/PierceSuiteScene";
import { SuiteControls, type SuiteAlert } from "@/components/PierceSuite";
import { memberName } from "@/lib/groupSim";
import { ResponderDevice } from "@/components/ResponderDevice";
import type { LiveWalkthroughSync } from "@/components/VenueWaypointWalkthrough";
import {
  applyScheduledEncountersToRoute,
  buildPresetEncounters,
  CHAOS_PRESETS,
  deviceSnapshot,
  deviceStepTime,
  redDeviceSnapshot,
  type ResolvedEncounter,
} from "@/lib/simDevices";
import {
  StackedEvacuationTimeline,
  SimPlaybackControls,
} from "@/components/StackedEvacuationTimeline";
import {
  buildCustomHazard,
  buildEnvironmentConfig,
  BUILDING_FLOOR_PRESETS,
  buildingFloorTag,
  normalizeBuildingFloors,
  DEFAULT_FACILITY_CONFIG,
  EMERGENCY_TYPES,
  MID_ROUTE_ENCOUNTERS,
  ENVIRONMENTS,
  formatDuration,
  formatMinSec,
  getGarageAnchor,
  getLevelY,
  getNormalAlarms,
  getShipScale,
  remapEventsTo3DBreakpoints,
  sampleRouteAtTime,
  solveScenario,
  type ArenaScale,
  type CustomHazardPoint,
  type DaycareScale,
  type ActiveEncounterType,
  type EmergencyType,
  type EncounterAlertState,
  type EncounterType,
  type ScheduledEncounter,
  type EnvironmentId,
  type FacilityConfig,
  type GarageDockSide,
  type PierceFunction,
  type SolvedRoute,
  type EnvironmentConfig,
} from "@/lib/buildingGraph";

type CanvasTool = "orbit" | "inject" | "drag-garage";

type CameraRig = {
  envId: EnvironmentId;
  rotY: number;
  rotX: number;
  goalY: number;
  goalX: number;
  zoom: number;
  goalZoom: number;
  focus: CameraFocus | null;
  local: THREE.Vector3;
  blend: number;
  pan: THREE.Vector3;
  goalPan: THREE.Vector3;
  manual: boolean;
};

function createCameraRig(envId: EnvironmentId): CameraRig {
  return {
    envId, rotY: 0.42, rotX: 0.24, goalY: 0.42, goalX: 0.24,
    zoom: 1, goalZoom: 1, focus: null,
    local: new THREE.Vector3(), blend: 0,
    pan: new THREE.Vector3(), goalPan: new THREE.Vector3(), manual: false,
  };
}

const ALL_ENVS: { id: EnvironmentId; label: string }[] = [
  { id: "building", label: "High-Rise & Casino" },
  { id: "ship", label: "Ship & Port Dock" },
  { id: "hospital", label: "Hospital Campus" },
  { id: "arena", label: "Sporting Arena" },
  { id: "museum", label: "Horizon Museum" },
  { id: "daycare", label: "Daycare Center" },
];

function addEdges(mesh: THREE.Mesh, color = 0x475569, opacity = 0.5) {
  const edges = new THREE.EdgesGeometry(mesh.geometry);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
  line.material.userData.facilityOwned = true;
  mesh.add(line);
}

function makeHullShape(length: number, beam: number) {
  const halfL = length / 2;
  const halfB = beam / 2;
  const s = new THREE.Shape();
  s.moveTo(-halfL, -halfB * 0.82);
  s.lineTo(halfL * 0.42, -halfB);
  s.quadraticCurveTo(halfL * 0.86, -halfB * 0.82, halfL, 0);
  s.quadraticCurveTo(halfL * 0.86, halfB * 0.82, halfL * 0.42, halfB);
  s.lineTo(-halfL, halfB * 0.82);
  s.quadraticCurveTo(-halfL * 1.04, 0, -halfL, -halfB * 0.82);
  return s;
}

function makePad(x: number, y: number, z: number, labelColor: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: labelColor, roughness: 0.4, metalness: 0.1 }),
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: labelColor, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  g.add(disk, ring);
  ownFacilityMaterials(g);
  return g;
}

function makeHelipad(x: number, y: number, z: number, radius = 0.42) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius * 0.84, 28),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  const hMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const barL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, radius * 0.85), hMat);
  barL.position.set(-radius * 0.22, 0.026, 0);
  const barR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, radius * 0.85), hMat);
  barR.position.set(radius * 0.22, 0.026, 0);
  const barM = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.46, 0.01, 0.05), hMat);
  barM.position.set(0, 0.026, 0);
  g.add(pad, ring, barL, barR, barM);
  ownFacilityMaterials(g);
  return g;
}

function formatWalk(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function ownFacilityMaterials(group: THREE.Object3D) {
  group.traverse((o) => {
    const material = (o as THREE.Mesh).material;
    if (material) (Array.isArray(material) ? material : [material]).forEach((m) => {
      if (m) m.userData.facilityOwned = true;
    });
  });
}

function disposeGroup(group: THREE.Group) {
  const disposed = new Set<THREE.Material>();
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => {
        if (mat?.userData.facilityOwned && !disposed.has(mat)) {
          disposed.add(mat);
          mat.dispose();
        }
      });
    });
  }
}


type SimPoly = { points: THREE.Vector3[]; cumulative: number[]; length: number };

function makeSimPoly(input: THREE.Vector3[]): SimPoly {
  const points: THREE.Vector3[] = [];
  for (const point of input) {
    if (!points.length || points[points.length - 1].distanceToSquared(point) > 1e-8) points.push(point.clone());
  }
  if (!points.length) points.push(new THREE.Vector3());
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + points[i].distanceTo(points[i - 1]));
  return { points, cumulative, length: cumulative[cumulative.length - 1] };
}

function simPoint(poly: SimPoly, fraction: number): THREE.Vector3 {
  if (poly.points.length === 1 || poly.length <= 0) return poly.points[0].clone();
  const d = Math.max(0, Math.min(1, fraction)) * poly.length;
  let i = 1;
  while (i < poly.cumulative.length - 1 && poly.cumulative[i] < d) i++;
  const a = poly.cumulative[i - 1];
  const b = poly.cumulative[i];
  return poly.points[i - 1].clone().lerp(poly.points[i], b > a ? (d - a) / (b - a) : 0);
}

function simSlice(poly: SimPoly, from: number, to: number): THREE.Vector3[] {
  const a = Math.max(0, Math.min(1, from));
  const b = Math.max(0, Math.min(1, to));
  const out = [simPoint(poly, a)];
  if (a <= b) {
    for (let i = 1; i < poly.points.length; i++) {
      const f = poly.length ? poly.cumulative[i] / poly.length : 0;
      if (f > a && f < b) out.push(poly.points[i].clone());
    }
  } else {
    for (let i = poly.points.length - 2; i >= 0; i--) {
      const f = poly.length ? poly.cumulative[i] / poly.length : 0;
      if (f < a && f > b) out.push(poly.points[i].clone());
    }
  }
  out.push(simPoint(poly, b));
  return out;
}

function simClosest(poly: SimPoly, point: THREE.Vector3) {
  let best = { point: poly.points[0].clone(), fraction: 0, distance: poly.points[0].distanceTo(point) };
  for (let i = 1; i < poly.points.length; i++) {
    const a = poly.points[i - 1];
    const b = poly.points[i];
    const ab = b.clone().sub(a);
    const len2 = ab.lengthSq();
    const u = len2 > 0 ? Math.max(0, Math.min(1, point.clone().sub(a).dot(ab) / len2)) : 0;
    const q = a.clone().addScaledVector(ab, u);
    const distance = q.distanceTo(point);
    if (distance < best.distance) {
      best = {
        point: q,
        fraction: poly.length ? (poly.cumulative[i - 1] + Math.sqrt(len2) * u) / poly.length : 0,
        distance,
      };
    }
  }
  return best;
}

class SimCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private poly: SimPoly) {
    super();
  }
  getPoint(t: number, optionalTarget = new THREE.Vector3()) {
    return optionalTarget.copy(simPoint(this.poly, t));
  }
}

const SHIP_YAW = 1.36;
function venueCameraFactor(envId: EnvironmentId, totL: number, explode: number) {
  const topHeight = getLevelY(envId, Math.max(0, totL - 1), explode, totL);
  return envId === "building"
    ? Math.max(1.38, 1.1 + topHeight * 0.16)
    : envId === "ship"
      ? Math.max(1.35, 1.05 + totL * 0.045) * Math.max(1, getShipScale(totL).baseLength / 6.3) * 0.76
      : envId === "hospital"
        ? Math.max(1.22, 1.0 + topHeight * 0.12)
        : envId === "arena"
          ? 1.25
          : 1.1;
}

export type InstrumentModelProps = {
  lockedEnvId?: EnvironmentId;
  venueNumber?: string;
  venueTitle?: string;
  venueSubtitle?: string;
  hero?: boolean;
  unified?: UnifiedStageProps;
  /** Rendered directly beneath the 3D canvas + emergency tray + scenario estimates. */
  waypointSlot?: ReactNode | ((live: LiveWalkthroughSync) => ReactNode);
};

export function InstrumentModel({
  lockedEnvId,
  venueNumber,
  venueTitle,
  venueSubtitle,
  hero = false,
  unified,
  waypointSlot,
}: InstrumentModelProps = {}) {
  const venueStore = unified?.store;
  const venueKey = lockedEnvId ?? "building";
  const restoredVenue = useRef(Boolean(venueStore?.record(venueKey).values.size));
  const command = useCommand();
  const commandId = "cmd-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [configOpen, setConfigOpen] = useVenueState(venueStore, venueKey, "configOpen", false);
  const [configTab, setConfigTab] = useVenueState<"facility" | "scenario" | "events" | "group">(venueStore, venueKey, "configTab", hero ? "events" : "facility");
  const mount = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(!lockedEnvId || Boolean(unified));

  const [envId, setEnvId] = useState<EnvironmentId>(lockedEnvId ?? "building");
  const [fn, setFn] = useVenueState<PierceFunction>(venueStore, venueKey, "fn", "guidance");
  const [facilityConfig, setFacilityConfig] = useVenueState<FacilityConfig>(venueStore, venueKey, "facilityConfig", DEFAULT_FACILITY_CONFIG);
  const [canvasTool, setCanvasTool] = useVenueState<CanvasTool>(venueStore, venueKey, "canvasTool", "orbit");
  const cameraRig = useRef<CameraRig | null>(null);
  if (!cameraRig.current) {
    const saved = venueStore?.record(venueKey).values.get("cameraRig") as CameraRig | undefined;
    cameraRig.current = saved ?? createCameraRig(lockedEnvId ?? "building");
    if (!saved && unified) {
      cameraRig.current.rotY = cameraRig.current.goalY = sharedVenueAngle();
    }
  }
  const [cameraFocus, setCameraFocus] = useVenueState<CameraFocus | null>(venueStore, venueKey, "cameraFocus", null);
  const [autoFocus, setAutoFocus] = useVenueState(venueStore, venueKey, "autoFocus", false);
  const [dragMode, setDragMode] = useVenueState<"orbit" | "pan">(venueStore, venueKey, "dragMode", "orbit");
  const [cameraLocked, setCameraLocked] = useVenueState(venueStore, venueKey, "cameraLocked", false);
  const [closeUp, setCloseUp] = useState(false);
  const [cutawayMode, setCutawayMode] = useVenueState<CutawayMode>(venueStore, venueKey, "cutawayMode", "auto");
  const cutawayModeRef = useRef<CutawayMode>("auto");
  cutawayModeRef.current = cutawayMode;
  const cutawayStatus = useRef<HTMLSpanElement>(null);
  const cutawayLevel = useRef<number>((venueStore?.record(venueKey).values.get("cutawayLevel") as number | undefined) ?? 0);
  const [cutawayVisible, setCutawayVisible] = useState(false);
  const changeCutawayMode = (mode: CutawayMode) => {
    cutawayModeRef.current = mode;
    setCutawayMode(mode);
  };
  const zoomReadout = useRef<HTMLOutputElement>(null);
  const focusCallout = useRef<HTMLDivElement>(null);
  const focusCalloutText = useRef<HTMLSpanElement>(null);
  const [trayMode, setTrayMode] = useVenueState<"replace" | "stack">(venueStore, venueKey, "trayMode", "replace");
  const [customHazard, setCustomHazard] = useVenueState<CustomHazardPoint | null>(venueStore, venueKey, "customHazard", null);

  const env = useMemo(() => {
    const create = () => {
      const base = buildEnvironmentConfig(envId, facilityConfig);
      return hero ? base : suiteEnvironment(base);
    };
    return venueStore ? cachedVenueEnvironment(facilityConfig, envId + ":" + hero, create) : create();
  }, [envId, facilityConfig, hero, venueStore]);

  const [startId, setStartId] = useVenueState<string>(venueStore, venueKey, "startId", env.defaultStart);
  const [destId, setDestId] = useVenueState<string>(venueStore, venueKey, "destId", env.defaultGuidanceDest);
  const [legacyEmergencyType, setEmergencyType] = useVenueState<EmergencyType>(venueStore, venueKey, "legacyEmergencyType", "fire");
  const [suiteFn, setSuiteFn] = useVenueState<SuiteFunction>(venueStore, venueKey, "suiteFn", "meetup");
  const [suiteEnabled, setSuiteEnabled] = useVenueState(venueStore, venueKey, "suiteEnabled", !hero);
  const [suiteOptionState, setSuiteOptionState] = useVenueState<{ env: EnvironmentConfig; options: SuiteOptions } | null>(venueStore, venueKey, "suiteOptionState", null);
  const [suiteAlert, setSuiteAlert] = useVenueState<SuiteAlert>(venueStore, venueKey, "suiteAlert", { state: "idle", time: 0 });
  const suiteOptions = useMemo<SuiteOptions>(() => {
    if (!suiteOptionState) return DEFAULT_SUITE_OPTIONS;
    if (suiteOptionState.env === env) return suiteOptionState.options;
    if (suiteOptionState.env.id !== "building" || env.id !== "building") return DEFAULT_SUITE_OPTIONS;
    const ids = new Set(env.nodes.map((n) => n.id));
    const keep = (id: string) => id && !id.startsWith("amenity_") && ids.has(id) ? id : "";
    const o = suiteOptionState.options;
    return { ...o, meetup: keep(o.meetup), drop: keep(o.drop), handoff: keep(o.handoff), incident: keep(o.incident), poi: "" };
  }, [suiteOptionState, env]);
  const emergencyType: EmergencyType = !suiteEnabled ? legacyEmergencyType :
    suiteFn === "fire" ? "fire" :
    suiteFn === "medical" ? "medical" :
    suiteFn === "security" || suiteFn === "missing" ? "threat" :
    suiteFn === "blocked" || suiteFn === "shelter" ? "structural" : "none";
  const [hazardId, setHazardId] = useVenueState<string>(venueStore, venueKey, "hazardId", env.defaultHazard);
  const [encounterType, setEncounterType] = useVenueState<EncounterType>(venueStore, venueKey, "encounterType", "none");
  const [draftEncounterType, setDraftEncounterType] = useVenueState<ActiveEncounterType>(venueStore, venueKey, "draftEncounterType", "twisted-ankle");
  const [draftEncounterTimeSec, setDraftEncounterTimeSec] = useVenueState<number>(venueStore, venueKey, "draftEncounterTimeSec", 45);
  const [scheduledEncounters, setScheduledEncounters] = useVenueState<ScheduledEncounter[]>(venueStore, venueKey, "scheduledEncounters", []);
  const [encounterAlerts, setEncounterAlerts] = useVenueState<Record<string, { state: EncounterAlertState; timeSec: number }>>(venueStore, venueKey, "encounterAlerts", {});

  const [explodeUi, setExplodeUi] = useVenueState(venueStore, venueKey, "explodeUi", 0.2);
  const [playing, setPlaying] = useVenueState(venueStore, venueKey, "playing", true);
  const [activeStep, setActiveStep] = useVenueState(venueStore, venueKey, "activeStep", 0);
  const [simTimeSec, setSimTimeSec] = useVenueState(venueStore, venueKey, "simTimeSec", 0);
  const simClock = useRef(simTimeSec);
  const simEndHold = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelVisible, setPanelVisible] = useState(false);

  const fnDestinations = useMemo(
    () => env.destinations.filter((d) => d.mode === fn),
    [env, fn],
  );

  // Sync valid IDs whenever facility config changes
  useEffect(() => {
    if (!env.nodes.some((n) => n.id === startId)) setStartId(env.defaultStart);
    if (!env.destinations.some((d) => d.id === destId && d.mode === fn)) {
      setDestId(
        fn === "guidance"
          ? env.defaultGuidanceDest
          : fn === "meetup"
            ? env.defaultMeetupDest
            : env.defaultPassDest,
      );
    }
    if (hazardId !== "__custom__" && !env.hazards.some((h) => h.id === hazardId)) {
      setHazardId(env.defaultHazard);
    }
    if (hazardId === "__custom__" && customHazard && envId === "building" &&
        !env.nodes.some((n) => n.level === customHazard.level && n.zone !== "exterior")) {
      setCustomHazard(null);
      setHazardId(env.defaultHazard);
    }
    if (envId !== "building" && canvasTool === "drag-garage") {
      setCanvasTool("orbit");
    }
  }, [env, fn, startId, destId, hazardId, customHazard, envId, canvasTool]);

  const resetSim = () => {
    simClock.current = 0;
    simEndHold.current = 0;
    setSimTimeSec(0);
  };

  const handleEnvChange = (nextEnv: EnvironmentId) => {
    const cfg = buildEnvironmentConfig(nextEnv, facilityConfig);
    setEnvId(nextEnv);
    setCustomHazard(null);
    setStartId(cfg.defaultStart);
    setHazardId(cfg.defaultHazard);
    setDestId(
      fn === "guidance"
        ? cfg.defaultGuidanceDest
        : fn === "meetup"
          ? cfg.defaultMeetupDest
          : cfg.defaultPassDest,
    );
    if (nextEnv !== "building" && canvasTool === "drag-garage") setCanvasTool("orbit");
    setActiveStep(0);
    resetSim();
  };

  const handleFnChange = (nextFn: PierceFunction) => {
    setFn(nextFn);
    setDestId(
      nextFn === "guidance"
        ? env.defaultGuidanceDest
        : nextFn === "meetup"
          ? env.defaultMeetupDest
          : env.defaultPassDest,
    );
    setActiveStep(0);
    resetSim();
  };

  const handleRunScenario = () => {
    setActiveStep(0);
    resetSim();
    setPlaying(true);
  };

  const legacyBaseRoute = useMemo(
    () => solveScenario(env, fn, startId, destId, emergencyType, hazardId, customHazard),
    [env, fn, startId, destId, emergencyType, hazardId, customHazard],
  );

  const legacyActiveHazard = useMemo(() => {
    if (hazardId === "__custom__" && customHazard) {
      return buildCustomHazard(env, customHazard);
    }
    return env.hazards.find((h) => h.id === hazardId) || env.hazards[0];
  }, [env, hazardId, customHazard]);

  const { route: legacyRoute, resolved: legacyEncounters } = useMemo(
    () => applyScheduledEncountersToRoute(legacyBaseRoute, scheduledEncounters, env, legacyActiveHazard),
    [legacyBaseRoute, scheduledEncounters, env, legacyActiveHazard],
  );

  const totalLevels =
    envId === "building"
      ? facilityConfig.buildingFloors
      : envId === "ship"
        ? facilityConfig.shipDecks
        : envId === "hospital"
          ? facilityConfig.hospitalFloors
          : envId === "museum"
            ? facilityConfig.museumFloors
            : envId === "arena"
              ? 3
              : facilityConfig.daycareScale === "multiwing"
                ? 2
                : 1;

  const [groupStored, setGroupStored] = useVenueState<{ env: EnvironmentConfig; selection: GroupSelection; seed: number } | null>(venueStore, venueKey, "groupStored", null);
  const groupSelection = useMemo<GroupSelection>(() => {
    if (groupStored && groupStored.env === env) return groupStored.selection;
    const defaults = scatterLocations(env, env.defaultStart);
    if (groupStored && env.id === "building" && groupStored.env.id === "building") {
      const validIds = new Set(env.nodes.map((n) => n.id));
      return {
        count: groupStored.selection.count,
        friends: groupStored.selection.friends.map((id, i) => validIds.has(id) ? id : (defaults[i] ?? env.defaultStart)),
      };
    }
    return { count: groupStored?.selection.count ?? 3, friends: defaults };
  }, [groupStored, env]);
  const suiteStars = useMemo(() => Array.from({ length: Math.min(10, groupSelection.count) }, (_, i) => ({
    id: i,
    name: memberName(i),
    nodeId: i === 0 ? startId : (groupSelection.friends[i - 1] ?? env.defaultStart),
  })), [groupSelection, startId, env]);

  const suite = useMemo(
    () => suiteEnabled ? buildSuite(env, suiteFn, suiteStars, suiteOptions, scheduledEncounters) : null,
    [suiteEnabled, env, suiteFn, suiteStars, suiteOptions, scheduledEncounters],
  );
  const route = suite?.route ?? legacyRoute;
  const baseRoute = suite?.route ?? legacyBaseRoute;
  const activeHazard = suite?.hazard ?? legacyActiveHazard;
  const resolvedEncounters = suite?.encounters ?? legacyEncounters;

  const groupSim = useMemo(() => {
    const original = buildGroupSimulation(env, route, startId, groupSelection, emergencyType, activeHazard);
    if (!suite) return original;
    return {
      ...original,
      target: env.nodes.find((n) => n.id === suite.target) ?? original.target,
      targetLabel: suite.targetLabel,
      members: original.members.map((m, i) => ({
        ...m,
        blueArrival: suite.actors[i]?.blue.arrived ?? m.blueArrival,
        redArrival: suite.actors[i]?.red.arrived ?? m.redArrival,
      })),
      blueFinish: Math.max(...suite.actors.map((a) => a.blue.arrived)),
      redFinish: Math.max(...suite.actors.map((a) => a.red.arrived)),
    };
  }, [env, route, startId, groupSelection, emergencyType, activeHazard, suite]);
  const setGroupSelection = (selection: GroupSelection) => {
    setGroupStored((prev) => ({ env, selection, seed: prev?.seed ?? 0 }));
    resetSim();
  };
  const scatterGroup = () => {
    setGroupStored((prev) => {
      const seed = (prev?.seed ?? 0) + 1;
      return { env, seed, selection: { count: groupSelection.count, friends: scatterLocations(env, startId, seed) } };
    });
    resetSim();
  };

  const maxScheduleSec = Math.max(20, Math.round(baseRoute.timeline.withPierceSec - 5));

  useEffect(() => {
    setDraftEncounterTimeSec((prev) => Math.max(5, Math.min(maxScheduleSec, prev)));
  }, [maxScheduleSec]);

  const scenarioSignature = [envId, fn, startId, destId, emergencyType, hazardId, customHazard, facilityConfig];
  const previousEncounterReset = useRef(scenarioSignature);
  const previousTimeReset = useRef(scenarioSignature);
  const changedSignature = (previous: unknown[]) => previous.some((v, i) => !Object.is(v, scenarioSignature[i]));

  useEffect(() => {
    const changed = changedSignature(previousEncounterReset.current);
    previousEncounterReset.current = scenarioSignature;
    if (restoredVenue.current && !changed) return;
    setScheduledEncounters([]);
    setEncounterAlerts({});
    setEncounterType("none");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [envId, fn, startId, destId, emergencyType, hazardId, customHazard, facilityConfig]);

  useEffect(() => {
    const changed = changedSignature(previousTimeReset.current);
    previousTimeReset.current = scenarioSignature;
    if (restoredVenue.current && !changed) return;
    setActiveStep(0);
    resetSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [envId, fn, startId, destId, emergencyType, hazardId, customHazard, facilityConfig]);

  const webglSlot = useRef<WebGLSlot | null>(null);
  useEffect(() => {
    const el = mount.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }
    const slot: WebGLSlot = {
      el,
      near: false,
      active: !lockedEnvId || Boolean(unified),
      used: performance.now(),
      set: setIsNearViewport,
    };
    webglSlot.current = slot;
    const unregister = registerWebGL(slot);
    const obs = new IntersectionObserver(
      ([entry]) => {
        // Keep recently viewed scenes alive within a small context budget.
        // Off-screen scenes stop rendering; the least recently used one is released.
        updateWebGL(slot, entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      unregister();
      webglSlot.current = null;
    };
  }, [lockedEnvId]);

  const maxSimSec = Math.max(1, route.timeline.withoutPierceSec, route.timeline.withPierceSec, suite?.duration ?? 0);
  const suiteGroupSamples = (track: "blue" | "red") => {
    const original = sampleGroup(groupSim, simTimeSec, explodeUi, totalLevels, track);
    if (!suite) return original;
    const positions = suite.actors.map((a) => sampleTrack(env, a[track], simTimeSec));
    return original.map((o, i) => {
      const p = positions[i];
      if (!p) return o;
      return {
        ...o, floor: p.floor, location: p.location, level: p.level,
        remainingFt: p.remainingFt, arrived: p.arrived,
        status: p.arrived ? "Arrived" : p.leg.title,
        separationFt: positionDistance(env, positions[0], p),
      };
    });
  };
  const groupBlue = useMemo(() => suiteGroupSamples("blue"), [groupSim, simTimeSec, explodeUi, totalLevels, suite]);
  const groupRed = useMemo(() => suiteGroupSamples("red"), [groupSim, simTimeSec, explodeUi, totalLevels, suite]);

  const previousAlertDeps = useRef<unknown[]>([env, startId, groupSelection, suiteFn, suiteEnabled]);
  useEffect(() => {
    const current = [env, startId, groupSelection, suiteFn, suiteEnabled];
    const changed = previousAlertDeps.current.some((v, i) => !Object.is(v, current[i]));
    previousAlertDeps.current = current;
    if (restoredVenue.current && !changed) return;
    if (changed && suiteEnabled && suiteOptions.tray && isEmergencyFunction(suiteFn)) {
      setSuiteAlert({ state: "sent", time: 0 });
      return;
    }
    setSuiteAlert({ state: "idle", time: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [env, startId, groupSelection, suiteFn, suiteEnabled]);
  const blueSnap = useMemo(() => deviceSnapshot(route, env, simTimeSec), [route, env, simTimeSec]);
  const redSnap = useMemo(() => redDeviceSnapshot(route, env, simTimeSec, activeHazard), [route, env, simTimeSec, activeHazard]);
  const walkProgress = blueSnap.tracedPolylineFrac;

  const seekSim = (sec: number) => {
    const next = Math.max(0, Math.min(maxSimSec, sec));
    simClock.current = next;
    simEndHold.current = 0;
    setSimTimeSec(next);
    setPlaying(false);
  };

  const restartSim = () => {
    resetSim();
    setActiveStep(0);
    setPlaying(true);
  };

  const toggleSim = () => {
    if (!playing && simClock.current >= maxSimSec) {
      restartSim();
      return;
    }
    setPlaying((prev) => !prev);
  };

  const handleDropdownEncounterChange = (next: EncounterType) => {
    setEncounterType(next);
    if (next === "none") {
      setScheduledEncounters([]);
      setEncounterAlerts({});
      return;
    }
    setDraftEncounterType(next);
    const defaultT = Math.max(8, Math.min(maxScheduleSec, Math.round(baseRoute.timeline.withPierceSec * 0.42)));
    setDraftEncounterTimeSec(defaultT);
    if (scheduledEncounters.length === 0) {
      setScheduledEncounters([{ id: `enc-${Date.now()}`, type: next, timeSec: defaultT }]);
      setEncounterAlerts({});
    }
  };

  const handleAddScheduledEncounter = () => {
    if (scheduledEncounters.length >= 6) return;
    const clampedT = Math.max(5, Math.min(maxScheduleSec, Math.round(draftEncounterTimeSec)));
    const newItem: ScheduledEncounter = {
      id: `enc-${Date.now()}-${scheduledEncounters.length}`,
      type: draftEncounterType,
      timeSec: clampedT,
    };
    setScheduledEncounters((prev) => [...prev, newItem].sort((a, b) => a.timeSec - b.timeSec));
    setEncounterType(draftEncounterType);
  };

  const handleRemoveScheduledEncounter = (id: string) => {
    setScheduledEncounters((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) setEncounterType("none");
      return next;
    });
    setEncounterAlerts((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleClearEncounters = () => {
    setScheduledEncounters([]);
    setEncounterAlerts({});
    setEncounterType("none");
  };

  const handleApplyChaosPreset = (presetId: string) => {
    const preset = CHAOS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const items = buildPresetEncounters(preset, baseRoute);
    setScheduledEncounters(items);
    setEncounterAlerts({});
    if (items[0]) {
      setEncounterType(items[0].type);
      setDraftEncounterType(items[0].type);
    }
    resetSim();
    setPlaying(true);
  };

  const handleSendEncounterAlert = (id: string) => {
    const enc = resolvedEncounters.find((e) => e.id === id);
    if (!enc) return;
    const alertT = simTimeSec >= 1 ? simTimeSec : enc.encounterTimeSec;
    setEncounterAlerts((prev) => ({
      ...prev,
      [id]: { state: "sent", timeSec: alertT },
    }));
  };

  const handleAcknowledgeEncounter = (id: string) => {
    setEncounterAlerts((prev) => {
      const cur = prev[id];
      if (!cur) return prev;
      return { ...prev, [id]: { ...cur, state: "acknowledged" } };
    });
  };

  const handleResetEncounterAlert = (id?: string) => {
    if (!id) {
      setEncounterAlerts({});
      return;
    }
    setEncounterAlerts((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const el = panelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setPanelVisible(true);
      return;
    }
    const obs = new IntersectionObserver(([entry]) => setPanelVisible(entry.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !(panelVisible || isNearViewport) || (!route.suite && route.steps.length === 0)) return;
    let raf = 0;
    let last = performance.now();
    let lastPublished = 0;
    const tickClock = (now: number) => {
      raf = requestAnimationFrame(tickClock);
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      if (document.hidden) return;
      if (simClock.current >= maxSimSec) {
        simEndHold.current += dt;
        if (simEndHold.current >= 1500) {
          simClock.current = 0;
          simEndHold.current = 0;
        }
      } else {
        simClock.current = Math.min(maxSimSec, simClock.current + (dt / 18000) * maxSimSec);
      }
      const scrolling = isPageScrolling();
      const interval = scrolling ? 250 : isMobileViewport() ? 100 : 66;
      if (now - lastPublished >= interval || simClock.current === maxSimSec) {
        lastPublished = now;
        setSimTimeSec(simClock.current);
      }
    };
    raf = requestAnimationFrame(tickClock);
    return () => cancelAnimationFrame(raf);
  }, [playing, panelVisible, isNearViewport, route.steps.length, route.suite, maxSimSec]);

  useEffect(() => {
    if (route.steps.length === 0) return;
    setActiveStep(deviceSnapshot(route, env, simTimeSec).stepIndex);
  }, [simTimeSec, route, env]);

  const stateRef = useRef({
    envId,
    env,
    facilityConfig,
    canvasTool,
    route,
    emergencyType,
    activeHazard,
    explode: explodeUi,
    simClock,
    totalLevels,
    resolvedEncounters,
    encounterAlerts,
    dragMode,
    cameraLocked,
    autoFocus,
    groupSim,
    suite,
  });
  stateRef.current = {
    envId,
    env,
    facilityConfig,
    canvasTool,
    route,
    emergencyType,
    activeHazard,
    explode: explodeUi,
    simClock,
    totalLevels,
    resolvedEncounters,
    encounterAlerts,
    dragMode,
    cameraLocked,
    autoFocus,
    groupSim,
    suite,
  };

  const callbacksRef = useRef({
    onInjectHazard: (pt: CustomHazardPoint) => {
      const st = stateRef.current;
      if (st.suite) {
        const nearest = [...st.env.nodes].sort((a, b) =>
          (Math.hypot(a.x - pt.x, a.z - pt.z) + Math.abs(a.level - pt.level) * 2) -
          (Math.hypot(b.x - pt.x, b.z - pt.z) + Math.abs(b.level - pt.level) * 2))[0];
        if (nearest) {
          const current = st.suite.fn;
          const nextFn = isEmergencyFunction(current) && current !== "blocked" ? current : "fire";
          setSuiteFn(nextFn);
          setSuiteOptionState({ env: st.env, options: { ...st.suite.options, incident: nearest.id } });
          setSuiteAlert({ state: "idle", time: 0 });
          resetSim();
          setPlaying(true);
        }
        return;
      }
      setCustomHazard(pt);
      setHazardId("__custom__");
      setEmergencyType((prev) => (prev === "none" ? "fire" : prev));
      setActiveStep(0);
      resetSim();
      setPlaying(true);
    },
    onDockGarage: (side: GarageDockSide) => {
      setFacilityConfig((prev) => (prev.garageSide === side ? prev : { ...prev, garageSide: side }));
    },
  });

  const api = useRef<{
    zoom: (d: number) => void; reset: () => void; renderNow?: () => void;
    pickEmergency?: (x: number, y: number) => EmergencyDropTarget | null;
    previewEmergency?: (target: EmergencyDropTarget | null, color?: string) => void;
  } | null>(null);

  const focusCamera = (focus: CameraFocus, manual = true) => {
    const rig = cameraRig.current!;
    if (cutawayModeRef.current === "exterior") changeCutawayMode("auto");
    if (manual) setAutoFocus(false);
    const changed = !rig.focus || rig.focus.key !== focus.key;
    rig.focus = focus;
    rig.manual = true;
    if (changed || manual) {
      rig.goalPan.set(0, 0, 0);
      rig.goalZoom = focus.kind === "group" ? 2.6 : focus.kind === "point" || focus.kind === "node" ? 2.7 : 2.8;
    }
    setCameraFocus(focus);
  };

  const zoomCamera = (factor: number) => {
    const rig = cameraRig.current!;
    rig.goalZoom = clampCam(rig.goalZoom * factor, 0.5, 8);
    rig.manual = true;
    // Zooming in from the overview centers on the current guided person,
    // keeping the time-matched action in view.
    if (factor > 1 && !rig.focus && rig.goalZoom > 1.8) {
      const f: CameraFocus = { key: "person", kind: "person", label: "Your Person", track: "blue" };
      rig.focus = f;
      setCameraFocus(f);
    }
  };

  const resetCamera = (resetExplode = false) => {
    const rig = cameraRig.current!;
    rig.focus = null;
    rig.goalZoom = 1;
    rig.goalY = 0.42;
    rig.goalX = 0.24;
    rig.goalPan.set(0, 0, 0);
    rig.manual = false;
    setCameraFocus(null);
    setAutoFocus(false);
    changeCutawayMode("auto");
    if (resetExplode) setExplodeUi(0.2);
  };

  const stepCutawayFloor = (delta: number) => {
    const next = Math.max(envId === "building" ? -3 : 0, Math.min(totalLevels - 1, cutawayLevel.current + delta));
    const nodes = env.nodes.filter((n) => n.level === next && n.zone !== "exterior");
    const node = nodes.find((n) => n.id.endsWith("_center")) ?? nodes[0];
    const y = getLevelY(envId, next, explodeUi, totalLevels) + 0.12;
    const x = node?.x ?? (envId === "building" ? -1 : 0);
    const z = node?.z ?? 0;
    focusCamera({
      key: "cutaway-floor-" + next,
      kind: "point",
      label: floorName(envId, next),
      point: [x, y, z],
      level: next,
    });
    changeCutawayMode("cutaway");
  };

  const focusCallbacks = useRef({ focusCamera, resetCamera });
  focusCallbacks.current = { focusCamera, resetCamera };

  useEffect(() => {
    if (!isNearViewport) return;
    const el = mount.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f1f3);

    const width = el.clientWidth || 680;
    let height = el.clientHeight || (window.innerWidth >= 1060 ? 600 : 470);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 220);
    camera.position.set(6.5, 4.8, 7.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8e0, 1.38);
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(8, 14, 7);
    const fill = new THREE.DirectionalLight(0xcbd5e1, 0.55);
    fill.position.set(-7, 6, -6);
    scene.add(hemi, key, fill);

    const grid = new THREE.GridHelper(22, 44, 0xc4c8d0, 0xdcdfe5);
    grid.position.y = 0;
    scene.add(grid);

    // Shared lightweight CAD materials
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xfafbf9, roughness: 0.58, metalness: 0.04 });
    const skyLobbyMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.42, metalness: 0.08 });
    const garageMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.65, metalness: 0.06 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 });
    const elevMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.25 });
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.35 });
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xdbe0e8, roughness: 0.68, metalness: 0.05 });
    const roofEquipMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const partitionMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.45,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.55 });
    const poolMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.2 });
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x6b9071, roughness: 0.85 });
    const clinicRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const daycareGreenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
    const courtMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const blueRouteMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.28, metalness: 0.15 });
    const redRouteMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, transparent: true, opacity: 0.8 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, transparent: true, opacity: 0.32 });
    const userMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.15 });
    const partnerMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.25, metalness: 0.15 });

    const makeVehicle = (x: number, y: number, z: number, len: number, h: number, color: number, rotY = 0) => {
      const vg = new THREE.Group();
      vg.position.set(x, y, z);
      vg.rotation.y = rotY;
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.2 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, len), mat);
      body.position.y = h / 2;
      addEdges(body, 0x334155, 0.35);
      mat.userData.facilityOwned = true;
      vg.add(body);
      return vg;
    };

    const makeTree = (x: number, z: number, scale = 1) => {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 * scale, 0), foliageMat);
      crown.position.y = 0.28 * scale;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.1, 0.32 * scale), parapetMat);
      base.position.y = 0.05;
      tg.add(base, crown);
      return tg;
    };

    const root = new THREE.Group();
    scene.add(root);

    const facilityGroup = new THREE.Group();
    root.add(facilityGroup);

    const overlayGroup = new THREE.Group();
    root.add(overlayGroup);
    const groupLayer: ReturnType<typeof GroupLayerFactory> = createGroupLayer(root);
    let suiteScene: SuiteScene | null = null;
    let suiteSceneSim: typeof stateRef.current.suite = null;
    let suiteSceneExplode = -1;

    const userGroup = new THREE.Group();
    const userDot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), userMat);
    const userRing = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.28, 28),
      new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    userRing.rotation.x = -Math.PI / 2;
    userRing.position.y = -0.05;
    userGroup.add(userDot, userRing);
    root.add(userGroup);

    const partnerGroup = new THREE.Group();
    const partnerDot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), partnerMat);
    partnerGroup.add(partnerDot);
    root.add(partnerGroup);

    // Dynamic handles updated per facility rebuild
    let clickableMeshes: THREE.Object3D[] = [];
    let garageRootGroup: THREE.Group | null = null;
    let lastFacilitySig = "";
    let architecture: ArchitecturalVenues | null = null;

    const dummy = new THREE.Object3D();

    const rebuildFacility = () => {
      const { envId: curEnvId, facilityConfig: cfg, env: curEnv, explode, totalLevels: totL } = stateRef.current;
      const sig = `${curEnvId}|${cfg.buildingFloors}|${cfg.garageEnabled}|${cfg.garageDecks}|${cfg.garageSide}|${cfg.shipDecks}|${cfg.shipDocked}|${cfg.hospitalFloors}|${cfg.arenaScale}|${cfg.museumFloors}|${cfg.daycareScale}|${explode.toFixed(2)}`;
      if (sig === lastFacilitySig) return;
      lastFacilitySig = sig;

      architecture?.releaseFacility(facilityGroup);
      architecture?.clear();
      disposeGroup(facilityGroup);
      clickableMeshes = [];
      garageRootGroup = null;

      // =======================================================================
      // 1. HIGH-RISE & VEGAS RESORT-CASINO (2 TO 100 FLOORS, INSTANCEDMESH)
      // =======================================================================
      if (curEnvId === "building") {
        const floors = normalizeBuildingFloors(cfg.buildingFloors);
        const garageOn = cfg.garageEnabled;
        const gDecks = garageOn ? Math.max(1, Math.min(8, cfg.garageDecks)) : 0;
        const side = cfg.garageSide;
        const { gx, gz } = getGarageAnchor(side);

        // Perimeter Fire-Lane Road & Site Plazas
        const fireLane = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.025, 6.2), roadMat);
        fireLane.position.set(-0.9, 0.012, 0.0);
        addEdges(fireLane, 0x94a3b8, 0.35);
        facilityGroup.add(fireLane);

        // Rear Loading Dock & Delivery Trucks + Central Chiller / Utility Plant
        const loadingDock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 1.1), parapetMat);
        loadingDock.position.set(-3.35, 0.18, -1.65);
        addEdges(loadingDock, 0x475569, 0.5);
        facilityGroup.add(loadingDock);
        facilityGroup.add(makeVehicle(-3.6, 0.03, -2.55, 0.72, 0.28, 0x64748b, 0.15));
        facilityGroup.add(makeVehicle(-3.1, 0.03, -2.6, 0.72, 0.28, 0x94a3b8, -0.05));

        const chillerPlant = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.9), roofEquipMat);
        chillerPlant.position.set(-4.35, 0.21, -0.95);
        addEdges(chillerPlant, 0x334155, 0.5);
        facilityGroup.add(chillerPlant);
        for (const cz of [-1.15, -0.75]) {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.32, 12), elevMat);
          tower.position.set(-4.35, 0.56, cz);
          facilityGroup.add(tower);
        }

        // Grand Porte-Cochère / Valet Drop-Off Canopy (North)
        const porte = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.95), mullionMat);
        porte.position.set(-1.0, 0.52, -1.85);
        addEdges(porte, 0x1e293b, 0.55);
        facilityGroup.add(porte);
        facilityGroup.add(makeTree(-2.4, -2.35, 1.0), makeTree(0.4, -2.35, 1.0));

        // GRAND RESORT PODIUM (L1-L3): Casino, Convention Wing, Theater Pavilion, Embedded Medical Clinic & Daycare!
        const podiumCount = Math.min(3, floors);
        for (let i = 0; i < podiumCount; i++) {
          const y = getLevelY("building", i, explode, totL);
          const tag = buildingFloorTag(i);
          // Main Casino / Podium Slab
          const pSlab = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.09, 3.0), slabMat);
          pSlab.position.set(-1.0, y, 0.1);
          pSlab.userData = { clickableFloor: true, level: i, floorTag: tag, zoneLabel: i === 0 ? "Casino Podium" : "Resort Podium" };
          addEdges(pSlab, 0x475569, 0.55);
          facilityGroup.add(pSlab);
          clickableMeshes.push(pSlab);

          if (i === 0) {
            // Convention & Ballroom Wing (West)
            const conv = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 2.2), partitionMat);
            conv.position.set(-2.85, y + 0.28, 0.25);
            addEdges(conv, 0x475569, 0.5);
            // Theater / Arena Pavilion (East)
            const theater = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.52, 12), partitionMat);
            theater.position.set(1.15, y + 0.28, -0.65);
            addEdges(theater, 0x475569, 0.5);
            // Embedded In-Building Medical Clinic / Urgent Care (South-West Podium with crimson cross accent)
            const clinic = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.82), partitionMat);
            clinic.position.set(-2.25, y + 0.24, 1.45);
            addEdges(clinic, 0xdc2626, 0.65);
            const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.07), clinicRedMat);
            crossH.position.set(-2.25, y + 0.47, 1.45);
            const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.24), clinicRedMat);
            crossV.position.set(-2.25, y + 0.47, 1.45);
            facilityGroup.add(conv, theater, clinic, crossH, crossV);
          }

          if (i === 1) {
            // Embedded L2 In-Building Daycare & Youth Wing (East Podium with emerald terrace accent)
            const dcWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.4, 0.88), partitionMat);
            dcWing.position.set(1.05, y + 0.23, 0.95);
            addEdges(dcWing, 0x059669, 0.65);
            const dcAccent = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.68), daycareGreenMat);
            dcAccent.position.set(1.05, y + 0.05, 0.95);
            facilityGroup.add(dcWing, dcAccent);
          }

          if (i === 2) {
            // L3 Resort Pool Deck on podium terrace
            const pool = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.62), poolMat);
            pool.position.set(0.65, y + 0.06, 0.85);
            facilityGroup.add(pool);
          }
        }

        for (let lv = -3; lv <= -1; lv++) {
          const basement = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.09, 3.04), slabMat);
          basement.position.set(-1, getLevelY("building", lv, explode, totL), 0.1);
          basement.userData = { clickableFloor: true, level: lv, floorTag: buildingFloorTag(lv), zoneLabel: "Basement" };
          facilityGroup.add(basement);
          clickableMeshes.push(basement);
        }

        // HIGH-RISE TOWER using Three.js InstancedMesh for silky-smooth 60 FPS!
        if (floors > 3) {
          const towerCount = floors - 3;
          const slabGeo = new THREE.BoxGeometry(2.75, 0.065, 1.95);
          const instSlabs = new THREE.InstancedMesh(slabGeo, slabMat, towerCount);
          instSlabs.userData = { clickableFloor: true, isInstancedTower: true, startLevel: 3, zoneLabel: "High-Rise Tower" };

          const glassGeo = new THREE.BoxGeometry(2.72, 0.065, 1.92);
          const instGlass = new THREE.InstancedMesh(glassGeo, glassMat, towerCount);

          for (let t = 0; t < towerCount; t++) {
            const lv = t + 3;
            const y = getLevelY("building", lv, explode, totL);
            const frac = lv / floors;
            // Iconic Vegas stepped/terraced supertall profile
            const sx = frac > 0.75 ? 0.76 : frac > 0.45 ? 0.88 : 1.0;
            const sz = frac > 0.75 ? 0.78 : frac > 0.45 ? 0.9 : 1.0;

            dummy.position.set(-1.0, y, 0.1);
            dummy.scale.set(sx, 1, sz);
            dummy.updateMatrix();
            instSlabs.setMatrixAt(t, dummy.matrix);

            const nextY = lv + 1 < floors ? getLevelY("building", lv + 1, explode, totL) : y + 0.14;
            const bandH = Math.max(0.05, (nextY - y) * 0.72);
            dummy.position.set(-1.0, y + bandH * 0.5, 0.1);
            dummy.scale.set(sx * 0.98, bandH / 0.065, sz * 0.98);
            dummy.updateMatrix();
            instGlass.setMatrixAt(t, dummy.matrix);
          }
          instSlabs.instanceMatrix.needsUpdate = true;
          instGlass.instanceMatrix.needsUpdate = true;
          facilityGroup.add(instSlabs, instGlass);
          clickableMeshes.push(instSlabs);

          // Highlighted Sky-Lobby / Refuge Transfer Floors (L25, L50, L75)
          for (const sl of [24, 49, 74]) {
            if (sl < floors - 1) {
              const sy = getLevelY("building", sl, explode, totL);
              const skyBand = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 1.88), skyLobbyMat);
              skyBand.position.set(-1.0, sy + 0.04, 0.1);
              addEdges(skyBand, 0x1d4ed8, 0.65);
              facilityGroup.add(skyBand);
            }
          }
        }

        // 4 Full-Height Pressurized Stairwell Cores + Express Elevator Shaft
        const topY = getLevelY("building", floors - 1, explode, totL);
        const coreH = topY + 0.35;
        for (const [sx, sz] of [[-2.05, -0.65], [0.05, -0.65], [-2.05, 0.85], [0.05, 0.85]]) {
          const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, coreH, 0.28), coreMat);
          shaft.position.set(sx, coreH / 2 + 0.1, sz);
          facilityGroup.add(shaft);
        }
        const elevShaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, coreH, 0.3), elevMat);
        elevShaft.position.set(-1.0, coreH / 2 + 0.1, -0.55);
        facilityGroup.add(elevShaft);

        // Rooftop Mechanical Penthouse + Rooftop Pool + Helipad (H)
        const penthouse = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.32, 0.72), roofEquipMat);
        penthouse.position.set(-1.45, topY + 0.22, -0.25);
        addEdges(penthouse, 0x334155, 0.55);
        const roofPool = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.42), poolMat);
        roofPool.position.set(-1.35, topY + 0.08, 0.45);
        facilityGroup.add(penthouse, roofPool, makeHelipad(-0.35, topY + 0.12, 0.15, 0.38));

        // Draggable / Dockable Multi-Deck Parking Garage (1..8 decks via InstancedMesh!)
        if (garageOn && gDecks > 0) {
          garageRootGroup = new THREE.Group();
          garageRootGroup.position.set(gx, 0, gz);
          facilityGroup.add(garageRootGroup);

          const gGeo = new THREE.BoxGeometry(2.1, 0.075, 2.1);
          const gInst = new THREE.InstancedMesh(gGeo, garageMat, gDecks);
          gInst.userData = { clickableFloor: true, isInstancedGarage: true, startLevel: 0, zoneLabel: "Parking Garage" };
          for (let gi = 0; gi < gDecks; gi++) {
            const gy = getLevelY("building", gi, explode, totL);
            dummy.position.set(0, gy, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            gInst.setMatrixAt(gi, dummy.matrix);
          }
          gInst.instanceMatrix.needsUpdate = true;
          garageRootGroup.add(gInst);
          clickableMeshes.push(gInst);

          const gTopY = getLevelY("building", gDecks - 1, explode, totL);
          const gStairH = gTopY + 0.45;
          const gStair = new THREE.Mesh(new THREE.BoxGeometry(0.36, gStairH, 0.38), coreMat);
          gStair.position.set(-0.65, gStairH / 2 + 0.1, -0.65);
          garageRootGroup.add(gStair);

          // Parked car silhouettes on top garage deck
          garageRootGroup.add(makeVehicle(-0.2, gTopY + 0.05, 0.55, 0.42, 0.13, 0x64748b, 0));
          garageRootGroup.add(makeVehicle(0.35, gTopY + 0.05, 0.55, 0.42, 0.13, 0x94a3b8, Math.PI));

          // Auto-rebuilt Ground Breezeway + L2 Glass Skybridge connecting Building <-> Garage
          const y1 = getLevelY("building", 0, explode, totL);
          const y2 = getLevelY("building", 1, explode, totL);
          if (side === "east" || side === "west") {
            const cx = side === "east" ? 1.85 : -3.85;
            const bw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.55), garageMat);
            bw.position.set(cx, y1, 0.1);
            addEdges(bw, 0x475569, 0.5);
            facilityGroup.add(bw);
            if (gDecks >= 2 && floors >= 2) {
              const sb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.48), glassMat);
              sb.position.set(cx, y2 + 0.18, 0.1);
              addEdges(sb, 0x1d4ed8, 0.7);
              facilityGroup.add(sb);
            }
          } else {
            const cz = side === "south" ? 2.2 : -2.1;
            const bw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.95), garageMat);
            bw.position.set(-1.0, y1, cz);
            addEdges(bw, 0x475569, 0.5);
            facilityGroup.add(bw);
            if (gDecks >= 2 && floors >= 2) {
              const sb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.95), glassMat);
              sb.position.set(-1.0, y2 + 0.18, cz);
              addEdges(sb, 0x1d4ed8, 0.7);
              facilityGroup.add(sb);
            }
          }
        }

        for (const mId of curEnv.musterNodeIds) {
          const mn = curEnv.nodes.find((n) => n.id === mId);
          if (mn) facilityGroup.add(makePad(mn.x, 0.04, mn.z, 0x059669));
        }
      }

      // =======================================================================
      // 2. SHIP (3-20 DECKS) + FULL CRUISE TERMINAL & PORT DOCK COMPLEX
      // =======================================================================
      else if (curEnvId === "ship") {
        const { decks, baseLength, baseBeam } = getShipScale(cfg.shipDecks);
        const docked = cfg.shipDocked;
        const musterIdx = Math.min(decks - 2, Math.max(1, Math.floor(decks * 0.45)));
        const aftX = -baseLength * 0.3;
        const fwdX = baseLength * 0.25;

        // Waterline plane
        const water = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.set(0, 0.02, docked ? -1.2 : 0);
        facilityGroup.add(water);

        // Tapered Multi-Deck Hull (3..20 decks)
        const baseShape = makeHullShape(baseLength, baseBeam);
        const baseExtrude = new THREE.ExtrudeGeometry(baseShape, { depth: 0.06, bevelEnabled: false });
        baseExtrude.rotateX(-Math.PI / 2);

        const instDecks = new THREE.InstancedMesh(baseExtrude, slabMat, decks);
        instDecks.userData = { clickableFloor: true, isInstancedShip: true, startLevel: 0, zoneLabel: "Vessel Deck" };
        for (let i = 0; i < decks; i++) {
          const y = getLevelY("ship", i, explode, totL);
          const frac = i / Math.max(1, decks - 1);
          const sx = frac > 0.72 ? 1 - (frac - 0.72) * 0.72 : 0.94 + Math.sin(frac * Math.PI) * 0.06;
          const sz = frac > 0.78 ? 0.85 : 1.0;
          dummy.position.set(0, y, 0);
          dummy.scale.set(sx, 1, sz);
          dummy.updateMatrix();
          instDecks.setMatrixAt(i, dummy.matrix);
        }
        instDecks.instanceMatrix.needsUpdate = true;
        facilityGroup.add(instDecks);
        clickableMeshes.push(instDecks);

        // Vertical Aft & Forward Stair Cores
        const topY = getLevelY("ship", decks - 1, explode, totL);
        for (const sx of [aftX, fwdX]) {
          const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, topY + 0.15, 0.34), coreMat);
          core.position.set(sx, (topY + 0.15) / 2 + 0.15, 0);
          facilityGroup.add(core);
        }

        // Instanced Lifeboat / Tender Davit Bays on Muster Deck
        const musterY = getLevelY("ship", musterIdx, explode, totL);
        const boatCount = Math.max(4, Math.min(12, Math.floor(baseLength * 1.4)));
        const boatGeo = new THREE.BoxGeometry(0.42, 0.14, 0.16);
        const instBoats = new THREE.InstancedMesh(boatGeo, amberMat, boatCount);
        for (let b = 0; b < boatCount; b++) {
          const bx = -baseLength * 0.34 + (b / Math.max(1, boatCount - 1)) * (baseLength * 0.62);
          dummy.position.set(bx, musterY + 0.12, -baseBeam * 0.48);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          instBoats.setMatrixAt(b, dummy.matrix);
        }
        instBoats.instanceMatrix.needsUpdate = true;
        facilityGroup.add(instBoats);

        // Top Deck: Lido Pool, Twin Funnel Stack, Navigation Bridge & Aft Helipad (H)
        const lidoPool = new THREE.Mesh(new THREE.BoxGeometry(baseLength * 0.22, 0.05, baseBeam * 0.36), poolMat);
        lidoPool.position.set(-0.2, topY + 0.08, 0);
        const funnel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.52, 10), coreMat);
        funnel1.position.set(-baseLength * 0.16, topY + 0.32, -0.18);
        const funnel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.52, 10), coreMat);
        funnel2.position.set(-baseLength * 0.16, topY + 0.32, 0.18);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, baseBeam * 0.72), slabMat);
        bridge.position.set(baseLength * 0.2, topY + 0.2, 0);
        addEdges(bridge, 0x334155, 0.6);
        facilityGroup.add(lidoPool, funnel1, funnel2, bridge, makeHelipad(-baseLength * 0.34, topY + 0.12, 0, 0.34));

        // FULL ATTACHED CRUISE TERMINAL & PORT DOCK COMPLEX (when Docked at Pier)
        if (docked) {
          const pierZ = baseBeam * 0.55 + 1.15;
          const termZ = pierZ + 1.35;

          // Concrete Pier / Wharf
          const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.18, 4.4), parapetMat);
          pier.position.set(0, 0.09, pierZ + 1.1);
          pier.userData = { clickableFloor: true, level: 0, floorTag: "Pier Apron", zoneLabel: "Port Dock" };
          addEdges(pier, 0x475569, 0.5);
          facilityGroup.add(pier);
          clickableMeshes.push(pier);

          // Articulated Passenger Gangway (Vessel Deck 2 <-> Terminal L2)
          const d2Y = getLevelY("ship", 1, explode, totL);
          const gangway = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 1.85), glassMat);
          gangway.position.set(-0.05, d2Y + 0.16, pierZ - 0.1);
          gangway.userData = { clickableFloor: true, level: 1, floorTag: "Gangway", zoneLabel: "Passenger Gangway" };
          addEdges(gangway, 0x1d4ed8, 0.75);
          facilityGroup.add(gangway);
          clickableMeshes.push(gangway);

          // Two-Story Cruise Terminal (Security, Customs/Baggage, Pierce Pass Gates)
          const term = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.92, 1.5), slabMat);
          term.position.set(-0.05, 0.62, termZ);
          term.userData = { clickableFloor: true, level: 1, floorTag: "Terminal L2", zoneLabel: "Cruise Terminal" };
          addEdges(term, 0x334155, 0.6);
          facilityGroup.add(term);
          clickableMeshes.push(term);

          // Port Parking Structure (East of Terminal) + Shuttle/Coach Staging Bays
          const portGarage = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 1.45), garageMat);
          portGarage.position.set(2.85, 0.55, termZ + 0.1);
          addEdges(portGarage, 0x475569, 0.55);
          facilityGroup.add(portGarage);
          facilityGroup.add(makeVehicle(1.6, 0.18, termZ + 1.15, 0.82, 0.26, 0x1d4ed8, Math.PI / 2));
          facilityGroup.add(makeVehicle(2.6, 0.18, termZ + 1.15, 0.82, 0.26, 0x64748b, Math.PI / 2));

          // Provisioning Cargo Crane & Supply Yard (West of Terminal)
          const craneMast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.16), amberMat);
          craneMast.position.set(-3.4, 0.9, pierZ + 0.2);
          const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.85), amberMat);
          craneBoom.position.set(-3.4, 1.55, pierZ - 0.5);
          const container1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.28), elevMat);
          container1.position.set(-3.6, 0.31, termZ);
          facilityGroup.add(craneMast, craneBoom, container1);

          // Shoreline Muster Assembly Pad
          facilityGroup.add(makePad(-2.35, 0.2, termZ + 0.25, 0x059669));
        }
      }

      // =======================================================================
      // 3. DEDICATED HOSPITAL CAMPUS (3 TO 12 FLOORS, INSTANCEDMESH)
      // =======================================================================
      else if (curEnvId === "hospital") {
        const floors = Math.max(3, Math.min(12, cfg.hospitalFloors));
        const slabGeo = new THREE.BoxGeometry(3.2, 0.08, 2.0);
        const instHosp = new THREE.InstancedMesh(slabGeo, slabMat, floors);
        instHosp.userData = { clickableFloor: true, isInstancedTower: true, startLevel: 0, zoneLabel: "Inpatient Tower" };
        for (let i = 0; i < floors; i++) {
          const y = getLevelY("hospital", i, explode, totL);
          dummy.position.set(-0.6, y, 0);
          dummy.scale.set(i < 2 ? 1.15 : 0.95, 1, i < 2 ? 1.1 : 0.92);
          dummy.updateMatrix();
          instHosp.setMatrixAt(i, dummy.matrix);
        }
        instHosp.instanceMatrix.needsUpdate = true;
        facilityGroup.add(instHosp);
        clickableMeshes.push(instHosp);

        // ER & Ambulance Bay (West) with parked ambulances & Red Cross accent
        const erWing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.4), partitionMat);
        erWing.position.set(-2.85, 0.39, 0.65);
        addEdges(erWing, 0xdc2626, 0.65);
        const erCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.7), clinicRedMat);
        erCanopy.position.set(-3.35, 0.52, 1.35);
        facilityGroup.add(erWing, erCanopy);
        facilityGroup.add(makeVehicle(-3.55, 0.04, 1.45, 0.55, 0.24, 0xffffff, 0.2));
        facilityGroup.add(makeVehicle(-3.05, 0.04, 1.55, 0.55, 0.24, 0xffffff, 0.1));

        // Diagnostic Imaging Wing + Attached Visitor Garage (East)
        const imaging = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.3), partitionMat);
        imaging.position.set(1.25, 0.39, 0.55);
        addEdges(imaging, 0x475569, 0.5);
        const vGarage = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 1.85), garageMat);
        vGarage.position.set(2.95, 0.62, 0.1);
        addEdges(vGarage, 0x475569, 0.55);
        facilityGroup.add(imaging, vGarage);

        // Rooftop Medevac Helipad (H)
        const hTopY = getLevelY("hospital", floors - 1, explode, totL);
        facilityGroup.add(makeHelipad(-0.6, hTopY + 0.1, 0, 0.48));
        facilityGroup.add(makePad(-0.6, 0.04, -2.35, 0x059669), makePad(-2.35, 0.04, 2.35, 0x059669));
      }

      // =======================================================================
      // 4. GENERIC SPORTING ARENA (TIERED SEATING BOWL & CONCOURSES)
      // =======================================================================
      else if (curEnvId === "arena") {
        const scale = cfg.arenaScale;
        const r = scale === "compact" ? 2.1 : scale === "mega" ? 2.85 : 2.45;

        // Event Floor / Center Court
        const court = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, 0.08, r * 0.55), courtMat);
        court.position.set(0, 0.14, 0);
        court.userData = { clickableFloor: true, level: 0, floorTag: "Floor", zoneLabel: "Event Court" };
        addEdges(court, 0xb45309, 0.6);
        facilityGroup.add(court);
        clickableMeshes.push(court);

        // Tiered Octagonal Seating Bowl + Lower & Upper Concourse Rings
        for (let lv = 0; lv < 3; lv++) {
          const y = getLevelY("arena", lv, explode, 3);
          const outerR = r * (0.78 + lv * 0.16);
          const innerR = r * (0.52 + lv * 0.14);
          const shape = new THREE.Shape();
          for (let s = 0; s < 8; s++) {
            const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
            const px = Math.cos(a) * outerR;
            const pz = Math.sin(a) * outerR * 0.85;
            if (s === 0) shape.moveTo(px, pz);
            else shape.lineTo(px, pz);
          }
          shape.closePath();
          const hole = new THREE.Path();
          for (let s = 0; s < 8; s++) {
            const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
            const px = Math.cos(a) * innerR;
            const pz = Math.sin(a) * innerR * 0.85;
            if (s === 0) hole.moveTo(px, pz);
            else hole.lineTo(px, pz);
          }
          hole.closePath();
          shape.holes.push(hole);

          const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
          extrude.rotateX(-Math.PI / 2);
          const bowlRing = new THREE.Mesh(extrude, lv === 1 ? skyLobbyMat : slabMat);
          bowlRing.position.y = y;
          bowlRing.userData = {
            clickableFloor: true,
            level: lv,
            floorTag: lv === 0 ? "Lower" : lv === 1 ? "L1 Ring" : "Upper Bowl",
            zoneLabel: "Arena Concourse",
          };
          addEdges(bowlRing, 0x334155, 0.55);
          facilityGroup.add(bowlRing);
          clickableMeshes.push(bowlRing);
        }

        // North & South Exterior Transit / Parking Muster Plazas
        facilityGroup.add(makePad(0, 0.04, -r - 1.15, 0x059669), makePad(0, 0.04, r + 1.15, 0x059669));
      }

      // =======================================================================
      // 5. HORIZON SCIENCE MUSEUM (SYNTHETIC, 2-5 FLOORS + PLANETARIUM DOME)
      // =======================================================================
      else if (curEnvId === "museum") {
        const floors = Math.max(2, Math.min(5, cfg.museumFloors));
        for (let i = 0; i < floors; i++) {
          const y = getLevelY("museum", i, explode, totL);
          const slab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 2.2), slabMat);
          slab.position.set(-0.4, y, 0.1);
          slab.userData = { clickableFloor: true, level: i, floorTag: `L${i + 1}`, zoneLabel: "Exhibition Gallery" };
          addEdges(slab, 0x475569, 0.55);
          facilityGroup.add(slab);
          clickableMeshes.push(slab);
        }

        // Central Skylight Rotunda
        const topY = getLevelY("museum", floors - 1, explode, totL);
        const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, topY + 0.35, 20), glassMat);
        rotunda.position.set(-0.4, (topY + 0.35) / 2 + 0.1, 0);
        addEdges(rotunda, 0x1d4ed8, 0.5);
        facilityGroup.add(rotunda);

        // Planetarium / IMAX Hemisphere Dome
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
          parapetMat,
        );
        dome.position.set(1.85, 0.14, -0.95);
        addEdges(dome, 0x334155, 0.45);
        facilityGroup.add(dome);

        // Sculpture Garden trees & Muster Pads
        facilityGroup.add(makeTree(-1.8, 1.9, 1.0), makeTree(1.0, 1.9, 1.0));
        facilityGroup.add(makePad(-0.4, 0.04, 2.25, 0x059669), makePad(-0.4, 0.04, -2.35, 0x059669));
      }

      // =======================================================================
      // 6. DEDICATED DAYCARE / YOUTH CENTER (WITH PARENT PICKUP LANE)
      // =======================================================================
      else {
        const scale = cfg.daycareScale;
        const isCompact = scale === "compact";
        const isMulti = scale === "multiwing";

        const wBase = isCompact ? 4.4 : 5.5;
        const dcBase = new THREE.Mesh(new THREE.BoxGeometry(wBase, 0.08, 3.0), slabMat);
        dcBase.position.set(-0.15, 0.12, 0);
        dcBase.userData = { clickableFloor: true, level: 0, floorTag: "L1", zoneLabel: "Daycare Campus" };
        addEdges(dcBase, 0x475569, 0.55);
        facilityGroup.add(dcBase);
        clickableMeshes.push(dcBase);

        // Parent Pickup Drive-Through Lane & Parent Cars
        const driveLane = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 0.9), roadMat);
        driveLane.position.set(-0.15, 0.02, -2.15);
        facilityGroup.add(driveLane);
        facilityGroup.add(makeVehicle(-1.6, 0.04, -2.15, 0.48, 0.16, 0x64748b, Math.PI / 2));
        facilityGroup.add(makeVehicle(1.2, 0.04, -2.15, 0.48, 0.16, 0x94a3b8, Math.PI / 2));

        if (!isCompact) {
          const cyPad = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 1.25), daycareGreenMat);
          cyPad.position.set(1.55, 0.13, 0.85);
          facilityGroup.add(cyPad);
        }

        if (isMulti) {
          const y2 = getLevelY("daycare", 1, explode, 2);
          const uSlab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.85), slabMat);
          uSlab.position.set(-0.1, y2, -0.35);
          uSlab.userData = { clickableFloor: true, level: 1, floorTag: "L2 Upper", zoneLabel: "STEM & Art Wing" };
          addEdges(uSlab, 0x475569, 0.55);
          facilityGroup.add(uSlab);
          clickableMeshes.push(uSlab);
        }

        facilityGroup.add(makePad(0.0, 0.06, -1.95, 0x059669), makePad(1.55, 0.06, 1.95, 0x059669));
      }
      if (!architecture) architecture = createArchitecturalVenues(scene, renderer, reduced);
      architecture.rebuild({ env: curEnvId, cfg, explode, total: totL, facility: facilityGroup, garage: garageRootGroup });
    };

    let lastOverlaySig = "";
    let lastOverlayRoute: SolvedRoute | null = null;
    let lastOverlayEnv: EnvironmentConfig | null = null;

    type SimTrace = {
      poly: SimPoly;
      mesh: THREE.Mesh | null;
      tubular: number;
    };
    type ScenePick = { focus: CameraFocus; position: THREE.Vector3; label?: THREE.Sprite; priority: number };
    type SimScene = {
      update: (t: number, now: number) => void;
      cleanup: () => void;
      layoutLabels: () => void;
      resolve: (focus: CameraFocus, t: number) => THREE.Vector3;
      picks: () => ScenePick[];
    };
    let simScene: SimScene | null = null;
    const rainbowTime = { value: 0 };

    const rebuildOverlays = () => {
      const {
        envId: curEnvId,
        env: curEnv,
        route: curRoute,
        emergencyType: curEm,
        activeHazard: curHz,
        explode,
        totalLevels: totL,
      } = stateRef.current;
      const sig = `${curEnvId}|${curEm}|${curHz.id}|${curHz.x.toFixed(2)}|${curHz.z.toFixed(2)}|${curHz.level}|${explode.toFixed(2)}|${totL}`;
      if (sig === lastOverlaySig && lastOverlayRoute === curRoute && lastOverlayEnv === curEnv) return;
      lastOverlaySig = sig;
      lastOverlayRoute = curRoute;
      lastOverlayEnv = curEnv;

      simScene?.cleanup();
      simScene = null;
      disposeGroup(overlayGroup);
      if (curRoute.suite) {
        userGroup.visible = false;
        partnerGroup.visible = false;
        return;
      }

      const nMap = Object.fromEntries(curEnv.nodes.map((n) => [n.id, n]));
      const toVec = (id: string, yOffset: number) => {
        const n = nMap[id];
        if (!n) return new THREE.Vector3(0, 0.2, 0);
        return new THREE.Vector3(n.x, getLevelY(curEnvId, n.level, explode, totL) + yOffset, n.z);
      };

      const S = Math.max(0.95, venueCameraFactor(curEnvId, totL, explode) * 0.82);
      const emergency = curEm !== "none";
      const timeline = curRoute.timeline;
      const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
      const hz = V(curHz.x, getLevelY(curEnvId, curHz.level, explode, totL) + 0.12, curHz.z);
      const ownedTextures: THREE.Texture[] = [];

      const basic = (color: number, opacity = 1) =>
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        });

      const addMesh = (
        parent: THREE.Object3D,
        geometry: THREE.BufferGeometry,
        material: THREE.Material,
        x = 0, y = 0, z = 0,
        order = 20,
      ) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.renderOrder = order;
        mesh.frustumCulled = false;
        parent.add(mesh);
        return mesh;
      };

      const labels: THREE.Sprite[] = [];
      const makeLabel = (text: string, bg: string, parent: THREE.Object3D, width = 1.65) => {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 112;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.roundRect(4, 4, 504, 104, 18);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 43px Geist, Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, 256, 58, 480);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        ownedTextures.push(texture);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        }));
        sprite.scale.set(width * S, width * S * 112 / 512, 1);
        sprite.renderOrder = 40;
        sprite.frustumCulled = false;
        sprite.userData.labelWidth = width;
        labels.push(sprite);
        parent.add(sprite);
        return sprite;
      };

      // Emergency depictions are rendered above the floor slabs so the incident
      // remains visible from the default camera, including inside tall towers.
      const hazardFx = new THREE.Group();
      hazardFx.position.copy(hz);
      hazardFx.scale.setScalar(S * 0.88);
      overlayGroup.add(hazardFx);
      hazardFx.visible = emergency;

      const flames: { mesh: THREE.Mesh; phase: number; height: number }[] = [];
      const smoke: { mesh: THREE.Mesh; phase: number; index: number }[] = [];
      const rings: THREE.Mesh[] = [];
      let beacon: THREE.Mesh | null = null;
      let medicalCross: THREE.Group | null = null;

      const flatRing = (parent: THREE.Object3D, inner: number, outer: number, color: number, opacity: number, y = 0.03) => {
        const ring = addMesh(parent, new THREE.RingGeometry(inner, outer, 48), basic(color, opacity), 0, y, 0, 19);
        ring.rotation.x = -Math.PI / 2;
        return ring;
      };

      if (emergency) {
        const baseColor = curEm === "structural" ? 0xd97706 : curEm === "medical" ? 0x059669 : 0xdc2626;
        flatRing(hazardFx, 0, 0.72, baseColor, 0.23, 0.01);
        flatRing(hazardFx, 0.66, 0.76, baseColor, 0.95, 0.025);

        if (curEm === "fire") {
          const tongues = [
            [0, 0, 0.43, 1.35],
            [-0.32, 0.08, 0.29, 0.91],
            [0.31, -0.04, 0.30, 1.02],
            [0.08, 0.30, 0.25, 0.76],
            [-0.08, -0.29, 0.26, 0.88],
          ];
          tongues.forEach(([x, z, r, h], i) => {
            const layers = [
              { color: 0xef4444, r: 1, h: 1, z: 0 },
              { color: 0xf97316, r: 0.72, h: 0.76, z: 0.025 },
              { color: 0xfde047, r: 0.40, h: 0.48, z: 0.05 },
            ];
            layers.forEach((layer, li) => {
              const geo = new THREE.ConeGeometry(r * layer.r, h * layer.h, 12, 3);
              geo.translate(0, (h * layer.h) / 2, 0);
              const flame = addMesh(hazardFx, geo, basic(layer.color, 0.96), x, 0.02, z + layer.z, 21 + li);
              flame.visible = false;
              flames.push({ mesh: flame, phase: i * 1.7 + li * 0.4, height: h });
            });
          });

          for (let i = 0; i < 11; i++) {
            const puff = addMesh(
              hazardFx,
              new THREE.IcosahedronGeometry(0.27, 2),
              basic(i % 3 === 0 ? 0x374151 : i % 3 === 1 ? 0x4b5563 : 0x6b7280, 0.72),
              0, 1, 0, 20,
            );
            puff.visible = false;
            smoke.push({ mesh: puff, phase: i / 11, index: i });
          }

          addMesh(hazardFx, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), basic(0x991b1b), 0.72, 0.35, 0.15, 24);
          beacon = addMesh(hazardFx, new THREE.SphereGeometry(0.12, 16, 16), basic(0xff1f1f), 0.72, 0.76, 0.15, 26);
          rings.push(flatRing(hazardFx, 0.78, 0.88, 0xef4444, 0.8));
        } else if (curEm === "threat") {
          for (let i = 0; i < 3; i++) {
            rings.push(flatRing(hazardFx, 0.88, 1.0, i % 2 === 0 ? 0xdc2626 : 0xf59e0b, 0.9, 0.04 + i * 0.015));
          }
          addMesh(hazardFx, new THREE.CylinderGeometry(0.06, 0.12, 1.15, 10), basic(0x991b1b, 0.9), 0, 0.57, 0, 22);
          beacon = addMesh(hazardFx, new THREE.OctahedronGeometry(0.36, 0), basic(0xdc2626), 0, 1.3, 0, 25);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            addMesh(hazardFx, new THREE.CylinderGeometry(0.055, 0.075, 0.38, 8), basic(0xdc2626), Math.cos(a) * 0.72, 0.19, Math.sin(a) * 0.72, 23);
          }
        } else if (curEm === "structural") {
          for (let i = 0; i < 9; i++) {
            const a = i * 2.399;
            const r = 0.12 + (i % 4) * 0.13;
            const debris = addMesh(
              hazardFx,
              new THREE.DodecahedronGeometry(0.18 + (i % 3) * 0.07, 0),
              basic(i % 2 ? 0x57534e : 0x78716c, 0.97),
              Math.cos(a) * r, 0.15 + (i % 3) * 0.08, Math.sin(a) * r, 22,
            );
            debris.rotation.set(i * 0.7, i * 1.1, i * 0.3);
          }
          for (const x of [-0.65, 0.65]) {
            addMesh(hazardFx, new THREE.BoxGeometry(0.1, 0.95, 0.12), basic(0x292524), x, 0.47, 0.35, 23);
          }
          for (let row = 0; row < 2; row++) {
            for (let i = 0; i < 6; i++) {
              addMesh(
                hazardFx,
                new THREE.BoxGeometry(0.25, 0.23, 0.14),
                basic(i % 2 ? 0x1f2937 : 0xf59e0b),
                -0.625 + i * 0.25, 0.48 + row * 0.32, 0.36, 24,
              );
            }
          }
          beacon = addMesh(hazardFx, new THREE.SphereGeometry(0.15, 14, 14), basic(0xf59e0b), 0.65, 1.08, 0.35, 26);
        } else if (curEm === "medical") {
          medicalCross = new THREE.Group();
          medicalCross.position.y = 0.85;
          hazardFx.add(medicalCross);
          addMesh(medicalCross, new THREE.CylinderGeometry(0.53, 0.53, 0.08, 32).rotateX(Math.PI / 2), basic(0xffffff), 0, 0, -0.03, 24);
          addMesh(medicalCross, new THREE.BoxGeometry(0.76, 0.25, 0.16), basic(0xdc2626), 0, 0, 0.03, 25);
          addMesh(medicalCross, new THREE.BoxGeometry(0.25, 0.76, 0.16), basic(0xdc2626), 0, 0, 0.03, 25);
          addMesh(hazardFx, new THREE.CylinderGeometry(0.05, 0.12, 0.5, 10), basic(0x059669), 0, 0.25, 0, 22);
          rings.push(flatRing(hazardFx, 0.78, 0.9, 0x10b981, 0.9));
          rings.push(flatRing(hazardFx, 0.78, 0.9, 0x2563eb, 0.8));
        }

        const names: Record<string, string> = {
          fire: "FIRE / SMOKE",
          threat: "ACTIVE THREAT",
          structural: "STRUCTURAL BLOCKAGE",
          medical: "MEDICAL EMERGENCY",
        };
        const label = makeLabel(names[curEm] ?? "EMERGENCY", curEm === "structural" ? "#B45309" : curEm === "medical" ? "#047857" : "#B91C1C", hazardFx, 1.85);
        // Parent is already scaled, so convert label to local units.
        label.scale.divideScalar(S);
        label.position.set(0, curEm === "fire" ? 2.75 : 1.85, 0);
      }

      // Build the visual journeys from the existing solved routes.
      const redBase = curRoute.baselineNodeIds.map((id) => toVec(id, 0.22));
      const blueBase = curRoute.safeNodeIds.map((id) => toVec(id, 0.22));
      if (!redBase.length) redBase.push(toVec(curRoute.targetNodeId, 0.22));
      if (!blueBase.length) blueBase.push(toVec(curRoute.targetNodeId, 0.22));

      const redOffset = V(0.055 * S, 0.015, 0.055 * S);
      const blueOffset = V(-0.055 * S, 0.035, -0.055 * S);
      const redPts = redBase.map((p) => p.clone().add(redOffset));
      let bluePts = blueBase.map((p) => p.clone().add(blueOffset));
      const hazardRoute = hz.clone().add(V(0, 0.12, 0));

      const horizontalUnit = (v: THREE.Vector3, fallback = V(1, 0, 0)) => {
        const out = V(v.x, 0, v.z);
        return out.lengthSq() > 0.0001 ? out.normalize() : fallback.clone();
      };

      const baseRedPoly = makeSimPoly(redPts);
      let approach = baseRedPoly;
      let wander = makeSimPoly([redPts[redPts.length - 1]]);
      let exit = makeSimPoly([redPts[redPts.length - 1]]);
      let blockPoint = hazardRoute.clone();

      if (emergency) {
        const near = simClosest(baseRedPoly, hazardRoute);
        const prefix = simSlice(baseRedPoly, 0, near.fraction);
        const before = prefix[prefix.length - 1];
        let away = horizontalUnit(before.clone().sub(hazardRoute), horizontalUnit(redPts[0].clone().sub(hazardRoute), V(0.7, 0, 0.7)));

        // If the baseline never approaches the incident, bring the red walker
        // to the actual emergency before it discovers the blockage.
        blockPoint = hazardRoute.clone().addScaledVector(away, 0.48 * S);
        const approachPts = [...prefix, blockPoint.clone()];
        approach = makeSimPoly(approachPts);

        const backFraction = approach.length > 0 ? Math.max(0.25, 1 - (1.25 * S) / approach.length) : 0;
        const back = simSlice(approach, 1, Math.min(0.8, backFraction));
        const backPoint = back[back.length - 1].clone();
        away = horizontalUnit(backPoint.clone().sub(hazardRoute), away);
        const perp = V(-away.z, 0, away.x);
        const w1 = backPoint.clone().addScaledVector(perp, 0.65 * S).addScaledVector(away, 0.18 * S);
        const w2 = backPoint.clone().addScaledVector(perp, -0.30 * S).addScaledVector(away, 0.48 * S);
        const w3 = backPoint.clone().addScaledVector(perp, 0.85 * S).addScaledVector(away, 0.55 * S);
        wander = makeSimPoly([...back, w1, w2, w3]);

        // Make the blue route visibly diverge away from the incident.
        const bluePoly0 = makeSimPoly(bluePts);
        const redStartDir = horizontalUnit(simPoint(approach, Math.min(1, 0.8 * S / Math.max(0.001, approach.length))).sub(redPts[0]));
        const blueStartDir = horizontalUnit(simPoint(bluePoly0, Math.min(1, 0.8 * S / Math.max(0.001, bluePoly0.length))).sub(bluePts[0]));
        const startsTogether = redStartDir.dot(blueStartDir) > 0.75;

        const detourBlue: THREE.Vector3[] = [bluePts[0].clone()];
        for (let i = 1; i < bluePts.length; i++) {
          const a = bluePts[i - 1];
          const b = bluePts[i];
          const seg = makeSimPoly([a, b]);
          const c = simClosest(seg, hazardRoute);
          if (c.point.distanceTo(hazardRoute) < 0.65 * S) {
            const dir = horizontalUnit(b.clone().sub(a), V(1, 0, 0));
            let side = V(-dir.z, 0, dir.x);
            const startAway = bluePts[0].clone().sub(hazardRoute);
            if (side.dot(startAway) < 0) side.negate();
            const p1 = hazardRoute.clone().addScaledVector(side, 1.05 * S).addScaledVector(dir, -0.55 * S);
            const p2 = hazardRoute.clone().addScaledVector(side, 1.05 * S).addScaledVector(dir, 0.55 * S);
            p1.y = c.point.y;
            p2.y = c.point.y;
            detourBlue.push(p1, p2);
          }
          detourBlue.push(b.clone());
        }
        bluePts = detourBlue;

        if (startsTogether && bluePts.length > 1) {
          const start = bluePts[0];
          let awayStart = horizontalUnit(start.clone().sub(hazardRoute), V(0, 0, 1));
          let side = V(-redStartDir.z, 0, redStartDir.x);
          if (side.dot(awayStart) < 0) side.negate();
          awayStart = side.multiplyScalar(0.85).addScaledVector(awayStart, 0.35).normalize();
          const first = start.clone().addScaledVector(awayStart, 0.95 * S);
          const bp = makeSimPoly(bluePts);
          const joinFraction = Math.min(0.65, (2.1 * S) / Math.max(0.001, bp.length));
          const second = simPoint(bp, joinFraction).addScaledVector(awayStart, 0.65 * S);
          bluePts = [start.clone(), first, second, ...simSlice(bp, joinFraction, 1)];
        }

        const redDest = redPts[redPts.length - 1];
        const blueDest = bluePts[bluePts.length - 1];
        const wanderEnd = wander.points[wander.points.length - 1];
        const sameDest = redDest.distanceTo(blueDest) < 0.4 * S;

        if (sameDest) {
          const bp = makeSimPoly(bluePts);
          // Join the latter part of the clear route, avoiding a return through the hazard.
          let bestF = 0.7;
          let bestScore = Infinity;
          for (let i = 0; i <= 20; i++) {
            const f = 0.45 + (i / 20) * 0.5;
            const p = simPoint(bp, f);
            const connection = makeSimPoly([wanderEnd, p]);
            const clearance = simClosest(connection, hazardRoute).point.distanceTo(hazardRoute);
            const score = wanderEnd.distanceTo(p) + (clearance < 0.65 * S ? 20 : 0);
            if (score < bestScore) {
              bestScore = score;
              bestF = f;
            }
          }
          exit = makeSimPoly([wanderEnd.clone(), ...simSlice(bp, bestF, 1).map((p) => p.add(V(0.12 * S, 0, 0.12 * S)))]);
        } else {
          const tailStart = Math.min(1, Math.max(near.fraction, 0.5));
          const tail = simSlice(baseRedPoly, tailStart, 1).filter((p) => p.distanceTo(hazardRoute) > 0.7 * S);
          const sidePoint = wanderEnd.clone().addScaledVector(
            horizontalUnit(wanderEnd.clone().sub(hazardRoute)),
            0.45 * S,
          );
          exit = makeSimPoly([wanderEnd.clone(), sidePoint, ...tail, redDest.clone()]);
        }
      }

      const bluePoly = makeSimPoly(bluePts);

      const makeTrace = (poly: SimPoly, color: number, ghost = false): SimTrace => {
        if (poly.length < 0.001) return { poly, mesh: null, tubular: 0 };
        const tubular = Math.max(48, Math.min(240, Math.ceil(poly.length * 24)));
        const radius = (ghost ? 0.018 : 0.052) * Math.max(1, S * 0.78);
        const material = basic(color, ghost ? 0.16 : 0.96);
        const mesh = addMesh(
          overlayGroup,
          new THREE.TubeGeometry(new SimCurve(poly), tubular, radius, 8, false),
          material,
          0, 0, 0,
          ghost ? 10 : 16,
        );
        if (!ghost) mesh.geometry.setDrawRange(0, 0);
        return { poly, mesh, tubular };
      };

      const setTrace = (trace: SimTrace, fraction: number) => {
        if (!trace.mesh) return;
        const f = Math.max(0, Math.min(1, fraction));
        trace.mesh.visible = f > 0;
        const segments = Math.ceil(f * trace.tubular);
        trace.mesh.geometry.setDrawRange(0, segments * 8 * 6);
      };

      // Build ONE continuous 3D Red polyline (approach -> wander -> exit) so
      // sampleRouteAtTime drives both the traced 3D line and walker in exact 1-to-1 lockstep.
      const concatPolyPoints = (polys: SimPoly[]): THREE.Vector3[] => {
        const pts: THREE.Vector3[] = [];
        for (const poly of polys) {
          for (const p of poly.points) {
            if (!pts.length || pts[pts.length - 1].distanceTo(p) > 0.0005) {
              pts.push(p.clone());
            }
          }
        }
        return pts.length ? pts : [V(0, 0.2, 0)];
      };

      const redFullPoly = emergency ? makeSimPoly(concatPolyPoints([approach, wander, exit])) : baseRedPoly;
      const redFullPts3D: [number, number, number][] = redFullPoly.points.map((p) => [p.x, p.y, p.z]);
      const bluePts3D: [number, number, number][] = bluePoly.points.map((p) => [p.x, p.y, p.z]);

      const redTotalLen = Math.max(0.001, approach.length + wander.length + exit.length);
      const fBlock3D = emergency ? approach.length / redTotalLen : 0.46;
      const fWanderEnd3D = emergency ? (approach.length + wander.length) / redTotalLen : 0.72;
      const red3DEvents = emergency
        ? remapEventsTo3DBreakpoints(timeline.redEvents, {
            blockageFrac: fBlock3D,
            wanderEndFrac: fWanderEnd3D,
          })
        : timeline.redEvents;

      makeTrace(redFullPoly, 0xdc2626, true);
      const blueGhost = makeTrace(bluePoly, 0x1d4ed8, true);
      const redFullTrace = makeTrace(redFullPoly, 0xef233c);
      const blueTrace = makeTrace(bluePoly, 0x1d4ed8);
      const rainbowRoutes: { mesh: THREE.Mesh; original: THREE.MeshBasicMaterial; rainbow: THREE.MeshBasicMaterial }[] = [];
      [blueGhost, blueTrace].forEach((trace, index) => {
        if (!trace.mesh) return;
        const original = trace.mesh.material as THREE.MeshBasicMaterial;
        const rainbow = basic(0xffffff, index === 0 ? 0.42 : 0.98);
        rainbow.onBeforeCompile = (shader) => {
          shader.uniforms.uRainbowTime = rainbowTime;
          shader.vertexShader = "varying float vRainbow;\n" + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvRainbow = uv.x;");
          shader.fragmentShader = "uniform float uRainbowTime;\nvarying float vRainbow;\nvec3 spectrum(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }\n" + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <color_fragment>",
            "#include <color_fragment>\ndiffuseColor.rgb = mix(spectrum(fract(vRainbow * 1.15 - uRainbowTime)), vec3(1.0), 0.04);",
          );
        };
        rainbow.customProgramCacheKey = () => "pierce-rainbow-route-v1";
        rainbowRoutes.push({ mesh: trace.mesh, original, rainbow });
      });

      // Destination markers.
      const muster = new THREE.Group();
      muster.position.copy(bluePts[bluePts.length - 1]);
      overlayGroup.add(muster);
      const musterDisc = flatRing(muster, 0, 0.30 * S, 0x10b981, 0.35, 0.01);
      const musterRing = flatRing(muster, 0.27 * S, 0.36 * S, 0x059669, 1, 0.02);
      void musterDisc;
      const musterLabel = makeLabel("MUSTER", "#047857", muster, 0.85);
      musterLabel.position.y = -0.02;
      musterLabel.position.z = 0.55 * S;

      const makeWalker = (color: number, text: string, labelY: number) => {
        const group = new THREE.Group();
        overlayGroup.add(group);
        const coreMat = basic(color, 1);
        const haloMat = basic(color, 0.25);
        const outline = addMesh(group, new THREE.SphereGeometry(0.205 * S, 20, 20), basic(0xffffff, 0.95), 0, 0, 0, 29);
        const core = addMesh(group, new THREE.SphereGeometry(0.16 * S, 20, 20), coreMat, 0, 0, 0, 30);
        const halo = addMesh(group, new THREE.SphereGeometry(0.31 * S, 20, 20), haloMat, 0, 0, 0, 28);
        void outline;
        const label = makeLabel(text, "#" + color.toString(16).padStart(6, "0"), group, 1.55);
        label.position.y = labelY * S;
        const trail: THREE.Mesh[] = [];
        for (let i = 0; i < 4; i++) {
          trail.push(addMesh(overlayGroup, new THREE.SphereGeometry((0.105 - i * 0.018) * S, 10, 10), basic(color, 0.65 - i * 0.12), 0, 0, 0, 27));
        }
        return { group, core, coreMat, halo, haloMat, label, trail };
      };

      const redWalker = makeWalker(0xdc2626, "WITHOUT PIERCE", 0.48);
      const blueWalker = makeWalker(0x1d4ed8, "WITH PIERCE", 0.90);
      const safeLabel = makeLabel("SAFE AT MUSTER", "#047857", blueWalker.group, 1.55);
      safeLabel.position.y = 0.90 * S;
      safeLabel.visible = false;

      // Crowd-flood bottleneck, visible only while the red walker is stalled.
      const crowd = new THREE.Group();
      crowd.position.copy(blockPoint);
      overlayGroup.add(crowd);
      const crowdRing = flatRing(crowd, 0.48 * S, 0.59 * S, 0xd97706, 0.95, 0.02);
      const crowdFill = flatRing(crowd, 0, 0.55 * S, 0xf59e0b, 0.25, 0.01);
      void crowdFill;
      const crowdBack = horizontalUnit(simPoint(approach, 0.85).sub(blockPoint), V(1, 0, 0));
      const crowdSide = V(-crowdBack.z, 0, crowdBack.x);
      const crowdDots: THREE.Mesh[] = [];
      for (let i = 0; i < 18; i++) {
        const row = Math.floor(i / 5);
        const col = (i % 5) - 2;
        const p = crowdBack.clone().multiplyScalar((0.12 + row * 0.19) * S)
          .addScaledVector(crowdSide, col * 0.17 * S);
        crowdDots.push(addMesh(
          crowd,
          new THREE.SphereGeometry(0.075 * S, 10, 10),
          basic(i % 3 === 0 ? 0xdc2626 : 0xf59e0b, 0.96),
          p.x, 0.08 * S, p.z, 26,
        ));
      }
      const crowdLabel = makeLabel("CROWD BOTTLENECK", "#B45309", crowd, 1.85);
      crowdLabel.position.set(0, -0.05, 0);
      crowdLabel.position.y = 1.0 * S;
      crowd.visible = false;

      // Multi-Event 3D Markers: up to 6 Blue Assist Beacons + 6 Red Stall Markers + Converging Responder Intercept
      const MAX_3D_ENCOUNTERS = 6;
      const blueBeacons = Array.from({ length: MAX_3D_ENCOUNTERS }, () => {
        const g = new THREE.Group();
        overlayGroup.add(g);
        const outerMat = basic(0xd97706, 0.92);
        const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.26 * S, 0.37 * S, 28), outerMat);
        outerRing.rotation.x = -Math.PI / 2;
        outerRing.position.y = 0.04 * S;
        outerRing.renderOrder = 32;
        g.add(outerRing);
        const fillMat = basic(0xf59e0b, 0.28);
        const fill = new THREE.Mesh(new THREE.CircleGeometry(0.26 * S, 20), fillMat);
        fill.rotation.x = -Math.PI / 2;
        fill.position.y = 0.03 * S;
        fill.renderOrder = 31;
        g.add(fill);
        const coreMat = basic(0xf59e0b, 0.98);
        const core = addMesh(g, new THREE.SphereGeometry(0.14 * S, 16, 16), coreMat, 0, 0.16 * S, 0, 34);
        const label = makeLabel("ASSIST BEACON", "#1D4ED8", g, 1.55);
        label.position.y = 0.68 * S;
        g.visible = false;
        return { g, outerMat, outerRing, fillMat, coreMat, core, label };
      });

      const redStallMarkers = Array.from({ length: MAX_3D_ENCOUNTERS }, () => {
        const g = new THREE.Group();
        overlayGroup.add(g);
        const ringMat = basic(0xdc2626, 0.88);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.24 * S, 0.34 * S, 24), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.04 * S;
        ring.renderOrder = 31;
        g.add(ring);
        const core = addMesh(g, new THREE.OctahedronGeometry(0.13 * S, 0), basic(0xef4444, 0.95), 0, 0.18 * S, 0, 33);
        g.visible = false;
        return { g, ring, core };
      });

      const responderGroup = new THREE.Group();
      overlayGroup.add(responderGroup);
      const responderCoreMat = basic(0x059669, 1);
      const responderHaloMat = basic(0x10b981, 0.35);
      addMesh(responderGroup, new THREE.SphereGeometry(0.145 * S, 16, 16), basic(0xffffff, 0.95), 0, 0, 0, 33);
      addMesh(responderGroup, new THREE.SphereGeometry(0.115 * S, 16, 16), responderCoreMat, 0, 0, 0, 34);
      const responderHalo = addMesh(responderGroup, new THREE.SphereGeometry(0.24 * S, 16, 16), responderHaloMat, 0, 0, 0, 32);
      const responderLabel = makeLabel("RESPONDER EN ROUTE", "#047857", responderGroup, 1.65);
      responderLabel.position.y = 0.54 * S;
      responderGroup.visible = false;

      const responderArrivedLabel = makeLabel("RESPONDER ON SCENE", "#047857", responderGroup, 1.65);
      responderArrivedLabel.position.y = 0.54 * S;
      responderArrivedLabel.visible = false;

      const interceptLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const interceptLineMat = new THREE.LineBasicMaterial({ color: 0x059669, transparent: true, opacity: 0.9, depthTest: false });
      const interceptLine = new THREE.Line(interceptLineGeo, interceptLineMat);
      interceptLine.renderOrder = 30;
      interceptLine.visible = false;
      overlayGroup.add(interceptLine);

      type Sample = { pos: THREE.Vector3; poly: SimPoly; f: number };

      const updateWalker = (
        walker: ReturnType<typeof makeWalker>,
        sample: Sample,
        t: number,
        now: number,
        jitter = 0,
      ) => {
        walker.group.position.copy(sample.pos);
        if (jitter > 0 && !reduced) {
          walker.group.position.x += Math.sin(now * 0.009) * jitter;
          walker.group.position.z += Math.cos(now * 0.011) * jitter;
        }
        walker.group.position.y += 0.10 * S;
        const pulse = reduced ? 0.5 : (Math.sin(now * 0.006) + 1) / 2;
        walker.halo.scale.setScalar(1 + pulse * 0.22);
        walker.trail.forEach((dot, i) => {
          const distance = (i + 1) * 0.17 * S;
          const f = sample.f - distance / Math.max(0.001, sample.poly.length);
          dot.visible = t > 0 && sample.f > 0.001 && f >= 0 && sample.poly.length > 0.001;
          if (dot.visible) {
            dot.position.copy(simPoint(sample.poly, f));
            dot.position.y += 0.08 * S;
          }
        });
      };

      const hazardBlueFrac = simClosest(bluePoly, hz).fraction;
      const responderAt = (t: number) => {
        const phases = responsePhases(curRoute, curEm, stateRef.current.resolvedEncounters, stateRef.current.encounterAlerts);
        let fraction = 1;
        let targetFrac = 1;
        let active = false;
        let arrived = false;
        for (let i = 0; i < phases.length; i++) {
          const phase = phases[i];
          if (t < phase.start) break;
          const next = phases[i + 1];
          const until = next ? Math.min(t, next.start) : t;
          targetFrac = phase.encounter ? phase.encounter.encounterFrac : hazardBlueFrac;
          const u = clampCam((until - phase.start) / Math.max(0.001, phase.end - phase.start), 0, 1);
          fraction = fraction + (targetFrac - fraction) * u;
          active = true;
          arrived = until >= phase.end;
        }
        return {
          pos: simPoint(bluePoly, fraction),
          target: simPoint(bluePoly, targetFrac),
          active,
          arrived,
        };
      };

      const headingGeo = new THREE.ConeGeometry(0.085 * S, 0.25 * S, 16);
      const redArrow = addMesh(overlayGroup, headingGeo, basic(0xdc2626), 0, 0, 0, 36);
      const blueArrow = addMesh(overlayGroup, headingGeo, basic(0x1d4ed8), 0, 0, 0, 36);
      const responderArrow = addMesh(overlayGroup, headingGeo, basic(0x059669), 0, 0, 0, 36);
      const upAxis = new THREE.Vector3(0, 1, 0);
      const setHeading = (arrow: THREE.Mesh, pos: THREE.Vector3, dir: THREE.Vector3, show: boolean) => {
        arrow.visible = show && dir.lengthSq() > 1e-8;
        if (!arrow.visible) return;
        const d = dir.clone().normalize();
        const scale = Math.max(0.55, 1.8 / cameraRig.current!.zoom);
        arrow.scale.setScalar(scale);
        arrow.position.copy(pos).addScaledVector(d, 0.34 * S * scale);
        arrow.quaternion.setFromUnitVectors(upAxis, d);
      };

      const sampleAt = (track: FocusTrack, t: number) => {
        const sample = track === "red"
          ? sampleRouteAtTime(red3DEvents, redFullPts3D, t, { track: "red" })
          : sampleRouteAtTime(timeline.blueEvents, bluePts3D, t, { track: "blue" });
        return new THREE.Vector3(...sample.position3D);
      };

      const resolveFocus = (focus: CameraFocus, t: number): THREE.Vector3 => {
        const track = focus.track ?? "blue";
        switch (focus.kind) {
          case "person":
            return (track === "red" ? redWalker.group.position : blueWalker.group.position).clone();
          case "responder":
            return responderGroup.position.clone();
          case "incident":
            return emergency ? hz.clone() : blueWalker.group.position.clone();
          case "exit":
          case "node": {
            const n = focus.nodeId ? nMap[focus.nodeId] : undefined;
            return n ? toVec(n.id, 0.22) : muster.position.clone();
          }
          case "finish":
            return track === "red" ? simPoint(redFullPoly, 1) : muster.position.clone();
          case "group": {
            const samples = sampleGroup(stateRef.current.groupSim, t, explode, totL, focus.track ?? "blue");
            const sample = samples[focus.memberIndex ?? 0] ?? samples[0];
            return new THREE.Vector3(...sample.position);
          }
          case "point": {
            const pt = focus.point ?? [0, 0, 0];
            return new THREE.Vector3(pt[0], focus.level !== undefined ? getLevelY(curEnvId, focus.level, explode, totL) + 0.12 : pt[1], pt[2]);
          }
          case "encounter": {
            const enc = stateRef.current.resolvedEncounters.find((e) => e.id === focus.encounterId);
            if (!enc) return sampleAt(track, focus.time ?? t);
            return track === "red" ? simPoint(redFullPoly, enc.redFrac) : simPoint(bluePoly, enc.encounterFrac);
          }
          case "event": {
            const events = track === "red" ? timeline.redEvents : timeline.blueEvents;
            const ev = events.find((e) => e.id === focus.eventId);
            const at = focus.time ?? t;
            if (ev && emergency && (ev.kind === "alert" || ev.kind === "blockage" || ev.kind === "bottleneck")) {
              if (ev.kind === "alert") return hz.clone();
              return sampleAt(track, at);
            }
            // Begin at the event's exact coordinates, then follow that track
            // while playback remains inside the selected event.
            if (ev && t >= ev.startSec && t < ev.endSec) return sampleAt(track, t);
            return sampleAt(track, at);
          }
        }
      };

      const picks = (): ScenePick[] => {
        const out: ScenePick[] = [
          { focus: { key: "person", kind: "person", label: "Your Person", track: "blue" }, position: blueWalker.group.position, label: blueWalker.label.visible ? blueWalker.label : safeLabel, priority: 0 },
          { focus: { key: "red-person", kind: "person", label: "Person without Pierce", track: "red" }, position: redWalker.group.position, label: redWalker.label, priority: 0 },
        ];
        if (responderGroup.visible) {
          out.push({ focus: { key: "responder", kind: "responder", label: "Responder", track: "blue" }, position: responderGroup.position, label: responderLabel.visible ? responderLabel : undefined, priority: 0 });
        }
        stateRef.current.resolvedEncounters.forEach((enc, i) => {
          if (i >= MAX_3D_ENCOUNTERS) return;
          out.push({ focus: { ...encounterFocus(enc, "blue"), time: undefined }, position: blueBeacons[i].g.position, label: blueBeacons[i].label.visible ? blueBeacons[i].label : undefined, priority: 1 });
          out.push({ focus: { ...encounterFocus(enc, "red"), time: undefined }, position: redStallMarkers[i].g.position, priority: 1 });
        });
        if (emergency) {
          out.push({ focus: { key: "incident", kind: "incident", label: curHz.label }, position: hz, priority: 1 });
        }
        out.push({ focus: { key: "finish-blue", kind: "finish", label: curRoute.targetLabel || "Primary Exit", track: "blue" }, position: muster.position, label: musterLabel, priority: 2 });
        if (partnerGroup.visible) {
          out.push({ focus: { key: "partner", kind: "point", label: curRoute.partnerName ? "Rendezvous · " + curRoute.partnerName : "Rendezvous", point: partnerGroup.position.toArray() as [number, number, number] }, position: partnerGroup.position, priority: 0 });
        }
        return out;
      };

      const update = (t: number, now: number) => {
        const anim = reduced ? 0 : now;
        if (emergency) {
          for (const f of flames) {
            const flicker = Math.sin(anim * 0.013 + f.phase);
            f.mesh.scale.set(1 + flicker * 0.09, 1 + flicker * 0.19 + Math.sin(anim * 0.021 + f.phase) * 0.07, 1 - flicker * 0.06);
            f.mesh.rotation.z = Math.sin(anim * 0.009 + f.phase) * 0.09;
          }
          for (const p of smoke) {
            const cyc = (anim * 0.00032 + p.phase) % 1;
            const a = p.index * 2.4;
            p.mesh.position.set(
              Math.cos(a) * (0.12 + cyc * 0.25) + cyc * 0.30,
              0.95 + cyc * 1.45,
              Math.sin(a) * (0.12 + cyc * 0.22),
            );
            p.mesh.scale.setScalar(0.65 + cyc * 1.15);
            (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.58 * Math.sin(Math.PI * Math.min(1, cyc * 0.9 + 0.1));
          }
          rings.forEach((ring, i) => {
            const cyc = (anim * 0.00075 + i / Math.max(1, rings.length)) % 1;
            ring.scale.setScalar(curEm === "threat" ? 0.45 + cyc * 1.25 : 0.85 + cyc * 0.65);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - cyc * 0.75);
          });
          if (beacon) {
            const on = reduced || Math.floor(anim / 240) % 2 === 0;
            (beacon.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xffffff : curEm === "structural" ? 0xf59e0b : 0xef4444);
            beacon.scale.setScalar(on ? 1.25 : 0.85);
          }
          if (medicalCross) {
            medicalCross.quaternion.copy(root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(camera.quaternion));
            medicalCross.scale.setScalar(1 + Math.sin(anim * 0.005) * 0.12);
          }
        }

        const rSample = sampleRouteAtTime(red3DEvents, redFullPts3D, t, { track: "red" });
        const bSample = sampleRouteAtTime(timeline.blueEvents, bluePts3D, t, { track: "blue" });

        const r: Sample = {
          pos: new THREE.Vector3(rSample.position3D[0], rSample.position3D[1], rSample.position3D[2]),
          poly: redFullPoly,
          f: rSample.tracedPolylineFrac,
        };
        const b: Sample = {
          pos: new THREE.Vector3(bSample.position3D[0], bSample.position3D[1], bSample.position3D[2]),
          poly: bluePoly,
          f: bSample.tracedPolylineFrac,
        };

        setTrace(redFullTrace, r.f);
        setTrace(blueTrace, b.f);

        const stalled =
          emergency &&
          !rSample.safe &&
          (rSample.activeEvent.kind === "blockage" || rSample.activeEvent.kind === "bottleneck");
        const inBottleneck = emergency && !rSample.safe && rSample.activeEvent.kind === "bottleneck";

        updateWalker(redWalker, r, t, now, inBottleneck ? 0.03 * S : 0);
        updateWalker(blueWalker, b, t, now, 0);

        if (panelRef.current) {
          panelRef.current.dataset.redPos = rSample.position3D.map((v) => v.toFixed(3)).join(",");
          panelRef.current.dataset.bluePos = bSample.position3D.map((v) => v.toFixed(3)).join(",");
          panelRef.current.dataset.redFrac = rSample.tracedPolylineFrac.toFixed(4);
          panelRef.current.dataset.blueFrac = bSample.tracedPolylineFrac.toFixed(4);
        }

        const safe = bSample.safe;
        blueWalker.coreMat.color.setHex(safe ? 0x059669 : 0x1d4ed8);
        blueWalker.haloMat.color.setHex(safe ? 0x10b981 : 0x3b82f6);
        blueWalker.label.visible = !safe;
        safeLabel.visible = safe;
        blueWalker.trail.forEach((dot) => {
          (dot.material as THREE.MeshBasicMaterial).color.setHex(safe ? 0x059669 : 0x1d4ed8);
          if (safe) dot.visible = false;
        });
        musterRing.scale.setScalar(safe && !reduced ? 1 + 0.18 * Math.sin(now * 0.006) : 1);

        crowd.visible = stalled;
        if (stalled) {
          const pulse = reduced ? 0 : Math.sin(now * 0.007);
          crowdRing.scale.setScalar(1 + pulse * 0.16);
          crowdDots.forEach((dot, i) => {
            dot.position.y = (0.08 + (reduced ? 0 : Math.sin(now * 0.008 + i) * 0.018)) * S;
          });
        }

        const curEncounters = stateRef.current.resolvedEncounters;
        const curAlerts = stateRef.current.encounterAlerts;
        let primaryAlertedPt: THREE.Vector3 | null = null;
        let primaryConfirmed = false;

        for (let i = 0; i < MAX_3D_ENCOUNTERS; i++) {
          const enc = curEncounters[i];
          const bb = blueBeacons[i];
          const rm = redStallMarkers[i];
          if (!enc) {
            bb.g.visible = false;
            rm.g.visible = false;
            continue;
          }

          const bPt = simPoint(bluePoly, enc.encounterFrac);
          bb.g.position.copy(bPt);
          bb.g.visible = true;
          const al = curAlerts[enc.id];
          const isAlerted = !!al && al.state !== "idle";
          const isConfirmed = al?.state === "acknowledged";
          const pulse = reduced ? 0.5 : (Math.sin(now * (isAlerted ? 0.011 : 0.006) + i) + 1) / 2;

          bb.outerMat.color.setHex(isConfirmed ? 0x059669 : isAlerted ? 0x1d4ed8 : 0xd97706);
          bb.fillMat.color.setHex(isConfirmed ? 0x10b981 : isAlerted ? 0x3b82f6 : 0xf59e0b);
          bb.coreMat.color.setHex(isConfirmed ? 0x059669 : isAlerted ? 0x2563eb : 0xf59e0b);
          bb.outerRing.scale.setScalar(isAlerted ? 1.0 + pulse * 0.55 : 0.8 + pulse * 0.2);
          bb.core.scale.setScalar(isAlerted ? 1.0 + pulse * 0.28 : 0.85);
          bb.label.visible = isAlerted && i === 0;

          if (isAlerted) {
            primaryAlertedPt = bPt;
            if (isConfirmed) primaryConfirmed = true;
          }

          const rPt = simPoint(redFullPoly, enc.redFrac);
          rm.g.position.copy(rPt);
          rm.g.visible = true;
          rm.ring.scale.setScalar(0.85 + pulse * 0.35);
          rm.core.rotation.y = reduced ? 0 : now * 0.003 + i;
        }

        const response = responderAt(t);
        responderGroup.position.copy(response.pos);
        responderGroup.position.y += 0.12 * S;
        const closeDetail = cameraRig.current!.zoom > 1.8;
        const focusResponder = cameraRig.current!.focus?.kind === "responder";
        responderGroup.visible = !!primaryAlertedPt || ((closeDetail || focusResponder) && (emergency || curEncounters.length > 0));
        const responderPulse = reduced ? 0.5 : (Math.sin(now * 0.009) + 1) / 2;
        responderHalo.scale.setScalar(1 + responderPulse * 0.3);
        interceptLine.visible = responderGroup.visible && response.active && !response.arrived;
        if (interceptLine.visible) {
          const posAttr = interceptLineGeo.attributes.position as THREE.BufferAttribute;
          const rp = responderGroup.position;
          posAttr.setXYZ(0, rp.x, rp.y + 0.08 * S, rp.z);
          posAttr.setXYZ(1, response.target.x, response.target.y + 0.12 * S, response.target.z);
          posAttr.needsUpdate = true;
        }
        responderLabel.visible = (response.active || !!primaryAlertedPt) && !response.arrived;
        responderArrivedLabel.visible = response.active && response.arrived;
        void primaryConfirmed;

        // Directional headings are derived from the same timeline samples.
        const headings = [
          { arrow: redArrow, walker: redWalker.group, sample: r, track: "red" as const },
          { arrow: blueArrow, walker: blueWalker.group, sample: b, track: "blue" as const },
        ];
        for (const h of headings) {
          const events = h.track === "red" ? red3DEvents : timeline.blueEvents;
          const pts = h.track === "red" ? redFullPts3D : bluePts3D;
          const ahead = sampleRouteAtTime(events, pts, t + 0.6, { track: h.track }).position3D;
          let dir = new THREE.Vector3(...ahead).sub(h.sample.pos);
          if (dir.lengthSq() < 1e-8) {
            const behind = sampleRouteAtTime(events, pts, Math.max(0, t - 0.6), { track: h.track }).position3D;
            dir = h.sample.pos.clone().sub(new THREE.Vector3(...behind));
          }
          setHeading(h.arrow, h.walker.position, dir, closeDetail);
        }
        const respAhead = responderAt(t + 0.6).pos;
        let respDir = respAhead.sub(response.pos);
        if (respDir.lengthSq() < 1e-8) respDir = response.target.clone().sub(response.pos);
        setHeading(responderArrow, responderGroup.position, respDir, closeDetail && responderGroup.visible);

        const markerScale = closeDetail ? Math.max(0.48, 1.65 / cameraRig.current!.zoom) : 1;
        redWalker.group.scale.setScalar(markerScale);
        blueWalker.group.scale.setScalar(markerScale);
        responderGroup.scale.setScalar(markerScale);
        hazardFx.scale.setScalar(S * 0.88 * (closeDetail ? Math.max(0.45, 1.5 / cameraRig.current!.zoom) : 1));
        if (curEm === "fire") {
          const intensity = hazardIntensity(t, Math.max(timeline.withoutPierceSec, timeline.withPierceSec));
          for (const f of flames) f.mesh.scale.multiplyScalar(0.3 + intensity * 0.7);
          for (const p of smoke) (p.mesh.material as THREE.MeshBasicMaterial).opacity *= 0.25 + intensity * 0.75;
        }
        blueBeacons.forEach((bb, i) => {
          bb.g.scale.setScalar(markerScale);
          redStallMarkers[i].g.scale.setScalar(markerScale);
        });
        crowd.scale.setScalar(closeDetail ? Math.max(0.65, markerScale) : 1);
        muster.scale.setScalar(closeDetail ? Math.max(0.65, markerScale) : 1);
      };

      const layoutLabels = () => {
        root.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        const cw = renderer.domElement.clientWidth || 680;
        const ch = renderer.domElement.clientHeight || 470;
        const occupied: { x: number; y: number; w: number; h: number }[] = [];
        const callout = focusCallout.current;
        if (callout && !callout.hidden) {
          const cr = callout.getBoundingClientRect();
          const mr = renderer.domElement.getBoundingClientRect();
          occupied.push({ x: cr.left - mr.left + cr.width / 2, y: cr.top - mr.top + cr.height / 2, w: cr.width, h: cr.height });
        }
        const closeLabels = cameraRig.current!.zoom > 1.8;
        let labelTop = 0;
        let labelBottom = ch;
        if (closeLabels) {
          const mr = renderer.domElement.getBoundingClientRect();
          const viewport = renderer.domElement.closest(".cam-viewport");
          const bottom = viewport?.querySelector(".cam-bottom")?.getBoundingClientRect();
          const top = viewport?.querySelector(".cam-readout")?.getBoundingClientRect();
          if (bottom) labelBottom = bottom.top - mr.top - 4;
          if (top) labelTop = top.bottom - mr.top + 4;
        }
        for (const sprite of labels) {
          let visible = true;
          let obj: THREE.Object3D | null = sprite;
          while (obj) {
            if (!obj.visible) { visible = false; break; }
            obj = obj.parent;
          }
          if (!visible) continue;

          const world = sprite.getWorldPosition(new THREE.Vector3());
          const projected = world.clone().project(camera);
          const depth = -world.clone().applyMatrix4(camera.matrixWorldInverse).z;
          const unitsPerPixel = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.max(0.1, depth) / ch;
          const compact = cw < 500 ? 0.82 : 1;
          const pw = Math.round((sprite.userData.labelWidth as number) * 76 * compact);
          const ph = Math.round(pw * 112 / 512);
          const parentScale = sprite.parent ? sprite.parent.getWorldScale(new THREE.Vector3()).x : 1;
          sprite.scale.set(pw * unitsPerPixel / parentScale, ph * unitsPerPixel / parentScale, 1);

          const ax = (projected.x * 0.5 + 0.5) * cw;
          const ay = (-projected.y * 0.5 + 0.5) * ch;
          const outside = cameraRig.current!.zoom > 1.8 &&
            (depth <= 0 || ax < -10 || ax > cw + 10 || ay < -10 || ay > ch + 10);
          // Scale to zero rather than changing simulation-controlled visibility.
          if (outside) {
            sprite.scale.set(0, 0, 0);
            continue;
          }
          let chosen = { x: ax, y: ay };
          const offsets = [0, -1, 1, -2, 2, -3, 3, -4, 4];
          let found = false;
          for (const o of offsets) {
            const x = Math.max(pw / 2 + 4, Math.min(cw - pw / 2 - 4, ax));
            const y = Math.max(labelTop + ph / 2 + 4, Math.min(labelBottom - ph / 2 - 4, ay + o * (ph + 3)));
            const hit = occupied.some((r) =>
              Math.abs(r.x - x) < (r.w + pw) / 2 + 3 &&
              Math.abs(r.y - y) < (r.h + ph) / 2 + 2);
            if (!hit) {
              chosen = { x, y };
              found = true;
              break;
            }
          }
          if (!found) {
            if (closeLabels) {
              sprite.scale.set(0, 0, 0);
              continue;
            }
            chosen = {
              x: Math.max(pw / 2 + 4, Math.min(cw - pw / 2 - 4, ax)),
              y: Math.max(ph / 2 + 4, Math.min(ch - ph / 2 - 4, ay)),
            };
          }
          occupied.push({ ...chosen, w: pw, h: ph });
          sprite.center.set(0.5 - (chosen.x - ax) / pw, 0.5 + (chosen.y - ay) / ph);
        }
      };

      const updateWithTheme = (t: number, now: number) => {
        update(t, now);
        const on = getCommandState().rainbow;
        rainbowTime.value = reduced ? 0 : now * 0.00012;
        rainbowRoutes.forEach((r) => {
          const target = on ? r.rainbow : r.original;
          if (r.mesh.material !== target) r.mesh.material = target;
        });
        if (mount.current) {
          mount.current.dataset.routeStyle = on ? "rainbow" : "blue";
          mount.current.dataset.routeMeshes = String(rainbowRoutes.length);
        }
      };

      simScene = {
        update: updateWithTheme,
        layoutLabels,
        resolve: resolveFocus,
        picks,
        cleanup: () => {
          const materials = new Set<THREE.Material>();
          overlayGroup.traverse((obj) => {
            const m = (obj as THREE.Mesh).material;
            if (Array.isArray(m)) m.forEach((x) => materials.add(x));
            else if (m) materials.add(m);
          });
          rainbowRoutes.forEach((r) => {
            materials.add(r.original);
            materials.add(r.rainbow);
          });
          materials.forEach((m) => m.dispose());
          ownedTextures.forEach((t) => t.dispose());
        },
      };
      userGroup.visible = false;

      if (curRoute.partnerNodeId && nMap[curRoute.partnerNodeId]) {
        partnerGroup.position.copy(toVec(curRoute.partnerNodeId, 0.16));
        partnerGroup.visible = true;
      } else {
        partnerGroup.visible = false;
      }
    };


    const raycaster = new THREE.Raycaster();
    raycaster.layers.enable(1);
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    let draggingOrbit = false;
    let draggingGarage = false;
    const rig = cameraRig.current!;

    let appliedTheme = "";
    const nightMaterials: [THREE.MeshStandardMaterial, number][] = [
      [slabMat, 0x8b9099],
      [skyLobbyMat, 0x52627a],
      [garageMat, 0x5d626b],
      [parapetMat, 0x777d87],
      [roofEquipMat, 0x666c76],
      [roadMat, 0x3c4048],
      [waterMat, 0x30445b],
    ];
    const dayMaterials = nightMaterials.map(([m]) => m.color.getHex());
    const gridColors = grid.geometry.getAttribute("color") as THREE.BufferAttribute;
    const dayGrid = Array.from(gridColors.array);
    let frameCount = 0;
    let frameStart = performance.now();

    const applySceneTheme = () => {
      const theme = getCommandState().theme;
      if (theme === appliedTheme) return;
      appliedTheme = theme;
      const night = theme === "night";
      (scene.background as THREE.Color).setHex(night ? 0x16191e : 0xf4f5f7);
      nightMaterials.forEach(([m, c], i) => m.color.setHex(night ? c : dayMaterials[i]));
      const center = new THREE.Color(0x454a53);
      const line = new THREE.Color(0x2b2f36);
      for (let i = 0; i < gridColors.count; i++) {
        if (night) {
          const c = Math.floor(i / 4) === 22 ? center : line;
          gridColors.setXYZ(i, c.r, c.g, c.b);
        } else {
          gridColors.setXYZ(i, dayGrid[i * 3], dayGrid[i * 3 + 1], dayGrid[i * 3 + 2]);
        }
      }
      gridColors.needsUpdate = true;
    };

    // Reusable close-up inspection graphics.
    const detailGroup = new THREE.Group();
    root.add(detailGroup);
    const detailMaterial = (color: number, opacity: number) =>
      new THREE.MeshBasicMaterial({
        color, transparent: true, opacity, depthTest: false, depthWrite: false,
        side: THREE.DoubleSide, toneMapped: false,
      });
    const detailRingMat = detailMaterial(0x2563eb, 0.95);
    const detailPulseMat = detailMaterial(0x2563eb, 0.65);
    const detailFillMat = detailMaterial(0x2563eb, 0.13);
    const detailRing = new THREE.Mesh(new THREE.RingGeometry(0.43, 0.49, 64), detailRingMat);
    const detailPulse = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.52, 64), detailPulseMat);
    const detailFill = new THREE.Mesh(new THREE.CircleGeometry(0.43, 48), detailFillMat);
    [detailRing, detailPulse, detailFill].forEach((m, i) => {
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 37 + i;
      m.frustumCulled = false;
      detailGroup.add(m);
    });
    const cueGeo = new THREE.SphereGeometry(0.065, 12, 12);
    const cueParticles = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.Mesh(cueGeo, detailMaterial(i % 2 ? 0x64748b : 0xf59e0b, 0.6));
      m.renderOrder = 36;
      m.frustumCulled = false;
      detailGroup.add(m);
      return m;
    });
    detailGroup.visible = false;

    let lastCameraFrame = performance.now();
    let lastReadout = "";
    let lastClose = false;
    let lastDataWrite = 0;
    const currentTarget = new THREE.Vector3();

    const isShown = (obj: THREE.Object3D) => {
      let o: THREE.Object3D | null = obj;
      while (o) {
        if (!o.visible) return false;
        o = o.parent;
      }
      return true;
    };

    const overlayFade = new Map<THREE.Material, { base: number; applied: number }>();
    const restoreOverlayFade = () => {
      for (const [m, v] of overlayFade) {
        if (m.opacity === v.applied) m.opacity = v.base;
      }
      overlayFade.clear();
    };
    const upperCutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
    renderer.localClippingEnabled = true;
    let lastCutawayText = "";
    let lastCutawayVisible = false;

    const renderFrame = (now: number, allowSpin: boolean) => {
      if (renderer.getContext().isContextLost()) return;
      const { envId: curEnvId, explode, totalLevels: totL, canvasTool: tool } = stateRef.current;
      const frameTime = performance.now();
      const dt = Math.max(0, Math.min(200, frameTime - lastCameraFrame));
      lastCameraFrame = frameTime;
      const k = reduced ? 1 : 1 - Math.exp(-dt / 145);
      const fastK = reduced ? 1 : 1 - Math.exp(-dt / 65);

      if (unified && !draggingOrbit && !draggingGarage && !reduced && !rig.focus && !rig.manual) {
        rig.goalY = sharedVenueAngle();
        rig.rotY = rig.goalY;
      } else if (allowSpin && !draggingOrbit && !draggingGarage && tool === "orbit" && !reduced && !rig.focus && !rig.manual) {
        rig.goalY += 0.0012;
        rig.rotY = rig.goalY;
      }
      if (unified) {
        el.dataset.rotation = rig.rotY.toFixed(4);
        el.dataset.manual = String(rig.manual);
      }

      const angle = Math.atan2(Math.sin(rig.goalY - rig.rotY), Math.cos(rig.goalY - rig.rotY));
      rig.rotY += angle * fastK;
      rig.rotX += (rig.goalX - rig.rotX) * fastK;
      rig.zoom = Math.exp(Math.log(rig.zoom) + (Math.log(rig.goalZoom) - Math.log(rig.zoom)) * k);
      if (Math.abs(rig.zoom - rig.goalZoom) < 0.0005) rig.zoom = rig.goalZoom;

      rebuildFacility();
      rebuildOverlays();

      const t = stateRef.current.simClock.current;
      restoreOverlayFade();
      simScene?.update(t, now);

      const currentSuite = stateRef.current.suite;
      if (currentSuite !== suiteSceneSim || (currentSuite && suiteSceneExplode !== explode)) {
        suiteScene?.dispose();
        suiteScene = currentSuite ? createSuiteScene(currentSuite, explode, totL, reduced) : null;
        suiteSceneSim = currentSuite;
        suiteSceneExplode = explode;
        if (suiteScene) root.add(suiteScene.group);
      }
      if (currentSuite) {
        partnerGroup.visible = false;
        userGroup.visible = false;
        suiteScene?.update(t, now);
      }

      root.rotation.y = rig.rotY + (curEnvId === "ship" ? SHIP_YAW : 0);
      // Keep buildings upright; vertical orbiting changes the camera elevation.
      root.rotation.x = 0;
      root.updateMatrixWorld(true);

      const topHeight = getLevelY(curEnvId, Math.max(0, totL - 1), explode, totL);
      const targetY = curEnvId === "daycare" ? 0.35 : curEnvId === "building" ? Math.max(-0.15, topHeight * 0.48 - 0.55) : Math.max(0.7, topHeight * 0.48);
      const baseDist = venueCameraFactor(curEnvId, totL, explode);
      const narrowFit = camera.aspect < 1.4 ? Math.min(1.65, Math.sqrt(1.4 / Math.max(0.3, camera.aspect)) * 1.12) : 0.9;
      const overview = new THREE.Vector3(0, targetY, 0);
      const baseCamera = new THREE.Vector3(6.0 * baseDist * narrowFit, 4.1 * baseDist * narrowFit, 6.4 * baseDist * narrowFit);
      const offset = baseCamera.clone().sub(overview);
      {
        const horizontal = Math.hypot(offset.x, offset.z);
        const length = offset.length();
        const elevation = Math.max(0.12, Math.min(1.35, Math.atan2(offset.y, horizontal) + rig.rotX));
        offset.x = offset.x / horizontal * length * Math.cos(elevation);
        offset.z = offset.z / horizontal * length * Math.cos(elevation);
        offset.y = length * Math.sin(elevation);
      }

      let focusPoint: THREE.Vector3 | null = null;
      if (rig.focus && (simScene || suiteScene)) {
        focusPoint = suiteScene ? suiteScene.resolve(rig.focus, t) : simScene!.resolve(rig.focus, t);
        if (rig.blend < 1) {
          const effective = overview.clone().lerp(root.localToWorld(rig.local.clone()), rig.blend);
          rig.local.copy(root.worldToLocal(effective));
          rig.blend = 1;
        }
        rig.local.lerp(focusPoint, k);
        if (rig.local.distanceToSquared(focusPoint) < 1e-8) rig.local.copy(focusPoint);
      } else {
        rig.blend += (0 - rig.blend) * k;
        if (rig.blend < 0.001) rig.blend = 0;
      }
      rig.pan.lerp(rig.goalPan, fastK);

      currentTarget.copy(overview).lerp(root.localToWorld(rig.local.clone()), rig.blend);
      currentTarget.add(rig.pan.clone().applyQuaternion(root.quaternion));
      camera.position.copy(currentTarget).addScaledVector(offset, 1 / rig.zoom);
      camera.lookAt(currentTarget);
      camera.updateMatrixWorld(true);

      const close = rig.zoom > 1.8;
      if (close !== lastClose) {
        lastClose = close;
        setCloseUp(close);
      }

      const detailFocus: CameraFocus = rig.focus ?? { key: "person", kind: "person", label: "Your Person", track: "blue" };
      const detailPoint = focusPoint ?? (suiteScene ? suiteScene.resolve(detailFocus, t) : simScene ? simScene.resolve(detailFocus, t) : null);
      const cw = el.clientWidth || 680;
      const ch = el.clientHeight || height;
      const callout = focusCallout.current;

      detailGroup.visible = close && !!detailPoint;
      if (detailPoint && close) {
        const st = stateRef.current;
        const f = detailFocus;
        const enc = f.encounterId ? st.resolvedEncounters.find((e) => e.id === f.encounterId) : undefined;
        const encTime = enc ? (f.track === "red" ? enc.redEventTimeSec : enc.encounterTimeSec) : 0;
        const incident = f.kind === "incident" || (f.kind === "event" && st.emergencyType !== "none" && detailPoint.distanceTo(
          new THREE.Vector3(st.activeHazard.x, getLevelY(curEnvId, st.activeHazard.level, explode, totL) + 0.12, st.activeHazard.z),
        ) < 0.08);
        let color = f.track === "red" ? 0xdc2626 : 0x2563eb;
        if (incident) color = st.emergencyType === "medical" ? 0x059669 : 0xdc2626;
        if (enc) color = t + 1e-6 >= encTime ? (f.track === "red" ? 0xdc2626 : 0xd97706) : 0x64748b;
        if (f.kind === "responder" || f.kind === "finish" || f.kind === "exit") color = 0x059669;

        const world = root.localToWorld(detailPoint.clone());
        const depth = Math.max(0.1, -world.clone().applyMatrix4(camera.matrixWorldInverse).z);
        const unitsPerPixel = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth / ch;
        const pixelRadius = cw < 500 ? 34 : 46;
        detailGroup.position.copy(detailPoint);
        detailGroup.position.y -= 0.04;
        detailGroup.scale.setScalar((unitsPerPixel * pixelRadius) / 0.46);

        const cycle = reduced ? 0.35 : (now % 1400) / 1400;
        detailRingMat.color.setHex(color);
        detailPulseMat.color.setHex(color);
        detailFillMat.color.setHex(color);
        detailPulse.scale.setScalar(1 + cycle * 0.85);
        detailPulseMat.opacity = reduced ? 0.45 : 0.8 * (1 - cycle);

        const smokeCue = (incident && st.emergencyType === "fire") || (enc?.type === "secondary-smoke" && t >= encTime);
        const cueActive = incident || (enc ? t >= encTime : false);
        cueParticles.forEach((m, i) => {
          m.visible = cueActive;
          if (!cueActive) return;
          const phase = reduced ? i / cueParticles.length : ((now / 1800) + i / cueParticles.length) % 1;
          const a = i * 2.399 + (reduced ? 0 : now * 0.0005);
          const mat = m.material as THREE.MeshBasicMaterial;
          if (smokeCue) {
            m.position.set(Math.cos(a) * 0.22, 0.25 + phase * 1.25, Math.sin(a) * 0.22);
            m.scale.setScalar(0.8 + phase * 2.2);
            mat.color.setHex(0x64748b);
            mat.opacity = 0.48 * (1 - phase);
          } else {
            m.position.set(Math.cos(a) * 0.46, 0.04 + Math.sin(phase * Math.PI) * 0.16, Math.sin(a) * 0.46);
            m.scale.setScalar(0.65);
            mat.color.setHex(color);
            mat.opacity = reduced ? 0.8 : 0.35 + 0.6 * Math.sin(phase * Math.PI);
          }
        });

        if (callout) {
          const projected = world.project(camera);
          const x = (projected.x * 0.5 + 0.5) * cw;
          const y = (-projected.y * 0.5 + 0.5) * ch;
          const onScreen = projected.z < 1 && x >= 0 && x <= cw && y >= 0 && y <= ch;
          callout.hidden = !onScreen;
          if (onScreen) {
            let text = f.label;
            if (f.kind === "finish") text = st.route.fn === "pass" ? "Custody handoff" : st.route.fn === "meetup" ? "Meet up" : "Destination";
            if (enc) text = enc.shortLabel + " · " + (t + 1e-6 >= encTime ? "Active" : "Upcoming");
            else if (f.kind === "person") text = f.track === "red" ? "Person without Pierce" : "Your Person";
            const badge = formatMinSec(t) + " · " + text;
            if (focusCalloutText.current && focusCalloutText.current.textContent !== badge) {
              focusCalloutText.current.textContent = badge;
            }
            callout.style.setProperty("--cue", "#" + color.toString(16).padStart(6, "0"));
            const bw = callout.offsetWidth || 160;
            const bx = clampCam(x, bw / 2 + 8, Math.max(bw / 2 + 8, cw - bw / 2 - 8));
            const by = clampCam(y - pixelRadius - 18, 112, ch - 150);
            callout.style.transform = "translate(" + Math.round(bx - bw / 2) + "px, " + Math.round(by - 28) + "px)";
          }
        }
      } else if (callout) {
        callout.hidden = true;
      }

      const readout = rig.zoom.toFixed(1) + "×";
      if (readout !== lastReadout) {
        lastReadout = readout;
        if (zoomReadout.current) zoomReadout.current.textContent = readout;
      }
      el.dataset.cameraZoom = rig.zoom.toFixed(3);
      el.dataset.cameraTarget = currentTarget.toArray().map((v) => v.toFixed(3)).join(",");
      el.dataset.cameraPosition = camera.position.toArray().map((v) => v.toFixed(3)).join(",");
      el.dataset.cameraFocus = rig.focus?.key ?? "overview";
      if (focusPoint) el.dataset.cameraFocusLocal = focusPoint.toArray().map((v) => v.toFixed(3)).join(",");
      else delete el.dataset.cameraFocusLocal;

      if (now - lastDataWrite > 150 && (simScene || suiteScene)) {
        lastDataWrite = now;
        const projectedPicks: Record<string, [number, number]> = {};
        for (const pick of (suiteScene ? suiteScene.picks() : simScene!.picks())) {
          const v = root.localToWorld(pick.position.clone()).project(camera);
          projectedPicks[pick.focus.key] = [
            Math.round((v.x * 0.5 + 0.5) * cw),
            Math.round((-v.y * 0.5 + 0.5) * ch),
          ];
        }
        el.dataset.cameraPicks = JSON.stringify(projectedPicks);
      }

      const stArch = stateRef.current;
      const archFocus = rig.focus && focusPoint ? focusPoint : null;
      let exactFocusLevel = rig.focus?.kind === "point" ? rig.focus.level : undefined;
      if (rig.focus && focusPoint) {
        const f = rig.focus;
        if (f.kind === "group" && stArch.suite) {
          const actor = stArch.suite.actors[f.memberIndex ?? 0] ?? stArch.suite.actors[0];
          exactFocusLevel = Math.max(curEnvId === "building" ? -3 : 0, Math.round(sampleTrack(stArch.env, actor[f.track ?? "blue"], t).level));
        } else if (f.kind === "group") {
          const samples = sampleGroup(stArch.groupSim, t, explode, totL, f.track ?? "blue");
          exactFocusLevel = Math.max(curEnvId === "building" ? -3 : 0, (samples[f.memberIndex ?? 0] ?? samples[0]).level);
        } else if (f.kind === "incident" && stArch.emergencyType !== "none") {
          exactFocusLevel = stArch.activeHazard.level;
        } else if (f.kind === "node" || f.kind === "exit") {
          const n = f.nodeId ? stArch.env.nodes.find((node) => node.id === f.nodeId) : undefined;
          if (n) exactFocusLevel = Math.max(curEnvId === "building" ? -3 : 0, n.level);
        } else if (totL > 30 && f.kind !== "point") {
          // Tall towers compress floor spacing below the height of the markers.
          let best = 0;
          let bestDistance = Infinity;
          for (let i = 0; i < totL; i++) {
            const d = Math.abs(getLevelY(curEnvId, i, explode, totL) + 0.12 - focusPoint.y);
            if (d < bestDistance) { bestDistance = d; best = i; }
          }
          exactFocusLevel = best;
        }
      }
      let activeLevels: number[] | undefined;
      if (curEnvId === "building" && architecture &&
          (cutawayModeRef.current === "cutaway" || (cutawayModeRef.current === "auto" && rig.zoom > 1.35) || architecture.getPeel() > 0.001)) {
        activeLevels = [];
        const ix = graphIndex(stArch.env).nodes;
        if (stArch.suite) {
          for (const actor of stArch.suite.actors) {
            const start = ix.get(actor.blue.start);
            if (start) activeLevels.push(start.level);
          }
          for (const actor of stArch.suite.actors) {
            activeLevels.push(Math.round(sampleTrack(stArch.env, actor.blue, t).level));
          }
          const target = ix.get(stArch.suite.target);
          if (target) activeLevels.push(target.level);
        } else {
          for (const member of stArch.groupSim.members) {
            const start = member.blue.nodes[0];
            if (start) activeLevels.push(start.level);
          }
          for (const member of sampleGroup(stArch.groupSim, t, explode, totL, "blue")) activeLevels.push(member.level);
        }
      }
      const arch = architecture?.update({
        zoom: rig.zoom,
        mode: cutawayModeRef.current,
        focus: archFocus,
        focusLevel: exactFocusLevel,
        activeLevels,
        time: t,
        now,
        dt,
        night: getCommandState().theme === "night",
        emergency: stArch.emergencyType,
        suiteFunction: stArch.suite?.fn,
        hazard: stArch.activeHazard,
        fn: stArch.route.fn,
        duration: Math.max(stArch.route.timeline.withoutPierceSec, stArch.route.timeline.withPierceSec),
        camera, root, width: cw, height: ch,
      });
      const archPeel = arch?.peel ?? 1;
      if (arch) cutawayLevel.current = arch.level;
      grid.visible = false;
      const overlayAlpha = THREE.MathUtils.smoothstep(archPeel, 0.15, 0.85);
      overlayGroup.visible = !currentSuite && overlayAlpha > 0.005;
      if (suiteScene) suiteScene.group.visible = overlayAlpha > 0.005;

      const slicing = !!archFocus && archPeel > 0.5;
      if (slicing && arch) {
        const lv = arch.level;
        const floorY = getLevelY(curEnvId, lv, explode, totL);
        const nextY = lv + 1 < totL ? getLevelY(curEnvId, lv + 1, explode, totL) : floorY + 100;
        const cutY = lv + 1 < totL ? nextY - 0.015 : 1000;
        root.updateMatrixWorld(true);
        const coplanar = root.localToWorld(new THREE.Vector3(0, cutY, 0));
        const normal = new THREE.Vector3(0, -1, 0).transformDirection(root.matrixWorld);
        upperCutPlane.setFromNormalAndCoplanarPoint(normal, coplanar);
      }
      const fadeOverlay = (obj: THREE.Object3D) => {
        const material = (obj as THREE.Mesh).material;
        if (!material) return;
        const mats = Array.isArray(material) ? material : [material];
        for (const m of mats) {
          if (!overlayFade.has(m)) {
            const base = m.opacity;
            m.opacity = base * overlayAlpha;
            overlayFade.set(m, { base, applied: m.opacity });
          }
          if (!(obj as THREE.Sprite).isSprite) {
            const want = slicing && arch!.level < totL - 1;
            if (want && (!m.clippingPlanes || m.clippingPlanes.length === 0)) {
              m.clippingPlanes = [upperCutPlane];
              m.needsUpdate = true;
            } else if (!want && m.clippingPlanes && m.clippingPlanes.length) {
              m.clippingPlanes = null;
              m.needsUpdate = true;
            }
          }
        }
      };
      overlayGroup.traverse(fadeOverlay);
      suiteScene?.group.traverse(fadeOverlay);

      detailGroup.visible = detailGroup.visible && archPeel > 0.5;
      if (callout && archPeel < 0.5) callout.hidden = true;

      if (!currentSuite) groupLayer.update({
        sim: stArch.groupSim,
        time: t,
        explode,
        total: totL,
        camera,
        height: ch,
        width: cw,
        alpha: overlayAlpha,
        cutLevel: slicing && arch ? arch.level : null,
        clip: slicing && arch && arch.level < totL - 1 ? upperCutPlane : null,
      });
      if (suiteScene && currentSuite) {
        groupLayer.hide();
        el.dataset.suiteFunction = currentSuite.fn;
        el.dataset.suiteStars = String(currentSuite.actors.length);
        el.dataset.suiteTime = t.toFixed(2);
      } else {
        delete el.dataset.suiteFunction;
      }
      el.dataset.groupCount = String(stArch.groupSim.members.length);
      el.dataset.groupPositions = JSON.stringify(groupLayer.blue().map((m) => m.position.map((v) => +v.toFixed(3))));
      el.dataset.groupPicks = JSON.stringify(groupLayer.blue().filter((m) => groupLayer.visible(m.index)).map((m) => {
        const v = root.localToWorld(groupLayer.position(m.index).clone()).project(camera);
        return { index: m.index, x: Math.round((v.x * 0.5 + 0.5) * cw), y: Math.round((-v.y * 0.5 + 0.5) * ch) };
      }));

      const cutText = archPeel < 0.015 ? "Exterior"
        : archPeel < 0.985 ? "Peeling " + Math.round(archPeel * 100) + "%"
        : archFocus ? floorName(curEnvId, arch?.level ?? 0) + " Cutaway" : "Interior Cutaway";
      if (cutText !== lastCutawayText) {
        lastCutawayText = cutText;
        if (cutawayStatus.current) cutawayStatus.current.textContent = cutText;
      }
      const showCut = archPeel > 0.5;
      if (showCut !== lastCutawayVisible) {
        lastCutawayVisible = showCut;
        setCutawayVisible(showCut);
      }
      el.dataset.peel = archPeel.toFixed(3);
      el.dataset.cutawayLevel = String((arch?.level ?? 0) + 1);
      el.dataset.cutawayMode = cutawayModeRef.current;
      el.dataset.hazardIntensity = (arch?.intensity ?? 0).toFixed(3);
      el.dataset.hazardLevel = String(stArch.activeHazard.level + 1);
      el.dataset.hazardType = stArch.emergencyType;
      el.dataset.architecture = curEnvId;

      if (suiteScene) suiteScene.layoutLabels(camera, cw, ch);
      else simScene?.layoutLabels();
      applySceneTheme();
      renderer.render(scene, camera);
      if (curEnvId === "building" && architecture) {
        const stats = architecture.getStats();
        const value = JSON.stringify({
          ...stats,
          calls: renderer.info.render.calls,
          frameTriangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
        });
        if (el.dataset.renderStats !== value) el.dataset.renderStats = value;
      }
      if (allowSpin) {
        frameCount++;
        const elapsed = now - frameStart;
        if (elapsed >= 1000) {
          frameStore.set(commandId, { fps: Math.round((frameCount * 1000) / elapsed), at: performance.now() });
          frameCount = 0;
          frameStart = now;
        }
      }
    };

    const dropMarker = new THREE.Group();
    dropMarker.name = "emergency-drop-preview";
    dropMarker.visible = false;
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xdc4a16, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const dropFillMat = new THREE.MeshBasicMaterial({ color: 0xdc4a16, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const dropRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.49, 48), dropMat);
    const dropFill = new THREE.Mesh(new THREE.CircleGeometry(0.38, 48), dropFillMat);
    dropRing.rotation.x = dropFill.rotation.x = -Math.PI / 2;
    dropRing.renderOrder = dropFill.renderOrder = 60;
    dropMarker.add(dropRing, dropFill);
    root.add(dropMarker);

    const pickEmergency = (clientX: number, clientY: number): EmergencyDropTarget | null => {
      const st = stateRef.current;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      root.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects([facilityGroup], true);
      const hit = hits.find((h) => {
        if (!(h.object as THREE.Mesh).isMesh || !isShown(h.object)) return false;
        if (architecture && !architecture.isPickVisible(h)) return false;
        const mat = (h.object as THREE.Mesh).material;
        const material = Array.isArray(mat) ? mat[0] : mat;
        return !material || !material.transparent || material.opacity >= 0.15;
      });
      const nodes = st.env.nodes;
      const result = (n: (typeof nodes)[number]): EmergencyDropTarget => ({ nodeId: n.id, label: emergencyLocation(st.env, n), level: n.level });
      if (hit) {
        const local = root.worldToLocal(hit.point.clone());
        const ud = hit.object.userData;
        let inGarage = Boolean(ud.isInstancedGarage || ud.isArchitecturalGarage);
        for (let o: THREE.Object3D | null = hit.object; o && !inGarage; o = o.parent) {
          if (o === garageRootGroup) inGarage = true;
        }
        let candidates = nodes;
        if (st.envId === "building") {
          candidates = nodes.filter((n) => inGarage ? n.zone === "garage" : n.zone !== "garage");
        } else if (st.envId === "ship") {
          const port = local.z > getShipScale(st.facilityConfig.shipDecks).baseBeam * 0.5 + 0.65;
          candidates = nodes.filter((n) => port ? n.zone === "port" || n.zone === "exterior" : n.zone === "ship");
        } else if (st.envId === "hospital") {
          candidates = nodes.filter((n) => inGarage ? n.zone === "garage" : n.zone !== "garage");
        }
        if (!candidates.length) candidates = nodes;

        const levels = Array.from(new Set(candidates.map((n) => n.level))).sort((a, b) => a - b);
        const yOf = (lv: number) => getLevelY(st.envId, lv, st.explode, st.totalLevels);
        let level = levels[0] ?? 0;
        for (const lv of levels) {
          if (yOf(lv) <= local.y + 0.045) level = lv;
        }
        // Prefer explicit floor metadata when the architectural instance identifies a floor.
        let explicit: number | undefined;
        if (ud.architectural && hit.instanceId !== undefined) explicit = (ud.archLevels as number[])[hit.instanceId];
        else if (typeof ud.archLevel === "number") explicit = ud.archLevel;
        if (explicit !== undefined && levels.includes(explicit)) {
          const gap = Math.abs(yOf(explicit) - local.y);
          const next = yOf(explicit + 1) - yOf(explicit);
          if (gap <= Math.max(0.12, Math.abs(next) * 1.15)) level = explicit;
        }
        if (st.envId === "building" && level < 0 && local.y >= -0.12 && !(explicit !== undefined && explicit < 0 && local.y < 0)) {
          level = 0;
        }
        if (ud.isInstancedGarage && hit.instanceId !== undefined) {
          const gl = (ud.startLevel ?? 0) + hit.instanceId;
          if (levels.includes(gl)) level = gl;
        }

        let onLevel = candidates.filter((n) => n.level === level);
        if (!inGarage && st.envId !== "ship") {
          const interior = onLevel.filter((n) => n.zone !== "exterior");
          if (interior.length) {
            const nearestInterior = Math.min(...interior.map((n) => Math.hypot(n.x - local.x, n.z - local.z)));
            const nearestAny = Math.min(...onLevel.map((n) => Math.hypot(n.x - local.x, n.z - local.z)));
            if (nearestInterior <= nearestAny + 0.65) onLevel = interior;
          }
        }
        let best = onLevel[0] ?? candidates[0];
        let bestScore = Infinity;
        for (const n of onLevel) {
          const score = Math.hypot(n.x - local.x, n.z - local.z) + (n.id.startsWith("amenity_") ? 1.2 : 0) + (/stair|elev/.test(n.id) ? 0.22 : 0);
          if (score < bestScore) { bestScore = score; best = n; }
        }
        if (best) return result(best);
      }

      // Dropping beside the model snaps to the nearest projected venue location.
      let best = nodes[0];
      let bestScore = Infinity;
      for (const n of nodes) {
        const v = root.localToWorld(new THREE.Vector3(n.x, getLevelY(st.envId, n.level, st.explode, st.totalLevels), n.z)).project(camera);
        const px = rect.left + (v.x * 0.5 + 0.5) * rect.width;
        const py = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
        const score = Math.hypot(px - clientX, py - clientY) + (n.zone === "exterior" ? 12 : 0);
        if (score < bestScore) { bestScore = score; best = n; }
      }
      return best ? result(best) : null;
    };

    api.current = {
      pickEmergency,
      previewEmergency: (target, color) => {
        const n = target ? stateRef.current.env.nodes.find((item) => item.id === target.nodeId) : undefined;
        dropMarker.visible = Boolean(n);
        if (n) {
          const st = stateRef.current;
          dropMarker.position.set(n.x, getLevelY(st.envId, n.level, st.explode, st.totalLevels) + 0.12, n.z);
          dropMat.color.set(color ?? "#dc4a16");
          dropFillMat.color.set(color ?? "#dc4a16");
        }
      },
      zoom: (d: number) => {
        rig.goalZoom = clampCam(rig.goalZoom * Math.exp(d * 1.8), 0.5, 8);
        rig.manual = true;
      },
      reset: () => focusCallbacks.current.resetCamera(true),
      renderNow: () => {
        const r = el.getBoundingClientRect();
        if (!document.hidden && r.bottom > 0 && r.top < window.innerHeight) renderFrame(performance.now(), false);
      },
    };

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getLocalGroundPoint = (e: PointerEvent): THREE.Vector3 | null => {
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const worldHit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(groundPlane, worldHit)) return null;
      return root.worldToLocal(worldHit);
    };

    const pointers = new Map<number, { x: number; y: number }>();
    let gestureStartX = 0;
    let gestureStartY = 0;
    let gestureMoved = false;
    let gestureMulti = false;
    let gesturePan = false;
    let gesturePageScroll = false;

    const panBy = (dx: number, dy: number) => {
      const dist = camera.position.distanceTo(currentTarget);
      const upp = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist / Math.max(1, el.clientHeight || height);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      const delta = right.multiplyScalar(-dx * upp).add(up.multiplyScalar(dy * upp));
      delta.applyQuaternion(root.quaternion.clone().invert());
      rig.goalPan.add(delta);
      const limit = 12;
      if (rig.goalPan.length() > limit) rig.goalPan.setLength(limit);
      rig.manual = true;
    };

    const selectAt = (e: PointerEvent) => {
      updateNdc(e);
      root.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      raycaster.setFromCamera(pointerNdc, camera);
      const rect = renderer.domElement.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const tolerance = e.pointerType === "touch" ? 25 : 18;

      let best: CameraFocus | null = null;
      let bestScore = Infinity;
      const groupPicks: ScenePick[] = groupLayer.blue().map((sample) => ({
        focus: { key: "group-" + sample.index, kind: "group" as const, label: sample.name, memberIndex: sample.index, track: "blue" as const },
        position: groupLayer.position(sample.index),
        priority: -1,
      })).filter((pick) => groupLayer.visible(pick.focus.memberIndex ?? 0));
      const allPicks = (suiteScene ? suiteScene.picks() : [...(simScene?.picks() ?? []), ...groupPicks])
        .filter((pick) => {
          if (!architecture || architecture.getPeel() >= 0.5) {
            if (pick.focus.kind === "group") return true;
            if (architecture && rig.focus && architecture.getPeel() > 0.5) {
              return architecture.floorVisibility(architecture.floorBelow(pick.position.y)) > 0.5;
            }
            return true;
          }
          return pick.focus.kind === "incident";
        });
      for (const pick of allPicks) {
        const v = root.localToWorld(pick.position.clone()).project(camera);
        if (v.z < -1 || v.z > 1) continue;
        const px = (v.x * 0.5 + 0.5) * rect.width;
        const py = (-v.y * 0.5 + 0.5) * rect.height;
        let d = Math.hypot(px - x, py - y);
        if (pick.label && isShown(pick.label) && pick.label.scale.x > 0) {
          const lv = pick.label.getWorldPosition(new THREE.Vector3()).project(camera);
          const lw = (pick.label.userData.labelWidth as number) * 76 * (rect.width < 500 ? 0.82 : 1);
          const lh = lw * 112 / 512;
          const lx = (lv.x * 0.5 + 0.5) * rect.width + (0.5 - pick.label.center.x) * lw;
          const ly = (-lv.y * 0.5 + 0.5) * rect.height - (0.5 - pick.label.center.y) * lh;
          if (Math.abs(x - lx) <= lw / 2 && Math.abs(y - ly) <= lh / 2) d = Math.min(d, tolerance * 0.65);
        }
        if (d <= tolerance) {
          const score = d + pick.priority * 3;
          if (score < bestScore) {
            bestScore = score;
            best = pick.focus;
          }
        }
      }
      if (best) {
        focusCallbacks.current.focusCamera(best);
        return;
      }

      const hits = raycaster.intersectObjects([facilityGroup], true);
      const hit = hits.find((h) => {
        if (!(h.object as THREE.Mesh).isMesh || !isShown(h.object)) return false;
        if (architecture && !architecture.isPickVisible(h)) return false;
        const mat = (h.object as THREE.Mesh).material;
        const material = Array.isArray(mat) ? mat[0] : mat;
        return !material || !material.transparent || material.opacity >= 0.15;
      });
      if (!hit) return;
      const local = root.worldToLocal(hit.point.clone());
      const st = stateRef.current;
      const ud = hit.object.userData as {
        level?: number; floorTag?: string; zoneLabel?: string;
        isInstancedTower?: boolean; isInstancedGarage?: boolean; isInstancedShip?: boolean; startLevel?: number; architectural?: boolean; archLevels?: number[];
      };
      let level = ud.level;
      if (hit.instanceId !== undefined && ud.startLevel !== undefined) level = ud.startLevel + hit.instanceId;
      if (ud.architectural && hit.instanceId !== undefined) {
        level = (ud.archLevels as number[])[hit.instanceId];
      }

      let nearest = st.env.nodes[0];
      let nearestScore = Infinity;
      for (const n of st.env.nodes) {
        const ny = getLevelY(st.envId, n.level, st.explode, st.totalLevels);
        const score = Math.hypot(n.x - local.x, n.z - local.z) + Math.abs(ny - local.y) * 2.2 +
          (level !== undefined && !ud.isInstancedGarage && n.level !== level ? 1.5 : 0);
        if (score < nearestScore) {
          nearestScore = score;
          nearest = n;
        }
      }
      let label = nearest?.label ?? st.env.label;
      if (ud.zoneLabel) {
        const nearNode = nearest && Math.hypot(nearest.x - local.x, nearest.z - local.z) < 1.1;
        const floor = level !== undefined
          ? ud.isInstancedShip ? "Deck " + (level + 1) : ud.isInstancedGarage ? "P" + (level + 1) : st.envId === "building" ? buildingFloorTag(level) : ud.floorTag ?? "L" + (level + 1)
          : "";
        label = nearNode && nearest && (level === undefined || nearest.level === level)
          ? nearest.label
          : ud.zoneLabel + (floor ? " · " + floor : "");
      }
      focusCallbacks.current.focusCamera({
        key: "point-" + local.x.toFixed(2) + "-" + local.y.toFixed(2) + "-" + local.z.toFixed(2),
        kind: "point",
        label,
        point: [local.x, local.y, local.z],
      });
    };

    const onDown = (e: PointerEvent) => {
      const { canvasTool: tool, envId: curEnvId } = stateRef.current;

      if (tool === "inject") {
        updateNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const localPt = root.worldToLocal(hit.point.clone());
          const ud = hit.object.userData as {
            level?: number;
            floorTag?: string;
            zoneLabel?: string;
            isInstancedTower?: boolean;
            isInstancedGarage?: boolean;
            isInstancedShip?: boolean;
            startLevel?: number;
          };
          let level = ud.level ?? 0;
          let floorTag = ud.floorTag ?? "L1";
          if (hit.instanceId !== undefined && ud.startLevel !== undefined) {
            level = ud.startLevel + hit.instanceId;
            floorTag = ud.isInstancedShip
              ? "Deck " + (level + 1)
              : ud.isInstancedGarage
                ? "P" + (level + 1)
                : curEnvId === "building" ? buildingFloorTag(level) : "L" + (level + 1);
          }
          callbacksRef.current.onInjectHazard({
            x: Number(localPt.x.toFixed(2)),
            z: Number(localPt.z.toFixed(2)),
            level,
            floorTag,
            zoneLabel: ud.zoneLabel ?? "Facility",
          });
          return;
        }
      }

      if (tool === "drag-garage" && curEnvId === "building" && garageRootGroup) {
        draggingGarage = true;
        const pt = getLocalGroundPoint(e);
        if (pt) {
          garageRootGroup.position.x = Math.max(-5.8, Math.min(4.2, pt.x));
          garageRootGroup.position.z = Math.max(-4.2, Math.min(4.2, pt.z));
          renderFrame(performance.now(), false);
        }
        return;
      }

      if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1 && e.button !== 2) return;
      if (pointers.size === 0) {
        gesturePageScroll = false;
        gestureStartX = e.clientX;
        gestureStartY = e.clientY;
        gestureMoved = false;
        gestureMulti = false;
        gesturePan = stateRef.current.dragMode === "pan" || e.button === 1 || e.button === 2 || e.shiftKey;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size > 1) {
        gestureMulti = true;
        gestureMoved = true;
      }
      try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* pointer may already be released */ }
      draggingOrbit = true;
    };

    const onMove = (e: PointerEvent) => {
      if (draggingGarage && garageRootGroup) {
        const pt = getLocalGroundPoint(e);
        if (pt) {
          garageRootGroup.position.x = Math.max(-5.8, Math.min(4.2, pt.x));
          garageRootGroup.position.z = Math.max(-4.2, Math.min(4.2, pt.z));
          renderFrame(performance.now(), false);
        }
        return;
      }
      const previous = pointers.get(e.pointerId);
      if (!previous) return;
      const before = Array.from(pointers.values()).map((p) => ({ ...p }));
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2) {
        const after = Array.from(pointers.values());
        const d0 = Math.hypot(before[1].x - before[0].x, before[1].y - before[0].y);
        const d1 = Math.hypot(after[1].x - after[0].x, after[1].y - after[0].y);
        if (d0 > 2 && d1 > 2) {
          rig.goalZoom = clampCam(rig.goalZoom * (d1 / d0), 0.5, 8);
        }
        const mx = (after[0].x + after[1].x - before[0].x - before[1].x) / 2;
        const my = (after[0].y + after[1].y - before[0].y - before[1].y) / 2;
        panBy(mx, my);
        rig.manual = true;
        return;
      }

      const dx = e.clientX - previous.x;
      const dy = e.clientY - previous.y;
      const threshold = e.pointerType === "touch" ? 10 : 5;
      if (gesturePageScroll) return;
      if (!gestureMoved && Math.hypot(e.clientX - gestureStartX, e.clientY - gestureStartY) < threshold) return;
      if (!gestureMoved && e.pointerType === "touch" && !stateRef.current.cameraLocked &&
          Math.abs(e.clientY - gestureStartY) > Math.abs(e.clientX - gestureStartX)) {
        gesturePageScroll = true;
        gestureMoved = true;
        return;
      }
      gestureMoved = true;
      rig.manual = true;
      if (gesturePan) {
        panBy(dx, dy);
      } else {
        rig.goalY += dx * 0.008;
        rig.goalX = Math.max(-0.22, Math.min(0.8, rig.goalX + dy * 0.006));
      }
    };

    const onUp = (e: PointerEvent) => {
      if (draggingGarage && garageRootGroup) {
        draggingGarage = false;
        const dx = garageRootGroup.position.x - -1.0;
        const dz = garageRootGroup.position.z - 0.1;
        const nextSide: GarageDockSide =
          Math.abs(dx) >= Math.abs(dz) ? (dx >= 0 ? "east" : "west") : dz >= 0 ? "south" : "north";
        const { gx, gz } = getGarageAnchor(nextSide);
        garageRootGroup.position.set(gx, 0, gz);
        callbacksRef.current.onDockGarage(nextSide);
      }
      if (!pointers.has(e.pointerId)) {
        if (pointers.size === 0) draggingOrbit = false;
        return;
      }
      pointers.delete(e.pointerId);
      if (e.type !== "pointercancel" && !gestureMoved && !gestureMulti && e.button === 0) {
        selectAt(e);
      }
      draggingOrbit = pointers.size > 0;
    };

    const onWheel = (e: WheelEvent) => {
      if (!stateRef.current.cameraLocked && !e.ctrlKey && !e.metaKey && !e.altKey) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
      const delta = clampCam(e.deltaY * unit, -180, 180);
      rig.goalZoom = clampCam(rig.goalZoom * Math.exp(-delta * (e.ctrlKey ? 0.008 : 0.0025)), 0.5, 8);
      rig.manual = true;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || stateRef.current.cameraLocked) {
        if (e.cancelable) e.preventDefault();
      }
    };
    const onContextMenu = (e: Event) => e.preventDefault();

    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: false });
    renderer.domElement.addEventListener("contextmenu", onContextMenu);

    let visible = true;
    let syncVisibility: (() => void) | null = null;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility?.();
    });
    io.observe(el);
    const onDocumentVisibility = () => syncVisibility?.();
    document.addEventListener("visibilitychange", onDocumentVisibility);

    let lastW = el.clientWidth;
    let lastH = el.clientHeight;
    let lastDpr = renderer.getPixelRatio();
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2);
      // Mobile browser chrome changes the viewport height without changing the stage.
      if (w === lastW && h === lastH && dpr === lastDpr) return;
      lastW = w;
      lastH = h;
      height = h;
      if (dpr !== lastDpr) {
        renderer.setPixelRatio(dpr);
        lastDpr = dpr;
      }
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
      if (visible && !document.hidden) renderFrame(performance.now(), false);
    };
    window.addEventListener("resize", resize, { passive: true });
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(el);
    const unsubscribeCommand = subscribeCommand(() => {
      if (visible && !document.hidden && !renderer.getContext().isContextLost()) renderFrame(performance.now(), false);
    });

    renderFrame(performance.now(), false);

    let raf = 0;
    let lastRendered = 0;
    const tick = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(tick);
      const scrolling = isPageScrolling() && !draggingOrbit && !draggingGarage;
      const interval = scrolling ? (isMobileViewport() ? 1000 / 15 : 1000 / 30) : 0;
      if (interval && now - lastRendered < interval) return;
      lastRendered = now;
      renderFrame(now, true);
    };
    const syncLoop = () => {
      if (visible && !document.hidden) {
        if (!raf) {
          lastCameraFrame = performance.now();
          raf = requestAnimationFrame(tick);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    syncVisibility = syncLoop;
    syncLoop();

    return () => {
      cancelAnimationFrame(raf);
      sizeObserver.disconnect();
      unsubscribeCommand();
      frameStore.delete(commandId);
      simScene?.cleanup();
      groupLayer.clear();
      suiteScene?.dispose();
      suiteScene = null;
      architecture?.dispose();
      architecture = null;
      io.disconnect();
      document.removeEventListener("visibilitychange", onDocumentVisibility);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      api.current = null;
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [isNearViewport]);

  // Always re-render WebGL immediately when any parametric state changes
  useEffect(() => {
    api.current?.renderNow?.();
  }, [envId, facilityConfig, route, emergencyType, activeHazard, explodeUi, cutawayMode, groupSim]);

  useEffect(() => {
    if (!playing) api.current?.renderNow?.();
  }, [simTimeSec, playing]);

  const hotspots = useMemo(() => venueHotspots(env), [env]);
  const exitNode = useMemo(() => primaryExitNode(env, route), [env, route]);
  const extraEvents = useMemo(
    () => suite ? suite.events.filter((e, i, arr) => e.time <= suite.duration &&
      arr.findIndex((x) => x.title === e.title && Math.abs(x.time - e.time) < 0.1) === i).slice(0, 16).map((e, i) => ({
      id: "suite-event-" + i,
      timeSec: e.time,
      label: e.title,
      focus: { key: "suite-event-" + i, kind: "node" as const, label: e.title, nodeId: e.nodeId, time: e.time },
    })) : extraTimelineEvents(route, emergencyType, resolvedEncounters, encounterAlerts),
    [route, emergencyType, resolvedEncounters, encounterAlerts, suite],
  );

  useEffect(() => {
    const rig = cameraRig.current!;
    if (rig.envId === envId) return;
    Object.assign(rig, createCameraRig(envId));
    changeCutawayMode("auto");
    setCameraFocus(null);
    setAutoFocus(false);
    setCloseUp(false);
  }, [envId]);

  useEffect(() => {
    if (!autoFocus) return;
    const next = autoFocusAt(route, emergencyType, resolvedEncounters, encounterAlerts, simTimeSec);
    const current = cameraRig.current!.focus;
    if (!current || current.key !== next.key || current.label !== next.label) {
      // Keep the user's zoom level while automatically following events.
      const rig = cameraRig.current!;
      rig.focus = next;
      rig.manual = true;
      rig.goalPan.set(0, 0, 0);
      if (rig.goalZoom < 1.9) rig.goalZoom = 2.8;
      setCameraFocus(next);
    }
  }, [autoFocus, route, emergencyType, resolvedEncounters, encounterAlerts, simTimeSec]);

  const previousEncounterIds = useRef<string[]>([]);
  useEffect(() => {
    const previous = previousEncounterIds.current;
    const ids = resolvedEncounters.map((e) => e.id);
    previousEncounterIds.current = ids;
    const added = resolvedEncounters.filter((e) => !previous.includes(e.id));
    if (added.length > 0 && autoFocus) {
      const enc = added[added.length - 1];
      const f = { ...encounterFocus(enc, "blue"), auto: true };
      cameraRig.current!.focus = f;
      cameraRig.current!.goalPan.set(0, 0, 0);
      cameraRig.current!.goalZoom = 2.8;
      setCameraFocus(f);
    }
    const current = cameraRig.current!.focus;
    if (current?.encounterId && !ids.includes(current.encounterId)) {
      const f: CameraFocus = { key: "person", kind: "person", label: "Your Person", track: "blue" };
      cameraRig.current!.focus = f;
      setCameraFocus(f);
    }
    // Only react to changes in the stacked event list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedEncounters]);

  const inspectTimeline = (focus: CameraFocus, time: number) => {
    seekSim(time);
    if (autoFocus) {
      const f = { ...focus, auto: true };
      cameraRig.current!.focus = f;
      cameraRig.current!.goalPan.set(0, 0, 0);
      cameraRig.current!.goalZoom = 2.8;
      cameraRig.current!.manual = true;
      setCameraFocus(f);
    } else {
      focusCamera(focus);
    }
    const stage = mount.current;
    if (stage) {
      const rect = stage.getBoundingClientRect();
      const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      if (visibleHeight < Math.min(rect.height, window.innerHeight) * 0.55) {
        stage.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "center",
        });
      }
    }
  };

  const toggleAutoFocus = () => {
    if (autoFocus) {
      setAutoFocus(false);
      return;
    }
    const f = autoFocusAt(route, emergencyType, resolvedEncounters, encounterAlerts, simClock.current);
    focusCamera(f, false);
    setAutoFocus(true);
  };

  const captionTrack: FocusTrack = cameraFocus?.track ?? "blue";
  const captionSnap = captionTrack === "red" ? redSnap : blueSnap;
  let captionText = `${captionSnap.floor} · ${captionSnap.activeEvent.title} — ${captionSnap.safe ? "Arrived" : captionSnap.status}`;
  const captionEncounter = cameraFocus?.encounterId
    ? resolvedEncounters.find((e) => e.id === cameraFocus.encounterId)
    : resolvedEncounters.find((e) => {
        const at = captionTrack === "red" ? e.redEventTimeSec : e.encounterTimeSec;
        return simTimeSec >= at && simTimeSec <= at + Math.max(20, captionTrack === "red" ? e.redDelaySec : e.blueDelaySec);
      });
  const responderText = responseStatus(route, emergencyType, resolvedEncounters, encounterAlerts, simTimeSec);
  if (captionEncounter) {
    const at = captionTrack === "red" ? captionEncounter.redEventTimeSec : captionEncounter.encounterTimeSec;
    captionText = simTimeSec + 1e-6 >= at
      ? `Encounter: ${captionEncounter.shortLabel} · ${captionTrack === "red" ? captionEncounter.redFloor : captionEncounter.venueSpot} — ${responderText}`
      : `Upcoming encounter: ${captionEncounter.shortLabel} at ${formatMinSec(at)} — ${captionSnap.status}`;
  } else if (cameraFocus?.kind === "incident" || cameraFocus?.kind === "responder") {
    captionText = `${emergencyType === "none" ? "Normal operations" : activeHazard.label} — ${responderText}`;
  } else if (cameraFocus?.kind === "finish" && fn === "pass") {
    captionText = blueSnap.safe
      ? `Custody handoff completed at ${route.targetLabel}`
      : `Custody handoff at ${route.targetLabel} — ${durationText(blueSnap.remainingSec)} remaining`;
  }

  const normalAlarm = useMemo(
    () => getNormalAlarms(envId, emergencyType, activeHazard.label),
    [envId, emergencyType, activeHazard.label],
  );

  const handleSelectStep = (idx: number) => {
    setPlaying(false);
    setActiveStep(idx);
    if (route.steps.length > 0) seekSim(deviceStepTime(route, env, idx));
  };

  const handleNextStep = () => {
    if (route.steps.length === 0) return;
    handleSelectStep((activeStep + 1) % route.steps.length);
  };

  useEffect(() => {
    const em = EMERGENCY_TYPES.find((e) => e.id === emergencyType);
    telemetryStore.set(commandId, {
      id: commandId,
      venue: venueTitle || env.label,
      venueId: envId,
      scenario: fn === "guidance" ? (em?.label || "Emergency Guidance") : fn === "meetup" ? "Meet Up" : "Pierce Pass",
      time: simTimeSec,
      floor: blueSnap.floor,
      redFloor: redSnap.floor,
      red: route.timeline.withoutPierceSec,
      blue: route.timeline.withPierceSec,
      saved: route.timeline.savedSec,
      savedPct: route.timeline.savedPct,
      events: resolvedEncounters.length,
      activeEvents: resolvedEncounters.filter((e) => simTimeSec >= Math.min(e.encounterTimeSec, e.redEventTimeSec)).length,
      alerts: Object.keys(encounterAlerts).length,
      playing,
      hero,
      updated: performance.now(),
    });
  }, [commandId, venueTitle, env.label, envId, emergencyType, fn, simTimeSec, blueSnap.floor, redSnap.floor, route, resolvedEncounters, encounterAlerts, playing, hero]);

  useEffect(() => {
    return () => {
      telemetryStore.delete(commandId);
    };
  }, [commandId]);

  const clearSuiteFocus = () => {
    const rig = cameraRig.current!;
    if (rig.focus) {
      rig.focus = null;
      rig.goalPan.set(0, 0, 0);
      rig.goalZoom = Math.min(rig.goalZoom, 1.8);
      setCameraFocus(null);
    }
  };
  const selectSuite = (next: SuiteFunction) => {
    if (suiteOptions.tray) setSuiteOptionState({ env, options: { ...suiteOptions, tray: undefined } });
    setSuiteEnabled(true);
    setSuiteFn(next);
    setScheduledEncounters([]);
    setEncounterAlerts({});
    setSuiteAlert({ state: "idle", time: 0 });
    setActiveStep(0);
    resetSim();
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    clearSuiteFocus();
  };
  const trayItems: ActiveTrayItem[] = (() => {
    if (!suite || suite.mode !== "emergency") return [];
    const primaryKind: EmergencyIconId = suite.tray?.primary ?? (isEmergencyFunction(suite.fn) ? suite.fn : "fire");
    const list = [{ kind: primaryKind, nodeId: suite.incident }, ...(suite.tray?.stacked ?? [])];
    return list.flatMap((item) => {
      const n = env.nodes.find((x) => x.id === item.nodeId);
      return n ? [{ ...item, label: emergencyLocation(env, n) }] : [];
    });
  })();

  const runTrayScenario = (items: { kind: EmergencyIconId; nodeId: string }[]) => {
    if (!items.length) {
      setSuiteEnabled(true);
      setSuiteFn("constellation");
      setSuiteOptionState({ env, options: { ...suiteOptions, incident: "", tray: undefined } });
      setScheduledEncounters([]);
      setEncounterAlerts({});
      setSuiteAlert({ state: "idle", time: 0 });
      setCustomHazard(null);
      setHazardId(env.defaultHazard);
      setEmergencyType("none");
      setCanvasTool("orbit");
      setActiveStep(0);
      resetSim();
      clearSuiteFocus();
      return;
    }
    const first = items[0];
    const def = EMERGENCY_ICONS[first.kind];
    const tray: TrayScenario = { primary: first.kind, stacked: items.slice(1).map(({ kind, nodeId }) => ({ kind, nodeId })) };
    setSuiteEnabled(true);
    setSuiteFn(def.base);
    setSuiteOptionState({
      env,
      options: {
        ...suiteOptions,
        incident: first.nodeId,
        medical: first.kind === "fall" ? "fall" : "cardiac",
        tray,
      },
    });
    setEncounterAlerts({});
    setSuiteAlert({ state: "sent", time: 0 });
    setCanvasTool("orbit");
    setActiveStep(0);
    resetSim();
    setPlaying(true);
    clearSuiteFocus();
    const n = env.nodes.find((x) => x.id === items[items.length - 1].nodeId);
    if (envId === "building" && n && n.level < 0) {
      cutawayLevel.current = n.level;
      focusCamera({ key: "cutaway-floor-" + n.level, kind: "point", label: floorName(envId, n.level), point: [n.x, getLevelY(envId, n.level, explodeUi, totalLevels) + 0.12, n.z], level: n.level });
      changeCutawayMode("cutaway");
    }
  };

  const placeTrayEmergency = (kind: EmergencyIconId, target: EmergencyDropTarget | null) => {
    const current = trayItems.map(({ kind: k, nodeId }) => ({ kind: k, nodeId }));
    const existing = current.findIndex((x) => x.kind === kind);
    if (trayMode === "stack" && current.length) {
      if (existing >= 0) {
        if (target) current[existing] = { kind, nodeId: target.nodeId };
        runTrayScenario(current);
        return;
      }
      const node = target ? env.nodes.find((n) => n.id === target.nodeId) : defaultEmergencyNode(env, kind);
      if (!node) return;
      if (current.length >= 7) {
        // Keep the scenario bounded; the newest emergency replaces the oldest stacked one.
        current.splice(1, 1);
      }
      runTrayScenario([...current, { kind, nodeId: node.id }]);
      return;
    }
    const node = target ? env.nodes.find((n) => n.id === target.nodeId) : defaultEmergencyNode(env, kind);
    if (!node) return;
    setScheduledEncounters([]);
    runTrayScenario([{ kind, nodeId: node.id }]);
  };

  const traySyncKey = suite?.mode === "emergency" ? suite.fn + ":" + (suite.tray?.primary ?? "") : "";
  useEffect(() => {
    if (!unified || !suite || suite.mode !== "emergency" || !isEmergencyFunction(suite.fn)) return;
    window.dispatchEvent(new CustomEvent("true-index-emergency-sync", {
      detail: { fn: suite.fn, kind: suite.tray?.primary ?? suite.fn },
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unified, traySyncKey]);

  const changeSuiteOptions = (patch: Partial<SuiteOptions>) => {
    setSuiteOptionState({ env, options: { ...suiteOptions, ...patch } });
    setSuiteAlert({ state: "idle", time: 0 });
    resetSim();
  };
  const sendSuiteAlert = () => setSuiteAlert((prev) => prev.state === "idle" ? { state: "sent", time: simClock.current } : prev);
  const focusSuite = (nodeId: string, label: string, starId?: number) => {
    if (starId !== undefined) {
      focusCamera({ key: "group-" + starId, kind: "group", label, memberIndex: starId, track: "blue" });
    } else {
      focusCamera({ key: "suite-focus-" + nodeId, kind: "node", label, nodeId });
    }
  };
  const stableTimelineSamples = () => {
    const events: number[] = [0, maxSimSec];
    for (let i = 1; i < 8; i++) events.push((maxSimSec * i) / 8);
    if (suite) {
      events.push(...suite.events.map((e) => e.time));
      if (suite.changeTime !== null) events.push(suite.changeTime);
      events.push(suite.handoffTime, suite.dropUnlock);
      const tracks = [
        ...suite.actors.flatMap((a) => [a.blue, a.red]),
        ...suite.responders.map((r) => r.track),
      ];
      for (const tr of tracks) {
        events.push(tr.arrived);
        for (const leg of tr.legs) events.push(leg.start, (leg.start + leg.end) / 2, leg.end);
      }
    } else {
      events.push(...route.timeline.redEvents.map((e) => e.startSec), ...route.timeline.blueEvents.map((e) => e.startSec));
      for (const e of resolvedEncounters) events.push(e.encounterTimeSec, e.redEventTimeSec);
    }
    const valid = Array.from(new Set(events
      .filter((t) => Number.isFinite(t) && t >= 0 && t <= maxSimSec)
      .map((t) => Math.min(maxSimSec, t + 0.01)))).sort((a, b) => a - b);
    const limit = 48;
    if (valid.length <= limit) return [0, ...valid];
    return [0, ...Array.from({ length: limit }, (_, i) => valid[Math.round((i * (valid.length - 1)) / (limit - 1))])];
  };

  const saveVenue = useRef<(() => void) | null>(null);
  if (venueStore) {
    saveVenue.current = () => {
      const record = venueStore.record(venueKey);
      const values: Record<string, unknown> = {
        configOpen, configTab, fn, facilityConfig, canvasTool, cameraFocus, autoFocus, dragMode, cameraLocked, cutawayMode, customHazard, startId, destId, legacyEmergencyType, suiteFn, suiteEnabled, suiteOptionState, suiteAlert, hazardId, encounterType, draftEncounterType, draftEncounterTimeSec, scheduledEncounters, encounterAlerts, explodeUi, playing, activeStep, groupStored,
        trayMode,
        simTimeSec: simClock.current,
        cameraRig: cameraRig.current,
        cutawayLevel: cutawayLevel.current,
      };
      for (const [key, value] of Object.entries(values)) record.values.set(key, value);
      record.preview = {
        env: envId, cfg: facilityConfig, total: totalLevels, explode: explodeUi,
        emergency: emergencyType, hazard: activeHazard, time: simClock.current,
        duration: Math.max(route.timeline.withoutPierceSec, route.timeline.withPierceSec),
        fnLabel: suiteEnabled ? (suite?.title ?? functionLabel(suiteFn)) : (EMERGENCY_TYPES.find((e) => e.id === emergencyType)?.shortLabel ?? "Simulation"),
        trayBadge: suite?.tray ? EMERGENCY_ICONS[suite.tray.primary].short + (suite.tray.stacked.length ? "+" + suite.tray.stacked.length : "") : undefined,
        suiteFunction: suiteEnabled ? suiteFn : undefined,
      };
    };
  }
  useLayoutEffect(() => { saveVenue.current?.(); });
  useLayoutEffect(() => {
    if (!venueStore) return;
    const flush = () => saveVenue.current?.();
    venueStore.flush = flush;
    return () => {
      flush();
      if (venueStore.flush === flush) venueStore.flush = null;
    };
  }, [venueStore]);

  const suiteDevice = suite ? {
    sim: suite, time: simTimeSec, playing, alert: suiteAlert,
    onAlert: sendSuiteAlert,
    onAcknowledge: () => setSuiteAlert((prev) => ({ ...prev, state: "acknowledged" as const })),
    onFocus: focusSuite,
  } : undefined;

  return (
    <div className={"panel command-venue" + (hero ? " command-hero-venue" : "") + (unified ? " unified-venue" : "")} ref={panelRef} data-command-id={commandId} data-venue={envId}>
      {/* Top Header: Dedicated Venue Build or Multi-World Sandbox + 3 Pierce Capabilities */}
      <div className="panel-pad demo-top">
        <div>
          <span className="badge badge-cyan">
            {lockedEnvId
              ? `Venue Build ${venueNumber || ""} · Configurable 3D Model + Virtual Phone`
              : "Reconfigurable 3D Facility Sandbox · 6 Worlds + Virtual Phone"}
          </span>
          <h3 style={{ marginTop: 10 }}>
            {venueTitle ||
              "Configure buildings from 1 to 125 stories, including basements, or ships up to 20 decks, inject an emergency anywhere, and run it"}
          </h3>
          <p className="muted" style={{ margin: "6px 0 0", maxWidth: "52rem" }}>
            {venueSubtitle || env.subtitle}
          </p>
        </div>

        <div className="demo-switchers">
          {!lockedEnvId && (
            <div className="tabs" role="tablist" aria-label="3D Environment">
              {ALL_ENVS.map((item) => (
                <button
                  key={item.id}
                  className="tab"
                  type="button"
                  role="tab"
                  aria-selected={envId === item.id}
                  onClick={() => handleEnvChange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {!hero && (
            <div className="ps-classic-switch">
              <button type="button" className="tab" onClick={() => {
                setSuiteEnabled((v) => !v);
                setConfigTab(suiteEnabled ? "scenario" : "facility");
                setConfigOpen(false);
                setScheduledEncounters([]);
                setEncounterAlerts({});
                resetSim();
                resetCamera(false);
              }}>{suiteEnabled ? "Original simulation" : "Return to all Pierce functions"}</button>
            </div>
          )}
          {!suiteEnabled && (
          <div className="tabs" role="tablist" aria-label="Pierce Capability">
            {(
              [
                { id: "guidance", label: "Emergency Guidance" },
                { id: "meetup", label: "Meet Up" },
                { id: "pass", label: "Pierce Pass" },
              ] as { id: PierceFunction; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                className="tab"
                type="button"
                role="tab"
                aria-selected={fn === item.id}
                onClick={() => handleFnChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          )}
        </div>
      </div>

      {hero ? (
        <div className="hero-stage-bar">
          <div className="tabs" role="tablist" aria-label="Hero venue">
            {[
              { id: "building", label: "High-Rise" },
              { id: "arena", label: "Stadium" },
              { id: "hospital", label: "Hospital" },
              { id: "ship", label: "Ship" },
              { id: "museum", label: "Museum" },
              { id: "daycare", label: "Daycare" },
            ].map((v) => (
              <button key={v.id} type="button" role="tab" className="tab" aria-selected={envId === v.id} onClick={() => handleEnvChange(v.id as EnvironmentId)}>
                {v.label}
              </button>
            ))}
          </div>
          <a className="hero-stage-link" href={"#venue-" + envId}>Open full simulation <span aria-hidden="true">↗</span></a>
        </div>
      ) : null}

      {suite && (
        <SuiteControls
          compactEmergencies={Boolean(unified)}
          sim={suite}
          time={simTimeSec}
          alert={suiteAlert}
          onSelect={selectSuite}
          onMode={(mode: SuiteMode) => {
            if ((mode === "emergency") !== isEmergencyFunction(suiteFn)) selectSuite(mode === "emergency" ? "fire" : "constellation");
          }}
          onOptions={changeSuiteOptions}
          onStars={(stars) => {
            setStartId(stars[0].nodeId);
            setGroupSelection({ count: stars.length, friends: stars.slice(1).map((x) => x.nodeId) });
          }}
          makeStars={(count, you) => defaultStars(env, count, you)}
          onAlert={sendSuiteAlert}
          onFocus={focusSuite}
          onSeek={(time, nodeId, label) => {
            seekSim(time);
            if (nodeId) focusSuite(nodeId, label ?? "Timeline event");
          }}
          encounters={scheduledEncounters}
          onEncounters={setScheduledEncounters}
          groupControls={
            <GroupSelector
              env={env}
              startId={startId}
              selection={groupSelection}
              onStart={(id) => { setStartId(id); resetSim(); }}
              onChange={setGroupSelection}
              onScatter={scatterGroup}
              onFocus={(i) => focusCamera({ key: "group-" + i, kind: "group", label: groupSim.members[i].name, memberIndex: i, track: "blue" })}
            />
          }
        />
      )}

      {/* Dynamic Parametric Facility Configurator Bar */}
      <div className="config-drawer" hidden={hero}>
      <div className="config-drawer-bar">
        <div className="config-tabs" role="tablist" aria-label="Venue configuration">
          {([
            { id: "facility", label: "Facility" },
            { id: "scenario", label: "Scenario" },
            { id: "events", label: "Events" },
            { id: "group", label: "You & Group" },
          ] as const).filter((t) => !suite || t.id === "facility" || t.id === "group").map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={configOpen && configTab === t.id}
              aria-controls={commandId + "-config"}
              onClick={() => {
                if (configOpen && configTab === t.id) setConfigOpen(false);
                else {
                  setConfigTab(t.id);
                  setConfigOpen(true);
                }
              }}
            >
              {t.label}
              {t.id === "events" && resolvedEncounters.length > 0 ? <b>{resolvedEncounters.length}</b> : null}
            </button>
          ))}
        </div>
        <button type="button" className="config-toggle" aria-expanded={configOpen} aria-controls={commandId + "-config"} onClick={() => setConfigOpen((v) => !v)}>
          <span>{configOpen ? "Hide controls" : "Configure simulation"}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" className={configOpen ? "open" : ""}><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
      <div id={commandId + "-config"} className="config-drawer-body" hidden={!configOpen} data-tab={configTab}>
      <div className="cfg-bar" aria-label="Parametric Facility Configurator">
        {envId === "building" && (
          <>
            <div className="cfg-group building-story-control">
              <span className="cfg-label">Building Stories</span>
              <div className="building-story-row">
                <button
                  type="button"
                  className="cfg-btn"
                  aria-label="Previous building story preset"
                  disabled={facilityConfig.buildingFloors <= 1}
                  onClick={() => setFacilityConfig((c) => {
                    const i = BUILDING_FLOOR_PRESETS.indexOf(normalizeBuildingFloors(c.buildingFloors) as typeof BUILDING_FLOOR_PRESETS[number]);
                    return { ...c, buildingFloors: BUILDING_FLOOR_PRESETS[Math.max(0, i - 1)] };
                  })}
                >−</button>
                <select
                  aria-label="Building stories"
                  data-testid="building-stories"
                  value={facilityConfig.buildingFloors}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    if ((BUILDING_FLOOR_PRESETS as readonly number[]).includes(value)) {
                      setFacilityConfig((c) => ({ ...c, buildingFloors: value }));
                    }
                  }}
                >
                  <optgroup label="Low- and mid-rise">
                    {BUILDING_FLOOR_PRESETS.filter((f) => f <= 12).map((f) => (
                      <option key={f} value={f}>{f} {f === 1 ? "story" : "stories"}</option>
                    ))}
                  </optgroup>
                  <optgroup label="High-rise">
                    {BUILDING_FLOOR_PRESETS.filter((f) => f > 12).map((f) => (
                      <option key={f} value={f}>{f} stories</option>
                    ))}
                  </optgroup>
                </select>
                <button
                  type="button"
                  className="cfg-btn"
                  aria-label="Next building story preset"
                  disabled={facilityConfig.buildingFloors >= 125}
                  onClick={() => setFacilityConfig((c) => {
                    const i = BUILDING_FLOOR_PRESETS.indexOf(normalizeBuildingFloors(c.buildingFloors) as typeof BUILDING_FLOOR_PRESETS[number]);
                    return { ...c, buildingFloors: BUILDING_FLOOR_PRESETS[Math.min(BUILDING_FLOOR_PRESETS.length - 1, i + 1)] };
                  })}
                >+</button>
              </div>
              <span className="building-basement-note">Includes basements B1, B2 &amp; B3</span>
            </div>

            <div className="cfg-group">
              <span className="cfg-label">Garage</span>
              <button
                type="button"
                className={"cfg-pill" + (facilityConfig.garageEnabled ? " active" : "")}
                onClick={() => setFacilityConfig((c) => ({ ...c, garageEnabled: !c.garageEnabled }))}
              >
                {facilityConfig.garageEnabled ? `On (${facilityConfig.garageDecks}D)` : "Off"}
              </button>
              {facilityConfig.garageEnabled && (
                <div className="cfg-dock-row">
                  {(["east", "west", "south", "north"] as GarageDockSide[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={"cfg-btn" + (facilityConfig.garageSide === s ? " active" : "")}
                      onClick={() => setFacilityConfig((c) => ({ ...c, garageSide: s }))}
                    >
                      {s[0].toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {envId === "ship" && (
          <>
            <div className="cfg-group">
              <span className="cfg-label">Vessel Scale</span>
              <div className="cfg-dock-row">
                {[
                  { label: "Coastal · 3D", d: 3 },
                  { label: "Mid-Size · 6D", d: 6 },
                  { label: "Ocean Voyager · 11D", d: 11 },
                  { label: "Mega-Vessel · 20D", d: 20 },
                ].map((p) => (
                  <button
                    key={p.d}
                    type="button"
                    className={"cfg-pill" + (facilityConfig.shipDecks === p.d ? " active" : "")}
                    onClick={() => setFacilityConfig((c) => ({ ...c, shipDecks: p.d }))}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="cfg-group">
              <span className="cfg-label">Port Mode</span>
              <button
                type="button"
                className={"cfg-pill" + (facilityConfig.shipDocked ? " active" : "")}
                onClick={() => setFacilityConfig((c) => ({ ...c, shipDocked: !c.shipDocked }))}
              >
                {facilityConfig.shipDocked ? "Docked at Pier (Terminal On)" : "At Sea"}
              </button>
            </div>
          </>
        )}

        {envId === "hospital" && (
          <div className="cfg-group">
            <span className="cfg-label">Hospital Scale (3–12F)</span>
            <div className="cfg-dock-row">
              {[
                { label: "Community · 4F", f: 4 },
                { label: "Regional · 8F", f: 8 },
                { label: "Trauma Center · 12F", f: 12 },
              ].map((p) => (
                <button
                  key={p.f}
                  type="button"
                  className={"cfg-pill" + (facilityConfig.hospitalFloors === p.f ? " active" : "")}
                  onClick={() => setFacilityConfig((c) => ({ ...c, hospitalFloors: p.f }))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {envId === "arena" && (
          <div className="cfg-group">
            <span className="cfg-label">Arena Capacity</span>
            <div className="cfg-dock-row">
              {(
                [
                  { id: "compact", label: "Compact · 8,000" },
                  { id: "pro", label: "Pro Arena · 15,000" },
                  { id: "mega", label: "Mega Stadium · 22,000" },
                ] as { id: ArenaScale; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={"cfg-pill" + (facilityConfig.arenaScale === p.id ? " active" : "")}
                  onClick={() => setFacilityConfig((c) => ({ ...c, arenaScale: p.id }))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {envId === "museum" && (
          <div className="cfg-group">
            <span className="cfg-label">Exhibition Floors (2–5)</span>
            <div className="cfg-stepper">
              <button
                type="button"
                className="cfg-btn"
                disabled={facilityConfig.museumFloors <= 2}
                onClick={() => setFacilityConfig((c) => ({ ...c, museumFloors: Math.max(2, c.museumFloors - 1) }))}
              >
                −
              </button>
              <span className="cfg-val mono">{facilityConfig.museumFloors}</span>
              <button
                type="button"
                className="cfg-btn"
                disabled={facilityConfig.museumFloors >= 5}
                onClick={() => setFacilityConfig((c) => ({ ...c, museumFloors: Math.min(5, c.museumFloors + 1) }))}
              >
                +
              </button>
            </div>
          </div>
        )}

        {envId === "daycare" && (
          <div className="cfg-group">
            <span className="cfg-label">Campus Scale</span>
            <div className="cfg-dock-row">
              {(
                [
                  { id: "compact", label: "Compact · 3 Rooms" },
                  { id: "standard", label: "Standard · 6 Rooms" },
                  { id: "multiwing", label: "Multi-Wing · 2 Floors" },
                ] as { id: DaycareScale; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={"cfg-pill" + (facilityConfig.daycareScale === opt.id ? " active" : "")}
                  onClick={() => setFacilityConfig((c) => ({ ...c, daycareScale: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="group-config-panel">
        <GroupSelector
          env={env}
          startId={startId}
          selection={groupSelection}
          onStart={(id) => { setStartId(id); resetSim(); }}
          onChange={setGroupSelection}
          onScatter={scatterGroup}
          onFocus={(i) => focusCamera({ key: "group-" + i, kind: "group", label: groupSim.members[i].name, memberIndex: i, track: "blue" })}
        />
      </div>

      {/* 4-Column Selectable Control Menu */}
      <div className="demo-controls">
        <label className="demo-field">
          <span>1. Where You Are</span>
          <select value={startId} onChange={(e) => setStartId(e.target.value)}>
            {!env.starts.some((s) => s.id === startId) && env.nodes.some((n) => n.id === startId) ? (
              <option value={startId}>{env.nodes.find((n) => n.id === startId)!.label}</option>
            ) : null}
            {env.starts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="demo-field">
          <span>
            2.{" "}
            {fn === "guidance"
              ? "Muster / Exit Destination"
              : fn === "meetup"
                ? "Meet Up With Someone"
                : "Pierce Pass Checkpoint"}
          </span>
          <select value={destId} onChange={(e) => setDestId(e.target.value)}>
            {fnDestinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <label className="demo-field">
          <span>3. Emergency Type</span>
          <select value={emergencyType} onChange={(e) => setEmergencyType(e.target.value as EmergencyType)}>
            {EMERGENCY_TYPES.map((em) => (
              <option key={em.id} value={em.id}>
                {em.label}
              </option>
            ))}
          </select>
        </label>

        <label className="demo-field">
          <span>4. Emergency Placement</span>
          <select
            value={hazardId}
            disabled={emergencyType === "none"}
            onChange={(e) => {
              const v = e.target.value;
              setHazardId(v);
              if (v !== "__custom__") setCustomHazard(null);
            }}
          >
            {customHazard && (
              <option value="__custom__">
                Custom 3D Point ({customHazard.floorTag} · {customHazard.zoneLabel})
              </option>
            )}
            {env.hazards.map((h) => (
              <option key={h.id} value={h.id}>
                {h.label} ({h.floorTag})
              </option>
            ))}
          </select>
        </label>

        {envId === "building" && (
          <label className="demo-field">
            <span>Emergency Floor</span>
            <select
              aria-label="Emergency floor"
              disabled={emergencyType === "none"}
              value={hazardId === "__custom__" && customHazard ? String(customHazard.level) : ""}
              onChange={(e) => {
                if (e.target.value === "") {
                  setCustomHazard(null);
                  setHazardId(env.defaultHazard);
                  return;
                }
                const level = Number(e.target.value);
                const node = env.nodes.find((n) => n.level === level && n.zone === "building" && n.id.endsWith("_center"));
                if (!node) return;
                setCustomHazard({ x: node.x, z: node.z, level, floorTag: buildingFloorTag(level), zoneLabel: node.label });
                setHazardId("__custom__");
              }}
            >
              <option value="">Use selected emergency location</option>
              {[...new Set(env.nodes.filter((n) => n.zone === "building").map((n) => n.level))].sort((a, b) => a - b).map((lv) => (
                <option key={lv} value={String(lv)}>{buildingFloorTag(lv)}</option>
              ))}
            </select>
          </label>
        )}

        <label className="demo-field">
          <span>5. Mid-Route Encounter</span>
          <select
            value={encounterType}
            data-testid="encounter-dropdown"
            onChange={(e) => handleDropdownEncounterChange(e.target.value as EncounterType)}
          >
            {MID_ROUTE_ENCOUNTERS.map((enc) => (
              <option key={enc.id} value={enc.id}>
                {enc.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Multi-Event Scenario Builder */}
      <div className="event-builder" role="region" aria-label="Multi-Event Scenario Builder">
        <div className="event-builder-top">
          <div className="event-builder-title">
            <span className="event-builder-kicker mono">MULTI-EVENT SCENARIO BUILDER</span>
            <span className="event-builder-sub">
              Stack up to 6 mid-route events at exact timestamps to watch Red &amp; Blue diverge live
            </span>
          </div>
          <div className="event-presets" role="group" aria-label="One-click multi-event chaos presets">
            <span className="event-presets-label mono">1-Click Presets:</span>
            {CHAOS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="event-preset-btn"
                data-testid={`chaos-preset-${preset.id}`}
                onClick={() => handleApplyChaosPreset(preset.id)}
                title={preset.tagline}
              >
                {preset.label}
              </button>
            ))}
            {scheduledEncounters.length > 0 ? (
              <button
                type="button"
                className="event-clear-btn"
                data-testid="clear-events-btn"
                onClick={handleClearEncounters}
              >
                Clear All
              </button>
            ) : null}
          </div>
        </div>

        <div className="event-builder-row">
          <label className="event-builder-select">
            <span>Event Type</span>
            <select
              value={draftEncounterType}
              data-testid="builder-event-select"
              onChange={(e) => setDraftEncounterType(e.target.value as ActiveEncounterType)}
            >
              {MID_ROUTE_ENCOUNTERS.filter((m) => m.id !== "none").map((enc) => (
                <option key={enc.id} value={enc.id}>
                  {enc.label}
                </option>
              ))}
            </select>
          </label>

          <div className="event-builder-time">
            <div className="event-builder-time-head">
              <span>Trigger Time</span>
              <strong className="mono">T+{formatMinSec(draftEncounterTimeSec)}</strong>
            </div>
            <div className="event-builder-time-controls">
              <button
                type="button"
                className="event-step-btn"
                onClick={() => setDraftEncounterTimeSec((t) => Math.max(5, t - 5))}
                aria-label="Subtract 5 seconds"
              >
                −5s
              </button>
              <input
                type="range"
                className="range event-time-range"
                min={5}
                max={maxScheduleSec}
                step={1}
                value={draftEncounterTimeSec}
                data-testid="builder-time-slider"
                onChange={(e) => setDraftEncounterTimeSec(Number(e.target.value))}
              />
              <button
                type="button"
                className="event-step-btn"
                onClick={() => setDraftEncounterTimeSec((t) => Math.min(maxScheduleSec, t + 5))}
                aria-label="Add 5 seconds"
              >
                +5s
              </button>
              <button
                type="button"
                className="event-now-btn mono"
                data-testid="builder-at-current-btn"
                onClick={() =>
                  setDraftEncounterTimeSec(
                    Math.max(5, Math.min(maxScheduleSec, Math.round(simTimeSec || baseRoute.timeline.withPierceSec * 0.4))),
                  )
                }
              >
                At Current (T+{formatMinSec(simTimeSec)})
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary event-add-btn"
            data-testid="builder-add-event-btn"
            disabled={scheduledEncounters.length >= 6}
            onClick={handleAddScheduledEncounter}
          >
            + Add Event ({scheduledEncounters.length}/6)
          </button>
        </div>

        {resolvedEncounters.length > 0 ? (
          <div className="event-queue-wrap">
            <div className="event-queue-chips" data-testid="scheduled-events-list">
              {resolvedEncounters.map((enc) => {
                const st = encounterAlerts[enc.id]?.state ?? "idle";
                return (
                  <div
                    key={enc.id}
                    className={
                      "event-chip" +
                      (st === "acknowledged" ? " is-confirmed" : st === "sent" ? " is-alerted" : "")
                    }
                    data-testid="scheduled-event-chip"
                  >
                    <button
                      type="button"
                      className="event-chip-main"
                      onClick={() => inspectTimeline(encounterFocus(enc, "blue"), enc.encounterTimeSec)}
                      title={`Jump timeline to T+${formatMinSec(enc.encounterTimeSec)}`}
                    >
                      <span className="mono">T+{formatMinSec(enc.encounterTimeSec)}</span>
                      <strong>{enc.shortLabel}</strong>
                      <small className="mono">Red +{formatDuration(enc.redDelaySec)}</small>
                    </button>
                    <button
                      type="button"
                      className="event-chip-remove"
                      aria-label={`Remove ${enc.shortLabel}`}
                      onClick={() => handleRemoveScheduledEncounter(enc.id)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="event-divergence-pill mono" data-testid="event-divergence-summary">
              {resolvedEncounters.length} Event{resolvedEncounters.length === 1 ? "" : "s"} Stacked · Red +
              {formatDuration(resolvedEncounters.reduce((s, e) => s + e.redDelaySec, 0))} compounded vs. Blue +
              {formatDuration(resolvedEncounters.reduce((s, e) => s + e.blueDelaySec, 0))} adaptive · Time Saved:{" "}
              {formatDuration(route.timeline.savedSec)} (−{route.timeline.savedPct}%)
            </div>
          </div>
        ) : null}
      </div>

      </div>
      </div>

      {/* Main Split: 3D Architectural Canvas + Synced Virtual Phone */}
      <div className="demo-split">
        <div className="demo-3d-col">
          <div className="tool-strip">
            <div className="tool-modes" role="group" aria-label="3D Canvas Interaction Mode">
              <button
                type="button"
                className={"tool-btn" + (canvasTool === "orbit" ? " active" : "")}
                onClick={() => setCanvasTool("orbit")}
              >
                Orbit View
              </button>
              <button
                type="button"
                hidden={Boolean(unified)}
                className={"tool-btn tool-btn-danger" + (canvasTool === "inject" ? " active" : "")}
                onClick={() => setCanvasTool("inject")}
              >
                Inject Emergency (Click 3D)
              </button>
              {envId === "building" && facilityConfig.garageEnabled && (
                <button
                  type="button"
                  className={"tool-btn" + (canvasTool === "drag-garage" ? " active" : "")}
                  onClick={() => setCanvasTool("drag-garage")}
                >
                  Drag Garage
                </button>
              )}
            </div>

            <button type="button" className="btn btn-primary tool-run-btn" onClick={handleRunScenario}>
              ▶ Run Scenario
            </button>
          </div>

          {canvasTool !== "orbit" && (
            <div className="tool-hint">
              {canvasTool === "inject"
                ? "Click anywhere on any floor, tower story, ship deck, gangway, concourse, or room in 3D to inject the emergency at that exact point."
                : "Click and drag on the 3D canvas to move the parking garage around the complex — release to snap and reconnect Skybridge & Breezeway."}
            </div>
          )}

          <div className="demo-legend">
            <span className="legend-item">
              <i className="legend-swatch swatch-red" />
              Red Line: Without Pierce (Current Conditions)
            </span>
            <span className="legend-item">
              <i className="legend-swatch swatch-blue" />
              {suite ? "Blue Line: With Pierce" : "Blue Line: With Pierce (Expedited Safe Route)"}
            </span>
            <span className="legend-item">
              <i className="legend-swatch swatch-green" />
              Muster / Rendezvous / Pass Gate
            </span>
          </div>

          <div className={unified && waypointSlot ? "live-cockpit" : ""}>
          <div className="live-cockpit-primary">
          <div className="command-stage">
          <div className={"cam-viewport" + (cameraLocked ? " is-locked" : "") + (dragMode === "pan" ? " is-pan" : "")}>
          <div
            className={"instrument-wrap demo-canvas-wrap tool-cursor-" + canvasTool}
            ref={mount}
            aria-label={`Interactive 3D Emergency Routing Sandbox — ${env.label}`}
          >
            {!isNearViewport ? (
              <div className="canvas-standby">
                <div className="canvas-standby-badge mono">3D VIEWPORT ON STANDBY</div>
                <div className="canvas-standby-title">{venueTitle || env.label}</div>
                <p className="canvas-standby-sub">
                  Off-screen 3D builds pause WebGL automatically to maintain 60fps and preserve mobile GPU memory. Scroll into view or click below to activate.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const slot = webglSlot.current;
                    if (slot) updateWebGL(slot, slot.near, true);
                    else setIsNearViewport(true);
                  }}
                >
                  Activate 3D Build
                </button>
              </div>
            ) : null}
          </div>

          <div className="stage-hud" aria-label="Live simulation display">
            <div className="stage-hud-top">
              <span className="hud-pill hud-clock"><i className={playing ? "is-live" : ""} />{clockText(simTimeSec)}</span>
              <span className="hud-pill hud-floor">{blueSnap.floor}</span>
              <span className="hud-pill hud-eta">
                {playing ? `${Math.round(maxSimSec / 18)}×` : "Paused"}
                <span className="hud-sep" />
                {blueSnap.safe ? "Arrived" : `ETA ${durationText(blueSnap.remainingSec)}`}
              </span>
              <span className="hud-pill hud-saved">−{durationText(route.timeline.savedSec)}<span className="hud-saved-label"> saved</span></span>
            </div>
            <div className="stage-hud-bottom">
              <span className="hud-pill hud-legend">
                <span><i className="dot-red" />Without Pierce</span>
                <span><i className="dot-blue" />With Pierce</span>
              </span>
              {command.rainbow ? (
                <button type="button" className="hud-pill rainbow-badge" onClick={() => setCommandState({ rainbow: false })} title="Return to Safety Blue" aria-label="Rainbow Route Active. Return to Safety Blue">
                  <i />Rainbow Route Active
                </button>
              ) : null}
              {hero ? (
                <span className="hud-pill hud-hero-controls">
                  <button type="button" onClick={toggleSim} aria-label={playing ? "Pause hero simulation" : "Play hero simulation"}>{playing ? "Pause" : "Play"}</button>
                  <button type="button" onClick={() => resetCamera(true)} aria-label="Reset hero camera">Reset view</button>
                </span>
              ) : null}
            </div>
          </div>

          <div className="cam-overlay">
            <div className="cam-readout">
              <output ref={zoomReadout} className="cam-zoom mono" aria-label="Current 3D zoom">1.0×</output>
              <span className="cam-focus" data-testid="camera-focus-label" title={focusText(cameraFocus)}>{focusText(cameraFocus)}</span>
            </div>

            <div className="arch-cutaway" role="group" aria-label="Building exterior and floor cutaway">
              <span className="arch-cutaway-status" ref={cutawayStatus} data-testid="cutaway-status">Exterior</span>
              <div className="arch-cutaway-modes">
                {([
                  { id: "auto", label: "Auto Peel" },
                  { id: "exterior", label: "Exterior" },
                  { id: "cutaway", label: "Floor Cutaway" },
                ] as const).map((m) => (
                  <button key={m.id} type="button" aria-pressed={cutawayMode === m.id}
                    onClick={() => {
                      changeCutawayMode(m.id);
                      if (m.id === "cutaway" && !cameraRig.current!.focus) {
                        if (emergencyType === "none") focusCamera({ key: "person", kind: "person", label: "Your Person", track: "blue" });
                        else focusCamera({ key: "incident", kind: "incident", label: activeHazard.label });
                      }
                      if (m.id === "exterior") {
                        const rig = cameraRig.current!;
                        rig.focus = null;
                        rig.goalZoom = 1;
                        rig.goalPan.set(0, 0, 0);
                        rig.manual = true;
                        setCameraFocus(null);
                        setAutoFocus(false);
                      }
                    }}>
                    {m.id === "cutaway" ? <><span className="cam-desktop-text">Floor Cutaway</span><span className="cam-mobile-text">Cutaway</span></> : m.label}
                  </button>
                ))}
              </div>
              {cutawayVisible ? (
                <div className="arch-floor-stepper">
                  <button type="button" aria-label="Show floor below" title="Show floor below" onClick={() => stepCutawayFloor(-1)}>▼</button>
                  <button type="button" aria-label="Show floor above" title="Show floor above" onClick={() => stepCutawayFloor(1)}>▲</button>
                </div>
              ) : null}
            </div>

            <div className="cam-callout" ref={focusCallout} hidden>
              <i aria-hidden="true" />
              <span ref={focusCalloutText} />
            </div>

            <div className="cam-bottom">
              {closeUp ? (
                <div className={"cam-caption" + (captionTrack === "red" ? " is-red" : "")} data-testid="camera-caption" data-sim-time={simTimeSec.toFixed(2)}>
                  <b className="mono">{formatMinSec(simTimeSec)}</b>
                  <span>{captionText}</span>
                </div>
              ) : null}
              <div className="cam-toolbar" role="toolbar" aria-label="3D camera controls">
                <button type="button" className="cam-icon" onClick={() => zoomCamera(1.4)} aria-label="Zoom in" title="Zoom in">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                </button>
                <button type="button" className="cam-icon" onClick={() => zoomCamera(1 / 1.4)} aria-label="Zoom out" title="Zoom out">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = dragMode === "orbit" ? "pan" : "orbit";
                    setDragMode(next);
                    if (next === "pan" && window.matchMedia("(pointer: coarse)").matches) setCameraLocked(true);
                  }}
                  aria-label={dragMode === "orbit" ? "Camera mode: Orbit. Switch to Pan" : "Camera mode: Pan. Switch to Orbit"}
                  title="Switch between orbit and pan. Right-drag or Shift-drag also pans."
                >
                  {dragMode === "orbit" ? "Orbit" : "Pan"}
                </button>
                <button type="button" onClick={() => resetCamera(false)} aria-label="Reset View" title="Reset to full venue overview">
                  <span className="cam-desktop-text">Reset View</span><span className="cam-mobile-text">Reset</span>
                </button>
                <button type="button" className="cam-auto" onClick={toggleAutoFocus} aria-pressed={autoFocus} aria-label="Auto-Focus Events" title="Automatically follow timeline events">
                  <span className="cam-desktop-text">Auto-Focus Events</span><span className="cam-mobile-text">Auto-Focus</span>
                </button>
                <button
                  type="button"
                  className="cam-lock"
                  onClick={() => setCameraLocked((v) => !v)}
                  aria-pressed={cameraLocked}
                  aria-label="Lock 3D View"
                  title={cameraLocked ? "3D view locked: scroll or swipe to manipulate the model. Click to release page scrolling." : "Lock 3D view to zoom with the mouse wheel and drag in every direction. Trackpad pinch always zooms."}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" /><path d={cameraLocked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 7.5-2"} /></svg>
                  <span className="cam-desktop-text">{cameraLocked ? "3D View Locked" : "Lock 3D View"}</span>
                  <span className="cam-mobile-text">{cameraLocked ? "Unlock" : "Lock 3D"}</span>
                </button>
              </div>
            </div>
          </div>
          </div>

          {unified && (
            <EmergencyTray
              envId={envId}
              mount={mount}
              active={trayItems.length || !suiteEnabled && emergencyType !== "none" ? (
                trayItems.length ? trayItems : [{
                  kind: emergencyType === "fire" ? "fire" : emergencyType === "medical" ? "medical" : emergencyType === "threat" ? "security" : "blocked",
                  nodeId: "",
                  label: activeHazard.label,
                }]
              ) : []}
              mode={trayMode}
              onMode={setTrayMode}
              pick={(x, y) => api.current?.pickEmergency?.(x, y) ?? null}
              preview={(target, color) => api.current?.previewEmergency?.(target, color)}
              onPlace={placeTrayEmergency}
              onRemove={(index) => runTrayScenario(trayItems.filter((_, i) => i !== index))}
              onReset={() => runTrayScenario([])}
              basementTarget={(level) => {
                const n = env.nodes.find((item) => item.level === level && item.zone === "building" && item.id.endsWith("_center"));
                return n ? { nodeId: n.id, label: emergencyLocation(env, n), level } : null;
              }}
            />
          )}

          {unified && (
            <ScenarioEstimates
              envId={envId}
              env={env}
              facilityConfig={facilityConfig}
              metrics={route.metrics}
              group={groupSim}
              activeTray={trayItems}
              emergencyType={emergencyType}
            />
          )}

          </div>
          {unified && waypointSlot ? (
            <div className="waypoint-slot live-cockpit-secondary">
              {typeof waypointSlot === "function"
                ? waypointSlot({
                    playing,
                    onTogglePlay: toggleSim,
                    onRestart: restartSim,
                    simTimeSec,
                    maxSimSec,
                    onSeek: (sec, autoPlay) => {
                      const next = Math.max(0, Math.min(maxSimSec, sec));
                      simClock.current = next;
                      simEndHold.current = 0;
                      setSimTimeSec(next);
                      if (autoPlay !== undefined) setPlaying(autoPlay);
                    },
                    withoutPierceSec: route.timeline.withoutPierceSec,
                    withPierceSec: route.timeline.withPierceSec,
                    emergencyType,
                    activeHazardLabel: activeHazard.label,
                    trayItems: trayItems.map((item) => ({ kind: item.kind, label: item.label })),
                    encounters: resolvedEncounters.map((enc) => ({
                      shortLabel: enc.shortLabel,
                      venueSpot: enc.venueSpot,
                      redFloor: enc.redFloor,
                      redDelaySec: enc.redDelaySec,
                      blueDelaySec: enc.blueDelaySec,
                      blueActionTitle: enc.blueActionTitle,
                      phoneGuidance: enc.phoneGuidance,
                    })),
                    yourPhone: {
                      floor: blueSnap.floor,
                      location: blueSnap.location,
                      status: blueSnap.status,
                      instruction: blueSnap.instruction,
                      safe: blueSnap.safe,
                      remainingSec: blueSnap.remainingSec,
                    },
                    withoutPierceSnap: {
                      floor: redSnap.floor,
                      location: redSnap.location,
                      status: redSnap.status,
                      eventTitle: redSnap.activeEvent.title,
                      safe: redSnap.safe,
                    },
                    responderStatus: responderText,
                    groupCount: groupSelection.count,
                    targetLabel: route.targetLabel,
                  })
                : waypointSlot}
            </div>
          ) : null}
          </div>

          <div className="cam-chips" role="group" aria-label="Quick-focus areas">
            <button type="button" aria-pressed={!cameraFocus} onClick={(e) => { resetCamera(false); e.currentTarget.parentElement?.scrollTo({ left: 0, behavior: "auto" }); }}>Overview</button>
            <button type="button" aria-pressed={cameraFocus?.key === "incident"} onClick={() => focusCamera({ key: "incident", kind: "incident", label: emergencyType === "none" ? "No active incident" : activeHazard.label })}>Active Incident</button>
            <button type="button" aria-pressed={cameraFocus?.key === "person"} onClick={() => focusCamera({ key: "person", kind: "person", label: "Your Person", track: "blue" })}>Your Person</button>
            <button type="button" aria-pressed={cameraFocus?.key === "responder"} onClick={() => focusCamera({ key: "responder", kind: "responder", label: "Responder", track: "blue" })}>Responder</button>
            <button type="button" aria-pressed={cameraFocus?.key === "exit"} onClick={() => focusCamera({ key: "exit", kind: "exit", label: exitNode?.label ?? "Primary Exit", nodeId: exitNode?.id })}>Primary Exit / Stairwell</button>
            {groupSim.members.slice(1).map((m) => (
              <button key={"group-" + m.index} type="button"
                aria-pressed={cameraFocus?.key === "group-" + m.index}
                onClick={() => focusCamera({ key: "group-" + m.index, kind: "group", label: m.name, memberIndex: m.index, track: "blue" })}>
                <span className="group-chip-dot" style={{ background: m.color }} />{m.name}
              </button>
            ))}
            {hotspots.map((h) => (
              <button key={h.key} type="button" aria-pressed={cameraFocus?.key === h.key} onClick={() => focusCamera({ key: h.key, kind: "node", label: h.label, nodeId: h.nodeId })}>{h.label}</button>
            ))}
          </div>
          {hero ? (
            <details className="group-hero">
              <summary>You &amp; Group · {groupSelection.count} {groupSelection.count === 1 ? "person" : "people"}</summary>
              <GroupSelector
                env={env}
                startId={startId}
                selection={groupSelection}
                onStart={(id) => { setStartId(id); resetSim(); }}
                onChange={setGroupSelection}
                onScatter={scatterGroup}
                onFocus={(i) => focusCamera({ key: "group-" + i, kind: "group", label: groupSim.members[i].name, memberIndex: i, track: "blue" })}
              />
            </details>
          ) : null}
          </div>
          {unified && waypointSlot ? <PierceFeatureStrip /> : null}

          <div className="sim-hud">
            <SimPlaybackControls
              timeline={route.timeline}
              simTimeSec={simTimeSec}
              playing={playing}
              onToggle={toggleSim}
              onRestart={restartSim}
            />
            <StablePanel
              className="stable-scene-status"
              deps={[route, env, maxSimSec, activeHazard]}
              snapshots={() => stableTimelineSamples().map((t) => {
                const red = redDeviceSnapshot(route, env, t, activeHazard);
                const blue = deviceSnapshot(route, env, t);
                return (
                  <div className="dt-scene-status" key={t}>
                    <span className="dt-red-text">● Without Pierce: {red.floor} · {red.status}</span>
                    <span className={blue.safe ? "dt-green-text" : "dt-blue-text"}>● With Pierce: {blue.floor} · {blue.status}</span>
                  </div>
                );
              })}
            >
            <div className="dt-scene-status" aria-live="off">
              <span className="dt-red-text">● Without Pierce: {redSnap.floor} · {redSnap.status}</span>
              <span className={blueSnap.safe ? "dt-green-text" : "dt-blue-text"}>● With Pierce: {blueSnap.floor} · {blueSnap.status}</span>
            </div>
            </StablePanel>
            <button className="btn" type="button" onClick={handleNextStep}>
              Next Step
            </button>
            <button className="btn" type="button" onClick={() => zoomCamera(1.35)}>
              Zoom +
            </button>
            <button className="btn" type="button" onClick={() => zoomCamera(1 / 1.35)}>
              Zoom −
            </button>
            <button className="btn" type="button" onClick={() => resetCamera(true)}>
              Reset
            </button>
            {totalLevels > 1 ? (
              <label className="muted" style={{ flex: 1, minWidth: 150 }}>
                Explode levels
                <input
                  className="range"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodeUi}
                  onChange={(e) => setExplodeUi(Number(e.target.value))}
                />
              </label>
            ) : null}
          </div>

          <div className="demo-impact">
            <div className="evac-timeline" role="region" aria-label="Event-by-event evacuation timeline">
              <div className="evac-tl-head">
                <div>
                  <div className="evac-tl-kicker">Event-by-Event Evacuation Timeline (Illustrative Modeled Scenario)</div>
                  <div className="evac-tl-sub">{route.timeline.summaryNote}</div>
                </div>
                <div className="evac-tl-pills">
                  <span className="tl-pill tl-pill-red mono">
                    Without Pierce: {formatDuration(route.timeline.withoutPierceSec)}
                  </span>
                  <span className="tl-pill tl-pill-blue mono">
                    With Pierce: {formatDuration(route.timeline.withPierceSec)}
                  </span>
                  <span className="tl-pill tl-pill-green mono">
                    Saved: {formatDuration(route.timeline.savedSec)} (−{route.timeline.savedPct}%)
                  </span>
                </div>
              </div>

              <StackedEvacuationTimeline
                timeline={route.timeline}
                simTimeSec={simTimeSec}
                playing={playing}
                onToggle={toggleSim}
                onRestart={restartSim}
                onSeek={seekSim}
                onInspectEvent={(ev, track) => inspectTimeline(timelineFocus(ev, track), ev.startSec)}
                onInspectEncounter={(id, track) => {
                  const enc = resolvedEncounters.find((e) => e.id === id);
                  if (enc) inspectTimeline(encounterFocus(enc, track), track === "red" ? enc.redEventTimeSec : enc.encounterTimeSec);
                }}
                onInspectFinish={(track) => {
                  const time = track === "red" ? route.timeline.withoutPierceSec : route.timeline.withPierceSec;
                  inspectTimeline({
                    key: "finish-" + track,
                    kind: "finish",
                    label: track === "blue" && fn === "pass" ? "Custody handoff" : track === "blue" ? route.targetLabel : "Secondary exit arrival",
                    track,
                    time,
                  }, time);
                }}
                extraEvents={extraEvents}
                onInspectExtra={(ev) => inspectTimeline(ev.focus, ev.timeSec)}
                encounterPins={resolvedEncounters.map((enc) => ({
                  id: enc.id,
                  timeSec: enc.encounterTimeSec,
                  redTimeSec: enc.redEventTimeSec,
                  label: enc.pinLabel,
                  redDelaySec: enc.redDelaySec,
                  alerted: encounterAlerts[enc.id]?.state === "sent",
                  acknowledged: encounterAlerts[enc.id]?.state === "acknowledged",
                }))}
              />
              <GroupTimeline
                suiteTitle={suite?.title}
                sim={groupSim}
                blue={groupBlue}
                red={groupRed}
                time={simTimeSec}
                onSeek={(time, track) => {
                  seekSim(time);
                  focusCamera({ key: "group-0", kind: "group", label: track === "blue" ? "Group rally point" : "You · without Pierce", memberIndex: 0, track });
                }}
              />
            </div>

            <div className="sim-devices" role="region" aria-label="Synchronized phone and responder device">
              <div className="sim-devices-head">
                <strong>What Each Device Sees at T+{formatMinSec(simTimeSec)}</strong>
                <span>{suite && suite.mode === "normal" ? "Synchronized with the simulation timeline" : "Synchronized with the evacuation timeline"} · Illustrative simulation</span>
              </div>
              <div className="sim-devices-grid">
                <StablePanel
                  deps={[route, env, suite, maxSimSec, emergencyType, activeHazard, encounterAlerts, suiteAlert, groupSim]}
                  snapshots={() => stableTimelineSamples().map((t) => (
                  <VirtualPhone
                    suiteDevice={suiteDevice ? { ...suiteDevice, time: t, playing: true } : undefined}
                    groupBlue={sampleGroup(groupSim, t, explodeUi, totalLevels, "blue")}
                    groupRed={sampleGroup(groupSim, t, explodeUi, totalLevels, "red")}
                    route={route}
                    activeStepIndex={deviceSnapshot(route, env, t).stepIndex}
                    onSelectStep={handleSelectStep}
                    emergencyType={emergencyType}
                    hazard={activeHazard}
                    walkProgress={walkProgress}
                    simTimeSec={t}
                    playing={true}
                    snapshot={deviceSnapshot(route, env, t)}
                    encounters={resolvedEncounters}
                    encounterAlerts={encounterAlerts}
                    onSendEncounterAlert={handleSendEncounterAlert}
                    onResetEncounterAlert={handleResetEncounterAlert}
                  />
                  ))}
                >
                <VirtualPhone
                  suiteDevice={suiteDevice}
                  groupBlue={groupBlue}
                  groupRed={groupRed}
                  route={route}
                  activeStepIndex={blueSnap.stepIndex}
                  onSelectStep={handleSelectStep}
                  emergencyType={emergencyType}
                  hazard={activeHazard}
                  walkProgress={walkProgress}
                  simTimeSec={simTimeSec}
                  playing={playing}
                  snapshot={blueSnap}
                  encounters={resolvedEncounters}
                  encounterAlerts={encounterAlerts}
                  onSendEncounterAlert={handleSendEncounterAlert}
                  onResetEncounterAlert={handleResetEncounterAlert}
                />
                </StablePanel>
                <StablePanel
                  deps={[route, env, suite, maxSimSec, emergencyType, activeHazard, encounterAlerts, suiteAlert, groupSim]}
                  snapshots={() => stableTimelineSamples().map((t) => (
                  <ResponderDevice
                    suiteDevice={suiteDevice ? { ...suiteDevice, time: t, playing: true } : undefined}
                    route={route}
                    env={env}
                    emergencyType={emergencyType}
                    hazard={activeHazard}
                    simTimeSec={t}
                    playing={true}
                    encounters={resolvedEncounters}
                    encounterAlerts={encounterAlerts}
                    onAcknowledgeEncounter={handleAcknowledgeEncounter}
                  />
                  ))}
                >
                <ResponderDevice
                  suiteDevice={suiteDevice}
                  route={route}
                  env={env}
                  emergencyType={emergencyType}
                  hazard={activeHazard}
                  simTimeSec={simTimeSec}
                  playing={playing}
                  encounters={resolvedEncounters}
                  encounterAlerts={encounterAlerts}
                  onAcknowledgeEncounter={handleAcknowledgeEncounter}
                />
                </StablePanel>
              </div>
            </div>

            <div className="alarm-feed" role="region" aria-label="Normal circumstances alarms vs Pierce guidance">
              <div className="alarm-col alarm-normal">
                <div className="alarm-kicker">Under Normal Circumstances (Baseline Alarms)</div>
                <div className="alarm-signal mono">{normalAlarm.signal}</div>
                <div className="alarm-quote">{normalAlarm.paQuote}</div>
                <div className="alarm-note"><strong>Blind spot:</strong> {normalAlarm.blindSpot}</div>
              </div>
              <div className="alarm-col alarm-pierce">
                <div className="alarm-kicker">With Pierce (Offline Hazard-Aware Phone Guidance)</div>
                <div className="alarm-signal mono">100% OFFLINE · LOCAL MESH · ZERO MICROPHONES</div>
                <div className="alarm-quote">{normalAlarm.pierceAdvantage}</div>
                <CompactDisclaimer className="compact-disclaimer-inline" summary="Pending final Apple approval" title="Critical Alerts notice" action="Full notice"><p>Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb. Never auto-dials 911.</p></CompactDisclaimer>
              </div>
            </div>

            {suite && suite.mode === "normal" ? (
              <div className="demo-impact-grid">
                <div className="impact-card impact-red">
                  <div className="impact-kicker">Without Pierce</div>
                  <div className="impact-main mono">{formatMinSec(route.timeline.withoutPierceSec)}</div>
                  <div className="impact-sub">Simulated time for the guided person</div>
                </div>
                <div className="impact-card impact-blue">
                  <div className="impact-kicker">With Pierce · {suite.title}</div>
                  <div className="impact-main mono">{formatMinSec(route.timeline.withPierceSec)}</div>
                  <div className="impact-sub">{suite.targetLabel}</div>
                </div>
                <div className="impact-card impact-green">
                  <div className="impact-kicker">Constellation</div>
                  <div className="impact-main mono">{suite.actors.length} / 10</div>
                  <div className="impact-sub">Connected over the local-first mesh</div>
                </div>
              </div>
            ) : <div className="demo-impact-grid">
              <div className="impact-card impact-red">
                <div className="impact-kicker">Without Pierce · Current Conditions</div>
                <div className="impact-main mono">{route.metrics.facilityWithoutMin} min</div>
                <div className="impact-sub">
                  Est. full-facility clearance · Individual route{" "}
                  <strong className="mono">{formatWalk(route.metrics.individualWithoutSec)}</strong>
                </div>
              </div>

              <div className="impact-card impact-blue">
                <div className="impact-kicker">With Pierce · Expedited Safe Route</div>
                <div className="impact-main mono">{route.metrics.facilityWithMin} min</div>
                <div className="impact-sub">
                  Est. full-facility clearance · Individual route{" "}
                  <strong className="mono">{formatWalk(route.metrics.individualWithSec)}</strong>
                </div>
              </div>

              <div className="impact-card impact-green">
                <div className="impact-kicker">Estimated Time Saved</div>
                <div className="impact-main mono">
                  −{route.metrics.facilitySavedMin} min (−{route.metrics.facilitySavedPct}%)
                </div>
                <div className="impact-sub">
                  Individual speedup{" "}
                  <strong className="mono">
                    −{formatWalk(route.metrics.individualSavedSec)} (−{route.metrics.individualSavedPct}%)
                  </strong>
                </div>
              </div>
            </div>}

            <div className="demo-impact-notes">
              <div>
                <strong>Scenario breakdown ({route.metrics.occupantLabel}):</strong> {route.metrics.impactNote}
              </div>
              <div className="muted" style={{ marginTop: 4 }}>
                <strong>Reference benchmark:</strong> {route.metrics.benchmarkRef} Per-scenario times above are an illustrative interactive model, not measured guarantees.
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
