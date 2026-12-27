"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const PARTS = [
  { id: "barrel", label: "Machined barrel", copy: "Rigid anodized housing designed to maintain alignment across temperature shifts." },
  { id: "optics", label: "Optical stack", copy: "Three-element lens group spaced along the central axis." },
  { id: "dial", label: "Vernier dial", copy: "Fine mechanical index ring with tactile zero reference." },
];

export function InstrumentModel() {
  const mount = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(PARTS[0]);
  const [explodeUi, setExplodeUi] = useState(0);
  const explodeRef = useRef(0);
  explodeRef.current = explodeUi;
  const api = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f1f3);
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / 420, 0.1, 100);
    camera.position.set(3.4, 2.1, 4.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1.5 : 2));
    renderer.setSize(el.clientWidth, 420);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd4d8e0, 1.3);
    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(4, 6, 3);
    const fill = new THREE.DirectionalLight(0xcbd5e1, 0.55);
    fill.position.set(-4, 2, -3);
    scene.add(hemi, key, fill);

    const metal = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.78, roughness: 0.28 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.58, roughness: 0.4 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x93c5fd, metalness: 0.1, roughness: 0.14, transparent: true, opacity: 0.62 });
    const cobalt = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.25, roughness: 0.3 });

    const root = new THREE.Group();
    scene.add(root);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.22, 48), dark);
    base.position.y = 0.11;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.35, 24), metal);
    column.position.y = 0.9;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.7, 36), metal);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.15, 1.55, 0);
    const lensA = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 12, 36), glass);
    lensA.rotation.y = Math.PI / 2;
    lensA.position.set(0.95, 1.55, 0);
    const lensB = lensA.clone();
    lensB.position.set(0.55, 1.55, 0);
    const lensC = lensA.clone();
    lensC.position.set(0.15, 1.55, 0);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 48), dark);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(-0.85, 1.55, 0);
    const index = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), cobalt);
    index.position.set(-0.85, 1.78, 0);
    root.add(base, column, barrel, lensA, lensB, lensC, dial, index);

    const grid = new THREE.GridHelper(8, 24, 0xc4c8d0, 0xdcdfe5);
    grid.position.y = 0;
    scene.add(grid);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.45;
    let rotX = 0.12;
    let zoom = 1;

    api.current = {
      zoom: (d: number) => {
        zoom = Math.min(1.5, Math.max(0.7, zoom + d));
      },
      reset: () => {
        rotY = 0.45;
        rotX = 0.12;
        zoom = 1;
        setExplodeUi(0);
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
      rotX = Math.max(-0.4, Math.min(0.6, rotX + (e.clientY - lastY) * 0.006));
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
      camera.aspect = el.clientWidth / 420;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, 420);
    };
    window.addEventListener("resize", resize);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      if (!dragging && !reduced) rotY += 0.0025;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
      const e = explodeRef.current;
      lensA.position.x = 0.95 + e * 0.8;
      lensB.position.x = 0.55 + e * 0.45;
      dial.position.x = -0.85 - e * 0.5;
      index.position.x = -0.85 - e * 0.5;
      camera.position.set(3.4 / zoom, 2.1 / zoom, 4.2 / zoom);
      camera.lookAt(0, 1.1, 0);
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
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="panel">
      <div className="panel-pad">
        <span className="badge badge-cyan">Interactive CAD model</span>
        <h3 style={{ marginTop: 10 }}>Precision optical instrument</h3>
        <p className="muted">Original studio model. Drag to orbit. This is not a physical product for sale.</p>
      </div>
      <div className="instrument-wrap" ref={mount} />
      <div className="sim-hud">
        <button className="btn" type="button" onClick={() => api.current?.zoom(0.12)}>Zoom in</button>
        <button className="btn" type="button" onClick={() => api.current?.zoom(-0.12)}>Zoom out</button>
        <button className="btn" type="button" onClick={() => api.current?.reset()}>Reset</button>
        <label className="muted" style={{ flex: 1 }}>
          Exploded view
          <input className="range" type="range" min={0} max={1} step={0.01} value={explodeUi} onChange={(e) => setExplodeUi(Number(e.target.value))} />
        </label>
      </div>
      <div className="sim-hud">
        {PARTS.map((p) => (
          <button key={p.id} className="btn" type="button" onClick={() => setPart(p)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="panel-pad">
        <strong>{part.label}</strong>
        <p className="muted">{part.copy}</p>
      </div>
    </div>
  );
}
