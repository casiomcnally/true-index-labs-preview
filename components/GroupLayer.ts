
import * as THREE from "three";
import { getLevelY } from "@/lib/buildingGraph";
import { sampleGroup, type GroupSample, type GroupSimulation } from "@/lib/groupSim";

export function createGroupLayer(root: THREE.Group) {
  const group = new THREE.Group();
  group.name = "group-constellation";
  root.add(group);
  let current: GroupSimulation | null = null;
  let lastExplode = -1;
  let blue: THREE.Sprite[] = [];
  let red: THREE.Sprite[] = [];
  let lines: THREE.Line[] = [];
  let blueSamples: GroupSample[] = [];
  let redSamples: GroupSample[] = [];

  const texture = (index: number, color: string, baseline: boolean) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    if (baseline) {
      x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2);
      x.fillStyle = "rgba(255,255,255,.92)"; x.fill();
      x.lineWidth = 10; x.strokeStyle = "#dc2626"; x.stroke();
      x.fillStyle = "#b91c1c";
    } else {
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 === 0 ? 60 : 34;
        x.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r);
      }
      x.closePath();
      x.fillStyle = color; x.fill();
      x.lineJoin = "round"; x.lineWidth = index === 0 ? 8 : 5;
      x.strokeStyle = index === 0 ? "#172554" : "#ffffff"; x.stroke();
      x.fillStyle = "#ffffff";
    }
    x.font = "700 " + (index >= 9 ? 30 : 36) + "px Arial, sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(String(index + 1), 64, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const clear = () => {
    for (const child of [...group.children]) {
      group.remove(child);
      const obj = child as THREE.Sprite;
      if ((child as THREE.Line).isLine) (child as THREE.Line).geometry.dispose();
      const m = obj.material as THREE.SpriteMaterial;
      m.map?.dispose();
      m.dispose();
    }
    blue = []; red = []; lines = [];
  };

  const rebuild = (sim: GroupSimulation, explode: number, total: number) => {
    clear();
    current = sim;
    lastExplode = explode;
    for (const m of sim.members) {
      const make = (baseline: boolean) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
          map: texture(m.index, m.color, baseline),
          transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
        }));
        s.renderOrder = baseline ? 34 : 41;
        s.frustumCulled = false;
        group.add(s);
        return s;
      };
      blue.push(make(false));
      red.push(make(true));
      if (m.index > 0 && m.blue.nodes.length > 1) {
        const pts = m.blue.nodes.map((n) => new THREE.Vector3(n.x, getLevelY(sim.env.id, n.level, explode, total) + 0.16, n.z));
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: m.color, transparent: true, opacity: 0.65, depthTest: false, depthWrite: false }),
        );
        line.renderOrder = 17;
        line.frustumCulled = false;
        group.add(line);
        lines.push(line);
      }
    }
  };

  const update = (p: {
    sim: GroupSimulation; time: number; explode: number; total: number;
    camera: THREE.PerspectiveCamera; height: number; width: number;
    alpha: number; cutLevel: number | null; clip: THREE.Plane | null;
  }) => {
    if (current !== p.sim || lastExplode !== p.explode) rebuild(p.sim, p.explode, p.total);
    blueSamples = sampleGroup(p.sim, p.time, p.explode, p.total, "blue");
    redSamples = sampleGroup(p.sim, p.time, p.explode, p.total, "red");
    group.visible = p.alpha > 0.005;
    root.updateMatrixWorld(true);
    const place = (s: THREE.Sprite, sample: GroupSample, baseline: boolean) => {
      s.position.set(...sample.position);
      if (baseline) s.position.x += 0.1;
      else s.position.y += 0.12;
      const hidden = p.cutLevel !== null && sample.level > p.cutLevel;
      s.visible = !hidden;
      const world = root.localToWorld(s.position.clone());
      const depth = Math.max(0.1, -world.applyMatrix4(p.camera.matrixWorldInverse).z);
      const upp = 2 * Math.tan(THREE.MathUtils.degToRad(p.camera.fov / 2)) * depth / p.height;
      const px = (baseline ? 17 : sample.index === 0 ? 34 : 30) * (p.width < 500 ? 0.85 : 1);
      s.scale.set(px * upp, px * upp, 1);
      s.material.opacity = p.alpha * (baseline ? 0.8 : 1);
    };
    blue.forEach((s, i) => place(s, blueSamples[i], false));
    red.forEach((s, i) => place(s, redSamples[i], true));

    // Separate overlapping badges on screen while keeping each badge near its route.
    const right = new THREE.Vector3().setFromMatrixColumn(p.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(p.camera.matrixWorld, 1);
    const inverse = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const scale = root.getWorldScale(new THREE.Vector3()).x || 1;
    right.applyQuaternion(inverse).divideScalar(scale);
    up.applyQuaternion(inverse).divideScalar(scale);
    const placed: { x: number; y: number }[] = [];
    const spacing = p.width < 500 ? 23 : 28;
    blue.forEach((s) => {
      if (!s.visible) return;
      const world = root.localToWorld(s.position.clone());
      const projected = world.clone().project(p.camera);
      const x = (projected.x * 0.5 + 0.5) * p.width;
      const y = (-projected.y * 0.5 + 0.5) * p.height;
      let dx = 0, dy = 0;
      const free = (cx: number, cy: number) => placed.every((q) => Math.hypot(q.x - cx, q.y - cy) >= spacing);
      if (!free(x, y)) {
        let found = false;
        for (let ring = 1; ring <= 3 && !found; ring++) {
          const count = ring * 6;
          for (let j = 0; j < count; j++) {
            const a = -Math.PI / 2 + j / count * Math.PI * 2;
            const ox = Math.cos(a) * spacing * ring;
            const oy = Math.sin(a) * spacing * ring;
            if (free(x + ox, y + oy)) {
              dx = ox; dy = oy; found = true;
              break;
            }
          }
        }
      }
      placed.push({ x: x + dx, y: y + dy });
      if (dx || dy) {
        const depth = Math.max(0.1, -world.applyMatrix4(p.camera.matrixWorldInverse).z);
        const upp = 2 * Math.tan(THREE.MathUtils.degToRad(p.camera.fov / 2)) * depth / p.height;
        s.position.addScaledVector(right, dx * upp).addScaledVector(up, -dy * upp);
      }
    });
    for (const line of lines) {
      const m = line.material as THREE.LineBasicMaterial;
      m.opacity = 0.65 * p.alpha;
      const has = !!m.clippingPlanes?.length;
      if (!!p.clip !== has) {
        m.clippingPlanes = p.clip ? [p.clip] : null;
        m.needsUpdate = true;
      }
    }
  };

  return {
    update,
    hide: () => { group.visible = false; },
    clear,
    blue: () => blueSamples,
    visible: (i: number) => group.visible && !!blue[i]?.visible,
    position: (i: number) => blue[i]?.position ?? new THREE.Vector3(),
  };
}
