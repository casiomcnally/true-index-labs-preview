"use client";
import * as THREE from "three";
import { getLevelY } from "@/lib/buildingGraph";
import type { CameraFocus } from "@/lib/cameraFocus";
import { EMERGENCY_ICONS, type EmergencyIconId } from "@/lib/emergencyCatalog";
import {
  dropDistance, edgeKey, graphIndex, sampleTrack, shortLabel, trackVertices,
  type Position, type SuiteSim, type Track,
} from "@/lib/pierceSuite";

export type SuitePick = { focus: CameraFocus; position: THREE.Vector3; label?: THREE.Sprite; priority: number };

export function createSuiteScene(sim: SuiteSim, explode: number, totalLevels: number, reduced: boolean) {
  const env = sim.env;
  const ix = graphIndex(env);
  const group = new THREE.Group();
  group.name = "pierce-functions";
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const labels: THREE.Sprite[] = [];

  const yAt = (level: number) => {
    const lo = Math.floor(level);
    const hi = Math.ceil(level);
    const a = getLevelY(env.id, lo, explode, totalLevels);
    const b = getLevelY(env.id, hi, explode, totalLevels);
    return a + (b - a) * (level - lo);
  };
  const vec = (p: { x: number; z: number; level: number }, lift = 0.08) =>
    new THREE.Vector3(p.x, yAt(p.level) + lift, p.z);
  const node = (id: string, lift = 0.08) => vec(ix.nodes.get(id) ?? env.nodes[0], lift);

  const mat = (color: string | number, opacity = 1) => {
    const m = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthTest: false, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false,
    });
    materials.push(m);
    return m;
  };
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = group, order = 30) => {
    const m = new THREE.Mesh(geometry, material);
    m.renderOrder = order;
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const ringGeo = new THREE.RingGeometry(0.82, 1, 48);
  const discGeo = new THREE.CircleGeometry(1, 48);

  const ring = (color: string, radius: number, parent: THREE.Object3D = group, opacity = 0.9) => {
    const m = add(ringGeo, mat(color, opacity), parent, 32);
    m.rotation.x = -Math.PI / 2;
    m.scale.setScalar(radius);
    return m;
  };
  const label = (text: string, bg: string, parent: THREE.Object3D, lift = 0.32, width = 1.25, fg = "#ffffff") => {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 112;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(4, 4, 504, 104, 24); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = "600 43px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, 256, 57, 470);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const sm = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    materials.push(sm);
    const sp = new THREE.Sprite(sm);
    sp.position.y = lift;
    sp.renderOrder = 50;
    sp.userData.labelWidth = width;
    parent.add(sp);
    labels.push(sp);
    return sp;
  };

  const animated: { mesh: THREE.Mesh; points: THREE.Vector3[]; lengths: number[]; total: number; offset: number }[] = [];
  const routeGroups: THREE.Group[] = [];
  const drawPath = (tr: Track, color: string, opacity = 0.85, radius = 0.018) => {
    const g = new THREE.Group();
    group.add(g);
    routeGroups.push(g);
    const pts = trackVertices(env, tr).map((p) => vec(p, 0.055));
    if (pts.length < 2) return g;
    const m = mat(color, opacity);
    const lengths = [0];
    const batched = env.id === "building";
    const segments: THREE.Matrix4[] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const len = a.distanceTo(b);
      lengths.push(lengths[i - 1] + len);
      if (len < 1e-6) continue;
      if (batched) {
        const position = a.clone().add(b).multiplyScalar(0.5);
        const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        segments.push(new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(1, len, 1)));
      } else {
        const tube = add(new THREE.CylinderGeometry(radius, radius, len, 6), m, g, 28);
        tube.position.copy(a).add(b).multiplyScalar(0.5);
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      }
    }
    if (segments.length) {
      const tubes = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius, 1, 6), m, segments.length);
      segments.forEach((matrix, i) => tubes.setMatrixAt(i, matrix));
      tubes.instanceMatrix.needsUpdate = true;
      tubes.renderOrder = 28;
      tubes.frustumCulled = false;
      g.add(tubes);
    }
    const total = lengths[lengths.length - 1];
    for (let j = 0; j < 2; j++) {
      const dot = add(sphere, mat(color, 1), g, 34);
      dot.scale.setScalar(radius * 1.8);
      animated.push({ mesh: dot, points: pts, lengths, total, offset: j / 2 });
    }
    return g;
  };

  const emergency = sim.mode === "emergency";
  const lead = sim.actors.find((a) => a.id === sim.primary) ?? sim.actors[0];
  if (emergency) drawPath(lead.red, "#EF4444", 0.48, 0.014);

  const actorViews = sim.actors.map((a, i) => {
    const moving = a.blue.legs.some((l) => l.a !== l.b);
    const color = emergency ? "#3B82F6" : sim.fn === "meetup" ? "#60A5FA" : a.color;
    if (moving) drawPath(a.blue, color, a.id === lead.id ? 0.95 : 0.65, a.id === lead.id ? 0.025 : 0.016);
    const g = new THREE.Group();
    group.add(g);
    const body = add(sphere, mat(a.color), g, 40);
    body.scale.setScalar(0.085);
    const halo = ring(a.color, 0.15, g, 0.8);
    halo.position.y = -0.06;
    const lab = label(shortLabel(a.name, 18), a.color, g, 0.25 + (i % 3) * 0.035, 0.72);
    return { a, g, body, halo, lab };
  });

  const redGroup = new THREE.Group();
  group.add(redGroup);
  const redDot = add(sphere, mat("#DC2626"), redGroup, 39);
  redDot.scale.setScalar(0.065);
  const redLabel = label("Without Pierce", "#B91C1C", redGroup, 0.23, 1.05);
  redGroup.visible = emergency;

  const responderViews = sim.responders.map((r) => {
    const path = drawPath(r.track, "#10B981", 0.95, 0.025);
    const g = new THREE.Group();
    group.add(g);
    const body = add(new THREE.BoxGeometry(0.16, 0.16, 0.16), mat("#059669"), g, 41);
    body.position.y = 0.02;
    const lab = label(r.name, "#065F46", g, 0.3, 1.15);
    return { r, g, path, lab };
  });

  const targetGroup = new THREE.Group();
  targetGroup.position.copy(node(sim.target, 0.06));
  group.add(targetGroup);
  let targetPulse: THREE.Mesh | null = null;
  let dropRing: THREE.Mesh | null = null;
  let dropFill: THREE.Mesh | null = null;
  let dropLocked: THREE.Sprite | null = null;
  let dropOpen: THREE.Sprite | null = null;
  let dropDone: THREE.Sprite | null = null;

  const beacon = (parent: THREE.Group, color: string, text: string, fg = "#ffffff") => {
    const pulse = ring(color, 0.3, parent, 0.95);
    const pole = add(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), mat(color, 0.9), parent, 35);
    pole.position.y = 0.275;
    const top = add(new THREE.OctahedronGeometry(0.12), mat(color), parent, 42);
    top.position.y = 0.6;
    const lab = label(text, color, parent, 0.88, 1.65, fg);
    return { pulse, lab };
  };

  if (sim.fn === "meetup") {
    targetPulse = beacon(targetGroup, "#60A5FA", "Meet-up · " + shortLabel(sim.targetLabel, 22), "#0F172A").pulse;
  } else if (sim.fn === "drop") {
    const b = beacon(targetGroup, "#FBBF24", "Spatial drop", "#422006");
    dropLocked = b.lab;
    dropOpen = label("Unlocked · collect item", "#D97706", targetGroup, 0.88, 1.65);
    dropDone = label("✓ Picked up", "#047857", targetGroup, 0.88, 1.15);
    dropRing = ring("#FBBF24", 0.48, targetGroup, 0.85);
    dropFill = add(discGeo, mat("#FBBF24", 0.13), targetGroup, 27);
    dropFill.rotation.x = -Math.PI / 2;
    dropFill.scale.setScalar(0.48);
  } else if (sim.fn === "custody") {
    targetPulse = beacon(targetGroup, "#047857", "QR handoff zone").pulse;
  } else if (sim.fn === "restroom" || sim.fn === "food" || sim.fn === "access" || sim.fn === "discover") {
    const colors = { restroom: "#0E7490", food: "#C2410C", access: "#2563EB", discover: "#7C3AED" };
    targetPulse = beacon(targetGroup, colors[sim.fn], shortLabel(sim.targetLabel, 30)).pulse;
    const others = sim.pois.filter((p) => p.category === sim.fn && p.id !== sim.selectedPoi?.id).slice(0, 8);
    for (const p of others) {
      const g = new THREE.Group();
      g.position.copy(node(p.nodeId, 0.08));
      group.add(g);
      ring(colors[sim.fn], 0.1, g, 0.65);
    }
  } else if (emergency && sim.fn !== "medical" && sim.fn !== "missing") {
    const destinations = Array.from(new Set(sim.actors.map((a) => a.blue.target)));
    destinations.forEach((id, i) => {
      const g = new THREE.Group();
      g.position.copy(node(id));
      group.add(g);
      const a = sim.actors.find((x) => x.blue.target === id)!;
      const b = beacon(g, "#059669", shortLabel(sim.fn === "shelter" ? a.blue.targetLabel : "Muster · " + a.blue.targetLabel, 30));
      if (i === 0) targetPulse = b.pulse;
    });
  }

  // Constellation links are informational connections between Stars, not walking routes.
  const linkMaterial = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false });
  materials.push(linkMaterial);
  const links: THREE.Line[] = [];
  const makeLink = (material: THREE.LineBasicMaterial) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geo, material);
    line.frustumCulled = false;
    line.renderOrder = 29;
    group.add(line);
    return line;
  };
  const setLink = (line: THREE.Line, a: THREE.Vector3, b: THREE.Vector3) => {
    const attr = line.geometry.attributes.position as THREE.BufferAttribute;
    attr.setXYZ(0, a.x, a.y, a.z);
    attr.setXYZ(1, b.x, b.y, b.z);
    attr.needsUpdate = true;
  };
  if (sim.fn === "constellation") {
    for (let i = 1; i < sim.actors.length; i++) links.push(makeLink(linkMaterial));
  }

  let custodyLink: THREE.Line | null = null;
  let custodyBefore: THREE.Sprite | null = null;
  let custodyAfter: THREE.Sprite | null = null;
  let custodyRing: THREE.Mesh | null = null;
  if (sim.fn === "custody" && sim.stars.length >= 3) {
    const cm = new THREE.LineBasicMaterial({ color: 0x047857, transparent: true, opacity: 1, depthTest: false, depthWrite: false });
    materials.push(cm);
    custodyLink = makeLink(cm);
    const child = actorViews.find((v) => v.a.id === sim.child)!;
    const A = sim.stars.find((s) => s.id === sim.guardianA)!;
    const B = sim.stars.find((s) => s.id === sim.guardianB)!;
    custodyBefore = label("Custody · " + A.name, "#047857", child.g, 0.48, 1.2);
    custodyAfter = label("Custody · " + B.name, "#047857", child.g, 0.48, 1.2);
    custodyRing = ring("#047857", 0.23, child.g, 1);
  }

  const hazardViews: { id: string; g: THREE.Group; pulse: THREE.Mesh; delayed: boolean }[] = [];
  const sweeps: THREE.Mesh[] = [];
  if (emergency) {
    const ids = new Set<string>([sim.incident, ...sim.blocked]);
    for (const id of ids) {
      const g = new THREE.Group();
      g.position.copy(node(id, 0.07));
      group.add(g);
      const stackedHere = sim.tray?.stacked.find((x) => x.nodeId === id);
      if (stackedHere && id !== sim.incident) continue;
      const color = sim.tray ? EMERGENCY_ICONS[sim.tray.primary].color : sim.fn === "medical" ? "#E11D48" : sim.fn === "missing" ? "#D97706" : sim.fn === "security" ? "#9333EA" : sim.fn === "shelter" ? "#475569" : "#DC2626";
      const pulse = ring(color, 0.32, g, 0.95);
      if (sim.fn !== "shelter") {
        const fill = add(discGeo, mat(color, 0.2), g, 26);
        fill.rotation.x = -Math.PI / 2;
        fill.scale.setScalar(0.32);
      }
      if (id === sim.incident && sim.fn !== "shelter") {
        const text = sim.tray ? EMERGENCY_ICONS[sim.tray.primary].label : sim.fn === "fire" ? "Fire & Smoke" : sim.fn === "medical" ? "Patient" : sim.fn === "missing" ? "Last known location" : sim.fn === "blocked" ? "Exit closed" : "Security threat · avoid";
        label(text, color, g, 0.5, 1.55);
      } else if (sim.fn === "fire" && id !== sim.incident) {
        label("Smoke spreading", "#475569", g, 0.4, 1.3);
      }
      hazardViews.push({ id, g, pulse, delayed: sim.changeTime !== null && (sim.fn === "blocked" || (sim.fn === "fire" && !sim.initialBlocked.includes(id))) });
    }
    if (sim.fn === "missing") {
      for (const e of env.edges.filter((e) => e.kind === "exit")) {
        const a = ix.nodes.get(e.from)!, b = ix.nodes.get(e.to)!;
        const inner = a.zone === "exterior" ? b : a;
        const g = new THREE.Group();
        g.position.copy(node(inner.id, 0.08));
        group.add(g);
        const p = ring("#DC2626", 0.23, g, 0.95);
        sweeps.push(p);
      }
      const g = new THREE.Group();
      g.position.copy(node(sim.incident, 0.09));
      group.add(g);
      sweeps.push(ring("#F59E0B", 0.6, g, 0.8));
      const exits = env.edges.find((e) => e.kind === "exit");
      if (exits) {
        const a = ix.nodes.get(exits.from)!;
        const id = a.zone === "exterior" ? exits.to : exits.from;
        const marker = new THREE.Group();
        marker.position.copy(node(id));
        group.add(marker);
        label("Perimeter doorline alert", "#B91C1C", marker, 0.35, 1.65);
      }
    }
    if (sim.fn === "blocked") {
      for (const e of env.edges) {
        if (!sim.blockedEdges.includes(edgeKey(e.from, e.to))) continue;
        const a = ix.nodes.get(e.from)!, b = ix.nodes.get(e.to)!;
        const g = new THREE.Group();
        g.position.copy(vec({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, level: (a.level + b.level) / 2 }, 0.1));
        group.add(g);
        const bar = add(new THREE.BoxGeometry(0.28, 0.06, 0.06), mat("#DC2626"), g, 38);
        bar.rotation.y = Math.PI / 4;
        const p = ring("#DC2626", 0.13, g);
        hazardViews.push({ id: e.from, g, pulse: p, delayed: true });
      }
    }
  }

  const trayEffects: { g: THREE.Group; kind: EmergencyIconId }[] = [];
  if (emergency && sim.tray) {
    const items = [{ kind: sim.tray.primary, nodeId: sim.incident }, ...sim.tray.stacked.filter((x) => ix.nodes.has(x.nodeId))];
    items.forEach((item, index) => {
      const def = EMERGENCY_ICONS[item.kind];
      const g = new THREE.Group();
      g.position.copy(node(item.nodeId, 0.1));
      group.add(g);
      if (index > 0) {
        ring(def.color, 0.34, g, 0.95);
        label(def.label, def.color, g, 0.85, 1.55);
      } else if (sim.fn === "shelter") {
        ring(def.color, 0.34, g, 0.95);
        label(def.label, def.color, g, 0.85, 1.55);
      }
      if (item.kind === "explosion") {
        const blast = add(sphere, mat("#F97316", 0.88), g, 36);
        blast.position.y = 0.25;
        blast.scale.set(0.3, 0.27, 0.3);
        const core = add(sphere, mat("#FDE047", 0.95), g, 37);
        core.position.y = 0.27;
        core.scale.setScalar(0.17);
        ring("#F59E0B", 0.65, g, 0.9);
      } else if (item.kind === "fire" && index > 0) {
        const flame = add(new THREE.ConeGeometry(0.16, 0.5, 12), mat("#F97316", 0.95), g, 36);
        flame.position.y = 0.25;
        const core = add(new THREE.ConeGeometry(0.08, 0.3, 10), mat("#FDE047", 0.95), g, 37);
        core.position.y = 0.16;
      } else if (index > 0) {
        const marker = add(sphere, mat(def.color, 0.95), g, 36);
        marker.position.y = 0.25;
        marker.scale.setScalar(0.13);
      }
      trayEffects.push({ g, kind: item.kind });
    });
  }

  const encounterViews = sim.encounters.filter((e) => !e.id.startsWith("tray-stacked-")).map((e) => {
    const g = new THREE.Group();
    g.position.copy(vec({ x: e.position3D[0], level: e.position3D[1], z: e.position3D[2] }, 0.12));
    group.add(g);
    ring("#D97706", 0.2, g);
    label(shortLabel(e.shortLabel, 26), "#B45309", g, 0.35, 1.5);
    return { e, g };
  });

  const actorPosition = (id: number, t: number, track: "blue" | "red" = "blue"): Position => {
    const a = sim.actors.find((x) => x.id === id) ?? sim.actors[0];
    return sampleTrack(env, a[track], t);
  };

  const update = (t: number, now: number) => {
    const phase = reduced ? 0.35 : (now % 1600) / 1600;
    const pulse = 1 + 0.18 * Math.sin(phase * Math.PI * 2);
    for (const an of animated) {
      const d = ((phase + an.offset) % 1) * an.total;
      let i = 1;
      while (i < an.lengths.length - 1 && an.lengths[i] < d) i++;
      const len = an.lengths[i] - an.lengths[i - 1];
      an.mesh.position.copy(an.points[i - 1]).lerp(an.points[i], len > 0 ? (d - an.lengths[i - 1]) / len : 0);
    }
    for (const v of actorViews) {
      v.g.position.copy(vec(sampleTrack(env, v.a.blue, t), 0.14));
      v.halo.scale.setScalar(0.15 * (v.a.id === 0 ? pulse : 1));
    }
    // Separate labels slightly when several Stars occupy the same location.
    for (let i = 0; i < actorViews.length; i++) {
      let overlap = 0;
      for (let j = 0; j < i; j++) {
        if (actorViews[i].g.position.distanceTo(actorViews[j].g.position) < 0.04) overlap++;
      }
      actorViews[i].body.position.set(overlap ? Math.cos(i * 2.4) * 0.1 : 0, 0, overlap ? Math.sin(i * 2.4) * 0.1 : 0);
    }
    links.forEach((l, i) => setLink(l, actorViews[0].g.position, actorViews[i + 1].g.position));
    redGroup.position.copy(vec(sampleTrack(env, lead.red, t), 0.12));
    for (const r of responderViews) {
      r.g.position.copy(vec(sampleTrack(env, r.r.track, t), 0.15));
    }
    if (targetPulse) targetPulse.scale.setScalar(0.3 * (1 + phase * 0.65));
    if (sim.fn === "drop" && dropRing && dropFill && dropLocked && dropOpen && dropDone) {
      const unlocked = t >= sim.dropUnlock;
      const recipient = sim.actors.find((a) => a.id === sim.recipient) ?? lead;
      const done = sampleTrack(env, recipient.blue, t).arrived;
      dropLocked.visible = !unlocked;
      dropOpen.visible = unlocked && !done;
      dropDone.visible = done;
      (dropRing.material as THREE.MeshBasicMaterial).color.set(done ? "#047857" : "#FBBF24");
      (dropFill.material as THREE.MeshBasicMaterial).opacity = unlocked ? 0.3 : 0.12;
      dropRing.scale.setScalar(0.48 * (unlocked && !done ? 1 + phase * 0.2 : 1));
      void dropDistance;
    }
    if (custodyLink && custodyBefore && custodyAfter && custodyRing) {
      const transferred = t >= sim.handoffTime;
      const guardian = actorViews.find((v) => v.a.id === (transferred ? sim.guardianB : sim.guardianA))!;
      const child = actorViews.find((v) => v.a.id === sim.child)!;
      setLink(custodyLink, guardian.g.position, child.g.position);
      custodyBefore.visible = !transferred;
      custodyAfter.visible = transferred;
      custodyRing.scale.setScalar(0.23 * pulse);
    }
    for (const h of hazardViews) {
      h.g.visible = !h.delayed || (sim.changeTime !== null && t >= sim.changeTime);
      h.pulse.scale.setScalar(0.3 * (1 + phase * 0.35));
    }
    for (const fx of trayEffects) {
      if (fx.kind === "explosion" || fx.kind === "fire") fx.g.scale.setScalar(1 + 0.08 * Math.sin(phase * Math.PI * 2));
    }
    sweeps.forEach((s, i) => s.scale.setScalar((i === sweeps.length - 1 ? 0.65 : 0.22) * (0.65 + phase * 0.8)));
    for (const e of encounterViews) e.g.visible = t >= e.e.encounterTimeSec - 2;
  };

  const resolve = (f: CameraFocus, t: number): THREE.Vector3 => {
    if (f.key.startsWith("suite-star-")) {
      const id = Number(f.key.slice("suite-star-".length));
      return vec(actorPosition(id, t), 0.14);
    }
    if (f.kind === "group") {
      return vec(actorPosition(f.memberIndex ?? 0, t, f.track ?? "blue"), 0.14);
    }
    switch (f.kind) {
      case "person":
        if (f.track === "red") return vec(sampleTrack(env, lead.red, t), 0.14);
        return vec(sampleTrack(env, lead.blue, t), 0.14);
      case "responder":
        return responderViews.length ? vec(sampleTrack(env, responderViews[0].r.track, t), 0.15) : node(sim.target, 0.14);
      case "incident":
        return node(emergency ? sim.incident : sim.target, 0.14);
      case "finish":
        return node(f.track === "red" ? lead.red.target : lead.blue.target, 0.14);
      case "exit":
      case "node":
        return node(f.nodeId ?? sim.target, 0.14);
      case "point": {
        const p = f.point ?? [0, 0, 0];
        return new THREE.Vector3(p[0], f.level !== undefined ? yAt(f.level) + 0.12 : p[1], p[2]);
      }
      case "encounter": {
        const e = sim.encounters.find((x) => x.id === f.encounterId);
        if (e) {
          const p = f.track === "red" ? e.redPosition3D : e.position3D;
          return vec({ x: p[0], level: p[1], z: p[2] }, 0.14);
        }
        return vec(sampleTrack(env, lead.blue, f.time ?? t), 0.14);
      }
      case "event": {
        const tr = f.track === "red" ? lead.red : lead.blue;
        const events = f.track === "red" ? sim.route.timeline.redEvents : sim.route.timeline.blueEvents;
        const e = events.find((x) => x.id === f.eventId);
        return vec(sampleTrack(env, tr, e && t >= e.startSec && t < e.endSec ? t : f.time ?? t), 0.14);
      }
    }
  };

  const picks = (): SuitePick[] => {
    const out: SuitePick[] = actorViews.map((v) => ({
      focus: { key: v.a.id === lead.id ? "person" : "suite-star-" + v.a.id, kind: "person", label: v.a.name, track: "blue" },
      position: v.g.position, label: v.lab, priority: 0,
    }));
    if (emergency) {
      out.push({ focus: { key: "red-person", kind: "person", label: "Without Pierce", track: "red" }, position: redGroup.position, label: redLabel, priority: 1 });
      out.push({ focus: { key: "incident", kind: "incident", label: sim.hazard.label }, position: hazardViews[0]?.g.position ?? targetGroup.position, priority: 1 });
    }
    responderViews.forEach((r, i) => out.push({
      focus: { key: i === 0 ? "responder" : "suite-responder-" + i, kind: i === 0 ? "responder" : "node", nodeId: r.r.track.target, label: r.r.name },
      position: r.g.position, label: r.lab, priority: 0,
    }));
    out.push({ focus: { key: "suite-target", kind: "node", nodeId: sim.target, label: sim.targetLabel }, position: targetGroup.position, priority: 2 });
    return out;
  };

  const layoutLabels = (camera: THREE.Camera, width: number, height: number) => {
    group.updateMatrixWorld(true);
    const occupied: { x: number; y: number; w: number; h: number }[] = [];
    // Destination and incident labels take priority over individual Star labels.
    const actorLabels = new Set(actorViews.map((v) => v.lab));
    const ordered = [...labels.filter((l) => !actorLabels.has(l)), ...labels.filter((l) => actorLabels.has(l))];
    for (const sp of ordered) {
      let visible = true;
      let o: THREE.Object3D | null = sp;
      while (o) { if (!o.visible) { visible = false; break; } o = o.parent; }
      if (!visible) continue;
      const world = sp.getWorldPosition(new THREE.Vector3());
      const depth = Math.max(0.1, -world.clone().applyMatrix4(camera.matrixWorldInverse).z);
      const upp = 2 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov) / 2) * depth / height;
      const pw = Math.round((sp.userData.labelWidth as number) * (actorLabels.has(sp) ? 155 : 125) * (width < 500 ? 0.78 : 1));
      const ph = Math.round(pw * 112 / 512);
      const p = world.project(camera);
      const x = (p.x * 0.5 + 0.5) * width;
      const y = (-p.y * 0.5 + 0.5) * height;
      if (p.z > 1 || x < 0 || x > width || y < 0 || y > height) {
        sp.scale.set(0, 0, 0);
        continue;
      }
      let chosen: number | null = null;
      for (const off of [0, -1, 1, -2, 2]) {
        const cy = y + off * (ph + 2);
        if (cy < ph / 2 || cy > height - ph / 2) continue;
        if (!occupied.some((r) => Math.abs(r.x - x) < (r.w + pw) / 2 + 2 && Math.abs(r.y - cy) < (r.h + ph) / 2 + 2)) {
          chosen = cy; break;
        }
      }
      if (chosen === null) {
        sp.scale.set(0, 0, 0);
        continue;
      }
      sp.scale.set(pw * upp, ph * upp, 1);
      sp.center.set(0.5, 0.5 + (chosen - y) / ph);
      occupied.push({ x, y: chosen, w: pw, h: ph });
    }
  };

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geometries.add(m.geometry);
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    group.removeFromParent();
  };
  update(0, 0);
  return { group, update, resolve, picks, layoutLabels, dispose };
}
export type SuiteScene = ReturnType<typeof createSuiteScene>;
