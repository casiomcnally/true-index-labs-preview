"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const PARTS = [
  { id: "base", label: "Machined base", copy: "A weighted optical base that keeps the instrument still while the visitor inspects the assembly." },
  { id: "column", label: "Support column", copy: "A vertical column that carries the barrel and keeps the optical axis aligned." },
  { id: "barrel", label: "Optical barrel", copy: "The main tube that holds the lens stack. This is an interactive model, not a product for sale." },
  { id: "lens", label: "Lens elements", copy: "Layered glass elements shown as separate rings so the internal assembly can be read at a glance." },
  { id: "dial", label: "Index dial", copy: "A fine measurement dial with engraved ticks. The cyan index mark is the True Index Labs alignment cue." },
];

export function InstrumentModel() {
  const mount = useRef<HTMLDivElement>(null);
  const explode = useRef(0);
  const [explodeUi, setExplodeUi] = useState(0);
  const [part, setPart] = useState(PARTS[2]);
  const api = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null);

  useEffect(() => {
    explode.current = explodeUi;
  }, [explodeUi]);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070b14");
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(3.4, 2.1, 4.2);
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 800 ? 1 : 1.5));
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xb9e9ff, 0x0b1220, 1.1);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 6, 3);
    const rim = new THREE.DirectionalLight(0x22d3ee, 0.55);
    rim.position.set(-4, 2, -3);
    scene.add(hemi, key, rim);

    const metal = new THREE.MeshStandardMaterial({ color: 0x9aa6b8, metalness: 0.86, roughness: 0.28 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b2436, metalness: 0.7, roughness: 0.35 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9be7f5, metalness: 0.15, roughness: 0.12, transparent: true, opacity: 0.72 });
    const cyan = new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 0.3, roughness: 0.25, emissive: 0x083844 });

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
    const index = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), cyan);
    index.position.set(-0.85, 1.78, 0);
    root.add(base, column, barrel, lensA, lensB, lensC, dial, index);

    const grid = new THREE.GridHelper(8, 24, 0x1e2a40, 0x121a2b);
    grid.position.y = 0;
    scene.add(grid);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotY = 0.6;
    let rotX = 0.18;
    let zoom = 1;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.008;
      rotX = Math.max(-0.6, Math.min(0.8, rotX + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = () => {
      const w = el.clientWidth || 640;
      const h = window.innerWidth < 800 ? 320 : 420;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    api.current = {
      zoom: (d) => {
        zoom = Math.max(0.7, Math.min(1.6, zoom + d));
      },
      reset: () => {
        rotY = 0.6;
        rotX = 0.18;
        zoom = 1;
      },
    };

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const e = explode.current;
      column.position.y = 0.9 + e * 0.15;
      barrel.position.x = 0.15 + e * 0.2;
      lensA.position.x = 0.95 + e * 0.7;
      lensB.position.x = 0.55 + e * 0.35;
      lensC.position.x = 0.15;
      dial.position.x = -0.85 - e * 0.45;
      index.position.x = dial.position.x;
      root.rotation.y = rotY;
      root.rotation.x = rotX;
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
        <span className="badge badge-cyan">Interactive model</span>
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
