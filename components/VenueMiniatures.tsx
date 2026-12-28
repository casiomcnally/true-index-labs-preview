"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createArchitecturalVenues, type ArchitecturalVenues } from "@/components/ArchitecturalVenues";
import {
  buildEnvironmentConfig, DEFAULT_FACILITY_CONFIG, EMERGENCY_TYPES, getGarageAnchor, getLevelY,
  type EnvironmentId,
} from "@/lib/buildingGraph";
import { sharedVenueAngle, type VenuePreview, type VenueStore } from "@/lib/venueStage";
import { getCommandState } from "@/lib/commandUi";
import { isMobileViewport, isPageScrolling } from "@/lib/scrollActivity";

export type MiniatureVenue = { id: EnvironmentId; label: string };

export function venueLevels(id: EnvironmentId, cfg = DEFAULT_FACILITY_CONFIG) {
  switch (id) {
    case "building": return cfg.buildingFloors;
    case "ship": return cfg.shipDecks;
    case "hospital": return cfg.hospitalFloors;
    case "museum": return cfg.museumFloors;
    case "arena": return 3;
    default: return cfg.daycareScale === "multiwing" ? 2 : 1;
  }
}

type Mini = {
  scene: THREE.Scene;
  root: THREE.Group;
  facility: THREE.Group;
  garage: THREE.Group;
  arch: ArchitecturalVenues;
  camera: THREE.PerspectiveCamera;
  preview: VenuePreview;
  signature: string;
  center: THREE.Vector3;
  radius: number;
  marker: THREE.Group;
  flames: THREE.Mesh[];
  smoke: THREE.Sprite[];
  beacon: THREE.Mesh;
};

function defaultPreview(id: EnvironmentId): VenuePreview {
  const env = buildEnvironmentConfig(id, DEFAULT_FACILITY_CONFIG);
  return {
    env: id, cfg: DEFAULT_FACILITY_CONFIG, total: venueLevels(id), explode: 0.2,
    emergency: "none", hazard: env.hazards.find((h) => h.id === env.defaultHazard) ?? env.hazards[0],
    time: 0, duration: 60, fnLabel: "Scheduled Meet-Up",
  };
}

function softTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.45, "rgba(255,255,255,0.65)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function VenueMiniatures({ active, title, venues, store, onSelect }: {
  active: EnvironmentId;
  title: string;
  venues: MiniatureVenue[];
  store: VenueStore;
  onSelect: (id: EnvironmentId) => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const inactive = venues.filter((v) => v.id !== active);
  const inactiveRef = useRef(inactive);
  inactiveRef.current = inactive;

  useEffect(() => {
    const el = bar.current;
    const mount = host.current;
    if (!el || !mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.dataset.testid = "venue-miniatures-canvas";
    mount.appendChild(renderer.domElement);

    const texture = softTexture();
    const cone = new THREE.ConeGeometry(0.5, 1, 10);
    cone.translate(0, 0.5, 0);
    const sphere = new THREE.SphereGeometry(0.5, 12, 10);
    const models = new Map<EnvironmentId, Mini>();
    let width = 1, height = 1;
    let raf = 0, last = 0, visible = true;

    const resize = () => {
      width = Math.max(1, el.clientWidth);
      height = Math.max(1, el.clientHeight);
      renderer.setSize(width, height, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const create = (preview: VenuePreview): Mini => {
      const scene = new THREE.Scene();
      const hemi = new THREE.HemisphereLight(0xffffff, 0xc8ccd4, 1.5);
      const key = new THREE.DirectionalLight(0xffffff, 1.65);
      key.position.set(8, 14, 7);
      const fill = new THREE.DirectionalLight(0xdbeafe, 0.65);
      fill.position.set(-7, 6, -6);
      scene.add(hemi, key, fill);
      const root = new THREE.Group();
      const facility = new THREE.Group();
      const garage = new THREE.Group();
      root.add(facility);
      facility.add(garage);
      scene.add(root);
      const arch = createArchitecturalVenues(scene, renderer, reduced);
      const marker = new THREE.Group();
      root.add(marker);
      const flames: THREE.Mesh[] = [];
      [0xf97316, 0xef4444, 0xfbbf24].forEach((color, i) => {
        const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false }));
        m.renderOrder = 50;
        m.position.set(i === 0 ? 0 : i === 1 ? -0.28 : 0.25, 0, i === 2 ? 0.12 : 0);
        marker.add(m);
        flames.push(m);
      });
      const smoke: THREE.Sprite[] = [];
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: 0x374151, transparent: true, depthWrite: false, depthTest: false }));
        s.renderOrder = 49;
        marker.add(s);
        smoke.push(s);
      }
      const beacon = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.9, toneMapped: false }));
      marker.add(beacon);
      return {
        scene, root, facility, garage, arch, preview, signature: "",
        camera: new THREE.PerspectiveCamera(30, 1, 0.1, 200),
        center: new THREE.Vector3(), radius: 4, marker, flames, smoke, beacon,
      };
    };

    const rebuild = (m: Mini, p: VenuePreview) => {
      const g = getGarageAnchor(p.cfg.garageSide);
      m.garage.position.set(g.gx, 0, g.gz);
      m.arch.rebuild({ env: p.env, cfg: p.cfg, explode: p.explode, total: p.total, facility: m.facility, garage: m.garage });
      m.root.rotation.set(0, 0, 0);
      m.root.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const local = new THREE.Box3();
      const matrix = new THREE.Matrix4();
      const instance = new THREE.Matrix4();
      const fx = m.arch.group.getObjectByName("architectural-emergency");
      m.arch.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry) return;
        let parent: THREE.Object3D | null = o;
        while (parent && parent !== m.root) {
          if (parent === fx) return;
          parent = parent.parent;
        }
        const mat = mesh.material as THREE.Material;
        if (mat?.userData?.category === "int" || mat?.userData?.category === "sub") return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        if (!mesh.geometry.boundingBox) return;
        const inst = mesh as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, instance);
            matrix.multiplyMatrices(mesh.matrixWorld, instance);
            local.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
            if (local.max.y >= -0.2) box.union(local);
          }
        } else {
          local.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
          if (local.max.y >= -0.2) box.union(local);
        }
      });
      if (box.isEmpty()) box.set(new THREE.Vector3(-3, 0, -3), new THREE.Vector3(3, 3, 3));
      box.min.y = Math.max(box.min.y, -0.45);
      box.getCenter(m.center);
      const size = box.getSize(new THREE.Vector3());
      // Keep the whole venue inside the icon throughout a full rotation.
      const horizontal = Math.hypot(size.x, size.z);
      m.radius = Math.max(1.5, Math.hypot(horizontal * 0.86, size.y * 0.95) * 0.5);
    };

    const render = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(render);
      const interval = isPageScrolling() ? 1000 / 15 : 1000 / 30;
      if (now - last < interval) return;
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      const angle = sharedVenueAngle();
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      renderer.clear();
      renderer.setScissorTest(true);
      const base = el.getBoundingClientRect();
      const night = getCommandState().theme === "night";

      for (const v of inactiveRef.current) {
        const button = el.querySelector<HTMLButtonElement>('[data-mini-venue="' + v.id + '"]');
        const slot = button?.querySelector<HTMLElement>(".venue-mini-visual");
        if (!button || !slot) continue;
        let preview = store.record(v.id).preview;
        let m = models.get(v.id);
        if (!preview) preview = m?.preview ?? defaultPreview(v.id);
        if (!m) {
          m = create(preview);
          models.set(v.id, m);
        }
        const signature = JSON.stringify([preview.cfg, preview.explode, preview.total]);
        if (signature !== m.signature) {
          rebuild(m, preview);
          m.signature = signature;
        }
        m.preview = preview;
        const rect = slot.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        const x = Math.round(rect.left - base.left);
        const y = Math.round(base.bottom - rect.bottom);
        m.root.rotation.y = angle + (v.id === "ship" ? 1.36 : 0);
        m.camera.aspect = w / h;
        const emergency = preview.emergency !== "none";
        const radius = m.radius * (emergency ? 0.83 : 0.73);
        const fov = THREE.MathUtils.degToRad(m.camera.fov);
        const limiting = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * m.camera.aspect));
        const distance = radius / Math.sin(limiting / 2);
        const target = m.center.clone();
        if (emergency) target.y += m.radius * 0.1;
        m.camera.position.copy(target).add(new THREE.Vector3(0, 0.48, 0.877).normalize().multiplyScalar(distance));
        m.camera.near = Math.max(0.1, distance / 50);
        m.camera.far = distance * 4 + 50;
        m.camera.lookAt(target);
        m.camera.updateProjectionMatrix();
        m.camera.updateMatrixWorld(true);

        const basement = preview.env === "building" && emergency && preview.hazard.level < 0;
        m.arch.update({
          zoom: basement ? 2.5 : 1,
          mode: basement ? "cutaway" : "exterior",
          focus: null,
          focusLevel: basement ? preview.hazard.level : undefined,
          time: emergency ? Math.max(preview.time, preview.duration * 0.35) : preview.time,
          now, dt: 1000, night,
          emergency: preview.emergency,
          suiteFunction: preview.suiteFunction,
          hazard: preview.hazard,
          fn: "guidance",
          duration: preview.duration,
          camera: m.camera, root: m.root, width: w, height: h,
        });

        m.marker.visible = emergency;
        if (emergency) {
          const fire = preview.emergency === "fire";
          const scale = Math.max(0.8, m.radius * 0.34);
          const lv = preview.hazard.level;
          m.marker.position.set(
            preview.hazard.x,
            Math.max(-0.2, getLevelY(preview.env, lv, preview.explode, preview.total)),
            preview.hazard.z,
          );
          m.marker.scale.setScalar(scale);
          const t = reduced ? 0.8 : now / 1000;
          m.flames.forEach((f, i) => {
            f.visible = fire;
            const flicker = 1 + Math.sin(t * 8 + i * 2) * 0.12;
            f.scale.set(i === 2 ? 0.42 : 0.72, (i === 0 ? 1.65 : 1.05) * flicker, i === 2 ? 0.42 : 0.72);
          });
          m.smoke.forEach((s, i) => {
            s.visible = fire;
            const phase = (t * 0.35 + i / m!.smoke.length) % 1;
            s.position.set(Math.sin(i * 2.1) * 0.2 + phase * 0.35, 1.25 + phase * 2.0, 0);
            const sz = 0.65 + phase * 0.95;
            s.scale.set(sz, sz, sz);
            s.material.opacity = 0.78 * (1 - phase * 0.65);
          });
          m.beacon.visible = !fire;
          const color = preview.emergency === "medical" ? 0x2563eb :
            preview.emergency === "structural" ? 0xf59e0b : 0xdc2626;
          (m.beacon.material as THREE.MeshBasicMaterial).color.setHex(color);
          const pulse = 0.85 + Math.sin(t * 5) * 0.18;
          m.beacon.position.set(0, 0.8, 0);
          m.beacon.scale.setScalar(pulse);
        }
        m.arch.group.traverse((o) => {
          if ((o as THREE.Sprite).isSprite && (o as THREE.Sprite).renderOrder === 39) o.visible = false;
        });
        button.dataset.emergency = preview.emergency;
        button.dataset.rotation = angle.toFixed(4);
        button.dataset.scenario = preview.fnLabel;
        const status = button.querySelector<HTMLElement>(".venue-mini-status");
        if (status) {
          const text = emergency
            ? (preview.trayBadge ?? (preview.emergency === "fire" ? "Fire" : preview.emergency === "medical" ? "Medical" : preview.emergency === "structural" ? "Hazard" : "Alert"))
            : "";
          if (status.textContent !== text) status.textContent = text;
          status.hidden = !emergency;
        }
        const label = "Show " + v.label + (emergency ? " — " + (preview.trayBadge ? preview.fnLabel : (EMERGENCY_TYPES.find((e) => e.id === preview.emergency)?.label ?? "Emergency")) : "");
        if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);

        renderer.setViewport(x, y, w, h);
        renderer.setScissor(x, y, w, h);
        renderer.render(m.scene, m.camera);
      }
      renderer.setScissorTest(false);
      el.dataset.rotation = angle.toFixed(4);
    };

    const sync = () => {
      if (visible && !document.hidden) {
        if (!raf) raf = requestAnimationFrame(render);
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: "100px 0px" });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      for (const m of models.values()) {
        m.arch.dispose();
        m.marker.traverse((o) => {
          const material = (o as THREE.Mesh).material;
          if (material) (Array.isArray(material) ? material : [material]).forEach((x) => x.dispose());
        });
      }
      models.clear();
      texture.dispose();
      cone.dispose();
      sphere.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [store]);

  return (
    <div className="venue-command-bar" ref={bar}>
      <div className="venue-command-title">
        <span className="venue-command-kicker">Live 3D venue</span>
        <strong>{title}</strong>
        <span className="venue-command-hint">Select another build to switch</span>
      </div>
      <div className="venue-mini-list" role="group" aria-label="Other 3D venues">
        {inactive.map((v) => {
          const p = store.record(v.id).preview;
          const emergency = p?.emergency ?? "none";
          return (
            <button type="button" key={v.id} className="venue-mini" data-mini-venue={v.id}
              data-emergency={emergency} onClick={() => onSelect(v.id)}
              aria-label={"Show " + v.label + (emergency !== "none" ? " — " + (EMERGENCY_TYPES.find((e) => e.id === emergency)?.label ?? "Emergency") : "")}>
              <span className="venue-mini-visual" aria-hidden="true" />
              <span className="venue-mini-label">{v.label}</span>
              <span className="venue-mini-status" hidden={emergency === "none"}>
                {emergency === "fire" ? "Fire" : emergency === "medical" ? "Medical" : emergency === "structural" ? "Hazard" : emergency === "threat" ? "Alert" : ""}
              </span>
            </button>
          );
        })}
      </div>
      <div className="venue-mini-canvas" ref={host} aria-hidden="true" />
    </div>
  );
}
