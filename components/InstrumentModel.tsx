"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { VirtualPhone } from "@/components/VirtualPhone";
import {
  buildCustomHazard,
  buildEnvironmentConfig,
  DEFAULT_FACILITY_CONFIG,
  EMERGENCY_TYPES,
  ENVIRONMENTS,
  formatDuration,
  formatMinSec,
  getGarageAnchor,
  getLevelY,
  getNormalAlarms,
  getShipScale,
  solveScenario,
  type ArenaScale,
  type CustomHazardPoint,
  type DaycareScale,
  type EmergencyType,
  type EnvironmentId,
  type FacilityConfig,
  type GarageDockSide,
  type PierceFunction,
  type TimelineEventKind,
} from "@/lib/buildingGraph";

type CanvasTool = "orbit" | "inject" | "drag-garage";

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
  return g;
}

function formatWalk(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  }
}

function segmentColor(track: "red" | "blue", kind: TimelineEventKind): string {
  if (track === "blue") {
    if (kind === "muster") return "#059669";
    if (kind === "alert") return "#3b82f6";
    return "#1d4ed8";
  }
  if (kind === "blockage" || kind === "bottleneck") return "#dc2626";
  if (kind === "wander") return "#d97706";
  if (kind === "muster") return "#475569";
  return "#64748b";
}

export type InstrumentModelProps = {
  lockedEnvId?: EnvironmentId;
  venueNumber?: string;
  venueTitle?: string;
  venueSubtitle?: string;
};

export function InstrumentModel({
  lockedEnvId,
  venueNumber,
  venueTitle,
  venueSubtitle,
}: InstrumentModelProps = {}) {
  const mount = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(!lockedEnvId);

  const [envId, setEnvId] = useState<EnvironmentId>(lockedEnvId ?? "building");
  const [fn, setFn] = useState<PierceFunction>("guidance");
  const [facilityConfig, setFacilityConfig] = useState<FacilityConfig>(DEFAULT_FACILITY_CONFIG);
  const [canvasTool, setCanvasTool] = useState<CanvasTool>("orbit");
  const [customHazard, setCustomHazard] = useState<CustomHazardPoint | null>(null);

  const env = useMemo(() => buildEnvironmentConfig(envId, facilityConfig), [envId, facilityConfig]);

  const [startId, setStartId] = useState<string>(env.defaultStart);
  const [destId, setDestId] = useState<string>(env.defaultGuidanceDest);
  const [emergencyType, setEmergencyType] = useState<EmergencyType>("fire");
  const [hazardId, setHazardId] = useState<string>(env.defaultHazard);

  const [explodeUi, setExplodeUi] = useState(0.2);
  const [playing, setPlaying] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [walkProgress, setWalkProgress] = useState(0);

  const fnDestinations = useMemo(
    () => env.destinations.filter((d) => d.mode === fn),
    [env, fn],
  );

  // Sync valid IDs whenever facility config changes
  useEffect(() => {
    if (!env.starts.some((s) => s.id === startId)) setStartId(env.defaultStart);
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
    if (envId !== "building" && canvasTool === "drag-garage") {
      setCanvasTool("orbit");
    }
  }, [env, fn, startId, destId, hazardId, envId, canvasTool]);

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
    setWalkProgress(0);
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
    setWalkProgress(0);
  };

  const handleRunScenario = () => {
    setActiveStep(0);
    setWalkProgress(0);
    setPlaying(true);
  };

  const route = useMemo(
    () => solveScenario(env, fn, startId, destId, emergencyType, hazardId, customHazard),
    [env, fn, startId, destId, emergencyType, hazardId, customHazard],
  );

  const activeHazard = useMemo(() => {
    if (hazardId === "__custom__" && customHazard) {
      return buildCustomHazard(env, customHazard);
    }
    return env.hazards.find((h) => h.id === hazardId) || env.hazards[0];
  }, [env, hazardId, customHazard]);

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

  useEffect(() => {
    setActiveStep(0);
    setWalkProgress(0);
  }, [envId, fn, startId, destId, emergencyType, hazardId, customHazard, facilityConfig]);

  useEffect(() => {
    const el = mount.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsNearViewport(entry.isIntersecting);
      },
      { rootMargin: "250px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !isNearViewport || route.steps.length === 0) return;
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setInterval(() => {
      setWalkProgress((prev) => (prev + 0.014 >= 1 ? 0 : prev + 0.014));
    }, 90);
    return () => window.clearInterval(timer);
  }, [playing, isNearViewport, route.steps.length]);

  useEffect(() => {
    if (route.steps.length === 0) return;
    setActiveStep(Math.min(route.steps.length - 1, Math.floor(walkProgress * route.steps.length)));
  }, [walkProgress, route.steps.length]);

  const stateRef = useRef({
    envId,
    env,
    facilityConfig,
    canvasTool,
    route,
    emergencyType,
    activeHazard,
    explode: explodeUi,
    walkProgress,
    totalLevels,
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
    walkProgress,
    totalLevels,
  };

  const callbacksRef = useRef({
    onInjectHazard: (pt: CustomHazardPoint) => {
      setCustomHazard(pt);
      setHazardId("__custom__");
      setEmergencyType((prev) => (prev === "none" ? "fire" : prev));
      setActiveStep(0);
      setWalkProgress(0);
      setPlaying(true);
    },
    onDockGarage: (side: GarageDockSide) => {
      setFacilityConfig((prev) => (prev.garageSide === side ? prev : { ...prev, garageSide: side }));
    },
  });

  const api = useRef<{ zoom: (d: number) => void; reset: () => void; renderNow?: () => void } | null>(null);

  useEffect(() => {
    if (!isNearViewport) return;
    const el = mount.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f1f3);

    const width = el.clientWidth || 680;
    const height = 470;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 220);
    camera.position.set(6.5, 4.8, 7.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2));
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

    const dummy = new THREE.Object3D();

    const rebuildFacility = () => {
      const { envId: curEnvId, facilityConfig: cfg, env: curEnv, explode, totalLevels: totL } = stateRef.current;
      const sig = `${curEnvId}|${cfg.buildingFloors}|${cfg.garageEnabled}|${cfg.garageDecks}|${cfg.garageSide}|${cfg.shipDecks}|${cfg.shipDocked}|${cfg.hospitalFloors}|${cfg.arenaScale}|${cfg.museumFloors}|${cfg.daycareScale}|${explode.toFixed(2)}`;
      if (sig === lastFacilitySig) return;
      lastFacilitySig = sig;

      disposeGroup(facilityGroup);
      clickableMeshes = [];
      garageRootGroup = null;

      // =======================================================================
      // 1. HIGH-RISE & VEGAS RESORT-CASINO (2 TO 100 FLOORS, INSTANCEDMESH)
      // =======================================================================
      if (curEnvId === "building") {
        const floors = Math.max(2, Math.min(100, cfg.buildingFloors));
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
          const tag = `L${i + 1}`;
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

        // HIGH-RISE TOWER (L4..L100) using Three.js InstancedMesh for silky-smooth 60 FPS!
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
            if (gDecks >= 2) {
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
            if (gDecks >= 2) {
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
    };

    let lastOverlaySig = "";
    let bluePts: THREE.Vector3[] = [];
    let hazardBoxMesh: THREE.Mesh | null = null;
    let smokePuffs: { mesh: THREE.Mesh; baseY: number; phase: number; ox: number; oz: number }[] = [];
    let flameCore: THREE.Mesh | null = null;
    let strobeMesh: THREE.Mesh | null = null;
    let pulseRings: THREE.Mesh[] = [];
    let crowdRing: THREE.Mesh | null = null;
    let crowdQueueDots: THREE.InstancedMesh | null = null;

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
      const sig = `${curEnvId}|${curRoute.baselineNodeIds.join(",")}| ${curRoute.safeNodeIds.join(",")}| ${curEm}|${curHz.id}|${curHz.x.toFixed(2)}|${curHz.z.toFixed(2)}|${curHz.level}|${explode.toFixed(2)}|${totL}`;
      if (sig === lastOverlaySig) return;
      lastOverlaySig = sig;

      disposeGroup(overlayGroup);
      hazardBoxMesh = null;
      smokePuffs = [];
      flameCore = null;
      strobeMesh = null;
      pulseRings = [];
      crowdRing = null;
      crowdQueueDots = null;

      const nMap = Object.fromEntries(curEnv.nodes.map((n) => [n.id, n]));
      const toVec = (id: string, yOffset: number) => {
        const n = nMap[id];
        if (!n) return new THREE.Vector3(0, 0.2, 0);
        return new THREE.Vector3(n.x, getLevelY(curEnvId, n.level, explode, totL) + yOffset, n.z);
      };

      if (curRoute.baselineNodeIds.length >= 2) {
        const redPts = curRoute.baselineNodeIds.map((id) => toVec(id, 0.2));
        const offsetRed = redPts.map((p) => new THREE.Vector3(p.x + 0.06, p.y, p.z + 0.06));
        const redCurve = new THREE.CatmullRomCurve3(offsetRed, false, "catmullrom", 0.08);
        const redTube = new THREE.Mesh(
          new THREE.TubeGeometry(redCurve, Math.max(24, offsetRed.length * 10), 0.032, 8, false),
          redRouteMat,
        );
        overlayGroup.add(redTube);

        // 3D Crowd-Flood Bottleneck Cluster along the Red Line right before the blockage
        if (curEm !== "none" && offsetRed.length >= 2) {
          const hzVec = new THREE.Vector3(
            curHz.x,
            getLevelY(curEnvId, curHz.level, explode, totL) + 0.14,
            curHz.z,
          );
          let nearestIdx = 0;
          let nearestDist = Infinity;
          offsetRed.forEach((pt, i) => {
            const d = pt.distanceTo(hzVec);
            if (d < nearestDist) {
              nearestDist = d;
              nearestIdx = i;
            }
          });
          const anchorPt = offsetRed[nearestIdx];
          const prevPt = offsetRed[Math.max(0, nearestIdx - 1)];
          const dirBack = new THREE.Vector3().subVectors(prevPt, anchorPt);
          if (dirBack.lengthSq() < 0.001) dirBack.set(0.35, 0, 0.35);
          dirBack.normalize();

          const queueOrigin = anchorPt.clone().addScaledVector(dirBack, 0.28);
          const ringGeo = new THREE.RingGeometry(0.18, 0.34, 24);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xd97706,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
          });
          crowdRing = new THREE.Mesh(ringGeo, ringMat);
          crowdRing.rotation.x = -Math.PI / 2;
          crowdRing.position.set(queueOrigin.x, queueOrigin.y + 0.02, queueOrigin.z);
          overlayGroup.add(crowdRing);

          const dotCount = 16;
          const dotGeo = new THREE.SphereGeometry(0.044, 8, 8);
          const dotMat = new THREE.MeshStandardMaterial({
            color: 0xd97706,
            roughness: 0.45,
          });
          const dots = new THREE.InstancedMesh(dotGeo, dotMat, dotCount);
          const dMat = new THREE.Matrix4();
          const sideVec = new THREE.Vector3(-dirBack.z, 0, dirBack.x).normalize();
          for (let i = 0; i < dotCount; i++) {
            const row = Math.floor(i / 4);
            const col = (i % 4) - 1.5;
            const px = queueOrigin.x + dirBack.x * (row * 0.13) + sideVec.x * (col * 0.095);
            const py = queueOrigin.y + 0.06 + (row * 0.015);
            const pz = queueOrigin.z + dirBack.z * (row * 0.13) + sideVec.z * (col * 0.095);
            dMat.makeTranslation(px, py, pz);
            dots.setMatrixAt(i, dMat);
          }
          dots.instanceMatrix.needsUpdate = true;
          overlayGroup.add(dots);
          crowdQueueDots = dots;
        }
      }

      if (curRoute.safeNodeIds.length >= 2) {
        bluePts = curRoute.safeNodeIds.map((id) => toVec(id, 0.14));
        const blueCurve = new THREE.CatmullRomCurve3(bluePts, false, "catmullrom", 0.08);
        const blueTube = new THREE.Mesh(
          new THREE.TubeGeometry(blueCurve, Math.max(28, bluePts.length * 12), 0.048, 10, false),
          blueRouteMat,
        );
        overlayGroup.add(blueTube);
      } else {
        bluePts = [toVec(curRoute.targetNodeId, 0.14)];
      }

      if (curEm !== "none") {
        const [sx, sy, sz] = curHz.size;
        const hzY = getLevelY(curEnvId, curHz.level, explode, totL) + 0.06;
        const hzMesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), hazardMat);
        hzMesh.position.set(curHz.x, hzY + sy / 2, curHz.z);
        addEdges(hzMesh, curEm === "structural" ? 0xd97706 : curEm === "medical" ? 0x1d4ed8 : 0xdc2626, 0.9);
        overlayGroup.add(hzMesh);
        hazardBoxMesh = hzMesh;

        if (curEm === "fire") {
          const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
          flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 7), flameMat);
          flameCore.position.set(curHz.x, hzY + 0.31, curHz.z);
          overlayGroup.add(flameCore);

          const smokeMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95, transparent: true, opacity: 0.44, depthWrite: false });
          for (let i = 0; i < 5; i++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.035, 10, 10), smokeMat);
            const ox = Math.cos(i * 1.4) * 0.14;
            const oz = Math.sin(i * 1.4) * 0.14;
            puff.position.set(curHz.x + ox, hzY + 0.38 + i * 0.24, curHz.z + oz);
            overlayGroup.add(puff);
            smokePuffs.push({ mesh: puff, baseY: hzY + 0.3, phase: i * 0.2, ox, oz });
          }

          strobeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          strobeMesh.position.set(curHz.x, hzY + sy + 0.26, curHz.z);
          overlayGroup.add(strobeMesh);
        } else if (curEm === "threat") {
          for (let r = 0; r < 2; r++) {
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(0.32, 0.44, 32),
              new THREE.MeshBasicMaterial({ color: r === 0 ? 0xdc2626 : 0xf59e0b, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(curHz.x, hzY + 0.08 + r * 0.03, curHz.z);
            overlayGroup.add(ring);
            pulseRings.push(ring);
          }
          strobeMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
          strobeMesh.position.set(curHz.x, hzY + sy + 0.24, curHz.z);
          overlayGroup.add(strobeMesh);
        } else if (curEm === "structural") {
          const debrisMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
          const barrierMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
          for (const [dx, dz, rot] of [[-0.18, -0.1, 0.4], [0.16, 0.12, -0.5], [0, 0.04, 0.9]]) {
            const blk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.2), debrisMat);
            blk.position.set(curHz.x + dx, hzY + 0.1, curHz.z + dz);
            blk.rotation.set(rot * 0.4, rot, rot * 0.3);
            overlayGroup.add(blk);
          }
          const bar = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.95, 0.14, 0.08), barrierMat);
          bar.position.set(curHz.x, hzY + 0.26, curHz.z);
          overlayGroup.add(bar);
        } else if (curEm === "medical") {
          const crossMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
          const cH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.12), crossMat);
          cH.position.set(curHz.x, hzY + 0.32, curHz.z);
          const cV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), crossMat);
          cV.position.set(curHz.x, hzY + 0.32, curHz.z);
          overlayGroup.add(cH, cV);
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.36, 0.46, 32),
            new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(curHz.x, hzY + 0.08, curHz.z);
          overlayGroup.add(ring);
          pulseRings.push(ring);
        }
      }

      if (curRoute.partnerNodeId && nMap[curRoute.partnerNodeId]) {
        partnerGroup.position.copy(toVec(curRoute.partnerNodeId, 0.16));
        partnerGroup.visible = true;
      } else {
        partnerGroup.visible = false;
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    let draggingOrbit = false;
    let draggingGarage = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.42;
    let rotX = 0.24;
    let zoom = 1;

    const renderFrame = (now: number, allowSpin: boolean) => {
      if (renderer.getContext().isContextLost()) return;
      const { envId: curEnvId, explode, walkProgress: wp, totalLevels: totL, canvasTool: tool } = stateRef.current;

      if (allowSpin && !draggingOrbit && !draggingGarage && tool === "orbit" && !reduced) {
        rotY += 0.0012;
      }

      rebuildFacility();
      rebuildOverlays();

      if (hazardBoxMesh && !reduced) {
        hazardMat.opacity = 0.22 + 0.1 * Math.sin(now * 0.005);
        if (flameCore) flameCore.scale.set(1, 0.85 + 0.28 * Math.sin(now * 0.016), 1);
        for (const p of smokePuffs) {
          const cyc = (now * 0.00055 + p.phase) % 1;
          p.mesh.position.y = p.baseY + cyc * 1.15;
          p.mesh.scale.setScalar(0.75 + cyc * 0.7);
        }
        if (strobeMesh) strobeMesh.visible = Math.floor(now / 260) % 2 === 0;
        pulseRings.forEach((ring, idx) => {
          const cyc = (now * 0.0008 + idx * 0.5) % 1;
          ring.scale.setScalar(0.75 + cyc * 1.45);
        });
        if (crowdRing) {
          const pulse = 0.92 + 0.18 * Math.sin(now * 0.0045);
          crowdRing.scale.setScalar(pulse);
        }
        if (crowdQueueDots) {
          crowdQueueDots.position.y = Math.sin(now * 0.006) * 0.018;
        }
      }

      if (bluePts.length >= 2) {
        const totalSegs = bluePts.length - 1;
        const scaled = Math.min(totalSegs - 0.0001, Math.max(0, wp * totalSegs));
        const segIdx = Math.floor(scaled);
        const t = scaled - segIdx;
        userGroup.position.lerpVectors(bluePts[segIdx], bluePts[segIdx + 1], t);
        userGroup.position.y += 0.06;
      } else if (bluePts.length === 1) {
        userGroup.position.copy(bluePts[0]);
        userGroup.position.y += 0.06;
      }

      root.rotation.y = rotY;
      root.rotation.x = rotX;

      // Auto-fit camera distance smoothly for 2F..100F supertalls and 3D..20D mega-vessels!
      const topHeight = getLevelY(curEnvId, Math.max(0, totL - 1), explode, totL);
      const targetY = curEnvId === "daycare" ? 0.35 : Math.max(0.7, topHeight * 0.48);
      const baseDist =
        curEnvId === "building"
          ? Math.max(1.38, 1.1 + topHeight * 0.16)
          : curEnvId === "ship"
            ? Math.max(1.35, 1.05 + totL * 0.045)
            : curEnvId === "hospital"
              ? Math.max(1.22, 1.0 + topHeight * 0.12)
              : curEnvId === "arena"
                ? 1.25
                : 1.1;

      camera.position.set(
        (6.0 * baseDist) / zoom,
        (4.1 * baseDist) / zoom,
        (6.4 * baseDist) / zoom,
      );
      camera.lookAt(0, targetY, 0);
      renderer.render(scene, camera);
    };

    api.current = {
      zoom: (d: number) => {
        zoom = Math.min(2.2, Math.max(0.5, zoom + d));
        renderFrame(performance.now(), false);
      },
      reset: () => {
        rotY = 0.42;
        rotX = 0.24;
        zoom = 1;
        setExplodeUi(0.2);
      },
      renderNow: () => renderFrame(performance.now(), false),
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
              ? `Deck ${level + 1}`
              : ud.isInstancedGarage
                ? `P${level + 1}`
                : `L${level + 1}`;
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

      draggingOrbit = true;
      lastX = e.clientX;
      lastY = e.clientY;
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
      if (!draggingOrbit) return;
      rotY += (e.clientX - lastX) * 0.008;
      rotX = Math.max(-0.22, Math.min(0.8, rotX + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
      renderFrame(performance.now(), false);
    };

    const onUp = () => {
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
      draggingOrbit = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);

    const resize = () => {
      const w = el.clientWidth || 680;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
      renderFrame(performance.now(), false);
    };
    window.addEventListener("resize", resize);

    renderFrame(performance.now(), false);

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      renderFrame(now, true);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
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
  }, [envId, facilityConfig, route, emergencyType, activeHazard, explodeUi, walkProgress]);

  const normalAlarm = useMemo(
    () => getNormalAlarms(envId, emergencyType, activeHazard.label),
    [envId, emergencyType, activeHazard.label],
  );

  const handleSelectStep = (idx: number) => {
    setPlaying(false);
    setActiveStep(idx);
    if (route.steps.length > 0) setWalkProgress(idx / route.steps.length);
  };

  const handleNextStep = () => {
    if (route.steps.length === 0) return;
    handleSelectStep((activeStep + 1) % route.steps.length);
  };

  return (
    <div className="panel">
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
              "Configure any facility up to 100 floors or 20 ship decks, inject an emergency anywhere, and run it"}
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
        </div>
      </div>

      {/* Dynamic Parametric Facility Configurator Bar */}
      <div className="cfg-bar" aria-label="Parametric Facility Configurator">
        {envId === "building" && (
          <>
            <div className="cfg-group">
              <span className="cfg-label">Tower Scale</span>
              <div className="cfg-dock-row">
                {[
                  { label: "Office · 6F", f: 6 },
                  { label: "Hotel · 25F", f: 25 },
                  { label: "Vegas Resort · 60F", f: 60 },
                  { label: "Supertall · 100F", f: 100 },
                ].map((p) => (
                  <button
                    key={p.f}
                    type="button"
                    className={"cfg-pill" + (facilityConfig.buildingFloors === p.f ? " active" : "")}
                    onClick={() => setFacilityConfig((c) => ({ ...c, buildingFloors: p.f }))}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="cfg-group">
              <span className="cfg-label">Floors (2–100)</span>
              <div className="cfg-stepper">
                <button
                  type="button"
                  className="cfg-btn"
                  aria-label="Remove building floor"
                  disabled={facilityConfig.buildingFloors <= 2}
                  onClick={() => setFacilityConfig((c) => ({ ...c, buildingFloors: Math.max(2, c.buildingFloors - 1) }))}
                >
                  −
                </button>
                <span className="cfg-val mono">{facilityConfig.buildingFloors}</span>
                <button
                  type="button"
                  className="cfg-btn"
                  aria-label="Add building floor"
                  disabled={facilityConfig.buildingFloors >= 100}
                  onClick={() => setFacilityConfig((c) => ({ ...c, buildingFloors: Math.min(100, c.buildingFloors + 1) }))}
                >
                  +
                </button>
              </div>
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

      {/* 4-Column Selectable Control Menu */}
      <div className="demo-controls">
        <label className="demo-field">
          <span>1. Where You Are</span>
          <select value={startId} onChange={(e) => setStartId(e.target.value)}>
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
              Blue Line: With Pierce (Expedited Safe Route)
            </span>
            <span className="legend-item">
              <i className="legend-swatch swatch-green" />
              Muster / Rendezvous / Pass Gate
            </span>
          </div>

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
                  onClick={() => setIsNearViewport(true)}
                >
                  Activate 3D Build
                </button>
              </div>
            ) : null}
          </div>

          <div className="sim-hud">
            <button className="btn btn-primary" type="button" onClick={() => setPlaying((p) => !p)}>
              {playing ? "Pause Walk" : "Play Walk"}
            </button>
            <button className="btn" type="button" onClick={handleNextStep}>
              Next Step
            </button>
            <button className="btn" type="button" onClick={() => api.current?.zoom(0.16)}>
              Zoom +
            </button>
            <button className="btn" type="button" onClick={() => api.current?.zoom(-0.16)}>
              Zoom −
            </button>
            <button className="btn" type="button" onClick={() => api.current?.reset()}>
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

              <div className="evac-gantt">
                <div className="evac-gantt-row">
                  <div className="evac-gantt-label">
                    <span className="gantt-dot gantt-dot-red" />
                    <strong>Without Pierce</strong>
                    <span className="mono">{formatDuration(route.timeline.withoutPierceSec)}</span>
                  </div>
                  <div className="evac-gantt-track" aria-label="Without Pierce proportional timeline">
                    {route.timeline.redEvents.map((ev) => {
                      const pct = (ev.durationSec / Math.max(1, route.timeline.withoutPierceSec)) * 100;
                      return (
                        <div
                          key={ev.id}
                          className={"gantt-seg gantt-seg-" + ev.kind}
                          style={{
                            width: `${Math.max(3, pct)}%`,
                            background: segmentColor("red", ev.kind),
                          }}
                          title={`${formatMinSec(ev.startSec)}–${formatMinSec(ev.endSec)} · ${ev.title} (${formatDuration(ev.durationSec)})`}
                        >
                          {pct >= 11 ? <span className="mono">{formatDuration(ev.durationSec)}</span> : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="evac-gantt-row">
                  <div className="evac-gantt-label">
                    <span className="gantt-dot gantt-dot-blue" />
                    <strong>With Pierce</strong>
                    <span className="mono">{formatDuration(route.timeline.withPierceSec)}</span>
                  </div>
                  <div className="evac-gantt-track" aria-label="With Pierce proportional timeline">
                    {route.timeline.blueEvents.map((ev) => {
                      const pct = (ev.durationSec / Math.max(1, route.timeline.withoutPierceSec)) * 100;
                      return (
                        <div
                          key={ev.id}
                          className={"gantt-seg gantt-seg-" + ev.kind}
                          style={{
                            width: `${Math.max(3, pct)}%`,
                            background: segmentColor("blue", ev.kind),
                          }}
                          title={`${formatMinSec(ev.startSec)}–${formatMinSec(ev.endSec)} · ${ev.title} (${formatDuration(ev.durationSec)})`}
                        >
                          {pct >= 11 ? <span className="mono">{formatDuration(ev.durationSec)}</span> : null}
                        </div>
                      );
                    })}
                    {route.timeline.savedSec > 0 ? (
                      <div
                        className="gantt-seg gantt-seg-saved"
                        style={{
                          width: `${Math.max(6, (route.timeline.savedSec / Math.max(1, route.timeline.withoutPierceSec)) * 100)}%`,
                        }}
                        title={`Early arrival — ${formatDuration(route.timeline.savedSec)} saved`}
                      >
                        <span className="mono">−{formatDuration(route.timeline.savedSec)} saved</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="evac-gantt-legend">
                  <span><i style={{ background: "#64748b" }} />Move / Stairs</span>
                  <span><i style={{ background: "#dc2626" }} />Blockage &amp; Crowd-Flood Bottleneck</span>
                  <span><i style={{ background: "#d97706" }} />Backtrack &amp; Wander</span>
                  <span><i style={{ background: "#1d4ed8" }} />Pierce Clear Route</span>
                  <span><i style={{ background: "#059669" }} />Early Arrival / Time Saved</span>
                </div>
              </div>

              <div className="evac-tracks-grid">
                <div className="evac-track-col evac-track-red">
                  <div className="evac-track-title">
                    <span>Red Track · Without Pierce (Normal Circumstances)</span>
                    <strong className="mono">{formatDuration(route.timeline.withoutPierceSec)}</strong>
                  </div>
                  <ol className="evac-event-list">
                    {route.timeline.redEvents.map((ev) => (
                      <li key={ev.id} className={"evac-event-item evac-kind-" + ev.kind}>
                        <div className="evac-event-top">
                          <span className="evac-time mono">
                            {formatMinSec(ev.startSec)} → {formatMinSec(ev.endSec)}
                          </span>
                          <span className={"evac-dur mono evac-dur-" + ev.kind}>
                            +{formatDuration(ev.durationSec)}
                          </span>
                        </div>
                        <div className="evac-event-name">{ev.title}</div>
                        <div className="evac-event-detail">{ev.detail}</div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="evac-track-col evac-track-blue">
                  <div className="evac-track-title">
                    <span>Blue Track · With Pierce (Expedited Safe Route)</span>
                    <strong className="mono">{formatDuration(route.timeline.withPierceSec)}</strong>
                  </div>
                  <ol className="evac-event-list">
                    {route.timeline.blueEvents.map((ev) => (
                      <li key={ev.id} className={"evac-event-item evac-blue-item evac-kind-" + ev.kind}>
                        <div className="evac-event-top">
                          <span className="evac-time mono">
                            {formatMinSec(ev.startSec)} → {formatMinSec(ev.endSec)}
                          </span>
                          <span className="evac-dur mono evac-dur-blue">
                            +{formatDuration(ev.durationSec)}
                          </span>
                        </div>
                        <div className="evac-event-name">{ev.title}</div>
                        <div className="evac-event-detail">{ev.detail}</div>
                      </li>
                    ))}
                  </ol>
                </div>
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
                <div className="alarm-note">Pending final Apple approval, the app will… deliver authorized critical alerts through Silent Mode and Do Not Disturb. Never auto-dials 911.</div>
              </div>
            </div>

            <div className="demo-impact-grid">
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
            </div>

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

        <div className="demo-phone-col">
          <VirtualPhone
            route={route}
            activeStepIndex={activeStep}
            onSelectStep={handleSelectStep}
            emergencyType={emergencyType}
            hazard={activeHazard}
            walkProgress={walkProgress}
          />
        </div>
      </div>
    </div>
  );
}
