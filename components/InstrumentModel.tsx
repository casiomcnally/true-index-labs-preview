"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type ModelMode = "venue" | "vessel";
type LayerId = "structure" | "routes" | "egress";

const LAYERS: { id: LayerId; label: string; venueCopy: string; vesselCopy: string }[] = [
  {
    id: "structure",
    label: "Floor & Deck Structure",
    venueCopy:
      "Multi-story architectural cutaway showing how Pierce maintains level-by-level accountability across large commercial venues without relying on external network connectivity.",
    vesselCopy:
      "Multi-deck vessel cutaway showing how Pierce tracks deck-level accountability across enclosed compartments and passenger decks in offline maritime environments.",
  },
  {
    id: "routes",
    label: "Guidance Corridors",
    venueCopy:
      "Cobalt routing corridors dynamically direct occupants around active hazards and blocked stairwells toward open vertical cores and clear exits.",
    vesselCopy:
      "Cobalt multi-deck guidance paths route passengers and crew around active compartment hazards toward open stairways and muster decks.",
  },
  {
    id: "egress",
    label: "Muster & Egress",
    venueCopy:
      "Emerald exit portals and live uncertainty rings give responders and venue operators a clear operational view of who is moving and where assistance is needed.",
    vesselCopy:
      "Emerald muster and embarkation stations help crew balance capacity and verify passenger accountability across every deck.",
  },
];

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

function addSlabEdges(mesh: THREE.Mesh, color = 0x475569, opacity = 0.55) {
  const edges = new THREE.EdgesGeometry(mesh.geometry);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
  mesh.add(line);
}

function makeRouteTube(points: [number, number, number][], mat: THREE.Material, radius = 0.032) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, 32, radius, 8, false);
  return new THREE.Mesh(geo, mat);
}

function makeActorMarker(
  x: number,
  y: number,
  z: number,
  dotMat: THREE.Material,
  ringMat: THREE.Material,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), dotMat);
  dot.position.y = 0.07;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.18, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.015;
  g.add(dot, ring);
  return g;
}

export function InstrumentModel() {
  const mount = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ModelMode>("venue");
  const [layer, setLayer] = useState<LayerId>("structure");
  const [explodeUi, setExplodeUi] = useState(0.28);

  const modeRef = useRef<ModelMode>("venue");
  const layerRef = useRef<LayerId>("structure");
  const explodeRef = useRef(0.28);

  modeRef.current = mode;
  layerRef.current = layer;
  explodeRef.current = explodeUi;

  const api = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f1f3);

    const width = el.clientWidth || 640;
    const height = 420;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.5, 3.1, 5.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8e0, 1.35);
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(5, 8, 4);
    const fill = new THREE.DirectionalLight(0xcbd5e1, 0.55);
    fill.position.set(-5, 3, -4);
    scene.add(hemi, key, fill);

    const grid = new THREE.GridHelper(10, 28, 0xc4c8d0, 0xdcdfe5);
    grid.position.y = 0;
    scene.add(grid);

    // Shared CAD materials
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xfafbf9, roughness: 0.55, metalness: 0.05 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.52, metalness: 0.08 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 });
    const columnMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const hullGlassMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.2,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const routeMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.15 });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const egressMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.1 });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.4,
      transparent: true,
      opacity: 0.32,
    });

    const root = new THREE.Group();
    scene.add(root);

    // =========================================================================
    // MODE 1: MULTI-STORY VENUE (4-floor architectural cutaway)
    // =========================================================================
    const venueGroup = new THREE.Group();
    root.add(venueGroup);

    const venueFloors: THREE.Group[] = [];
    const venueRouteMeshes: THREE.Object3D[] = [];
    const venueEgressMeshes: THREE.Object3D[] = [];

    for (let i = 0; i < 4; i++) {
      const floor = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 2.3), slabMat);
      addSlabEdges(slab, 0x475569, 0.55);
      floor.add(slab);

      // Subtle architectural glass cutaway walls along back and left
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.46, 0.03), glassMat);
      backWall.position.set(0, 0.27, -1.12);
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.46, 2.26), glassMat);
      leftWall.position.set(-1.68, 0.27, 0);
      floor.add(backWall, leftWall);

      // Structural columns on corners
      for (const cx of [-1.55, 0, 1.55]) {
        for (const cz of [-1.0, 1.0]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.07), columnMat);
          col.position.set(cx, 0.27, cz);
          floor.add(col);
        }
      }

      // Two vertical stair / egress cores
      const coreA = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.44), coreMat);
      coreA.position.set(-0.95, 0.28, -0.35);
      addSlabEdges(coreA, 0x0f172a, 0.4);
      const coreB = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.42), coreMat);
      coreB.position.set(1.05, 0.28, -0.35);
      addSlabEdges(coreB, 0x0f172a, 0.4);
      floor.add(coreA, coreB);

      // Floor-specific Pierce guidance corridors, hazards, actors & egress
      if (i === 0) {
        // Ground floor: emerald exit portals on east & south faces
        const exitEast = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.56), egressMat);
        exitEast.position.set(1.68, 0.21, 0.45);
        const exitSouth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.09), egressMat);
        exitSouth.position.set(-0.15, 0.21, 1.12);
        floor.add(exitEast, exitSouth);
        venueEgressMeshes.push(exitEast, exitSouth);

        const r0 = makeRouteTube(
          [
            [-0.95, 0.09, -0.1],
            [-0.95, 0.09, 0.55],
            [-0.15, 0.09, 0.55],
            [-0.15, 0.09, 1.08],
          ],
          routeMat,
        );
        const r1 = makeRouteTube(
          [
            [1.05, 0.09, -0.1],
            [1.05, 0.09, 0.45],
            [1.64, 0.09, 0.45],
          ],
          routeMat,
        );
        floor.add(r0, r1);
        venueRouteMeshes.push(r0, r1);
        floor.add(makeActorMarker(-0.45, 0.05, 0.55, routeMat, ringMat));
        floor.add(makeActorMarker(1.32, 0.05, 0.45, routeMat, ringMat));
      } else if (i === 1) {
        // Level 2: active hazard near left core -> reroute to east core
        const hazard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.72), hazardMat);
        hazard.position.set(-0.95, 0.16, 0.35);
        addSlabEdges(hazard, 0xdc2626, 0.85);
        floor.add(hazard);

        const r2 = makeRouteTube(
          [
            [-1.35, 0.09, 0.82],
            [0.15, 0.09, 0.78],
            [1.05, 0.09, 0.45],
            [1.05, 0.09, -0.12],
          ],
          routeMat,
        );
        floor.add(r2);
        venueRouteMeshes.push(r2);
        floor.add(makeActorMarker(0.25, 0.05, 0.76, routeMat, ringMat));
      } else if (i === 2) {
        const r3 = makeRouteTube(
          [
            [0.35, 0.09, 0.75],
            [-0.45, 0.09, 0.4],
            [-0.95, 0.09, -0.12],
          ],
          routeMat,
        );
        floor.add(r3);
        venueRouteMeshes.push(r3);
        floor.add(makeActorMarker(-0.1, 0.05, 0.55, routeMat, ringMat));
      } else {
        // Top level roof deck / atrium
        const r4 = makeRouteTube(
          [
            [0.9, 0.09, 0.65],
            [0.2, 0.09, 0.25],
            [1.05, 0.09, -0.12],
          ],
          routeMat,
        );
        floor.add(r4);
        venueRouteMeshes.push(r4);
        floor.add(makeActorMarker(0.5, 0.05, 0.38, routeMat, ringMat));
      }

      // Small emerald stair landing marker at east core on upper floors
      if (i > 0) {
        const landing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), egressMat);
        landing.position.set(1.05, 0.09, -0.05);
        floor.add(landing);
        venueEgressMeshes.push(landing);
      }

      venueFloors.push(floor);
      venueGroup.add(floor);
    }

    // =========================================================================
    // MODE 2: MULTI-DECK VESSEL (4-deck commercial ship hull cutaway)
    // =========================================================================
    const vesselGroup = new THREE.Group();
    vesselGroup.visible = false;
    root.add(vesselGroup);

    const vesselDecks: THREE.Group[] = [];
    const vesselRouteMeshes: THREE.Object3D[] = [];
    const vesselEgressMeshes: THREE.Object3D[] = [];

    const deckSpecs = [
      { length: 4.5, beam: 1.48, label: "Lower" },
      { length: 4.85, beam: 1.62, label: "Main" },
      { length: 4.75, beam: 1.66, label: "Promenade" },
      { length: 3.4, beam: 1.38, label: "Upper & Bridge" },
    ];

    deckSpecs.forEach((spec, i) => {
      const deck = new THREE.Group();
      const shape = makeHullShape(spec.length, spec.beam);
      const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
      extrude.rotateX(-Math.PI / 2);
      const slab = new THREE.Mesh(extrude, deckMat);
      addSlabEdges(slab, 0x334155, 0.65);
      deck.add(slab);

      // Port-side cutaway hull wall (translucent marine slate)
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(spec.length * 0.64, 0.34, 0.03),
        hullGlassMat,
      );
      sideWall.position.set(-0.25, 0.22, -spec.beam * 0.45);
      deck.add(sideWall);

      // Vertical stairwell / watertight bulkhead cores
      for (const bx of [-1.15, 0.25]) {
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.36), coreMat);
        core.position.set(bx, 0.22, 0);
        addSlabEdges(core, 0x0f172a, 0.4);
        deck.add(core);
      }

      if (i === 0) {
        // Lower deck: forward compartment hazard + aft reroute
        const hazard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.56), hazardMat);
        hazard.position.set(0.95, 0.16, 0.05);
        addSlabEdges(hazard, 0xdc2626, 0.85);
        deck.add(hazard);

        const r = makeRouteTube(
          [
            [0.2, 0.1, 0.32],
            [-0.5, 0.1, 0.36],
            [-1.15, 0.1, 0.22],
          ],
          routeMat,
        );
        deck.add(r);
        vesselRouteMeshes.push(r);
        deck.add(makeActorMarker(-0.4, 0.07, 0.35, routeMat, ringMat));
      } else if (i === 1) {
        const r = makeRouteTube(
          [
            [-1.15, 0.1, 0.22],
            [-0.4, 0.1, -0.32],
            [0.25, 0.1, -0.22],
            [1.1, 0.1, 0.2],
          ],
          routeMat,
        );
        deck.add(r);
        vesselRouteMeshes.push(r);
        deck.add(makeActorMarker(-0.3, 0.07, -0.3, routeMat, ringMat));
        deck.add(makeActorMarker(0.85, 0.07, 0.12, routeMat, ringMat));
      } else if (i === 2) {
        // Promenade deck: emerald muster & lifeboat embarkation stations along starboard
        for (const mx of [-1.25, -0.15, 0.95]) {
          const muster = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.18), egressMat);
          muster.position.set(mx, 0.15, spec.beam * 0.44);
          addSlabEdges(muster, 0x065f46, 0.55);
          deck.add(muster);
          vesselEgressMeshes.push(muster);
        }
        const r = makeRouteTube(
          [
            [-1.15, 0.1, 0.22],
            [-1.25, 0.1, 0.62],
            [-0.15, 0.1, 0.62],
            [0.95, 0.1, 0.62],
          ],
          routeMat,
        );
        deck.add(r);
        vesselRouteMeshes.push(r);
        deck.add(makeActorMarker(-0.7, 0.07, 0.62, routeMat, ringMat));
        deck.add(makeActorMarker(0.45, 0.07, 0.62, routeMat, ringMat));
      } else {
        // Upper / Bridge deck: forward navigation bridge block
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 1.15), slabMat);
        bridge.position.set(0.85, 0.24, 0);
        addSlabEdges(bridge, 0x334155, 0.6);
        const windows = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 1.04), coreMat);
        windows.position.set(1.22, 0.29, 0);
        deck.add(bridge, windows);
      }

      vesselDecks.push(deck);
      vesselGroup.add(deck);
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.58;
    let rotX = 0.16;
    let zoom = 1;

    api.current = {
      zoom: (d: number) => {
        zoom = Math.min(1.55, Math.max(0.68, zoom + d));
      },
      reset: () => {
        rotY = 0.58;
        rotX = 0.16;
        zoom = 1;
        setExplodeUi(0.28);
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
      rotX = Math.max(-0.32, Math.min(0.62, rotX + (e.clientY - lastY) * 0.006));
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
      const w = el.clientWidth || 640;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener("resize", resize);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      if (!dragging && !reduced) rotY += 0.0022;

      const isVenue = modeRef.current === "venue";
      venueGroup.visible = isVenue;
      vesselGroup.visible = !isVenue;

      const e = explodeRef.current;
      venueFloors.forEach((f, idx) => {
        f.position.y = 0.16 + idx * (0.56 + e * 0.52);
      });
      vesselDecks.forEach((d, idx) => {
        d.position.y = 0.16 + idx * (0.42 + e * 0.48);
      });

      // Subtle layer highlight emphasis
      const activeLayer = layerRef.current;
      routeMat.opacity = activeLayer === "egress" ? 0.55 : 1;
      routeMat.transparent = activeLayer === "egress";
      egressMat.opacity = activeLayer === "routes" ? 0.55 : 1;
      egressMat.transparent = activeLayer === "routes";
      slabMat.opacity = activeLayer === "structure" ? 1 : 0.88;
      slabMat.transparent = activeLayer !== "structure";
      deckMat.opacity = activeLayer === "structure" ? 1 : 0.88;
      deckMat.transparent = activeLayer !== "structure";

      // Keep route & egress refs alive
      void venueRouteMeshes.length;
      void venueEgressMeshes.length;
      void vesselRouteMeshes.length;
      void vesselEgressMeshes.length;

      root.rotation.y = rotY;
      root.rotation.x = rotX;
      const centerY = isVenue ? 1.15 + e * 0.72 : 0.92 + e * 0.65;
      const dist = isVenue ? 1 : 1.14;
      camera.position.set((4.6 * dist) / zoom, (3.0 * dist) / zoom, (5.0 * dist) / zoom);
      camera.lookAt(0, centerY, 0);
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

  const currentLayer = LAYERS.find((l) => l.id === layer) || LAYERS[0];

  return (
    <div className="panel">
      <div
        className="panel-pad"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}
      >
        <div>
          <span className="badge badge-cyan">Interactive 3D architectural model</span>
          <h3 style={{ marginTop: 10 }}>Multi-level Pierce environments</h3>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            Illustrative 3D cutaway. Drag to orbit, toggle between building and vessel, or separate levels to inspect routing and egress.
          </p>
        </div>
        <div className="tabs" role="tablist" aria-label="3D environment mode" style={{ paddingBottom: 0 }}>
          <button
            className="tab"
            type="button"
            role="tab"
            aria-selected={mode === "venue"}
            onClick={() => setMode("venue")}
          >
            Multi-Story Venue
          </button>
          <button
            className="tab"
            type="button"
            role="tab"
            aria-selected={mode === "vessel"}
            onClick={() => setMode("vessel")}
          >
            Multi-Deck Vessel
          </button>
        </div>
      </div>

      <div className="instrument-wrap" ref={mount} aria-label="Interactive 3D Pierce architectural model" />

      <div className="sim-hud">
        <button className="btn" type="button" onClick={() => api.current?.zoom(0.14)}>Zoom in</button>
        <button className="btn" type="button" onClick={() => api.current?.zoom(-0.14)}>Zoom out</button>
        <button className="btn" type="button" onClick={() => api.current?.reset()}>Reset</button>
        <label className="muted" style={{ flex: 1, minWidth: 180 }}>
          {mode === "venue" ? "Explode floors" : "Explode decks"}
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
      </div>

      <div className="sim-hud">
        {LAYERS.map((item) => (
          <button
            key={item.id}
            className="tab"
            type="button"
            aria-selected={layer === item.id}
            onClick={() => setLayer(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="panel-pad">
        <strong>{currentLayer.label}</strong>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {mode === "venue" ? currentLayer.venueCopy : currentLayer.vesselCopy}
        </p>
      </div>
    </div>
  );
}
