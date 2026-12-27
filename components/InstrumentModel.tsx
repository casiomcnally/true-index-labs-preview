"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { VirtualPhone } from "@/components/VirtualPhone";
import {
  EMERGENCY_TYPES,
  ENVIRONMENTS,
  getLevelY,
  solveScenario,
  type EmergencyType,
  type EnvironmentId,
  type PierceFunction,
} from "@/lib/buildingGraph";

function addEdges(mesh: THREE.Mesh, color = 0x475569, opacity = 0.52) {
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
    new THREE.CylinderGeometry(0.32, 0.32, 0.04, 28),
    new THREE.MeshStandardMaterial({ color: labelColor, roughness: 0.4, metalness: 0.1 }),
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.45, 32),
    new THREE.MeshBasicMaterial({ color: labelColor, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  g.add(disk, ring);
  return g;
}

function formatWalk(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function InstrumentModel() {
  const mount = useRef<HTMLDivElement>(null);

  const [envId, setEnvId] = useState<EnvironmentId>("building");
  const [fn, setFn] = useState<PierceFunction>("guidance");
  const [startId, setStartId] = useState<string>(ENVIRONMENTS.building.defaultStart);
  const [destId, setDestId] = useState<string>(ENVIRONMENTS.building.defaultGuidanceDest);
  const [emergencyType, setEmergencyType] = useState<EmergencyType>("fire");
  const [hazardId, setHazardId] = useState<string>(ENVIRONMENTS.building.defaultHazard);

  const [explodeUi, setExplodeUi] = useState(0.24);
  const [playing, setPlaying] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [walkProgress, setWalkProgress] = useState(0);

  const env = ENVIRONMENTS[envId];
  const fnDestinations = useMemo(
    () => env.destinations.filter((d) => d.mode === fn),
    [env, fn],
  );

  const handleEnvChange = (nextEnv: EnvironmentId) => {
    const cfg = ENVIRONMENTS[nextEnv];
    setEnvId(nextEnv);
    setStartId(cfg.defaultStart);
    setHazardId(cfg.defaultHazard);
    setDestId(
      fn === "guidance"
        ? cfg.defaultGuidanceDest
        : fn === "meetup"
          ? cfg.defaultMeetupDest
          : cfg.defaultPassDest,
    );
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

  const route = useMemo(
    () => solveScenario(envId, fn, startId, destId, emergencyType, hazardId),
    [envId, fn, startId, destId, emergencyType, hazardId],
  );

  const activeHazard = useMemo(
    () => env.hazards.find((h) => h.id === hazardId) || env.hazards[0],
    [env, hazardId],
  );

  // Reset walk when route changes
  useEffect(() => {
    setActiveStep(0);
    setWalkProgress(0);
  }, [envId, fn, startId, destId, emergencyType, hazardId]);

  // Smooth step-by-step walk timer
  useEffect(() => {
    if (!playing || route.steps.length === 0) return;
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setWalkProgress((prev) => {
        const next = prev + 0.014;
        if (next >= 1) return 0;
        return next;
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [playing, route.steps.length]);

  useEffect(() => {
    if (route.steps.length === 0) return;
    const idx = Math.min(route.steps.length - 1, Math.floor(walkProgress * route.steps.length));
    setActiveStep(idx);
  }, [walkProgress, route.steps.length]);

  const stateRef = useRef({
    envId,
    route,
    emergencyType,
    activeHazard,
    explode: explodeUi,
    walkProgress,
  });
  stateRef.current = {
    envId,
    route,
    emergencyType,
    activeHazard,
    explode: explodeUi,
    walkProgress,
  };

  const api = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f1f3);

    const width = el.clientWidth || 680;
    const height = 470;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(5.8, 4.2, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8e0, 1.35);
    const key = new THREE.DirectionalLight(0xffffff, 1.28);
    key.position.set(6, 9, 5);
    const fill = new THREE.DirectionalLight(0xcbd5e1, 0.52);
    fill.position.set(-6, 4, -5);
    scene.add(hemi, key, fill);

    const grid = new THREE.GridHelper(13, 32, 0xc4c8d0, 0xdcdfe5);
    grid.position.y = 0;
    scene.add(grid);

    // Materials
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xfafbf9, roughness: 0.58, metalness: 0.04 });
    const garageMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.65, metalness: 0.06 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 });
    const elevMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.25 });
    const colMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const courtyardMat = new THREE.MeshStandardMaterial({ color: 0xdcfce7, roughness: 0.8 });
    const blueRouteMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.28, metalness: 0.15 });
    const redRouteMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      transparent: true,
      opacity: 0.78,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      transparent: true,
      opacity: 0.3,
    });
    const userMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25, metalness: 0.15 });
    const partnerMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.25, metalness: 0.15 });

    const root = new THREE.Group();
    scene.add(root);

    // =========================================================================
    // 1. BUILDING + ATTACHED PARKING GARAGE GROUP
    // =========================================================================
    const buildingGroup = new THREE.Group();
    root.add(buildingGroup);

    const bldgFloors: THREE.Group[] = [];
    const garageDecks: THREE.Group[] = [];
    let skybridgeGroup: THREE.Group | null = null;

    // 4-floor main building (x: -3.05..0.35, z: -1.2..1.2)
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.4), slabMat);
      slab.position.set(-1.35, 0, 0);
      addEdges(slab, 0x475569, 0.55);
      f.add(slab);

      // Cutaway architectural glass walls (back + west)
      const backW = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.52, 0.03), glassMat);
      backW.position.set(-1.35, 0.3, -1.18);
      const westW = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 2.36), glassMat);
      westW.position.set(-3.03, 0.3, 0);
      f.add(backW, westW);

      // Columns
      for (const cx of [-2.92, -1.35, 0.22]) {
        for (const cz of [-1.06, 1.06]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.07), colMat);
          col.position.set(cx, 0.3, cz);
          f.add(col);
        }
      }

      // West & East Stairwells + Central Elevator Bank
      const wStair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.42), coreMat);
      wStair.position.set(-2.45, 0.31, -0.35);
      addEdges(wStair, 0x0f172a, 0.4);
      const eStair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.42), coreMat);
      eStair.position.set(-0.25, 0.31, -0.35);
      addEdges(eStair, 0x0f172a, 0.4);
      const elev = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.34), elevMat);
      elev.position.set(-1.35, 0.31, -0.55);
      addEdges(elev, 0x1e293b, 0.4);
      f.add(wStair, eStair, elev);

      // Ground breezeway connector on L1 (level 0)
      if (i === 0) {
        const bw = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.54), garageMat);
        bw.position.set(0.68, 0, 0.35);
        addEdges(bw, 0x475569, 0.5);
        f.add(bw);
      }

      // Level 2 Skybridge connector (level 1)
      if (i === 1) {
        skybridgeGroup = new THREE.Group();
        const sbFloor = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.48), slabMat);
        sbFloor.position.set(0.68, 0, 0);
        addEdges(sbFloor, 0x1d4ed8, 0.65);
        const sbGlassN = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.025), glassMat);
        sbGlassN.position.set(0.68, 0.21, -0.23);
        const sbGlassS = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.025), glassMat);
        sbGlassS.position.set(0.68, 0.21, 0.23);
        skybridgeGroup.add(sbFloor, sbGlassN, sbGlassS);
        f.add(skybridgeGroup);
      }

      bldgFloors.push(f);
      buildingGroup.add(f);
    }

    // 3-deck Attached Parking Garage (x: 1.0..3.1, z: -0.9..1.2)
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 2.1), garageMat);
      slab.position.set(2.05, 0, 0.15);
      addEdges(slab, 0x475569, 0.55);
      d.add(slab);

      // Garage columns & low parapet
      for (const cx of [1.12, 2.05, 2.98]) {
        for (const cz of [-0.78, 1.08]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), colMat);
          col.position.set(cx, 0.3, cz);
          d.add(col);
        }
      }
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 0.04), garageMat);
      parapet.position.set(2.05, 0.12, 1.18);
      addEdges(parapet, 0x64748b, 0.45);
      d.add(parapet);

      // Garage Stair Tower
      const gStair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.38), coreMat);
      gStair.position.set(1.35, 0.31, -0.55);
      addEdges(gStair, 0x0f172a, 0.4);
      d.add(gStair);

      // Sloped vehicle ramp between P1->P2 and P2->P3 on east side
      if (i < 2) {
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 1.15), garageMat);
        ramp.position.set(2.75, 0.36, 0.15);
        ramp.rotation.x = -0.48;
        addEdges(ramp, 0x475569, 0.5);
        d.add(ramp);
      }

      garageDecks.push(d);
      buildingGroup.add(d);
    }

    // Exterior Muster Pads for Building + Garage
    buildingGroup.add(makePad(-1.35, 0.04, -2.05, 0x059669)); // North Plaza Muster
    buildingGroup.add(makePad(2.05, 0.04, 2.02, 0x059669));   // South Garage Apron Muster

    // =========================================================================
    // 2. COMMERCIAL SHIP GROUP (4-deck maritime cutaway)
    // =========================================================================
    const shipGroup = new THREE.Group();
    shipGroup.visible = false;
    root.add(shipGroup);

    const shipDecks: THREE.Group[] = [];
    const shipSpecs = [
      { length: 4.5, beam: 1.5 },
      { length: 4.85, beam: 1.65 },
      { length: 4.75, beam: 1.68 },
      { length: 3.35, beam: 1.38 },
    ];
    shipSpecs.forEach((spec, i) => {
      const deck = new THREE.Group();
      const shape = makeHullShape(spec.length, spec.beam);
      const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
      extrude.rotateX(-Math.PI / 2);
      const slab = new THREE.Mesh(extrude, slabMat);
      addEdges(slab, 0x334155, 0.65);
      deck.add(slab);

      const portWall = new THREE.Mesh(new THREE.BoxGeometry(spec.length * 0.62, 0.34, 0.03), glassMat);
      portWall.position.set(-0.2, 0.21, -spec.beam * 0.45);
      deck.add(portWall);

      for (const sx of [-1.35, 0.95]) {
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.36), coreMat);
        core.position.set(sx, 0.22, 0);
        addEdges(core, 0x0f172a, 0.4);
        deck.add(core);
      }

      if (i === 2) {
        for (const mx of [-1.35, 0.35]) {
          const muster = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.18, 0.18),
            new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35 }),
          );
          muster.position.set(mx, 0.15, 0.73);
          addEdges(muster, 0x065f46, 0.55);
          deck.add(muster);
        }
      }
      if (i === 3) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.12), slabMat);
        bridge.position.set(0.85, 0.22, 0);
        addEdges(bridge, 0x334155, 0.6);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 1.02), coreMat);
        win.position.set(1.22, 0.27, 0);
        deck.add(bridge, win);
      }

      shipDecks.push(deck);
      shipGroup.add(deck);
    });

    // =========================================================================
    // 3. DAYCARE / YOUTH CENTER GROUP (Multi-wing architectural campus)
    // =========================================================================
    const daycareGroup = new THREE.Group();
    daycareGroup.visible = false;
    root.add(daycareGroup);

    const dcBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 3.0), slabMat);
    dcBase.position.set(-0.15, 0.12, 0.0);
    addEdges(dcBase, 0x475569, 0.55);
    daycareGroup.add(dcBase);

    // Courtyard green pad
    const cyPad = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 1.25), courtyardMat);
    cyPad.position.set(1.55, 0.125, 0.85);
    addEdges(cyPad, 0x059669, 0.45);
    daycareGroup.add(cyPad);

    // Classroom & hall architectural partition walls (low cutaway height 0.55)
    const wallSpecs: [number, number, number, number][] = [
      // [x, z, w, d]
      [-2.15, 0.0, 1.4, 0.05],   // Divider between Lobby & Infant room
      [-1.35, -0.75, 0.05, 1.3], // Infant / Toddler divider
      [0.85, -0.75, 0.05, 1.3],  // Toddler / Pre-K divider
      [-0.25, 0.85, 2.2, 0.05],  // South Hall wall
      [-2.88, 0.0, 0.05, 2.95],  // West perimeter
      [2.58, 0.0, 0.05, 2.95],   // East perimeter
      [-0.15, -1.48, 5.45, 0.05], // North perimeter
    ];
    for (const [wx, wz, ww, wd] of wallSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.5, wd), glassMat);
      wall.position.set(wx, 0.41, wz);
      addEdges(wall, 0x475569, 0.5);
      daycareGroup.add(wall);
    }

    // North & South Safe Pickup Gates
    daycareGroup.add(makePad(0.0, 0.06, -1.95, 0x059669));
    daycareGroup.add(makePad(1.55, 0.06, 1.95, 0x059669));

    // =========================================================================
    // DYNAMIC OVERLAYS (Red Baseline Line, Blue Pierce Line, Hazard, Avatars)
    // =========================================================================
    const overlayGroup = new THREE.Group();
    root.add(overlayGroup);

    const userGroup = new THREE.Group();
    const userDot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), userMat);
    const userRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 32),
      new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    userRing.rotation.x = -Math.PI / 2;
    userRing.position.y = -0.05;
    userGroup.add(userDot, userRing);
    root.add(userGroup);

    const partnerGroup = new THREE.Group();
    const partnerDot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), partnerMat);
    const partnerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 32),
      new THREE.MeshBasicMaterial({ color: 0x059669, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    partnerRing.rotation.x = -Math.PI / 2;
    partnerRing.position.y = -0.05;
    partnerGroup.add(partnerDot, partnerRing);
    root.add(partnerGroup);

    let lastSig = "";
    let bluePts: THREE.Vector3[] = [];
    let hazardBoxMesh: THREE.Mesh | null = null;

    const rebuildOverlays = () => {
      const { envId: curEnvId, route: curRoute, emergencyType: curEm, activeHazard: curHz, explode } = stateRef.current;
      const sig = `${curEnvId}|${curRoute.baselineNodeIds.join(",")}| ${curRoute.safeNodeIds.join(",")}| ${curEm}|${curHz.id}|${explode.toFixed(2)}`;
      if (sig === lastSig) return;
      lastSig = sig;

      // Clear previous overlay meshes
      while (overlayGroup.children.length > 0) {
        const child = overlayGroup.children[0];
        overlayGroup.remove(child);
        child.traverse((o) => {
          if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        });
      }
      hazardBoxMesh = null;

      const cfg = ENVIRONMENTS[curEnvId];
      const nMap = Object.fromEntries(cfg.nodes.map((n) => [n.id, n]));

      const toVec = (id: string, yOffset: number) => {
        const n = nMap[id];
        if (!n) return new THREE.Vector3(0, 0.2, 0);
        return new THREE.Vector3(n.x, getLevelY(curEnvId, n.level, explode) + yOffset, n.z);
      };

      // RED LINE: Without Pierce (Current Conditions / Baseline Path)
      if (curRoute.baselineNodeIds.length >= 2) {
        const redPts = curRoute.baselineNodeIds.map((id) => toVec(id, 0.19));
        // Slight x/z offset so red and blue are both clearly visible even where paths share a corridor
        const offsetRed = redPts.map((p) => new THREE.Vector3(p.x + 0.05, p.y, p.z + 0.05));
        const redCurve = new THREE.CatmullRomCurve3(offsetRed, false, "catmullrom", 0.08);
        const redTube = new THREE.Mesh(
          new THREE.TubeGeometry(redCurve, Math.max(24, offsetRed.length * 10), 0.028, 8, false),
          redRouteMat,
        );
        overlayGroup.add(redTube);
      }

      // BLUE LINE: With Pierce (Expedited Safe Reroute)
      if (curRoute.safeNodeIds.length >= 2) {
        bluePts = curRoute.safeNodeIds.map((id) => toVec(id, 0.13));
        const blueCurve = new THREE.CatmullRomCurve3(bluePts, false, "catmullrom", 0.08);
        const blueTube = new THREE.Mesh(
          new THREE.TubeGeometry(blueCurve, Math.max(28, bluePts.length * 12), 0.044, 10, false),
          blueRouteMat,
        );
        overlayGroup.add(blueTube);
      } else {
        bluePts = [toVec(curRoute.targetNodeId, 0.13)];
      }

      // VERMILION 3D HAZARD VOLUME
      if (curEm !== "none") {
        const [sx, sy, sz] = curHz.size;
        const hzGeo = new THREE.BoxGeometry(sx, sy, sz);
        const hzMesh = new THREE.Mesh(hzGeo, hazardMat);
        hzMesh.position.set(curHz.x, getLevelY(curEnvId, curHz.level, explode) + sy / 2 + 0.04, curHz.z);
        addEdges(hzMesh, 0xdc2626, 0.92);
        overlayGroup.add(hzMesh);
        hazardBoxMesh = hzMesh;
      }

      // Partner marker position
      if (curRoute.partnerNodeId && nMap[curRoute.partnerNodeId]) {
        const pv = toVec(curRoute.partnerNodeId, 0.16);
        partnerGroup.position.copy(pv);
        partnerGroup.visible = true;
      } else {
        partnerGroup.visible = false;
      }
    };

    // Orbit state
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.42;
    let rotX = 0.22;
    let zoom = 1;

    api.current = {
      zoom: (d: number) => {
        zoom = Math.min(1.6, Math.max(0.65, zoom + d));
      },
      reset: () => {
        rotY = 0.42;
        rotX = 0.22;
        zoom = 1;
        setExplodeUi(0.24);
      },
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.008;
      rotX = Math.max(-0.22, Math.min(0.75, rotX + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);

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
    };
    window.addEventListener("resize", resize);

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      if (!dragging && !reduced) rotY += 0.0014;

      const { envId: curEnvId, explode, walkProgress: wp } = stateRef.current;

      buildingGroup.visible = curEnvId === "building";
      shipGroup.visible = curEnvId === "ship";
      daycareGroup.visible = curEnvId === "daycare";

      // Update level heights
      bldgFloors.forEach((f, i) => {
        f.position.y = getLevelY("building", i, explode);
      });
      garageDecks.forEach((d, i) => {
        d.position.y = getLevelY("building", i, explode);
      });
      shipDecks.forEach((d, i) => {
        d.position.y = getLevelY("ship", i, explode);
      });

      rebuildOverlays();

      // Subtle pulse on active hazard volume
      if (hazardBoxMesh && !reduced) {
        const pulse = 0.24 + 0.1 * Math.sin(now * 0.005);
        hazardMat.opacity = pulse;
      }

      // Position user avatar along blue safe route
      if (bluePts.length >= 2) {
        const totalSegs = bluePts.length - 1;
        const scaled = Math.min(totalSegs - 0.0001, Math.max(0, wp * totalSegs));
        const segIdx = Math.floor(scaled);
        const t = scaled - segIdx;
        userGroup.position.lerpVectors(bluePts[segIdx], bluePts[segIdx + 1], t);
        userGroup.position.y += 0.05;
      } else if (bluePts.length === 1) {
        userGroup.position.copy(bluePts[0]);
        userGroup.position.y += 0.05;
      }

      root.rotation.y = rotY;
      root.rotation.x = rotX;

      const targetY = curEnvId === "daycare" ? 0.35 : 1.05 + explode * 0.65;
      const baseDist = curEnvId === "building" ? 1.18 : curEnvId === "daycare" ? 0.98 : 1.02;
      camera.position.set((5.6 * baseDist) / zoom, (3.9 * baseDist) / zoom, (6.0 * baseDist) / zoom);
      camera.lookAt(0, targetY, 0);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  const handleSelectStep = (idx: number) => {
    setPlaying(false);
    setActiveStep(idx);
    if (route.steps.length > 0) {
      setWalkProgress(idx / route.steps.length);
    }
  };

  const handleNextStep = () => {
    if (route.steps.length === 0) return;
    const next = (activeStep + 1) % route.steps.length;
    handleSelectStep(next);
  };

  return (
    <div className="panel">
      {/* Top Header: Environment Tabs + Pierce Function Switcher */}
      <div className="panel-pad demo-top">
        <div>
          <span className="badge badge-cyan">Interactive 3D + Virtual Phone Demo</span>
          <h3 style={{ marginTop: 10 }}>Test Pierce across Land, Sea, and Daycare</h3>
          <p className="muted" style={{ margin: "6px 0 0", maxWidth: "46rem" }}>
            {env.subtitle} Pick your location, destination, and emergency below to compare Current Conditions (Red) against Pierce&apos;s offline reroute (Blue) and live phone guidance.
          </p>
        </div>

        <div className="demo-switchers">
          <div className="tabs" role="tablist" aria-label="3D Environment">
            {(["building", "ship", "daycare"] as EnvironmentId[]).map((id) => (
              <button
                key={id}
                className="tab"
                type="button"
                role="tab"
                aria-selected={envId === id}
                onClick={() => handleEnvChange(id)}
              >
                {ENVIRONMENTS[id].label}
              </button>
            ))}
          </div>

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
          <select
            value={emergencyType}
            onChange={(e) => setEmergencyType(e.target.value as EmergencyType)}
          >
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
            onChange={(e) => setHazardId(e.target.value)}
          >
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
            className="instrument-wrap demo-canvas-wrap"
            ref={mount}
            aria-label="Interactive 3D Building, Ship, and Daycare emergency routing canvas"
          />

          <div className="sim-hud">
            <button className="btn btn-primary" type="button" onClick={() => setPlaying((p) => !p)}>
              {playing ? "Pause Walk" : "Play Walk"}
            </button>
            <button className="btn" type="button" onClick={handleNextStep}>
              Next Step
            </button>
            <button className="btn" type="button" onClick={() => api.current?.zoom(0.14)}>
              Zoom +
            </button>
            <button className="btn" type="button" onClick={() => api.current?.zoom(-0.14)}>
              Zoom −
            </button>
            <button className="btn" type="button" onClick={() => api.current?.reset()}>
              Reset
            </button>
            {envId !== "daycare" ? (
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

          {/* Scenario-Specific Emergency Data Comparison: Without Pierce vs With Pierce */}
          <div className="demo-impact">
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
