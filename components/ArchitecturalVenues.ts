"use client";

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  getLevelY, getShipScale, buildingFloorTag,
  type EnvironmentId, type FacilityConfig, type HazardPlacement,
  type EmergencyType, type PierceFunction,
} from "@/lib/buildingGraph";

export type CutawayMode = "auto" | "exterior" | "cutaway";

const SITE = 0;
const EXT = 1;
const ROOF = 2;
const INT = 3;
const HIDE = 4;
const ANNEX = 5;
const BAND = 6;
const SUB = 7;
const GROUND_COVER = 8;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function hazardIntensity(t: number, duration: number) {
  const p = clamp(t / Math.max(1, duration));
  return 0.16 + 0.84 * smooth(0, 0.48, p);
}

export function floorName(env: EnvironmentId, level: number, short = false) {
  if (env === "building") return buildingFloorTag(level);
  const n = String(level + 1).padStart(2, "0");
  if (short) return (env === "ship" ? "DK " : "FL ") + n;
  return (env === "ship" ? "Deck " : env === "arena" ? "Level " : "Floor ") + (level + 1);
}

type MatSpec = {
  color: number;
  night?: number;
  rough?: number;
  metal?: number;
  map?: string;
  emissive?: number;
  emissiveMap?: string;
  opacity?: number;
  double?: boolean;
};

const SPECS: Record<string, MatSpec> = {
  glass: { color: 0xffffff, map: "glass", rough: 0.2, metal: 0.38, emissive: 0xffffff, emissiveMap: "glassLit" },
  hospital: { color: 0xffffff, map: "hospital", rough: 0.32, metal: 0.18, emissive: 0xffffff, emissiveMap: "hospitalLit" },
  stoneFacade: { color: 0xffffff, map: "stone", rough: 0.62, metal: 0.08, emissive: 0xffffff, emissiveMap: "stoneLit" },
  timberFacade: { color: 0xffffff, map: "timber", rough: 0.65, emissive: 0xffffff, emissiveMap: "timberLit" },
  garageFacade: { color: 0xffffff, map: "garage", rough: 0.72, emissive: 0xffffff, emissiveMap: "garageLit" },
  shipFacade: { color: 0xffffff, map: "ship", rough: 0.28, metal: 0.2, emissive: 0xffffff, emissiveMap: "shipLit" },
  concrete: { color: 0xd9d5cb, night: 0x777b80, rough: 0.82 },
  limestone: { color: 0xe8dfcc, night: 0x89847a, rough: 0.78 },
  white: { color: 0xf4f3ee, night: 0xa4a8ad, rough: 0.42 },
  metal: { color: 0x59636b, night: 0x444b54, rough: 0.38, metal: 0.55 },
  dark: { color: 0x343c43, night: 0x252b32, rough: 0.7 },
  bronze: { color: 0x8c7358, night: 0x6d5d4d, rough: 0.4, metal: 0.45 },
  wood: { color: 0xb58b60, night: 0x80664e, rough: 0.68, map: "wood" },
  stucco: { color: 0xf0e6d2, night: 0x91897b, rough: 0.9 },
  sage: { color: 0x819681, night: 0x536b59, rough: 0.75 },
  copper: { color: 0x71958c, night: 0x4b6c66, rough: 0.42, metal: 0.35 },
  navy: { color: 0x203c57, night: 0x1c3048, rough: 0.38, metal: 0.2 },
  red: { color: 0xb84c40, night: 0x9c443c, rough: 0.55 },
  orange: { color: 0xd98b45, night: 0xb8753d, rough: 0.55 },
  roof: { color: 0xb9bcb8, night: 0x555b62, rough: 0.9, map: "roof" },
  skylight: { color: 0x7399a8, night: 0x536d7c, rough: 0.12, metal: 0.5, emissive: 0x000000 },
  canopyGlass: { color: 0x9bbdc5, night: 0x527080, rough: 0.1, metal: 0.3, opacity: 0.55, double: true },
  plaza: { color: 0xe3dfd5, night: 0x55585c, rough: 0.92, map: "paving" },
  base: { color: 0xc8c3b7, night: 0x3d4147, rough: 0.95 },
  asphalt: { color: 0x777c80, night: 0x30343a, rough: 0.95 },
  grass: { color: 0x9eaf88, night: 0x3e5140, rough: 1 },
  leaf: { color: 0x66865b, night: 0x354f3c, rough: 0.95 },
  leaf2: { color: 0x829b68, night: 0x405b42, rough: 0.95 },
  bark: { color: 0x806a52, night: 0x51463b, rough: 1 },
  marking: { color: 0xf7f5ec, night: 0xaaa9a0, rough: 0.8 },
  floor: { color: 0xd8cbb5, night: 0x8d8980, rough: 0.75 },
  corridor: { color: 0xaeb5b2, night: 0x656c70, rough: 0.8 },
  partition: { color: 0xeee9df, night: 0xb3b2ac, rough: 0.8 },
  furniture: { color: 0x8e9b9b, night: 0x667575, rough: 0.8 },
  seat: { color: 0x526f83, night: 0x40586a, rough: 0.75 },
  seat2: { color: 0x9b765c, night: 0x745c4c, rough: 0.75 },
  field: { color: 0x6f9564, night: 0x426b43, rough: 0.95 },
  water: { color: 0x6f9fae, night: 0x243e50, rough: 0.18, metal: 0.35, map: "water" },
  pool: { color: 0x65b3bd, night: 0x397f8c, rough: 0.15, metal: 0.2 },
  lamp: { color: 0xfff4d8, night: 0xffedc4, rough: 0.4, emissive: 0xffe6b0 },
  play: { color: 0xc9a77d, night: 0x806b53, rough: 0.95 },
  playGreen: { color: 0x8eaa91, night: 0x526f59, rough: 0.95 },
  subFloor: { color: 0x59636a, night: 0x343d46, rough: 0.9 },
  subWall: { color: 0x46515a, night: 0x2b343d, rough: 0.88 },
  subAccent: { color: 0xd6ad55, night: 0xa88a49, rough: 0.65 },
  vault: { color: 0x71818b, night: 0x4b5963, rough: 0.35, metal: 0.65 },
  towerGlass: { color: 0xffffff, map: "glass", rough: 0.2, metal: 0.38, emissive: 0xffffff, emissiveMap: "glassLit", double: true },
};

const textureCache = new Map<string, THREE.CanvasTexture>();

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvasTexture(name: string, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w = 512, h = 128, repeat = true) {
  const cached = textureCache.get(name);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  textureCache.set(name, tex);
  return tex;
}

function facadeTexture(kind: string, lit: boolean) {
  const name = kind + (lit ? "Lit" : "");
  return canvasTexture(name, (c, w, h) => {
    const rnd = seeded(kind.length * 971 + 17);
    const palettes: Record<string, { wall: string; glass: string; glass2: string; frame: string }> = {
      glass: { wall: "#aeb7bb", glass: "#42677b", glass2: "#8eafbd", frame: "#d5d9d7" },
      hospital: { wall: "#e6e2d7", glass: "#527d86", glass2: "#a4c0c2", frame: "#f4f1e8" },
      stone: { wall: "#dfd3ba", glass: "#465c61", glass2: "#879b99", frame: "#b9a98d" },
      timber: { wall: "#eee3cd", glass: "#5d7774", glass2: "#b0c0b1", frame: "#a77d55" },
      garage: { wall: "#d0ccc2", glass: "#454b4e", glass2: "#686d6e", frame: "#e5e1d7" },
      ship: { wall: "#f1f0e9", glass: "#294b60", glass2: "#7599a8", frame: "#d8ddda" },
    };
    const p = palettes[kind];
    c.fillStyle = lit ? "#000000" : p.wall;
    c.fillRect(0, 0, w, h);
    const bays = 4;
    for (let i = 0; i < bays; i++) {
      const bw = w / bays;
      const x = i * bw;
      const inset = kind === "glass" ? 3 : kind === "ship" ? 9 : kind === "garage" ? 8 : 18;
      const top = kind === "glass" ? 5 : kind === "garage" ? 20 : 22;
      const bottom = kind === "glass" ? 105 : kind === "garage" ? 111 : 99;
      const warm = rnd();
      if (lit) {
        if (kind !== "garage" && warm > 0.43) {
          const g = c.createLinearGradient(0, top, 0, bottom);
          g.addColorStop(0, warm > 0.8 ? "#c9a875" : "#8d7554");
          g.addColorStop(1, warm > 0.8 ? "#f0cf98" : "#b99b70");
          c.fillStyle = g;
          c.fillRect(x + inset, top, bw - inset * 2, bottom - top);
          c.fillStyle = "rgba(0,0,0,.28)";
          c.fillRect(x + bw * 0.48, top, 4, bottom - top);
        } else if (kind === "garage" && warm > 0.35) {
          c.fillStyle = "#6e6048";
          c.fillRect(x + 20, top + 4, bw - 40, 9);
        }
        continue;
      }
      const g = c.createLinearGradient(x, top, x + bw, bottom);
      g.addColorStop(0, p.glass2);
      g.addColorStop(0.45, p.glass);
      g.addColorStop(1, p.glass2);
      c.fillStyle = g;
      c.fillRect(x + inset, top, bw - inset * 2, bottom - top);
      c.save();
      c.beginPath();
      c.rect(x + inset, top, bw - inset * 2, bottom - top);
      c.clip();
      c.fillStyle = "rgba(255,255,255,.13)";
      c.beginPath();
      c.moveTo(x + 15, bottom);
      c.lineTo(x + 75, top);
      c.lineTo(x + 98, top);
      c.lineTo(x + 38, bottom);
      c.closePath();
      c.fill();
      if (warm > 0.65 && kind !== "garage") {
        c.fillStyle = "rgba(239,211,164,.28)";
        c.fillRect(x + inset, top, bw - inset * 2, bottom - top);
      }
      if (kind === "garage") {
        c.fillStyle = "#b7b4aa";
        for (let y = top + 12; y < bottom - 8; y += 19) c.fillRect(x, y, bw, 7);
      }
      c.restore();
      c.fillStyle = p.frame;
      c.fillRect(x + bw / 2 - 2, top, 4, bottom - top);
      c.fillRect(x + inset, bottom, bw - inset * 2, 5);
      if (kind === "timber") {
        c.fillStyle = "#b28a60";
        for (let k = 0; k < 4; k++) c.fillRect(x + k * 4, 0, 2, h);
      }
      if (kind === "stone" || kind === "hospital") {
        c.fillStyle = "rgba(90,80,65,.16)";
        c.fillRect(x, 116, bw, 1);
        c.fillRect(x, 0, 1, h);
      }
    }
    if (!lit) {
      c.fillStyle = p.wall;
      c.fillRect(0, h - 15, w, 15);
      c.fillStyle = "rgba(40,45,48,.15)";
      c.fillRect(0, h - 16, w, 2);
    }
  });
}

function getTexture(name: string): THREE.CanvasTexture {
  const cached = textureCache.get(name);
  if (cached) return cached;
  if (name.endsWith("Lit")) return facadeTexture(name.slice(0, -3), true);
  if (["glass", "hospital", "stone", "timber", "garage", "ship"].includes(name)) return facadeTexture(name, false);
  const rnd = seeded(name.length * 131 + 7);
  if (name === "smoke" || name === "shadow") {
    return canvasTexture(name, (c, w, h) => {
      if (name === "shadow") {
        const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, "rgba(20,25,30,.42)");
        g.addColorStop(0.55, "rgba(20,25,30,.22)");
        g.addColorStop(1, "rgba(20,25,30,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        return;
      }
      for (let i = 0; i < 22; i++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * w * 0.19;
        const x = w / 2 + Math.cos(a) * d;
        const y = h / 2 + Math.sin(a) * d;
        const r = w * (0.13 + rnd() * 0.16);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(255,255,255,.30)");
        g.addColorStop(0.5, "rgba(255,255,255,.16)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
    }, 128, 128, false);
  }
  if (name === "helipad") {
    return canvasTexture(name, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#454d52";
      c.beginPath(); c.arc(w / 2, h / 2, w * 0.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#eeeade";
      c.lineWidth = 9;
      c.beginPath();
      c.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#d6b66c";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#f5f2e8";
      c.fillRect(w * 0.34, h * 0.29, w * 0.075, h * 0.42);
      c.fillRect(w * 0.585, h * 0.29, w * 0.075, h * 0.42);
      c.fillRect(w * 0.34, h * 0.465, w * 0.32, h * 0.07);
    }, 256, 256, false);
  }
  return canvasTexture(name, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = Math.floor(rnd() * 40);
      c.fillStyle = "rgba(60,60,60," + (v / 1000) + ")";
      c.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    if (name === "paving") {
      c.strokeStyle = "rgba(80,75,65,.18)";
      c.lineWidth = 2;
      for (let i = 0; i <= 8; i++) {
        c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke();
        c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke();
      }
    } else if (name === "wood") {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? "rgba(80,50,25,.10)" : "rgba(255,255,255,.10)";
        c.fillRect(i * w / 16, 0, w / 16 - 2, h);
      }
    } else if (name === "water") {
      c.strokeStyle = "rgba(255,255,255,.22)";
      c.lineWidth = 2;
      for (let i = 0; i < 100; i++) {
        const x = rnd() * w, y = rnd() * h;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 12, y - 3, x + 20 + rnd() * 30, y);
        c.stroke();
      }
    } else if (name === "roof") {
      c.strokeStyle = "rgba(50,50,50,.10)";
      for (let i = 0; i < 8; i++) {
        c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke();
      }
    }
  }, 256, 256, true);
}

type Arch = [number, number, number, number];
type Batch = {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  parent: THREE.Object3D;
  matrices: THREE.Matrix4[];
  arch: number[];
  uvs: number[];
  levels: number[];
};

type Footprint = { x: number; z: number; w: number; d: number };

export type ArchitectureBuild = {
  env: EnvironmentId;
  cfg: FacilityConfig;
  explode: number;
  total: number;
  facility: THREE.Group;
  garage: THREE.Group | null;
};

export type ArchitectureFrame = {
  zoom: number;
  mode: CutawayMode;
  focus: THREE.Vector3 | null;
  focusLevel?: number;
  activeLevels?: number[];
  time: number;
  now: number;
  dt: number;
  night: boolean;
  emergency: EmergencyType;
  suiteFunction?: string;
  hazard: HazardPlacement;
  fn: PierceFunction;
  duration: number;
  camera: THREE.PerspectiveCamera;
  root: THREE.Group;
  width: number;
  height: number;
};

type Anchor = {
  position: THREE.Vector3;
  normal: THREE.Vector3;
  level: number;
  width: number;
  height: number;
};

// Plan-view half-beam of a modern cruise liner at longitudinal position x.
// Long parallel mid-body, rounded transom stern, and a fine pointed bow.
function hullHalf(x: number, length: number, beam: number) {
  const l = length / 2;
  const b = beam / 2;
  const u = Math.max(-1, Math.min(1, x / l));
  if (u < -0.84) {
    const t = (u + 1) / 0.16;
    return b * (0.62 + 0.38 * Math.sin(Math.min(1, t) * Math.PI / 2));
  }
  if (u <= 0.42) return b;
  const t = (u - 0.42) / 0.58;
  // Nearly straight taper to a fine point, with a slight convex sheer.
  return b * Math.pow(Math.max(0, 1 - t), 0.82) * (1 - 0.12 * t);
}

function hullShape(length: number, beam: number) {
  const l = length / 2;
  const s = new THREE.Shape();
  const n = 64;
  const xs: number[] = [];
  for (let i = 0; i <= n; i++) xs.push(-l + (2 * l * i) / n);
  s.moveTo(xs[0], -hullHalf(xs[0], length, beam));
  for (let i = 1; i <= n; i++) s.lineTo(xs[i], -hullHalf(xs[i], length, beam));
  for (let i = n; i >= 0; i--) s.lineTo(xs[i], hullHalf(xs[i], length, beam));
  s.closePath();
  return s;
}

const environmentMaps = new WeakMap<THREE.WebGLRenderer, { target: THREE.WebGLRenderTarget; users: number }>();

export function createArchitecturalVenues(scene: THREE.Scene, renderer: THREE.WebGLRenderer, reduced: boolean) {
  const group = new THREE.Group();
  group.name = "architectural-venues";

  const floorData = new Uint8Array(128 * 4);
  const floorTexture = new THREE.DataTexture(floorData, 128, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  floorTexture.magFilter = THREE.NearestFilter;
  floorTexture.minFilter = THREE.NearestFilter;
  floorTexture.generateMipmaps = false;
  floorTexture.needsUpdate = true;

  const uniforms = {
    uArchPeel: { value: 0 },
    uArchFloors: { value: floorTexture },
    uArchMotion: { value: reduced ? 0 : 1 },
    uArchCut: { value: 1000 },
    uArchBasementCut: { value: 0 },
    uArchPitch: { value: new THREE.Vector2(0.52, 0.46) },
  };

  let sharedEnvironment = environmentMaps.get(renderer);
  if (!sharedEnvironment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    sharedEnvironment = { target: pmrem.fromScene(room, 0.04), users: 0 };
    room.dispose();
    pmrem.dispose();
    environmentMaps.set(renderer, sharedEnvironment);
  }
  const ownedEnvironment = sharedEnvironment;
  ownedEnvironment.users++;
  const envTarget = ownedEnvironment.target;
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.48;

  const mobile = window.innerWidth < 800 || (navigator.hardwareConcurrency || 8) <= 4;
  let quality = mobile ? 0.6 : 1;

  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const legacyMaterials = new Set<THREE.Material>();
  const baseGeometries = new Map<string, THREE.BufferGeometry>();
  baseGeometries.set("box", new THREE.BoxGeometry(1, 1, 1));
  baseGeometries.set("plane", new THREE.PlaneGeometry(1, 1));
  baseGeometries.set("cyl", new THREE.CylinderGeometry(0.5, 0.5, 1, 24));
  baseGeometries.set("sphere", new THREE.SphereGeometry(0.5, 16, 12));
  baseGeometries.set("dome", new THREE.SphereGeometry(0.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2));
  baseGeometries.set("cone", new THREE.ConeGeometry(0.5, 1, 20));
  baseGeometries.set("cylLow", new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  baseGeometries.set("sphereLow", new THREE.SphereGeometry(0.5, 8, 6));

  let batches = new Map<string, Batch>();
  let customId = 0;
  let build: ArchitectureBuild | null = null;
  let peel = 0;
  let initialized = false;
  const floorVis = new Float32Array(128).fill(1);
  let cutLevel = 0;
  let lastNight: boolean | null = null;
  let parentOverride: THREE.Object3D | null = null;
  let builtMeshes: THREE.InstancedMesh[] = [];

  const patch = (material: THREE.Material) => {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
attribute vec4 aArch;
attribute vec2 aArchUv;
uniform float uArchPeel;
uniform sampler2D uArchFloors;
uniform float uArchMotion;
uniform float uArchBasementCut;
varying float vArchAlpha;
varying float vArchY;
varying float vArchBand;
`)
        .replace("#include <uv_vertex>", `#include <uv_vertex>
#ifdef USE_MAP
vMapUv *= aArchUv;
#endif
#ifdef USE_EMISSIVEMAP
vEmissiveMapUv *= aArchUv;
#endif
`)
        .replace("#include <project_vertex>", `
float archLevel = clamp(floor(aArch.x + 0.5), 0.0, 127.0);
float archFloor = texture2D(uArchFloors, vec2((archLevel + 0.5) / 128.0, 0.5)).r;
float archRole = aArch.y;
float archAlpha = 1.0;
vec3 archMove = vec3(0.0);
if (archRole > 0.5 && archRole < 1.5) {
  float front = (aArch.z + aArch.w) > 0.0 ? 1.0 : 0.0;
  float localPeel = front > 0.5 ? smoothstep(0.0, 0.82, uArchPeel) : smoothstep(0.12, 1.0, uArchPeel);
  archAlpha = (1.0 - localPeel) * mix(1.0, archFloor, uArchPeel);
  archMove = vec3(aArch.z * 0.65, 0.12 + 0.18 * front, aArch.w * 0.65) * localPeel * uArchMotion;
} else if (archRole > 1.5 && archRole < 2.5) {
  archAlpha = 1.0 - smoothstep(0.0, 0.85, uArchPeel);
  archMove = vec3(0.0, 1.15 * uArchPeel * uArchMotion, 0.0);
} else if (archRole > 2.5 && archRole < 3.5) {
  archAlpha = smoothstep(0.0, 0.65, uArchPeel) * archFloor;
  archMove = vec3(0.0, (1.0 - archFloor) * 0.65 * uArchMotion, 0.0);
} else if (archRole > 3.5 && archRole < 4.5) {
  archAlpha = 0.0;
} else if (archRole > 4.5 && archRole < 5.5) {
  archAlpha = 1.0 - smoothstep(0.0, 1.0, uArchPeel) * 0.88;
  archMove = vec3(aArch.z * 0.35, 0.35, aArch.w * 0.35) * uArchPeel * uArchMotion;
}
if (archRole > 5.5 && archRole < 6.5) {
  float front = (aArch.z + aArch.w) > 0.0 ? 1.0 : 0.0;
  float localPeel = front > 0.5 ? smoothstep(0.0, 0.82, uArchPeel) : smoothstep(0.12, 1.0, uArchPeel);
  archAlpha = 1.0 - localPeel;
  archMove = vec3(aArch.z * 0.65, 0.12 + 0.18 * front, aArch.w * 0.65) * localPeel * uArchMotion;
} else if (archRole > 6.5 && archRole < 7.5) {
  archAlpha = archFloor;
} else if (archRole > 7.5 && archRole < 8.5) {
  archAlpha = 1.0 - uArchBasementCut;
}
vArchAlpha = archAlpha;
vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
vArchY = mvPosition.y;
vArchBand = archRole > 5.5 && archRole < 6.5 ? 1.0 : 0.0;
mvPosition.xyz += archMove;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vArchAlpha;\nvarying float vArchY;\nvarying float vArchBand;\nuniform float uArchCut;\nuniform float uArchPeel;\nuniform vec2 uArchPitch;")
        .replace("#include <color_fragment>", `#include <color_fragment>
float archFragmentAlpha = vArchAlpha;
if (vArchBand > 0.5 && uArchCut < 999.0) {
  float podiumTop = 0.14 + 2.0 * uArchPitch.x;
  float bandFloor = vArchY < podiumTop
    ? floor((vArchY - 0.14 + 0.004) / uArchPitch.x)
    : 2.0 + floor((vArchY - podiumTop + 0.004) / uArchPitch.y);
  if (bandFloor > uArchCut + 0.5) archFragmentAlpha *= 1.0 - uArchPeel;
}
if (archFragmentAlpha < 0.008) discard;
diffuseColor.a *= archFragmentAlpha;
`);
    };
    material.customProgramCacheKey = () => "architectural-cutaway-v2";
    material.needsUpdate = true;
  };

  const materialFor = (name: string, role: number) => {
    const category = role === SITE ? "site" : role === INT ? "int" : role === SUB ? "sub" : role === GROUND_COVER ? "groundcut" : "ext";
    const key = name + ":" + category;
    const existing = materials.get(key);
    if (existing) return existing;
    const s = SPECS[name] ?? SPECS.concrete;
    const m = new THREE.MeshStandardMaterial({
      color: s.color,
      roughness: s.rough ?? 0.65,
      metalness: s.metal ?? 0,
      map: s.map ? getTexture(s.map) : null,
      emissive: new THREE.Color(s.emissive ?? 0),
      emissiveMap: s.emissiveMap ? getTexture(s.emissiveMap) : null,
      emissiveIntensity: s.emissiveMap ? 0.16 : s.emissive ? 0.5 : 0,
      transparent: category !== "site" || s.opacity !== undefined,
      opacity: s.opacity ?? 1,
      side: s.double ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (name === "heli") m.alphaTest = 0.5;
    m.userData.spec = name;
    m.userData.category = category;
    m.userData.baseOpacity = s.opacity ?? 1;
    patch(m);
    materials.set(key, m);
    lastNight = null;
    return m;
  };

  const dummy = new THREE.Object3D();
  // 125 above-ground floors use indices 0–124; the last three indices store B1–B3.
  const archIndex = (level: number) => build?.env === "building" && level < 0
    ? clamp(124 - Math.round(level), 125, 127)
    : clamp(Math.round(level), 0, 127);
  const visibilityAt = (level: number) => floorVis[archIndex(level)] ?? 1;

  const add = (
    geoKey: string, mat: string, role: number, level: number,
    x: number, y: number, z: number,
    sx: number, sy: number, sz: number,
    rot?: [number, number, number],
    dir?: [number, number],
    uv?: [number, number],
    customGeo?: THREE.BufferGeometry,
  ) => {
    const parent = parentOverride ?? group;
    const material = materialFor(mat, role);
    const key = parent.uuid + "|" + material.uuid + "|" + geoKey;
    let batch = batches.get(key);
    if (!batch) {
      batch = {
        geometry: customGeo ?? baseGeometries.get(geoKey)!,
        material, parent, matrices: [], arch: [], uvs: [], levels: [],
      };
      batches.set(key, batch);
    }
    dummy.position.set(x, y, z);
    dummy.rotation.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    batch.matrices.push(dummy.matrix.clone());
    batch.arch.push(archIndex(level), role, dir?.[0] ?? 0, dir?.[1] ?? 0);
    batch.uvs.push(uv?.[0] ?? 1, uv?.[1] ?? 1);
    batch.levels.push(level);
  };

  const box = (mat: string, role: number, lv: number, x: number, y: number, z: number, w: number, h: number, d: number,
    dir?: [number, number], rotY = 0, uv?: [number, number]) =>
    add("box", mat, role, lv, x, y, z, Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d), [0, rotY, 0], dir, uv);

  const cyl = (mat: string, role: number, lv: number, x: number, y: number, z: number, radius: number, h: number,
    radiusZ = radius) => add("cyl", mat, role, lv, x, y, z, radius * 2, h, radiusZ * 2);

  const custom = (geometry: THREE.BufferGeometry, mat: string, role: number, lv: number,
    x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rot?: [number, number, number], dir?: [number, number]) => {
    const key = "custom-" + customId++;
    add(key, mat, role, lv, x, y, z, sx, sy, sz, rot, dir, [1, 1], geometry);
  };

  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const beam = (mat: string, role: number, lv: number, a: THREE.Vector3, b: THREE.Vector3, thickness: number, dir?: [number, number]) => {
    const delta = b.clone().sub(a);
    const len = delta.length();
    if (len < 0.0001) return;
    add("box", mat, role, lv, 0, 0, 0, 1, 1, 1, undefined, dir);
    const parent = parentOverride ?? group;
    const batch = batches.get(parent.uuid + "|" + materialFor(mat, role).uuid + "|box")!;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    batch.matrices[batch.matrices.length - 1] = new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(thickness, len, thickness));
  };

  const Y = (lv: number) => build ? getLevelY(build.env, lv, build.explode, build.total) : 0.14;
  const H = (lv: number) => {
    if (!build) return 0.5;
    if (lv + 1 < build.total) return Y(lv + 1) - Y(lv);
    if (lv > 0) return Y(lv) - Y(lv - 1);
    return build.env === "daycare" ? 0.72 : 0.55;
  };

  const footprint = (lv: number): Footprint => {
    const b = build!;
    const n = b.total;
    if (b.env === "building") {
      if (lv < Math.min(3, n)) return { x: -1, z: 0.1, w: 4.84, d: 3.04 };
      const frac = lv / n;
      const sx = frac > 0.75 ? 0.76 : frac > 0.45 ? 0.88 : 1;
      const sz = frac > 0.75 ? 0.78 : frac > 0.45 ? 0.9 : 1;
      return { x: -1, z: 0.1, w: 2.79 * sx, d: 1.99 * sz };
    }
    if (b.env === "hospital") {
      return lv < 2
        ? { x: -0.6, z: 0, w: 3.72, d: 2.24 }
        : { x: -0.6, z: 0, w: 3.08, d: 1.88 };
    }
    if (b.env === "museum") return { x: -0.4, z: 0.1, w: 4.64, d: 2.24 };
    if (b.env === "daycare") {
      if (lv > 0) return { x: -0.1, z: -0.35, w: 3.44, d: 1.89 };
      if (b.cfg.daycareScale === "compact") return { x: -0.65, z: -0.1, w: 3.25, d: 2.65 };
      return { x: -1.06, z: 0, w: 3.55, d: 2.86 };
    }
    if (b.env === "ship") {
      const s = getShipScale(b.cfg.shipDecks);
      const L = s.baseLength;
      const frac = lv / Math.max(1, s.decks - 1);
      // Lower hull keeps the full length (and a slight forward rake at the bow).
      // Upper decks terrace back from the stern while the bow edge stays forward,
      // and the superstructure steps gently inward from lower to upper decks.
      const bow = L * (lv <= 1 ? 0.5 : 0.485 - Math.max(0, frac - 0.8) * 0.12);
      const sternPull = lv <= 1 ? 0 : 0.03 + 0.17 * Math.pow(frac, 1.15);
      const stern = -L * 0.5 + L * sternPull;
      const sz = frac > 0.84 ? 0.76 : frac > 0.66 ? 0.86 : frac > 0.42 ? 0.94 : 1;
      return { x: (bow + stern) / 2, z: 0, w: bow - stern, d: s.baseBeam * sz };
    }
    const r = b.cfg.arenaScale === "compact" ? 2.1 : b.cfg.arenaScale === "mega" ? 2.85 : 2.45;
    return { x: 0, z: 0, w: r * 2.3, d: r * 1.96 };
  };

  const tree = (x: number, z: number, scale = 1, y = 0.04) => {
    if (build?.env === "building") {
      add("cylLow", "concrete", SITE, 0, x, y + 0.035, z, 0.38 * scale, 0.07, 0.38 * scale);
      add("cylLow", "bark", SITE, 0, x, y + 0.22 * scale, z, 0.07 * scale, 0.4 * scale, 0.07 * scale);
      add("sphereLow", "leaf", SITE, 0, x, y + 0.52 * scale, z, 0.43 * scale, 0.55 * scale, 0.43 * scale);
      add("sphereLow", "leaf2", SITE, 0, x + 0.1 * scale, y + 0.66 * scale, z - 0.04 * scale, 0.29 * scale, 0.36 * scale, 0.3 * scale);
      return;
    }
    cyl("concrete", SITE, 0, x, y + 0.035, z, 0.19 * scale, 0.07);
    cyl("bark", SITE, 0, x, y + 0.22 * scale, z, 0.035 * scale, 0.4 * scale);
    add("sphere", "leaf", SITE, 0, x, y + 0.52 * scale, z, 0.43 * scale, 0.55 * scale, 0.43 * scale);
    add("sphere", "leaf2", SITE, 0, x + 0.1 * scale, y + 0.66 * scale, z - 0.04 * scale, 0.29 * scale, 0.36 * scale, 0.3 * scale);
  };

  const car = (x: number, z: number, mat = "navy", rot = 0, y = 0.06, role = SITE, lv = 0) => {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    box(mat, role, lv, x, y + 0.09, z, 0.23, 0.12, 0.46, undefined, rot);
    box("metal", role, lv, x, y + 0.18, z, 0.19, 0.1, 0.25, undefined, rot);
    for (const dx of [-0.115, 0.115]) for (const dz of [-0.14, 0.14]) {
      box("dark", role, lv, x + dx * cs + dz * sn, y + 0.045, z - dx * sn + dz * cs, 0.035, 0.09, 0.1, undefined, rot);
    }
  };

  const site = (cx: number, cz: number, w: number, d: number, hole?: Footprint) => {
    const ground = (mat: string, y: number, gw: number, gd: number, gh: number) => {
      if (!hole) {
        box(mat, SITE, 0, cx, y, cz, gw, gh, gd, undefined, 0, mat === "plaza" ? [w / 1.5, d / 1.5] : undefined);
        return;
      }
      const x0 = cx - gw / 2, x1 = cx + gw / 2, z0 = cz - gd / 2, z1 = cz + gd / 2;
      const hx0 = hole.x - hole.w / 2, hx1 = hole.x + hole.w / 2;
      const hz0 = hole.z - hole.d / 2, hz1 = hole.z + hole.d / 2;
      const piece = (a: number, b: number, c: number, e: number, role = SITE) => {
        if (b - a < 0.001 || e - c < 0.001) return;
        box(mat, role, 0, (a + b) / 2, y, (c + e) / 2, b - a, gh, e - c, undefined, 0,
          mat === "plaza" ? [(b - a) / 1.5, (e - c) / 1.5] : undefined);
      };
      piece(x0, hx0, z0, z1);
      piece(hx1, x1, z0, z1);
      piece(hx0, hx1, z0, hz0);
      piece(hx0, hx1, hz1, z1);
      piece(hx0, hx1, hz0, hz1, GROUND_COVER);
    };
    ground("base", -0.075, w, d, 0.15);
    ground("plaza", 0.012, w - 0.08, d - 0.08, 0.035);
    const front = cz + d / 2 - 0.43;
    box("asphalt", SITE, 0, cx, 0.038, front, w - 0.08, 0.025, 0.68);
    for (let x = cx - w / 2 + 0.3; x < cx + w / 2 - 0.2; x += 0.55) {
      box("marking", SITE, 0, x, 0.054, front, 0.27, 0.008, 0.025);
    }
    for (let i = 0; i < 6; i++) {
      box("marking", SITE, 0, cx - 0.3 + i * 0.12, 0.055, front, 0.065, 0.009, 0.58);
    }
    box("grass", SITE, 0, cx, 0.036, cz - d / 2 + 0.3, w - 0.3, 0.035, 0.38);
  };

  const parapet = (f: Footprint, y: number, mat: string, lv: number, role = ROOF) => {
    const h = 0.13;
    box(mat, role, lv, f.x, y + h / 2, f.z + f.d / 2, f.w + 0.06, h, 0.065);
    box(mat, role, lv, f.x, y + h / 2, f.z - f.d / 2, f.w + 0.06, h, 0.065);
    box(mat, role, lv, f.x + f.w / 2, y + h / 2, f.z, 0.065, h, f.d);
    box(mat, role, lv, f.x - f.w / 2, y + h / 2, f.z, 0.065, h, f.d);
  };

  const roof = (f: Footprint, y: number, lv: number, mat = "concrete") => {
    box("roof", ROOF, lv, f.x, y, f.z, f.w + 0.04, 0.07, f.d + 0.04, undefined, 0, [3, 2]);
    parapet(f, y + 0.025, mat, lv);
  };

  SPECS.heli = { color: 0xffffff, map: "helipad", rough: 0.8 };
  const helipad = (x: number, y: number, z: number, radius: number, lv: number) => {
    cyl("metal", ROOF, lv, x, y, z, radius + 0.04, 0.07);
    add("plane", "heli", ROOF, lv, x, y + 0.041, z, radius * 1.9, radius * 1.9, 1, [-Math.PI / 2, 0, 0]);
  };

  const penthouse = (x: number, y: number, z: number, w: number, d: number, lv: number) => {
    box("concrete", ROOF, lv, x, y + 0.18, z, w, 0.36, d);
    box("white", ROOF, lv, x, y + 0.375, z, w + 0.08, 0.045, d + 0.08);
    for (let i = 0; i < 5; i++) {
      box("metal", ROOF, lv, x, y + 0.07 + i * 0.052, z + d / 2 + 0.006, w * 0.78, 0.018, 0.015);
    }
    for (const dx of [-w * 0.25, w * 0.25]) {
      cyl("metal", ROOF, lv, x + dx, y + 0.44, z, Math.min(w, d) * 0.19, 0.1);
      cyl("dark", ROOF, lv, x + dx, y + 0.493, z, Math.min(w, d) * 0.14, 0.012);
    }
  };

  const shellFloor = (
    f: Footprint, lv: number, facade: string, trim: string,
    y = Y(lv), h = H(lv), role = EXT, detailed = true,
  ) => {
    const t = 0.055;
    const sides: { x: number; z: number; len: number; rot: number; dir: [number, number] }[] = [
      { x: f.x, z: f.z + f.d / 2, len: f.w, rot: 0, dir: [0, 1] },
      { x: f.x, z: f.z - f.d / 2, len: f.w, rot: Math.PI, dir: [0, -1] },
      { x: f.x + f.w / 2, z: f.z, len: f.d, rot: Math.PI / 2, dir: [1, 0] },
      { x: f.x - f.w / 2, z: f.z, len: f.d, rot: -Math.PI / 2, dir: [-1, 0] },
    ];
    for (const s of sides) {
      const bays = Math.max(1, Math.round(s.len / 0.28));
      add("plane", facade, role, lv, s.x, y + h / 2, s.z, s.len, h + 0.006, 1, [0, s.rot, 0], s.dir, [bays / 4, 1]);
      add("plane", trim, role, lv, s.x - s.dir[0] * 0.025, y + h / 2, s.z - s.dir[1] * 0.025,
        s.len, h + 0.006, 1, [0, s.rot + Math.PI, 0], s.dir);
      const alongX = s.dir[1] !== 0;
      box(trim, role, lv, s.x + s.dir[0] * 0.018, y + 0.025, s.z + s.dir[1] * 0.018,
        alongX ? s.len + 0.06 : t, Math.min(0.065, h * 0.2), alongX ? t : s.len + 0.06, s.dir);
      if (detailed) {
        const count = Math.max(2, Math.round(s.len / (build && build.total > 40 ? 0.95 : 0.56)));
        for (let j = 0; j <= count; j++) {
          const o = -s.len / 2 + (j / count) * s.len;
          box(trim, role, lv,
            s.x + (alongX ? o : 0) + s.dir[0] * 0.022,
            y + h / 2,
            s.z + (alongX ? 0 : o) + s.dir[1] * 0.022,
            alongX ? 0.025 : 0.045, h, alongX ? 0.045 : 0.025, s.dir);
        }
      }
    }
  };

  const canopy = (x: number, z: number, w: number, d: number, y: number, mat = "white", role = EXT, lv = 0) => {
    const dir: [number, number] = [0, Math.sign(z) || 1];
    box(mat, role, lv, x, y, z, w, 0.065, d, dir);
    box("metal", role, lv, x, y - 0.04, z, w - 0.06, 0.025, d - 0.06, dir);
    for (const dx of [-w / 2 + 0.09, w / 2 - 0.09]) {
      for (const dz of [-d / 2 + 0.09, d / 2 - 0.09]) {
        cyl(mat === "wood" ? "wood" : "metal", role, lv, x + dx, (y + 0.04) / 2, z + dz, 0.028, y - 0.04);
      }
    }
  };

  const interior = (f: Footprint, lv: number, kind: EnvironmentId) => {
    const y = Y(lv);
    const h = H(lv);
    const wallH = Math.min(0.2, h * 0.42);
    box("floor", INT, lv, f.x, y + 0.005, f.z, f.w - 0.04, 0.075, f.d - 0.04);
    box("partition", INT, lv, f.x, y + 0.075, f.z - f.d / 2 + 0.035, f.w, 0.1, 0.045);
    box("partition", INT, lv, f.x - f.w / 2 + 0.035, y + 0.075, f.z, 0.045, 0.1, f.d);
    box("corridor", INT, lv, f.x, y + 0.047, f.z, f.w - 0.12, 0.012, Math.min(0.42, f.d * 0.23));
    box("corridor", INT, lv, f.x, y + 0.048, f.z, Math.min(0.38, f.w * 0.15), 0.012, f.d - 0.12);

    const rooms = f.w > 3.5 ? 4 : 3;
    const corridor = Math.min(0.42, f.d * 0.23);
    for (const side of [-1, 1]) {
      const roomD = (f.d - corridor) / 2 - 0.08;
      const rz = f.z + side * (corridor / 2 + roomD / 2);
      for (let j = 0; j < rooms; j++) {
        const rw = (f.w - 0.16) / rooms;
        const rx = f.x - f.w / 2 + 0.08 + rw * (j + 0.5);
        if (j > 0) {
          box("partition", INT, lv, rx - rw / 2, y + 0.045 + wallH / 2, rz, 0.035, wallH, roomD);
        }
        box("partition", INT, lv, rx - rw * 0.22, y + 0.045 + wallH / 2,
          f.z + side * corridor / 2, rw * 0.52, wallH, 0.035);

        if (kind === "hospital") {
          box("white", INT, lv, rx, y + 0.1, rz, Math.min(0.24, rw * 0.45), 0.09, Math.min(0.4, roomD * 0.7));
          box("copper", INT, lv, rx, y + 0.15, rz + 0.04, Math.min(0.23, rw * 0.43), 0.025, Math.min(0.25, roomD * 0.45));
        } else if (kind === "museum") {
          box("limestone", INT, lv, rx, y + 0.1, rz, rw * 0.38, 0.12, roomD * 0.32);
          box(j % 2 ? "bronze" : "copper", INT, lv, rx, y + 0.21, rz, rw * 0.18, 0.12, roomD * 0.18);
        } else {
          box(kind === "daycare" ? "wood" : "furniture", INT, lv, rx, y + 0.115, rz, Math.min(0.38, rw * 0.5), 0.035, Math.min(0.22, roomD * 0.4));
          box("metal", INT, lv, rx, y + 0.075, rz, 0.04, 0.07, 0.04);
          box(kind === "daycare" ? "sage" : "seat", INT, lv, rx, y + 0.085, rz + side * roomD * 0.28,
            Math.min(0.18, rw * 0.3), 0.07, 0.12);
        }
      }
    }
    for (const side of [-1, 1]) {
      const sx = f.x + side * (f.w / 2 - 0.25);
      const sz = f.z - f.d / 2 + 0.28;
      box("dark", INT, lv, sx, y + 0.052, sz, 0.34, 0.025, 0.4);
      for (let k = 0; k < 5; k++) {
        box("concrete", INT, lv, sx, y + 0.07 + k * 0.018, sz - 0.15 + k * 0.075, 0.29, 0.025 + k * 0.036, 0.072);
      }
    }
  };

  let garageConnector: THREE.Mesh | null = null;
  const connectorA = new THREE.Vector3();
  const connectorB = new THREE.Vector3();
  const connectorDir = new THREE.Vector3();
  const connectorUp = new THREE.Vector3(0, 1, 0);

  const updateGarageConnector = () => {
    if (!garageConnector || !build?.garage) return;
    const g = build.garage.position;
    connectorA.set(0.55, Y(-1) + 0.08, 0.65);
    // Choose the building edge facing the garage.
    const dx = g.x + 1, dz = g.z - 0.1;
    if (Math.abs(dx) / 2.42 > Math.abs(dz) / 1.52) {
      connectorA.set(-1 + Math.sign(dx || 1) * 2.35, Y(-1) + 0.08, 0.65);
    } else {
      connectorA.set(-0.45, Y(-1) + 0.08, 0.1 + Math.sign(dz || 1) * 1.45);
    }
    connectorB.set(g.x, 0.16, g.z);
    connectorDir.subVectors(connectorB, connectorA);
    const len = Math.max(0.001, connectorDir.length());
    garageConnector.position.copy(connectorA).add(connectorB).multiplyScalar(0.5);
    garageConnector.quaternion.setFromUnitVectors(connectorUp, connectorDir.normalize());
    garageConnector.scale.set(0.48, len, 0.09);
  };

  const buildBasements = () => {
    const b = build!;
    const f = footprint(0);
    const back = f.z - f.d / 2;
    const left = f.x - f.w / 2;
    for (let lv = -3; lv <= -1; lv++) {
      const y = Y(lv);
      const h = lv === -1 ? -0.15 - y : Y(lv + 1) - y;
      box("subFloor", SUB, lv, f.x, y, f.z, f.w, 0.09, f.d);
      box("subAccent", SUB, lv, f.x, y + 0.005, f.z + f.d / 2 + 0.012, f.w + 0.03, 0.035, 0.025);
      box("subWall", SUB, lv, f.x, y + h / 2, back + 0.035, f.w, h, 0.07);
      box("subWall", SUB, lv, left + 0.035, y + h / 2, f.z, 0.07, h, f.d);
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
        box("subWall", SUB, lv, f.x + sx * (f.w / 2 - 0.08), y + h / 2, f.z + sz * (f.d / 2 - 0.08), 0.1, h, 0.1);
      }
      box("corridor", SUB, lv, f.x, y + 0.052, f.z + 0.05, f.w - 0.2, 0.015, 0.42);
      box("lamp", SUB, lv, f.x, y + h - 0.07, back + 0.08, f.w - 0.5, 0.025, 0.025);

      // Continuous stair and elevator cores connect every basement to 1F.
      const coreH = Y(lv + 1) - y;
      for (const [sx, sz] of [[-2.05, -0.65], [0.05, -0.65]]) {
        for (let k = 0; k < 5; k++) {
          box("concrete", SUB, lv, sx, y + 0.07 + (k + 0.5) * coreH / 6, sz - 0.18 + k * 0.09,
            0.32, 0.045, 0.1);
        }
        beam("bronze", SUB, lv, V(sx + 0.18, y + 0.15, sz - 0.23), V(sx + 0.18, y + coreH, sz + 0.23), 0.025);
      }
      box("metal", SUB, lv, -1, y + coreH / 2, -0.55, 0.42, coreH, 0.3);
      box("vault", SUB, lv, -1, y + Math.min(h, coreH) * 0.43, -0.39, 0.3, Math.min(h, coreH) * 0.72, 0.025);
      box("subAccent", SUB, lv, -1, y + Math.min(h, coreH) * 0.85, -0.37, 0.36, 0.025, 0.025);

      if (lv === -1) {
        for (let k = 0; k < 7; k++) {
          const x = -3.05 + k * 0.65;
          box("marking", SUB, lv, x - 0.3, y + 0.052, 1.12, 0.018, 0.008, 0.65);
          if (k !== 3) car(x, 1.12, ["navy", "white", "red", "white", "copper", "navy", "white"][k], 0, y + 0.05, SUB, lv);
        }
        for (const x of [0.65, 1.05]) car(x, -0.65, "navy", 0, y + 0.05, SUB, lv);
      } else if (lv === -2) {
        for (let k = 0; k < 3; k++) {
          const x = -2.85 + k * 0.72;
          box("copper", SUB, lv, x, y + 0.17, 0.95, 0.52, 0.25, 0.48);
          add("cylLow", "dark", SUB, lv, x, y + 0.305, 0.95, 0.3, 0.025, 0.3);
          add("cylLow", "metal", SUB, lv, x, y + 0.325, 0.95, 0.08, 0.025, 0.08);
        }
        for (const x of [0.55, 1.05]) {
          add("cylLow", "vault", SUB, lv, x, y + h * 0.43, -0.65, 0.34, h * 0.7, 0.34);
        }
        beam("copper", SUB, lv, V(-3.2, y + h * 0.72, -1.25), V(1.25, y + h * 0.72, -1.25), 0.09);
        beam("metal", SUB, lv, V(-3.2, y + h * 0.52, -1.25), V(1.25, y + h * 0.52, -1.25), 0.06);
        beam("copper", SUB, lv, V(1.2, y + h * 0.72, -1.25), V(1.2, y + h * 0.72, 1.25), 0.09);
      } else {
        for (const x of [-2.65, 0.75]) {
          box("vault", SUB, lv, x, y + h * 0.43, 0.95, 1.05, h * 0.76, 0.85);
          box("dark", SUB, lv, x, y + h * 0.43, 1.385, 0.65, h * 0.6, 0.025);
          add("cylLow", "bronze", SUB, lv, x, y + h * 0.43, 1.41, 0.25, 0.035, 0.25, [Math.PI / 2, 0, 0]);
          box("subAccent", SUB, lv, x, y + h * 0.43, 1.435, 0.3, 0.025, 0.025);
        }
        for (let k = 0; k < 4; k++) {
          box("wood", SUB, lv, -2.9 + k * 0.48, y + 0.16, -1.1, 0.38, 0.23, 0.4);
          if (k % 2 === 0) box("bronze", SUB, lv, -2.9 + k * 0.48, y + 0.34, -1.1, 0.3, 0.13, 0.32);
        }
        for (let k = 0; k < 8; k++) {
          box(k % 2 ? "dark" : "subAccent", SUB, lv, -2.2 + k * 0.3, y + 0.055, 0.4, 0.3, 0.012, 0.08);
        }
      }
    }
    box("subWall", SUB, -3, f.x, Y(-3) - 0.1, f.z, f.w + 0.12, 0.12, f.d + 0.12);

    if (b.garage && b.cfg.garageEnabled) {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      geometry.setAttribute("aArch", new THREE.BufferAttribute(new Float32Array(Array.from({ length: geometry.getAttribute("position").count }, () => [archIndex(-1), SUB, 0, 0]).flat()), 4));
      geometry.setAttribute("aArchUv", new THREE.BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 2).fill(1), 2));
      garageConnector = new THREE.Mesh(geometry, materialFor("subAccent", SUB));
      garageConnector.name = "basement-garage-connector";
      group.add(garageConnector);
      updateGarageConnector();
    }
  };

  const ambulanceLights: THREE.Mesh[] = [];

  const buildHighRise = () => {
    const b = build!;
    const n = b.total;
    const side = b.cfg.garageSide;
    const minX = side === "west" && b.cfg.garageEnabled ? -6.8 : -5.2;
    const maxX = 4.9;
    const minZ = side === "north" && b.cfg.garageEnabled ? -5.2 : -3.25;
    const maxZ = side === "south" && b.cfg.garageEnabled ? 5.5 : 3.35;
    site((minX + maxX) / 2, (minZ + maxZ) / 2, maxX - minX, maxZ - minZ, footprint(0));
    buildBasements();

    for (let i = 0; i < n; i++) {
      const f = footprint(i);
      const podium = i < 3;
      let bandEnd = i;
      if (podium) {
        shellFloor(f, i, "hospital", "limestone", Y(i), H(i), EXT, n <= 12);
        if (n > 12) {
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            box("limestone", EXT, i, f.x + sx * f.w / 2, Y(i) + H(i) / 2, f.z + sz * f.d / 2, 0.07, H(i), 0.07, [sx, sz]);
          }
        }
      } else {
        const limit = n <= 12 ? 1 : n <= 25 ? 3 : n <= 50 ? 5 : 10;
        let end = i;
        while (end + 1 < n && end - i + 1 < limit && Math.abs(footprint(end + 1).w - f.w) < 0.01) end++;
        bandEnd = end;
        const y = Y(i);
        const height = Y(end) + H(end) - y;
        const count = end - i + 1;
        const sides: { x: number; z: number; len: number; rot: number; dir: [number, number] }[] = [
          { x: f.x, z: f.z + f.d / 2, len: f.w, rot: 0, dir: [0, 1] },
          { x: f.x, z: f.z - f.d / 2, len: f.w, rot: Math.PI, dir: [0, -1] },
          { x: f.x + f.w / 2, z: f.z, len: f.d, rot: Math.PI / 2, dir: [1, 0] },
          { x: f.x - f.w / 2, z: f.z, len: f.d, rot: -Math.PI / 2, dir: [-1, 0] },
        ];
        for (const s of sides) {
          const bays = Math.max(1, Math.round(s.len / 0.28));
          add("plane", "towerGlass", BAND, i, s.x, y + height / 2, s.z, s.len, height, 1,
            [0, s.rot, 0], s.dir, [bays / 4, count]);
          const alongX = s.dir[1] !== 0;
          const fins = n <= 12 ? Math.max(2, Math.round(s.len / 0.56)) : 2;
          for (let j = 0; j <= fins; j++) {
            const o = -s.len / 2 + (j / fins) * s.len;
            box("white", BAND, i,
              s.x + (alongX ? o : 0) + s.dir[0] * 0.022,
              y + height / 2,
              s.z + (alongX ? 0 : o) + s.dir[1] * 0.022,
              alongX ? 0.025 : 0.045, height, alongX ? 0.045 : 0.025, s.dir);
          }
          if (n <= 12) {
            for (let k = i; k <= end; k++) {
              box("white", EXT, k, s.x + s.dir[0] * 0.018, Y(k) + 0.025, s.z + s.dir[1] * 0.018,
                alongX ? s.len + 0.06 : 0.055, Math.min(0.065, H(k) * 0.2), alongX ? 0.055 : s.len + 0.06, s.dir);
            }
          } else {
            box("white", BAND, i, s.x + s.dir[0] * 0.018, y + 0.012, s.z + s.dir[1] * 0.018,
              alongX ? s.len + 0.06 : 0.055, Math.min(0.035, H(i) * 0.25), alongX ? 0.055 : s.len + 0.06, s.dir);
          }
        }
      }
      i = bandEnd;
      if (i < n - 1) {
        const next = footprint(i + 1);
        if (Math.abs(next.w - f.w) > 0.01) {
          roof(f, Y(i) + H(i), i, "limestone");
          if (podium && i === 2) {
            box("wood", ROOF, i, 0.65, Y(i) + H(i) + 0.045, 1.25, 1.35, 0.025, 0.55);
            box("pool", ROOF, i, 0.65, Y(i) + H(i) + 0.062, 1.25, 1.12, 0.02, 0.4);
          }
        }
      }
    }
    const top = n - 1;
    const f = footprint(top);
    const ry = Y(top) + H(top);
    roof(f, ry, top, "white");
    penthouse(f.x - f.w * 0.22, ry + 0.04, f.z - f.d * 0.18, Math.min(0.95, f.w * 0.36), f.d * 0.4, top);
    helipad(f.x + f.w * 0.22, ry + 0.09, f.z + f.d * 0.08, Math.min(0.48, f.d * 0.34), top);
    box("wood", ROOF, top, f.x - f.w * 0.22, ry + 0.05, f.z + f.d * 0.3, f.w * 0.32, 0.025, f.d * 0.22);

    // Ground-level glazed lobby and projecting entrance canopy.
    const ground = footprint(0);
    const front = ground.z + ground.d / 2;
    box("skylight", EXT, 0, -1, 0.39, front + 0.035, 1.65, 0.5, 0.035, [0, 1]);
    for (let j = 0; j <= 4; j++) {
      box("bronze", EXT, 0, -1.82 + j * 0.41, 0.39, front + 0.06, 0.035, 0.52, 0.04, [0, 1]);
    }
    canopy(-1, front + 0.43, 2.15, 0.9, 0.7, "white");
    box("canopyGlass", EXT, 0, -1, 0.745, front + 0.43, 1.95, 0.025, 0.72, [0, 1]);
    for (let j = 0; j < 3; j++) {
      box("limestone", SITE, 0, -1, 0.055 + j * 0.025, front + 1.02 - j * 0.12, 2.3 - j * 0.12, 0.05 + j * 0.05, 0.3);
    }
    canopy(-1, ground.z - ground.d / 2 - 0.4, 2.1, 0.8, 0.62, "bronze");

    if (b.garage && b.cfg.garageEnabled) {
      parentOverride = b.garage;
      const decks = Math.max(1, Math.min(8, b.cfg.garageDecks));
      for (let i = 0; i < decks; i++) {
        const y = Y(i);
        const h = H(i);
        const gf = { x: 0, z: 0, w: 2.16, d: 2.16 };
        shellFloor(gf, i, "garageFacade", "concrete", y, h, EXT, false);
        box("concrete", INT, i, 0, y + 0.005, 0, 2.1, 0.08, 2.1);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          box("limestone", EXT, i, sx * 1.07, y + h / 2, sz * 1.07, 0.12, h, 0.12, [sx, sz]);
        }
        for (const s of [-1, 1]) {
          for (let k = 0; k < 3; k++) {
            box("limestone", EXT, i, 0, y + h * (0.25 + k * 0.22), s * 1.105, 2.16, 0.045, 0.07, [0, s]);
            box("limestone", EXT, i, s * 1.105, y + h * (0.25 + k * 0.22), 0, 0.07, 0.045, 2.16, [s, 0]);
          }
        }
        for (let k = 0; k < 4; k++) {
          const x = -0.72 + k * 0.48;
          box("marking", INT, i, x - 0.22, y + 0.05, -0.55, 0.018, 0.008, 0.55);
          if ((k + i) % 3 !== 0) car(x, -0.55, k % 2 ? "white" : "navy", 0, y + 0.05, INT, i);
        }
        add("box", "corridor", INT, i, 0.65, y + h * 0.45, 0.45, 0.48, 0.045, 0.9,
          [-Math.atan2(h * 0.8, 0.9), 0, 0]);
      }
      const gy = Y(decks - 1) + H(decks - 1);
      roof({ x: 0, z: 0, w: 2.16, d: 2.16 }, gy, decks - 1, "concrete");
      for (let k = 0; k < 4; k++) {
        const x = -0.72 + k * 0.48;
        box("marking", ROOF, decks - 1, x - 0.23, gy + 0.041, -0.5, 0.02, 0.01, 0.6);
        if (k !== 2) car(x, -0.5, k % 2 ? "red" : "white", 0, gy + 0.04, ROOF, decks - 1);
      }
      box("concrete", ROOF, decks - 1, -0.65, gy + 0.2, 0.65, 0.4, 0.4, 0.42);
      // Sloped entrance ramp at the front of the garage.
      add("box", "asphalt", SITE, 0, 0.45, 0.12, 1.48, 0.65, 0.06, 0.85, [0.16, 0, 0]);
      for (const x of [0.09, 0.81]) {
        add("box", "concrete", SITE, 0, x, 0.19, 1.48, 0.06, 0.16, 0.85, [0.16, 0, 0]);
      }
      box("dark", EXT, 0, 0.45, 0.32, 1.12, 0.66, 0.4, 0.025, [0, 1]);
      box("bronze", EXT, 0, 0.45, 0.55, 1.25, 0.85, 0.06, 0.35, [0, 1]);
      parentOverride = null;
    }

    for (const [x, z] of [[-3.1, 2.15], [-2.35, 2.15], [0.35, 2.15], [1.15, 2.15], [-4.7, 1.5], [-4.7, 0.5], [1.9, -2.3], [0.8, -2.3], [-2.7, -2.4]]) {
      if (b.garage) {
        const dx = Math.abs(x - b.garage.position.x), dz = Math.abs(z - b.garage.position.z);
        if (dx < 1.45 && dz < 1.8) continue;
      }
      tree(x, z, 0.9);
    }
    car(-3.8, maxZ - 0.43, "white", Math.PI / 2);
    car(2.3, maxZ - 0.43, "navy", -Math.PI / 2);
  };

  const buildHospital = () => {
    const b = build!;
    const n = b.total;
    site(0, 0, 9.4, 6.5);
    for (let i = 0; i < n; i++) {
      const f = footprint(i);
      shellFloor(f, i, "hospital", "white");
      interior(f, i, "hospital");
      if (i === 1 && n > 2) roof(f, Y(i) + H(i), i, "white");
      // Sunlit vertical atrium on the front facade.
      box("skylight", EXT, i, f.x + 0.15, Y(i) + H(i) / 2, f.z + f.d / 2 + 0.09,
        0.85, H(i) + 0.005, 0.16, [0, 1]);
      for (const dx of [-0.43, 0, 0.43]) {
        box("white", EXT, i, f.x + 0.15 + dx, Y(i) + H(i) / 2, f.z + f.d / 2 + 0.18,
          0.035, H(i), 0.04, [0, 1]);
      }
    }
    const top = n - 1;
    const f = footprint(top);
    const ry = Y(top) + H(top);
    roof(f, ry, top, "white");
    penthouse(f.x - 0.95, ry + 0.04, -0.35, 0.72, 0.65, top);
    box("concrete", ROOF, top, f.x + 0.35, ry + 0.12, 0, 1.55, 0.18, 1.55);
    helipad(f.x + 0.35, ry + 0.25, 0, 0.7, top);

    const wings = [
      { x: -3.04, z: 0.65, w: 1.16, d: 1.44 },
      { x: 1.63, z: 0.55, w: 0.74, d: 1.34 },
      { x: -0.6, z: -1.65, w: 2.6, d: 1.05 },
    ];
    wings.forEach((w, idx) => {
      const levels = idx === 2 ? Math.min(3, n) : 2;
      for (let i = 0; i < levels; i++) {
        shellFloor(w, i, "hospital", "limestone", Y(i), H(i));
        if (idx === 2 || i > 0) interior(w, i, "hospital");
        else box("floor", INT, i, w.x, Y(i) + 0.01, w.z, w.w - 0.05, 0.07, w.d - 0.05);
      }
      const topW = Y(levels - 1) + H(levels - 1);
      roof(w, topW, levels - 1, "white");
      box("skylight", ROOF, levels - 1, w.x, topW + 0.07, w.z, w.w * 0.55, 0.08, w.d * 0.45);
    });

    // Ambulance drop-off.
    canopy(-3.35, 1.83, 1.65, 0.95, 0.72, "white");
    box("red", EXT, 0, -3.35, 0.72, 2.315, 1.65, 0.1, 0.025, [0, 1]);
    box("asphalt", SITE, 0, -3.35, 0.052, 1.9, 1.9, 0.025, 1.3);
    for (const x of [-3.75, -3.0]) {
      box("white", SITE, 0, x, 0.23, 1.85, 0.28, 0.32, 0.62);
      box("skylight", SITE, 0, x, 0.28, 2.165, 0.23, 0.13, 0.015);
      box("red", SITE, 0, x + 0.143, 0.22, 1.85, 0.012, 0.055, 0.6);
      box("red", SITE, 0, x - 0.143, 0.22, 1.85, 0.012, 0.055, 0.6);
    }
    // Main entrance and visitor parking.
    canopy(0.0, 1.52, 1.35, 0.8, 0.64, "copper");
    const vg = { x: 2.95, z: 0.1, w: 1.8, d: 1.9 };
    for (let i = 0; i < 3; i++) shellFloor(vg, i, "garageFacade", "concrete", 0.06 + i * 0.39, 0.39, ANNEX, false);
    roof(vg, 1.23, 2, "concrete");

    for (const [x, z] of [[-4.25, -1.7], [-4.25, -0.6], [-2.6, -2.1], [1.4, -2.1], [2.5, -2.1], [4.1, -1.5], [1.3, 2.0], [2.2, 2.0], [3.8, 1.9], [-1.5, 2.0]]) tree(x, z, 0.85);
    car(1.8, 2.82, "white", Math.PI / 2);
  };

  const buildArena = () => {
    const b = build!;
    const r = b.cfg.arenaScale === "compact" ? 2.1 : b.cfg.arenaScale === "mega" ? 2.85 : 2.45;
    const rx = r * 1.16, rz = r * 0.99;
    site(0, 0, rx * 2 + 2.5, rz * 2 + 2.5);
    const segments = 48;
    const base = Y(0);
    const top = Y(2) + H(2);

    for (let lv = 0; lv < 3; lv++) {
      const y = Y(lv), h = H(lv);
      const taper0 = 0.9 + lv * 0.035;
      const taper1 = 0.9 + (lv + 1) * 0.035;
      for (let j = 0; j < segments; j++) {
        const a0 = j / segments * Math.PI * 2;
        const a1 = (j + 1) / segments * Math.PI * 2;
        const a = (a0 + a1) / 2;
        const x0 = Math.cos(a0) * rx, z0 = Math.sin(a0) * rz;
        const x1 = Math.cos(a1) * rx, z1 = Math.sin(a1) * rz;
        const len = Math.hypot(x1 - x0, z1 - z0);
        const dir: [number, number] = [Math.cos(a), Math.sin(a)];
        const rot = -a + Math.PI / 2;
        // Plane rotation: rotating +z normal by theta around y gives (sin theta, cos theta).
        const planeRot = Math.atan2(Math.cos(a), Math.sin(a));
        void rot;
        const scale = (taper0 + taper1) / 2;
        add("plane", lv === 0 ? "stoneFacade" : "hospital", EXT, lv,
          Math.cos(a) * rx * scale, y + h / 2, Math.sin(a) * rz * scale,
          len * scale + 0.015, h + 0.015, 1, [0, planeRot, 0], dir, [0.25, 1]);
        add("plane", "concrete", EXT, lv,
          Math.cos(a) * (rx * scale - 0.025), y + h / 2, Math.sin(a) * (rz * scale - 0.025),
          len * scale + 0.015, h + 0.015, 1, [0, planeRot + Math.PI, 0], dir);
        beam("limestone", EXT, lv,
          V(Math.cos(a0) * rx * taper0, y + h, Math.sin(a0) * rz * taper0),
          V(Math.cos(a1) * rx * taper0, y + h, Math.sin(a1) * rz * taper0), 0.09, dir);
        if (j % 2 === 0) {
          beam("white", EXT, lv,
            V(Math.cos(a0) * (rx * taper0 + 0.06), y, Math.sin(a0) * (rz * taper0 + 0.06)),
            V(Math.cos(a0 + 0.035) * (rx * taper1 + 0.1), y + h, Math.sin(a0 + 0.035) * (rz * taper1 + 0.1)),
            0.105, dir);
        }
      }

      // Tiered seating and concourse revealed in the cutaway.
      for (let j = 0; j < 32; j++) {
        const a = (j + 0.5) / 32 * Math.PI * 2;
        for (let row = 0; row < 3; row++) {
          const rr = r * (0.53 + lv * 0.15 + row * 0.045);
          const len = 2 * Math.PI * rr / 32;
          const aisle = j % 8 === 0;
          box(aisle ? "corridor" : (lv === 1 ? "seat2" : "seat"), INT, lv,
            Math.cos(a) * rr, y + 0.08 + row * 0.07, Math.sin(a) * rr * 0.85,
            len * 0.96, 0.1 + row * 0.1, 0.13,
            undefined, -a + Math.PI / 2);
        }
        const cr = r * (0.73 + lv * 0.16);
        box("floor", INT, lv, Math.cos(a) * cr, y + 0.015, Math.sin(a) * cr * 0.85,
          2 * Math.PI * cr / 32 + 0.03, 0.07, 0.3, undefined, -a + Math.PI / 2);
      }
    }

    // Curved annular roof canopy.
    const roofSegments = 64;
    const positions: number[] = [];
    const indices: number[] = [];
    const rings = 6;
    for (let k = 0; k <= rings; k++) {
      const t = k / rings;
      const inner = 0.48;
      const radial = inner + (1.06 - inner) * t;
      const yy = top + 0.12 + Math.sin(t * Math.PI) * 0.38 + (1 - t) * 0.12;
      for (let j = 0; j <= roofSegments; j++) {
        const a = j / roofSegments * Math.PI * 2;
        positions.push(Math.cos(a) * rx * radial, yy, Math.sin(a) * rz * radial);
      }
    }
    for (let k = 0; k < rings; k++) for (let j = 0; j < roofSegments; j++) {
      const a = k * (roofSegments + 1) + j;
      const c = a + roofSegments + 1;
      indices.push(a, c, a + 1, a + 1, c, c + 1);
    }
    const canopyGeo = new THREE.BufferGeometry();
    canopyGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    canopyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
    canopyGeo.setIndex(indices);
    canopyGeo.computeVertexNormals();
    SPECS.stadiumRoof = { color: 0xe8e6dd, night: 0x858a90, rough: 0.48, metal: 0.15, double: true };
    custom(canopyGeo, "stadiumRoof", ROOF, 2);
    for (let j = 0; j < 24; j++) {
      const a = j / 24 * Math.PI * 2;
      for (let k = 0; k < rings; k++) {
        const p = (kk: number) => {
          const t = kk / rings;
          const radial = 0.48 + (1.06 - 0.48) * t;
          return V(Math.cos(a) * rx * radial, top + 0.135 + Math.sin(t * Math.PI) * 0.38 + (1 - t) * 0.12, Math.sin(a) * rz * radial);
        };
        beam("metal", ROOF, 2, p(k), p(k + 1), 0.025);
      }
    }

    // Field markings remain visible through the open stadium roof.
    box("field", SITE, 0, 0, base + 0.01, 0, r * 1.12, 0.08, r * 0.7);
    for (let j = 0; j < 8; j++) {
      if (j % 2 === 0) box("playGreen", SITE, 0, -r * 0.49 + j * r * 0.14, base + 0.053, 0, r * 0.14, 0.005, r * 0.66);
    }
    const fw = r * 1.0, fd = r * 0.58;
    box("marking", SITE, 0, 0, base + 0.06, -fd / 2, fw, 0.008, 0.018);
    box("marking", SITE, 0, 0, base + 0.06, fd / 2, fw, 0.008, 0.018);
    box("marking", SITE, 0, -fw / 2, base + 0.06, 0, 0.018, 0.008, fd);
    box("marking", SITE, 0, fw / 2, base + 0.06, 0, 0.018, 0.008, fd);
    box("marking", SITE, 0, 0, base + 0.06, 0, 0.018, 0.008, fd);
    const circle = new THREE.RingGeometry(r * 0.13, r * 0.13 + 0.018, 40);
    custom(circle, "marking", SITE, 0, 0, base + 0.065, 0, 1, 1, 1, [-Math.PI / 2, 0, 0]);

    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (rx + 0.55), z = sz * (rz + 0.35);
      const height = top + 1.05;
      cyl("metal", SITE, 0, x, height / 2, z, 0.055, height);
      cyl("concrete", SITE, 0, x, 0.12, z, 0.15, 0.2);
      const rot = Math.atan2(-x, -z);
      box("dark", SITE, 0, x, height, z, 0.65, 0.36, 0.1, undefined, rot);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const dx = -0.23 + i * 0.153;
        box("lamp", SITE, 0, x + Math.cos(rot) * dx + Math.sin(rot) * 0.056,
          height - 0.08 + j * 0.16, z - Math.sin(rot) * dx + Math.cos(rot) * 0.056,
          0.11, 0.1, 0.025, undefined, rot);
      }
    }
    // Entry concourse and steps.
    for (let j = 0; j < 3; j++) {
      box("limestone", SITE, 0, 0, 0.06 + j * 0.035, rz + 0.35 - j * 0.12, 1.8, 0.06 + j * 0.07, 0.35);
    }
    box("bronze", EXT, 0, 0, Y(0) + H(0) + 0.02, rz * 0.94 + 0.2, 1.9, 0.12, 0.55, [0, 1]);
    for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) {
      tree(sx * (rx + 0.65), -rz * 0.45 + j * rz * 0.45, 0.8);
    }
    car(-rx * 0.6, rz + 0.82, "white", Math.PI / 2);
    car(rx * 0.65, rz + 0.82, "navy", Math.PI / 2);
  };

  const hull = (length: number, beamWidth: number, depth: number) => {
    const g = new THREE.ExtrudeGeometry(hullShape(length, beamWidth), { depth, bevelEnabled: false, curveSegments: 16 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -depth / 2, 0);
    return g;
  };

  const buildShip = () => {
    const b = build!;
    const s = getShipScale(b.cfg.shipDecks);
    const L = s.baseLength, B = s.baseBeam;
    const n = s.decks;
    const docked = b.cfg.shipDocked;
    const pierZ = B * 0.55 + 1.15;
    const pierLen = Math.max(12, L + 3.4);
    const waterW = Math.max(16, L + 6.5);
    const waterD = docked ? Math.max(10, B + 8.2) : Math.max(8, B + 6);
    box("water", SITE, 0, 0, -0.015, docked ? 0.55 : 0, waterW, 0.05, waterD, undefined, 0, [5, 3]);

    // Deep navy lower hull, crisp boot-top stripe at the waterline, white topsides.
    // The lower hull stops short of the deck bow so the stem rakes forward as it rises.
    const hullBottom = -0.16;
    const lowerShift = -L * 0.035;
    custom(hull(L * 0.93, B * 0.97, 0.40), "navy", EXT, 0, lowerShift, hullBottom + 0.20, 0);
    custom(hull(L * 0.945, B * 0.995, 0.03), "red", EXT, 0, lowerShift, 0.035, 0);
    custom(hull(L * 0.95, B * 1.0, 0.20), "navy", EXT, 0, lowerShift * 0.8, 0.15, 0);
    // White topside band between the boot-top and the main deck.
    custom(hull(L * 0.965, B * 1.005, 0.10), "white", EXT, 0, lowerShift * 0.5, 0.27, 0);

    // Bulbous bow just below the waterline, projecting ahead of the stem foot.
    const stemFootX = lowerShift + L * 0.465;
    add("sphere", "navy", EXT, 0, stemFootX + 0.16, -0.02, 0, 0.70, 0.20, 0.24);
    add("sphere", "navy", EXT, 0, stemFootX + 0.02, 0.04, 0, 0.36, 0.30, 0.26);

    // Raked bow stem: a narrow wedge rising forward from the stem foot to the forecastle tip.
    {
      const lf = footprint(1);
      const deckBowX = lf.x + lf.w / 2;
      const yTop = Y(1) + 0.02;
      const g = new THREE.BufferGeometry();
      const v: number[] = [];
      const steps = 10;
      const ring = (k: number) => {
        const t = k / steps;
        const x = stemFootX + (deckBowX - stemFootX) * Math.pow(t, 0.9);
        const y = hullBottom + 0.18 + (yTop - hullBottom - 0.18) * t;
        const half = 0.025 + 0.20 * t * t;
        return { x, y, half };
      };
      for (let k = 0; k < steps; k++) {
        const a = ring(k), b2 = ring(k + 1);
        for (const side of [-1, 1]) {
          const za0 = side * a.half, zb0 = side * b2.half;
          v.push(a.x - 0.35, a.y, za0, b2.x - 0.35, b2.y, zb0, b2.x, b2.y, zb0);
          v.push(a.x - 0.35, a.y, za0, b2.x, b2.y, zb0, a.x, a.y, za0);
        }
        v.push(a.x, a.y, -a.half, a.x, a.y, a.half, b2.x, b2.y, b2.half);
        v.push(a.x, a.y, -a.half, b2.x, b2.y, b2.half, b2.x, b2.y, -b2.half);
      }
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3));
      g.computeVertexNormals();
      custom(g, "white", EXT, 0);
      add("sphere", "navy", EXT, 0, stemFootX - 0.05, 0.12, 0, 0.30, 0.26, 0.16);
    }

    const muster = Math.min(n - 2, Math.max(2, Math.floor(n * 0.36)));

    for (let i = 0; i < n; i++) {
      const f = footprint(i);
      const y = Y(i), h = H(i);
      const cx = f.x;
      const isBalcony = i >= 2 && i < n - 1 && i !== muster;
      custom(hull(f.w + 0.10, f.d + 0.10, 0.05), "white", EXT, i, cx, y + 0.012, 0);
      custom(hull(f.w, f.d, 0.05), "floor", INT, i, cx, y, 0);

      const segments = 40;
      const xStart = cx - f.w / 2;
      for (const side of [-1, 1]) {
        for (let j = 0; j < segments; j++) {
          const x0 = xStart + f.w * (j / segments) * 0.99;
          const x1 = xStart + f.w * ((j + 1) / segments) * 0.99;
          const inset = i <= 1 ? 1 : isBalcony ? 0.90 : 0.97;
          const z0 = side * hullHalf(x0 - cx, f.w, f.d) * inset;
          const z1 = side * hullHalf(x1 - cx, f.w, f.d) * inset;
          const len = Math.hypot(x1 - x0, z1 - z0);
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          let nx = -(z1 - z0) / len;
          let nz = (x1 - x0) / len;
          if (nz * side < 0) { nx = -nx; nz = -nz; }
          const rot = Math.atan2(nx, nz);
          const dir: [number, number] = [nx, nz];
          if (i === muster) {
            // Recessed promenade lifeboat bay: dark shaded interior wall.
            add("plane", "dark", EXT, i, mx, y + h * 0.5, mz, len + 0.006, h * 0.92, 1, [0, rot, 0], dir);
          } else if (isBalcony) {
            // Long horizontal balcony cabin band: recessed dark glass.
            add("plane", "skylight", EXT, i, mx, y + h * 0.52, mz, len + 0.006, h * 0.62, 1, [0, rot, 0], dir);
            add("plane", "white", EXT, i, mx + nx * 0.004, y + h * 0.1, mz + nz * 0.004, len + 0.006, h * 0.2, 1, [0, rot, 0], dir);
          } else {
            const mat = i === 0 ? "navy" : "shipFacade";
            add("plane", mat, EXT, i, mx, y + h / 2, mz, len + 0.006, h, 1, [0, rot, 0], dir, [0.25, 1]);
          }
          add("plane", "white", EXT, i, mx - nx * 0.015, y + h / 2, mz - nz * 0.015,
            len + 0.006, h, 1, [0, rot + Math.PI, 0], dir);

          if (i > 0) {
            // Thin white deck divider / balcony rail along the outer deck edge.
            const e0 = side * hullHalf(x0 - cx, f.w, f.d);
            const e1 = side * hullHalf(x1 - cx, f.w, f.d);
            beam("white", EXT, i, V(x0, y + 0.10, e0), V(x1, y + 0.10, e1), 0.02, dir);
            if (isBalcony && j % 2 === 0 && j < segments - 1) {
              box("white", EXT, i, mx, y + h * 0.5, (mz + side * hullHalf(mx - cx, f.w, f.d)) / 2,
                0.014, h * 0.62, Math.abs(side * hullHalf(mx - cx, f.w, f.d) - mz) + 0.02, dir);
            }
          }
        }
      }
      // Stern closure (terraced aft face).
      const sternX = cx - f.w / 2;
      box(i === 0 ? "navy" : "shipFacade", EXT, i, sternX - 0.004, y + h / 2, 0, 0.03, h, hullHalf(sternX - cx, f.w, f.d) * 1.9, [-1, 0]);
      if (i >= 2) {
        // Aft terrace railing.
        box("white", EXT, i, sternX - 0.03, y + 0.11, 0, 0.018, 0.02, hullHalf(sternX - cx, f.w, f.d) * 1.8, [-1, 0]);
      }

      // Interior corridor and cabin partitions.
      box("wood", INT, i, cx, y + 0.036, 0, f.w * 0.78, 0.012, 0.3);
      const cabins = Math.max(4, Math.round(f.w / 0.55));
      for (let j = 0; j < cabins; j++) {
        const x = cx - f.w * 0.38 + (j / cabins) * f.w * 0.72;
        const half = hullHalf(x - cx, f.w, f.d) * 0.85;
        for (const side of [-1, 1]) {
          box("partition", INT, i, x, y + 0.1, side * (half + 0.16) / 2, 0.025, 0.13, Math.max(0.05, half - 0.16));
          box("furniture", INT, i, x + 0.16, y + 0.075, side * half * 0.62, 0.18, 0.07, 0.25);
        }
      }
      for (const x of [-L * 0.3, L * 0.25]) {
        for (let k = 0; k < 4; k++) box("concrete", INT, i, x, y + 0.06 + k * 0.015, -0.12 + k * 0.08, 0.25, 0.03 + k * 0.03, 0.075);
      }
    }

    // Promenade lifeboat bay: bright orange enclosed lifeboats tucked under davits.
    const mf = footprint(muster);
    const boats = Math.max(5, Math.min(14, Math.floor(L * 0.85)));
    const boatY = Y(muster) + H(muster) * 0.42;
    for (const side of [-1, 1]) for (let j = 0; j < boats; j++) {
      const x = mf.x - mf.w * 0.34 + (j / (boats - 1)) * mf.w * 0.62;
      const edge = hullHalf(x - mf.x, mf.w, mf.d);
      const z = side * (edge * 0.9 + 0.07);
      add("sphere", "orange", EXT, muster, x, boatY, z, 0.50, 0.15, 0.15, undefined, [0, side]);
      box("white", EXT, muster, x, boatY + 0.075, z, 0.34, 0.035, 0.10, [0, side]);
      for (const dx of [-0.17, 0.17]) {
        beam("white", EXT, muster, V(x + dx, Y(muster) + H(muster) * 0.95, side * edge * 0.9),
          V(x + dx, boatY + 0.08, z + side * 0.02), 0.018, [0, side]);
      }
    }

    const top = n - 1;
    const tf = footprint(top);
    const ty = Y(top) + H(top);
    const tcx = tf.x;
    const bowEdge = tcx + tf.w / 2;
    const sternEdge = tcx - tf.w / 2;
    custom(hull(tf.w + 0.06, tf.d + 0.06, 0.06), "wood", ROOF, top, tcx, ty, 0);

    // Sunlit lido / pool deck with turquoise basins and loungers.
    const poolX = tcx - tf.w * 0.02;
    box("white", ROOF, top, poolX, ty + 0.05, 0, tf.w * 0.26, 0.05, tf.d * 0.62);
    box("pool", ROOF, top, poolX - tf.w * 0.05, ty + 0.08, 0, tf.w * 0.12, 0.025, tf.d * 0.40);
    cyl("pool", ROOF, top, poolX + tf.w * 0.06, ty + 0.08, 0, tf.d * 0.15, 0.025);
    for (let j = 0; j < 6; j++) for (const side of [-1, 1]) {
      box("white", ROOF, top, poolX - tf.w * 0.11 + j * tf.w * 0.044, ty + 0.065, side * tf.d * 0.40, 0.12, 0.035, 0.16);
    }
    // Sun deck railings.
    for (const side of [-1, 1]) {
      beam("white", ROOF, top, V(sternEdge + 0.1, ty + 0.16, side * tf.d * 0.5), V(bowEdge - 0.1, ty + 0.16, side * hullHalf(bowEdge - tcx - 0.1, tf.w, tf.d)), 0.018);
    }

    // Overhanging navigation bridge with wide glass windows and bridge wings.
    const bx = bowEdge - Math.min(1.25, tf.w * 0.13);
    const bridgeD = tf.d * 0.86;
    box("white", ROOF, top, bx, ty + 0.17, 0, 0.62, 0.30, bridgeD);
    box("skylight", ROOF, top, bx + 0.30, ty + 0.24, 0, 0.03, 0.13, bridgeD * 0.96, [1, 0]);
    for (const side of [-1, 1]) {
      box("skylight", ROOF, top, bx + 0.02, ty + 0.24, side * (bridgeD / 2 + 0.006), 0.52, 0.12, 0.02, [0, side]);
    }
    // Bridge wings projecting out past the ship's sides.
    const wingSpan = B * 1.22;
    box("white", ROOF, top, bx + 0.05, ty + 0.12, 0, 0.34, 0.06, wingSpan);
    box("white", ROOF, top, bx + 0.05, ty + 0.34, 0, 0.70, 0.045, bridgeD + 0.12);
    for (const side of [-1, 1]) {
      box("white", ROOF, top, bx + 0.05, ty + 0.22, side * wingSpan / 2, 0.34, 0.16, 0.025, [0, side]);
    }
    // Radar mast just aft of the bridge.
    cyl("white", ROOF, top, bx - 0.42, ty + 0.62, 0, 0.028, 0.56);
    box("white", ROOF, top, bx - 0.42, ty + 0.80, 0, 0.04, 0.03, 0.46);
    box("dark", ROOF, top, bx - 0.42, ty + 0.90, 0, 0.05, 0.05, 0.22);

    // Sculpted swept-back funnel aft of midship: navy body, cobalt band, dark cap.
    const fx = tcx - tf.w * 0.20;
    const funnel = new THREE.CylinderGeometry(0.20, 0.34, 0.92, 28);
    custom(funnel, "navy", ROOF, top, fx, ty + 0.48, 0, 1.55, 1, 0.72, [0, 0, 0.30]);
    const band = new THREE.CylinderGeometry(0.215, 0.25, 0.16, 28);
    custom(band, "pool", ROOF, top, fx - 0.10, ty + 0.66, 0, 1.55, 1, 0.74, [0, 0, 0.30]);
    const cap = new THREE.CylinderGeometry(0.17, 0.21, 0.10, 28);
    custom(cap, "dark", ROOF, top, fx - 0.16, ty + 0.95, 0, 1.6, 1, 0.76, [0, 0, 0.30]);
    // Swept funnel fins.
    for (const side of [-1, 1]) {
      box("navy", ROOF, top, fx - 0.30, ty + 0.30, side * 0.20, 0.55, 0.36, 0.035, undefined, 0);
    }

    // Aft terrace pool on the stepped stern.
    if (n >= 4) {
      const ai = Math.max(2, Math.floor(n * 0.55));
      const af = footprint(ai);
      const above = footprint(Math.min(n - 1, ai + 1));
      const terraceStern = af.x - af.w / 2;
      const nextStern = above.x - above.w / 2;
      if (nextStern - terraceStern > 0.35) {
        const px = (terraceStern + nextStern) / 2;
        const ay = Y(ai) + H(ai);
        cyl("pool", ROOF, ai, px, ay + 0.03, 0, Math.min(0.32, (nextStern - terraceStern) * 0.36), 0.03);
      }
    }
    helipad(sternEdge + Math.min(0.55, tf.w * 0.08), ty + 0.05, 0, Math.min(0.34, tf.d * 0.30), top);

    if (docked) {
      const termZ = pierZ + 1.35;
      // Concrete pier running the full length of the moored ship.
      box("concrete", SITE, 0, 0, 0.09, pierZ + 1.1, pierLen, 0.18, 4.4);
      box("wood", SITE, 0, 0, 0.19, pierZ - 0.85, pierLen - 0.2, 0.025, 0.42);
      for (let x = -pierLen / 2 + 0.45; x <= pierLen / 2 - 0.44; x += 0.8) {
        cyl("dark", SITE, 0, x, 0.27, pierZ - 1.02, 0.055, 0.16);
        cyl("dark", SITE, 0, x, 0.02, pierZ - 1.12, 0.1, 0.3);
      }
      // Mooring lines from bow and stern to pier bollards.
      const pierEdgeZ = pierZ - 1.02;
      beam("dark", SITE, 0, V(L * 0.40, 0.30, hullHalf(L * 0.40, L, B)), V(Math.min(pierLen / 2 - 0.5, L * 0.5 + 0.9), 0.34, pierEdgeZ), 0.018);
      beam("dark", SITE, 0, V(-L * 0.44, 0.30, hullHalf(-L * 0.44, L, B)), V(Math.max(-pierLen / 2 + 0.5, -L * 0.5 - 0.9), 0.34, pierEdgeZ), 0.018);

      const terminal = { x: -0.05, z: termZ, w: 3.44, d: 1.54 };
      shellFloor(terminal, 0, "glass", "white", 0.18, 0.9, ANNEX);
      box("white", ANNEX, 0, terminal.x, 1.12, terminal.z, 3.7, 0.1, 1.8);
      box("skylight", ANNEX, 0, terminal.x, 1.19, terminal.z, 2.6, 0.06, 0.7);
      const pg = { x: 2.85, z: termZ + 0.1, w: 1.94, d: 1.49 };
      shellFloor(pg, 0, "garageFacade", "concrete", 0.18, 0.4, ANNEX, false);
      shellFloor(pg, 0, "garageFacade", "concrete", 0.58, 0.4, ANNEX, false);
      box("concrete", ANNEX, 0, pg.x, 1.0, pg.z, 2.0, 0.06, 1.55);

      // Two articulated glass passenger gangways meeting the ship's boarding doors.
      const d2 = Y(1);
      const gangway = (gx: number) => {
        const hullZ = hullHalf(gx, L * 1.0, B * 1.0);
        const start = V(gx, d2 + 0.10, hullZ - 0.02);
        const end = V(gx, 0.66, pierZ - 0.62);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const length = start.distanceTo(end);
        const slope = Math.atan2(end.y - start.y, end.z - start.z);
        beam("white", SITE, 0, start, end, 0.10);
        add("box", "skylight", SITE, 0, mid.x, mid.y + 0.12, mid.z, 0.40, 0.26, length, [-slope, 0, 0]);
        add("box", "white", SITE, 0, mid.x, mid.y + 0.27, mid.z, 0.48, 0.04, length + 0.04, [-slope, 0, 0]);
        // Boarding door on the hull and support column on the pier.
        box("dark", EXT, 1, gx, d2 + 0.16, hullZ + 0.012, 0.30, 0.30, 0.02, [0, 1]);
        cyl("white", SITE, 0, gx, 0.33, end.z, 0.05, 0.66);
      };
      gangway(-0.05);
      gangway(-L * 0.22);

      const treeX = pierLen / 2 - 0.6;
      for (const x of [-treeX, -treeX + 0.6, treeX - 0.6, treeX]) tree(x, termZ + 0.8, 0.75, 0.19);
    }
  };

  const buildMuseum = () => {
    const b = build!;
    const n = b.total;
    site(0, 0, 8.2, 6.3);
    for (let i = 0; i < n; i++) {
      const f = footprint(i);
      shellFloor(f, i, "stoneFacade", "limestone");
      interior(f, i, "museum");
      // Central glazed pavilion.
      box("glass", EXT, i, f.x, Y(i) + H(i) / 2, f.z + f.d / 2 + 0.045, 1.25, H(i), 0.04, [0, 1]);
    }
    const top = n - 1, f = footprint(top), ry = Y(top) + H(top);
    roof(f, ry, top, "limestone");
    box("limestone", ROOF, top, f.x, ry - 0.02, f.z, f.w + 0.2, 0.12, f.d + 0.2);
    parapet(f, ry + 0.04, "limestone", top);

    // Barrel-vaulted skylight with bronze ribs.
    const skyLen = 2.65, skyR = 0.48;
    const vault = new THREE.CylinderGeometry(skyR, skyR, skyLen, 32, 1, false, 0, Math.PI);
    // CylinderGeometry's half profile is adjusted below by rotating around z.
    void vault;
    vault.dispose();
    const shape = new THREE.Shape();
    shape.absarc(0, 0, skyR, 0, Math.PI, false);
    shape.lineTo(-skyR, 0);
    const vg = new THREE.ExtrudeGeometry(shape, { depth: skyLen, bevelEnabled: false, curveSegments: 24 });
    vg.translate(0, 0, -skyLen / 2);
    vg.rotateY(Math.PI / 2);
    custom(vg, "skylight", ROOF, top, f.x - 0.35, ry + 0.05, f.z, 1, 0.65, 1);
    for (let j = 0; j <= 8; j++) {
      const x = f.x - 0.35 - skyLen / 2 + j * skyLen / 8;
      for (let k = 0; k < 10; k++) {
        const a0 = k / 10 * Math.PI, a1 = (k + 1) / 10 * Math.PI;
        beam("bronze", ROOF, top,
          V(x, ry + 0.055 + Math.sin(a0) * skyR * 0.65, f.z + Math.cos(a0) * skyR),
          V(x, ry + 0.055 + Math.sin(a1) * skyR * 0.65, f.z + Math.cos(a1) * skyR), 0.025);
      }
    }

    // Planetarium dome on a limestone drum.
    const dx = 2.25, dz = -0.65;
    cyl("limestone", EXT, 0, dx, 0.48, dz, 0.94, 0.88);
    cyl("bronze", EXT, 0, dx, 0.94, dz, 0.99, 0.08);
    add("dome", "copper", ROOF, 0, dx, 0.98, dz, 1.9, 1.65, 1.9);
    for (let j = 0; j < 12; j++) {
      const a = j / 12 * Math.PI * 2;
      for (let k = 0; k < 8; k++) {
        const p0 = k / 8 * Math.PI / 2, p1 = (k + 1) / 8 * Math.PI / 2;
        beam("bronze", ROOF, 0,
          V(dx + Math.cos(a) * Math.cos(p0) * 0.955, 0.98 + Math.sin(p0) * 0.83, dz + Math.sin(a) * Math.cos(p0) * 0.955),
          V(dx + Math.cos(a) * Math.cos(p1) * 0.955, 0.98 + Math.sin(p1) * 0.83, dz + Math.sin(a) * Math.cos(p1) * 0.955), 0.018);
      }
      cyl("white", EXT, 0, dx + Math.cos(a) * 0.95, 0.47, dz + Math.sin(a) * 0.95, 0.045, 0.8);
    }
    cyl("floor", INT, 0, dx, 0.16, dz, 0.9, 0.08);

    // Grand colonnade and ceremonial steps.
    const front = f.z + f.d / 2;
    const colH = Math.min(1.25, ry - 0.2);
    for (let j = 0; j < 8; j++) {
      const x = f.x - 1.65 + j * (3.3 / 7);
      cyl("limestone", EXT, 0, x, 0.16 + colH / 2, front + 0.38, 0.085, colH);
      box("limestone", EXT, 0, x, 0.17, front + 0.38, 0.23, 0.09, 0.23, [0, 1]);
      box("limestone", EXT, 0, x, 0.16 + colH, front + 0.38, 0.23, 0.09, 0.23, [0, 1]);
    }
    box("limestone", EXT, 0, f.x, 0.23 + colH, front + 0.22, 3.85, 0.16, 0.65, [0, 1]);
    box("bronze", EXT, 0, f.x, 0.32 + colH, front + 0.22, 3.9, 0.035, 0.68, [0, 1]);
    for (let j = 0; j < 4; j++) {
      box("limestone", SITE, 0, f.x, 0.045 + j * 0.018, front + 0.95 - j * 0.16, 4.1 - j * 0.08, 0.05 + j * 0.035, 0.3);
    }
    // Reflecting garden and trees.
    box("limestone", SITE, 0, 2.65, 0.07, 1.35, 1.35, 0.1, 1.25);
    box("pool", SITE, 0, 2.65, 0.125, 1.35, 1.17, 0.025, 1.07);
    cyl("bronze", SITE, 0, 2.65, 0.3, 1.35, 0.08, 0.35);
    add("sphere", "bronze", SITE, 0, 2.65, 0.52, 1.35, 0.25, 0.25, 0.25);
    for (const [x, z] of [[-3.5, -1.8], [-3.5, -0.7], [-3.5, 0.5], [-3.5, 1.6], [3.55, -2.1], [1.0, -2.1], [-0.4, -2.1], [-1.8, -2.1], [1.45, 1.9]]) tree(x, z, 0.9);
  };

  const pitchedRoof = (f: Footprint, y: number, lv: number, rise: number) => {
    const half = f.d / 2 + 0.12;
    const slope = Math.atan2(rise, half);
    const len = Math.hypot(rise, half);
    for (const side of [-1, 1]) {
      add("box", "copper", ROOF, lv, f.x, y + rise / 2, f.z + side * half / 2,
        f.w + 0.24, 0.065, len + 0.03, [side * slope, 0, 0]);
    }
    beam("wood", ROOF, lv, V(f.x - f.w / 2 - 0.14, y + rise + 0.025, f.z),
      V(f.x + f.w / 2 + 0.14, y + rise + 0.025, f.z), 0.07);
    const shape = new THREE.Shape();
    shape.moveTo(-f.d / 2, 0);
    shape.lineTo(f.d / 2, 0);
    shape.lineTo(0, rise);
    shape.closePath();
    for (const side of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      custom(g, "stucco", ROOF, lv, f.x + side * f.w / 2 - 0.02, y, f.z);
    }
  };

  const buildDaycare = () => {
    const b = build!;
    site(0, 0, 7.6, 6.1);
    const main = footprint(0);
    const compact = b.cfg.daycareScale === "compact";
    const multi = b.cfg.daycareScale === "multiwing";
    const h0 = multi ? H(0) : 0.78;
    shellFloor(main, 0, "timberFacade", "wood", Y(0), h0);
    interior(main, 0, "daycare");

    let roofY = Y(0) + h0;
    if (multi) {
      // Cover portions of the ground floor not occupied by the upper wing.
      roof(main, roofY, 0, "wood");
      const upper = footprint(1);
      shellFloor(upper, 1, "timberFacade", "wood");
      interior(upper, 1, "daycare");
      roofY = Y(1) + H(1);
      pitchedRoof(upper, roofY, 1, 0.48);
    } else {
      pitchedRoof(main, roofY, 0, 0.58);
    }

    // Clerestory lantern.
    const cf = multi ? footprint(1) : main;
    const cy = roofY + (multi ? 0.48 : 0.58);
    box("wood", ROOF, b.total - 1, cf.x, cy - 0.02, cf.z, cf.w * 0.48, 0.18, 0.48);
    box("skylight", ROOF, b.total - 1, cf.x, cy + 0.08, cf.z, cf.w * 0.5, 0.16, 0.5);
    box("white", ROOF, b.total - 1, cf.x, cy + 0.18, cf.z, cf.w * 0.54, 0.05, 0.6);

    if (!compact) {
      const east = { x: 1.62, z: -0.72, w: 1.85, d: 1.4 };
      shellFloor(east, 0, "timberFacade", "wood", Y(0), 0.7);
      interior(east, 0, "daycare");
      pitchedRoof(east, Y(0) + 0.7, 0, 0.34);
    }

    // Timber entrance portal and covered pickup on the north drive.
    canopy(main.x + 0.25, main.z - main.d / 2 - 0.43, 2.25, 0.88, 0.65, "wood");
    box("asphalt", SITE, 0, -0.15, 0.05, -2.25, 5.8, 0.025, 0.85);
    for (let j = 0; j < 8; j++) box("marking", SITE, 0, -2.6 + j * 0.7, 0.066, -2.25, 0.32, 0.008, 0.025);
    car(-1.8, -2.3, "sage", Math.PI / 2);
    car(1.4, -2.3, "white", Math.PI / 2);
    canopy(main.x - 0.65, main.z + main.d / 2 + 0.25, 1.0, 0.52, 0.62, "wood");

    // Fenced outdoor play yard.
    const px = compact ? 1.85 : 1.65;
    const pz = compact ? 0.1 : 0.85;
    const pw = compact ? 1.45 : 1.75;
    const pd = compact ? 2.4 : 1.55;
    box("playGreen", SITE, 0, px, 0.065, pz, pw, 0.06, pd);
    cyl("play", SITE, 0, px + 0.25, 0.1, pz + 0.15, 0.43, 0.025);
    const fenceH = 0.32;
    for (const side of [-1, 1]) {
      const z = pz + side * pd / 2;
      for (let j = 0; j <= 8; j++) {
        const x = px - pw / 2 + j * pw / 8;
        if (side === 1 && (j === 4 || j === 5)) continue;
        box("wood", SITE, 0, x, 0.1 + fenceH / 2, z, 0.035, fenceH, 0.035);
      }
      for (const yy of [0.2, 0.34]) {
        if (side === 1) {
          box("white", SITE, 0, px - pw * 0.3, yy, z, pw * 0.4, 0.03, 0.025);
          box("white", SITE, 0, px + pw * 0.3, yy, z, pw * 0.4, 0.03, 0.025);
        } else box("white", SITE, 0, px, yy, z, pw, 0.03, 0.025);
      }
      const x = px + side * pw / 2;
      for (let j = 0; j <= 6; j++) box("wood", SITE, 0, x, 0.1 + fenceH / 2, pz - pd / 2 + j * pd / 6, 0.035, fenceH, 0.035);
      for (const yy of [0.2, 0.34]) box("white", SITE, 0, x, yy, pz, 0.025, 0.03, pd);
    }
    // Play structure with slide.
    box("wood", SITE, 0, px - 0.35, 0.38, pz - 0.25, 0.38, 0.05, 0.38);
    for (const dx of [-0.16, 0.16]) for (const dz of [-0.16, 0.16]) {
      box("wood", SITE, 0, px - 0.35 + dx, 0.36, pz - 0.25 + dz, 0.035, 0.52, 0.035);
    }
    add("cone", "orange", SITE, 0, px - 0.35, 0.7, pz - 0.25, 0.55, 0.22, 0.55, [0, Math.PI / 4, 0]);
    add("box", "red", SITE, 0, px + 0.02, 0.25, pz - 0.25, 0.62, 0.035, 0.22, [0, 0, -0.43]);
    cyl("navy", SITE, 0, px + 0.4, 0.16, pz + 0.4, 0.18, 0.12);

    for (const [x, z] of [[-3.3, -1.5], [-3.3, -0.4], [-3.3, 0.8], [-3.3, 1.8], [-2.2, 2.0], [-1.2, 2.0], [3.2, -1.6], [3.2, -0.4], [3.2, 1.5], [0.1, 2.0]]) tree(x, z, 0.85);
  };

  const labelsGroup = new THREE.Group();
  group.add(labelsGroup);
  const floorLabels = new Map<number, THREE.Sprite>();
  const labelTextures = new Map<string, THREE.CanvasTexture>();

  const fx = new THREE.Group();
  fx.name = "architectural-emergency";
  group.add(fx);

  const flameMaterial = () => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 1 },
      uSeed: { value: 0 },
    },
    vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform float uTime;
uniform float uAlpha;
uniform float uSeed;
varying vec2 vUv;
void main() {
  float y = vUv.y;
  float x = (vUv.x - 0.5) * 2.0;
  float wave = sin(y * 9.0 - uTime * 8.0 + uSeed) * 0.16
             + sin(y * 17.0 - uTime * 11.0 + uSeed * 2.0) * 0.08;
  float width = (1.0 - y) * (0.72 + 0.28 * sin(y * 3.14159));
  float d = abs(x - wave * y) / max(width, 0.015);
  float edge = 1.0 - smoothstep(0.65, 1.0, d);
  float base = smoothstep(0.0, 0.08, y);
  float tip = 1.0 - smoothstep(0.78, 1.0, y);
  float a = edge * base * tip * uAlpha;
  if (a < 0.01) discard;
  float core = (1.0 - smoothstep(0.05, 0.65, d)) * (1.0 - y);
  vec3 col = mix(vec3(0.95, 0.25, 0.035), vec3(1.0, 0.62, 0.08), smoothstep(0.0, 0.4, core + (1.0-y)*0.2));
  col = mix(col, vec3(1.0, 0.94, 0.62), smoothstep(0.35, 0.8, core));
  gl_FragColor = vec4(col, a);
}`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const flameGeo = new THREE.PlaneGeometry(1, 1);
  flameGeo.translate(0, 0.5, 0);
  const exteriorFlames = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(flameGeo, flameMaterial());
    m.material.uniforms.uSeed.value = i * 1.73;
    m.renderOrder = 24;
    m.frustumCulled = false;
    fx.add(m);
    return m;
  });
  const interiorFlames = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(flameGeo, flameMaterial());
    m.material.uniforms.uSeed.value = i * 2.31 + 1;
    m.renderOrder = 24;
    m.frustumCulled = false;
    fx.add(m);
    return m;
  });

  const makePuff = () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getTexture("smoke"), color: 0x55585b, transparent: true,
      opacity: 0, depthWrite: false, depthTest: true, toneMapped: false,
    }));
    s.renderOrder = 22;
    s.frustumCulled = false;
    fx.add(s);
    return s;
  };
  const smoke = Array.from({ length: 30 }, makePuff);
  const interiorSmoke = Array.from({ length: 10 }, makePuff);

  const paneGeo = new THREE.PlaneGeometry(1, 1);
  const panes = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(paneGeo, new THREE.MeshBasicMaterial({
      color: 0xff8a24, transparent: true, opacity: 0.8, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false,
    }));
    m.renderOrder = 20;
    fx.add(m);
    return m;
  });

  const beaconGeo = new THREE.SphereGeometry(1, 16, 12);
  const beacon = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: 0xe54832, transparent: true, toneMapped: false }));
  beacon.renderOrder = 26;
  fx.add(beacon);

  const spreadGeo = new THREE.RingGeometry(0.0, 1, 48);
  const spread = new THREE.Mesh(spreadGeo, new THREE.MeshBasicMaterial({
    color: 0xe76b32, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
  }));
  spread.rotation.x = -Math.PI / 2;
  spread.renderOrder = 18;
  fx.add(spread);

  const indicatorTextures = new Map<string, THREE.CanvasTexture>();
  const indicatorTexture = (kind: string, text: string) => {
    const key = kind + "|" + text;
    let tex = indicatorTextures.get(key);
    if (tex) return tex;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 128;
    const ctx = c.getContext("2d")!;
    const colors: Record<string, string> = {
      medical: "#167565", threat: "#344e91", structural: "#a96516",
      custody: "#65528f", meetup: "#285f9e", fire: "#b83e27",
    };
    ctx.fillStyle = colors[kind] ?? "#344e91";
    ctx.beginPath(); ctx.roundRect(4, 4, 504, 120, 28); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    if (kind === "medical") {
      ctx.fillRect(43, 30, 22, 68); ctx.fillRect(20, 53, 68, 22);
    } else {
      ctx.beginPath(); ctx.arc(54, 64, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors[kind] ?? "#344e91";
      ctx.font = "700 38px Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(kind === "custody" || kind === "meetup" ? "✓" : "!", 54, 66);
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "650 34px Arial, sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(text, 108, 66, 380);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    indicatorTextures.set(key, tex);
    return tex;
  };
  const indicator = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  indicator.renderOrder = 42;
  indicator.frustumCulled = false;
  fx.add(indicator);

  const ambGeo = new THREE.BoxGeometry(0.16, 0.07, 0.09);
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(ambGeo, new THREE.MeshBasicMaterial({ color: i ? 0x3268c8 : 0xd7443b, toneMapped: false }));
    m.position.set(-3.35 + (i ? 0.12 : -0.12), 0.79, 2.25);
    group.add(m);
    ambulanceLights.push(m);
  }

  let interiorMeshes: THREE.InstancedMesh[] = [];
  let interiorKey = "";

  const flushBatches = (target: THREE.InstancedMesh[]) => {
    for (const batch of batches.values()) {
      const geometry = batch.geometry.clone();
      geometry.setAttribute("aArch", new THREE.InstancedBufferAttribute(new Float32Array(batch.arch), 4));
      geometry.setAttribute("aArchUv", new THREE.InstancedBufferAttribute(new Float32Array(batch.uvs), 2));
      const mesh = new THREE.InstancedMesh(geometry, batch.material, batch.matrices.length);
      batch.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.computeBoundingBox();
      mesh.userData = {
        architectural: true,
        archLevels: batch.levels,
        archRoles: batch.arch.filter((_, i) => i % 4 === 1),
        zoneLabel: batch.parent === build?.garage ? "Parking Garage" : "Venue",
      };
      if (batch.parent === build?.garage) mesh.userData.isArchitecturalGarage = true;
      mesh.receiveShadow = false;
      batch.parent.add(mesh);
      target.push(mesh);
      if (![...baseGeometries.values()].includes(batch.geometry)) {
        batch.geometry.dispose();
      }
    }
    batches.clear();
  };

  const clearInteriors = () => {
    for (const mesh of interiorMeshes) {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    interiorMeshes = [];
    interiorKey = "";
  };

  const clearBuild = () => {
    clearInteriors();
    if (garageConnector) {
      garageConnector.parent?.remove(garageConnector);
      garageConnector.geometry.dispose();
      garageConnector = null;
    }
    for (const mesh of builtMeshes) {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    builtMeshes = [];
    batches = new Map();
    parentOverride = null;
    for (const label of floorLabels.values()) {
      labelsGroup.remove(label);
      label.material.dispose();
    }
    floorLabels.clear();
  };

  const nearestLevel = (y: number) => {
    if (!build) return 0;
    let best = 0;
    let distance = Infinity;
    for (let i = build.env === "building" ? -3 : 0; i < build.total; i++) {
      const d = Math.abs(Y(i) - y);
      if (d < distance) { distance = d; best = i; }
    }
    return best;
  };

  const floorBelow = (y: number) => {
    if (!build) return 0;
    let level = build.env === "building" ? -3 : 0;
    for (let i = level; i < build.total; i++) {
      if (Y(i) <= y + 0.09) level = i;
    }
    return level;
  };

  const prepareLegacy = () => {
    const b = build!;
    const topY = Y(b.total - 1);
    const visit = (obj: THREE.Object3D, inheritedRole: number | null, inGarage: boolean) => {
      const mesh = obj as THREE.Mesh;
      let role = inheritedRole;
      let level = 0;

      if ((obj as THREE.LineSegments).isLineSegments || (obj as THREE.Line).isLine) {
        obj.visible = false;
        return;
      }

      // Replace the original low-detail trees with landscaped site planting.
      if (!(mesh as THREE.Mesh).isMesh && obj.children.length === 2 &&
          obj.children.some((c) => ((c as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.type === "DodecahedronGeometry")) {
        obj.visible = false;
        return;
      }

      if (mesh.isMesh && mesh.geometry) {
        const g = mesh.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const bb = g.boundingBox!;
        const size = bb.getSize(new THREE.Vector3()).multiply(obj.scale);
        const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
        const ud = obj.userData;
        level = typeof ud.level === "number" ? ud.level : floorBelow(obj.position.y - Math.max(0, size.y) * 0.25);

        if (role === null) {
          role = INT;
          const p = obj.position;
          if (inGarage) {
            if (g.type === "BoxGeometry" && size.y > 0.6) role = HIDE;
            else if (p.y > Y(Math.max(0, b.cfg.garageDecks - 1)) + 0.02) role = HIDE;
          } else if (b.env === "ship") {
            if (ud.isInstancedShip) role = INT;
            else if (p.y < 0.03 && g.type === "PlaneGeometry") role = HIDE;
            else if (p.z > getShipScale(b.cfg.shipDecks).baseBeam * 0.55 + 0.25) {
              role = SITE;
              // Terminal volumes are replaced by finished architectural shells.
              if (g.type === "BoxGeometry" && size.y > 0.5 && size.x > 1.5) role = HIDE;
            } else role = HIDE;
          } else if (ud.clickableFloor) {
            role = INT;
          } else if (p.y <= 0.1 && !inGarage) {
            role = SITE;
          } else if (p.y >= topY + 0.015 && !ud.clickableFloor) {
            role = HIDE;
          }

          if (b.env === "building" && !inGarage) {
            if ((g.type === "BoxGeometry" && size.y > 1.0) || 
                (g.type === "BoxGeometry" && Math.abs(size.x - 0.26) < 0.001 && Math.abs(size.z - 0.28) < 0.001)) role = HIDE;
            // Original rooftop equipment.
            if (p.y > topY + 0.015) role = HIDE;
            if (Math.abs(p.z + 1.85) < 0.001 && Math.abs(p.y - 0.52) < 0.001) role = HIDE;
          }
          if (b.env === "museum" && (g.type === "SphereGeometry" || (g.type === "CylinderGeometry" && size.y > 0.5))) role = HIDE;
          if (b.env === "hospital" && p.x < -2.4 && p.y > 0.45 && p.y < 0.6) role = HIDE;
          if (b.env === "daycare" && g.type === "BoxGeometry" && Math.abs(p.x - 1.55) < 0.001 && Math.abs(p.z - 0.85) < 0.001) role = HIDE;
          if (b.env === "building" && !inGarage && g.type === "BoxGeometry" && Math.abs(size.x - 9.6) < 0.01) role = HIDE;
        }

        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          role = INT;
          // Legacy glass bands are replaced by the finished facade.
          if (mat.transparent && !ud.clickableFloor) role = HIDE;
        }
        if (role === INT && mat.transparent && !ud.clickableFloor && !(obj as THREE.InstancedMesh).isInstancedMesh) role = HIDE;
        // The new floor plans replace the original slabs and furnishings.
        // Keep clickable slabs available to raycasting for hazard placement.
        if (!inGarage && role === INT) {
          if (ud.clickableFloor || b.env === "building" || b.env === "hospital" || b.env === "daycare" || b.env === "ship") {
            role = HIDE;
          }
        }

        // Keep original transparent interior partitions, but remove bulky opaque
        // legacy elements that would obscure the new floor plans.
        const inst = obj as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          const arr = new Float32Array(inst.count * 4);
          const uv = new Float32Array(inst.count * 2).fill(1);
          const m = new THREE.Matrix4();
          const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, m);
            m.decompose(pos, q, sc);
            const lv = typeof ud.startLevel === "number" ? ud.startLevel + i : floorBelow(pos.y);
            arr.set([archIndex(lv), role, 0, 0], i * 4);
          }
          g.setAttribute("aArch", new THREE.InstancedBufferAttribute(arr, 4));
          g.setAttribute("aArchUv", new THREE.InstancedBufferAttribute(uv, 2));
        } else {
          const count = g.getAttribute("position").count;
          const arr = new Float32Array(count * 4);
          const uv = new Float32Array(count * 2).fill(1);
          for (let i = 0; i < count; i++) arr.set([archIndex(level), role, 0, 0], i * 4);
          g.setAttribute("aArch", new THREE.BufferAttribute(arr, 4));
          g.setAttribute("aArchUv", new THREE.BufferAttribute(uv, 2));
        }
        if (role === HIDE && !ud.clickableFloor) obj.visible = false;
        // Keep invisible legacy floor slabs available for picking without drawing them.
        if (b.env === "building" && role === HIDE && ud.clickableFloor) obj.layers.set(1);
        obj.userData.archRole = role;
        obj.userData.archLevel = level;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (!legacyMaterials.has(m)) {
            legacyMaterials.add(m);
            m.userData.archOriginalTransparent = m.transparent;
            m.transparent = true;
            patch(m);
          }
        }
        void mat;
      }
      for (const child of obj.children) visit(child, role, inGarage);
    };

    for (const child of [...b.facility.children]) {
      if (child === group) continue;
      if (child === b.garage) {
        for (const c of child.children) visit(c, null, true);
      } else {
        // Vehicles and muster markers are groups positioned on the ground.
        let inherited: number | null = null;
        if (!(child as THREE.Mesh).isMesh) {
          if (child.position.y < 0.25) inherited = SITE;
          else inherited = HIDE;
        }
        visit(child, inherited, false);
      }
    }
  };

  const rebuild = (next: ArchitectureBuild) => {
    clearBuild();
    build = next;
    // The garage is recreated with the facility; attach the architecture to the facility root.
    if (group.parent !== next.facility) next.facility.add(group);
    prepareLegacy();

    if (next.env === "building") buildHighRise();
    else if (next.env === "hospital") buildHospital();
    else if (next.env === "arena") buildArena();
    else if (next.env === "ship") buildShip();
    else if (next.env === "museum") buildMuseum();
    else buildDaycare();

    flushBatches(builtMeshes);
    ambulanceLights.forEach((m) => { m.visible = next.env === "hospital"; });
    initialized = false;
  };

  const anchorFor = (hazard: HazardPlacement): Anchor => {
    const b = build!;
    const lv = clamp(Math.round(hazard.level), b.env === "building" ? -3 : 0, b.total - 1);
    let f = footprint(lv);
    let y = Y(lv);
    let h = H(lv);

    if (b.env === "hospital") {
      if (hazard.x < -2.35) {
        f = { x: -2.85, z: 0.65, w: 1.54, d: 1.44 };
      } else if (hazard.x > 1.15 && hazard.x < 2.0 && lv < 2) {
        f = { x: 1.28, z: 0.55, w: 1.26, d: 1.34 };
      }
    }
    if (b.env === "building" && lv >= 0 && b.garage && b.cfg.garageEnabled) {
      const g = b.garage.position;
      if (Math.abs(hazard.x - g.x) < 1.05 && Math.abs(hazard.z - g.z) < 1.05) {
        f = { x: g.x, z: g.z, w: 2.16, d: 2.16 };
      }
    }
    if (b.env === "museum" && hazard.x > 1.65 && lv === 0) {
      return { position: V(2.25, 0.52, 0.31), normal: V(0, 0, 1), level: lv, width: 0.5, height: 0.5 };
    }
    if (b.env === "daycare" && lv === 0 && !b.cfg.daycareScale.includes("compact") && hazard.x > 0.72) {
      f = { x: 1.62, z: -0.72, w: 1.85, d: 1.4 };
      h = 0.7;
    } else if (b.env === "daycare" && lv === 0 && !multiDaycare()) {
      h = 0.78;
    }

    if (b.env === "ship") {
      if (b.cfg.shipDocked && hazard.z > getShipScale(b.cfg.shipDecks).baseBeam * 0.65) {
        const pierZ = getShipScale(b.cfg.shipDecks).baseBeam * 0.55 + 1.15;
        return { position: V(clamp(hazard.x, -1.5, 1.5), 0.65, pierZ + 1.35 + 0.79), normal: V(0, 0, 1), level: lv, width: 0.5, height: 0.45 };
      }
      const x = clamp(hazard.x, -f.w * 0.36, f.w * 0.36);
      const z = hullHalf(x, f.w, f.d) + 0.025;
      return { position: V(x, y + h * 0.48, z), normal: V(0, 0, 1), level: lv, width: Math.min(0.55, f.w * 0.12), height: h * 0.8 };
    }
    if (b.env === "arena") {
      const r = b.cfg.arenaScale === "compact" ? 2.1 : b.cfg.arenaScale === "mega" ? 2.85 : 2.45;
      // Vent through the camera-facing concourse on the same tier.
      let a = Math.atan2(hazard.z / 0.85, hazard.x);
      const facing = Math.cos(a) + Math.sin(a);
      if (facing < 0.15) {
        a = hazard.x < -0.2 ? Math.PI * 0.72 : hazard.z < 0 ? Math.PI * 0.32 : Math.PI * 0.5;
        if (hazard.x >= -0.2 && hazard.z < 0) a = Math.PI * 0.5;
      }
      // Keep the entrance canopy from obscuring the emergency.
      if (Math.abs(a - Math.PI / 2) < 0.48) a = Math.PI / 2 - 0.52;
      const scale = 0.9 + (lv + 0.5) * 0.035;
      const normal = V(Math.cos(a), 0, Math.sin(a));
      return {
        position: V(Math.cos(a) * r * 1.16 * scale, y + h * 0.5, Math.sin(a) * r * 0.99 * scale).addScaledVector(normal, 0.04),
        normal, level: lv, width: 0.48, height: h * 0.8,
      };
    }

    // Use the exterior bay aligned with the incident. For incidents toward the
    // rear, retain the actual rear/side wall only when the incident is very close;
    // otherwise project to the default viewing side so the emergency is readable.
    const relX = (hazard.x - f.x) / (f.w / 2);
    const relZ = (hazard.z - f.z) / (f.d / 2);
    let normal = V(0, 0, 1);
    if (relX > 0.72 && relX > relZ) normal = V(1, 0, 0);
    else if (relX < -0.88) normal = V(-1, 0, 0);
    const position = V(
      clamp(hazard.x, f.x - f.w / 2 + 0.3, f.x + f.w / 2 - 0.3),
      y + h * 0.48,
      f.z + f.d / 2 + 0.045,
    );
    if (normal.x !== 0) {
      position.x = f.x + normal.x * (f.w / 2 + 0.045);
      position.z = clamp(hazard.z, f.z - f.d / 2 + 0.25, f.z + f.d / 2 - 0.25);
    }
    // Hospital atrium projects farther forward.
    if (b.env === "hospital" && normal.z === 1 && Math.abs(position.x - (f.x + 0.15)) < 0.5 && Math.abs(f.x + 0.6) < 0.01) {
      position.z += 0.16;
    }
    return { position, normal, level: lv, width: Math.min(0.62, f.w * 0.25), height: Math.max(0.12, h * 0.78) };
  };
  const multiDaycare = () => build?.cfg.daycareScale === "multiwing";

  const getFloorLabel = (lv: number) => {
    let sprite = floorLabels.get(lv);
    if (sprite) return sprite;
    const text = floorName(build!.env, lv, true);
    let tex = labelTextures.get(text);
    if (!tex) {
      const c = document.createElement("canvas");
      c.width = 192; c.height = 64;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "rgba(35,42,48,.92)";
      ctx.beginPath(); ctx.roundRect(2, 2, 188, 60, 12); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "650 34px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, 96, 33);
      tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      labelTextures.set(text, tex);
    }
    sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    sprite.renderOrder = 39;
    sprite.frustumCulled = false;
    labelsGroup.add(sprite);
    floorLabels.set(lv, sprite);
    return sprite;
  };

  const billboard = new THREE.Quaternion();
  const inverse = new THREE.Quaternion();

  const update = (fr: ArchitectureFrame) => {
    if (!build) return { peel: 0, level: 0, intensity: 0 };
    const b = build;
    const targetPeel = fr.mode === "exterior" ? 0 : fr.mode === "cutaway" ? 1 : smooth(1.35, 2.3, fr.zoom);
    const k = !initialized || reduced ? 1 : 1 - Math.exp(-Math.max(0, fr.dt) / 110);
    peel += (targetPeel - peel) * k;
    if (Math.abs(targetPeel - peel) < 0.001) peel = targetPeel;
    uniforms.uArchPeel.value = peel;

    let desired = b.total - 1;
    let sliced = false;
    if (fr.focusLevel !== undefined) {
      desired = clamp(Math.round(fr.focusLevel), b.env === "building" ? -3 : 0, b.total - 1);
      sliced = true;
    } else if (fr.focus) {
      desired = floorBelow(fr.focus.y);
      sliced = true;
    }
    cutLevel = desired;

    let changed = false;
    for (let i = 0; i < 128; i++) {
      const logical = b.env === "building" && i >= 125 ? 124 - i : i;
      const target = sliced && logical > desired ? 0 : 1;
      const prev = floorVis[i];
      let value = prev + (target - prev) * k;
      if (Math.abs(target - value) < 0.002) value = target;
      floorVis[i] = value;
      const byte = Math.round(value * 255);
      if (floorData[i * 4] !== byte || !initialized) changed = true;
      floorData[i * 4] = byte;
      floorData[i * 4 + 3] = 255;
    }
    if (changed) floorTexture.needsUpdate = true;
    initialized = true;

    if (b.env === "building") {
      uniforms.uArchCut.value = sliced ? desired : 1000;
      uniforms.uArchBasementCut.value = sliced && desired < 0 ? smooth(0, 0.65, peel) : 0;
      uniforms.uArchPitch.value.set(
        0.52 + b.explode * 0.22,
        b.total > 3 ? Y(3) - Y(2) : 0.46,
      );
      updateGarageConnector();
      if (peel > 0.001 || targetPeel > 0.001) {
        const levels = new Set<number>([0]);
        const include = (lv: number) => {
          const rounded = Math.round(lv);
          if (rounded >= 0 && rounded < b.total) levels.add(rounded);
        };
        const occupants = fr.activeLevels ?? [];
        for (const lv of occupants) include(lv);
        if (fr.emergency !== "none") include(fr.hazard.level);
        if (sliced) {
          include(desired);
          include(desired - 1);
          include(desired + 1);
        } else {
          const primary = occupants.length ? Math.round(occupants[0]) : b.total - 1;
          include(primary - 1);
          include(primary);
          include(primary + 1);
        }
        const sorted = [...levels].sort((x, y) => x - y);
        const key = sorted.join(",");
        if (key !== interiorKey) {
          clearInteriors();
          for (const lv of sorted) interior(footprint(lv), lv, "building");
          flushBatches(interiorMeshes);
          interiorKey = key;
        }
      }
    } else {
      uniforms.uArchCut.value = 1000;
      uniforms.uArchBasementCut.value = 0;
    }

    if (lastNight !== fr.night) {
      lastNight = fr.night;
      for (const m of materials.values()) {
        const s = SPECS[m.userData.spec as string];
        m.color.setHex(fr.night && s.night !== undefined ? s.night : s.color);
        if (s.emissiveMap) m.emissiveIntensity = fr.night ? 0.95 : 0.12;
        if (m.userData.spec === "lamp") m.emissiveIntensity = fr.night ? 1.5 : 0.25;
        if (m.userData.spec === "skylight") {
          m.emissive.setHex(fr.night ? 0x6c5738 : 0x000000);
          m.emissiveIntensity = fr.night ? 0.45 : 0;
        }
      }
      scene.environmentIntensity = fr.night ? 0.32 : 0.48;
    }

    // Opaque rendering at rest keeps edges crisp; transparency is enabled only
    // while a layer is actually fading.
    const slicing = floorVis.some((v, i) => (i < b.total || (b.env === "building" && i >= 125)) && v > 0.002 && v < 0.998);
    for (const m of materials.values()) {
      const category = m.userData.category as string;
      if (category === "site") continue;
      const base = m.userData.baseOpacity as number;
      const groundCut = uniforms.uArchBasementCut.value;
      const fading = category === "groundcut" ? (groundCut > 0.001 && groundCut < 0.999)
        : category === "sub" ? slicing || base < 1
        : (peel > 0.001 && peel < 0.999) || slicing || base < 1;
      if (m.transparent !== fading) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
      m.depthWrite = base >= 1 && (!fading || category !== "ext" || peel < 0.5);
    }
    for (const m of legacyMaterials) {
      const fading = (peel > 0.001 && peel < 0.999) || slicing || Boolean(m.userData.archOriginalTransparent);
      if (m.transparent !== fading) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
    }
    for (const mesh of builtMeshes) {
      const cat = mesh.material instanceof THREE.Material ? mesh.material.userData.category : "";
      mesh.visible = cat === "ext" ? peel < 0.999 : cat === "int" ? peel > 0.001
        : cat === "groundcut" ? uniforms.uArchBasementCut.value < 0.999 : true;
    }
    for (const mesh of interiorMeshes) mesh.visible = peel > 0.001;
    const basementView = b.env === "building" && uniforms.uArchBasementCut.value > 0.5;
    for (const mesh of builtMeshes) {
      const cat = mesh.material instanceof THREE.Material ? mesh.material.userData.category : "";
      if (cat === "site") mesh.visible = !basementView;
    }
    for (const child of b.facility.children) {
      if (child === group || child === b.garage) continue;
      child.traverse((o) => {
        if (o.userData.archRole !== SITE) return;
        if (basementView) {
          if (o.userData.basementHidden === undefined) o.userData.basementHidden = o.visible;
          o.visible = false;
        } else if (o.userData.basementHidden !== undefined) {
          o.visible = o.userData.basementHidden;
          delete o.userData.basementHidden;
        }
      });
    }
    if (garageConnector) garageConnector.visible = visibilityAt(-1) > 0.01;

    const anim = reduced ? 0.8 : fr.now / 1000;
    const intensity = hazardIntensity(fr.time, fr.duration);
    const anchor = anchorFor(fr.hazard);
    const isFire = fr.emergency === "fire";
    const tangent = V(anchor.normal.z, 0, -anchor.normal.x);
    const scale = b.env === "building" ? Math.max(0.8, Math.min(1.65, 0.85 + Y(b.total - 1) * 0.09)) : 1;
    const hazardFloorVis = visibilityAt(anchor.level);

    inverse.copy(fr.root.getWorldQuaternion(new THREE.Quaternion())).invert();
    billboard.copy(inverse).multiply(fr.camera.getWorldQuaternion(new THREE.Quaternion()));

    const elapsed = fr.dt;
    if (elapsed > 45) quality = Math.max(0.4, quality - 0.002);
    else if (elapsed > 0 && elapsed < 22) quality = Math.min(mobile ? 0.65 : 1, quality + 0.0005);

    panes.forEach((p, i) => {
      const spreadOn = i === 0 ? 1 : smooth(0.3 + i * 0.16, 0.55 + i * 0.16, intensity);
      p.visible = isFire && spreadOn > 0.01 && peel < 0.98;
      p.position.copy(anchor.position).addScaledVector(tangent, (i === 0 ? 0 : i === 1 ? -1 : 1) * anchor.width * 0.95);
      p.quaternion.setFromUnitVectors(V(0, 0, 1), anchor.normal);
      p.scale.set(anchor.width * 0.85, anchor.height, 1);
      const flicker = reduced ? 0.85 : 0.82 + Math.sin(anim * 9 + i * 2) * 0.12;
      p.material.opacity = (0.35 + intensity * 0.6) * spreadOn * flicker * (1 - peel);
    });

    exteriorFlames.forEach((m, i) => {
      const bay = i < 4 ? 0 : i < 7 ? -1 : 1;
      const spreadOn = bay === 0 ? 1 : smooth(bay < 0 ? 0.42 : 0.58, bay < 0 ? 0.7 : 0.85, intensity);
      const local = i % 3;
      m.visible = isFire && spreadOn > 0.01 && peel < 0.995;
      m.position.copy(anchor.position)
        .addScaledVector(tangent, bay * anchor.width * 0.95 + (local - 1) * anchor.width * 0.25)
        .addScaledVector(anchor.normal, 0.24 + (i % 2) * 0.035);
      m.position.y -= anchor.height * 0.38;
      m.quaternion.copy(billboard);
      const rawH = (0.25 + intensity * 0.85) * scale * (i % 4 === 0 ? 1.15 : 0.78 + (i % 3) * 0.1);
      // Keep flames from protruding through the daycare's low pitched roof.
      const fh = b.env === "daycare" ? Math.min(rawH, anchor.height * 0.95) : rawH;
      m.scale.set(anchor.width * (0.65 + intensity * 0.35) * Math.max(0.85, scale * 0.8), fh, 1);
      m.material.uniforms.uTime.value = anim;
      m.material.uniforms.uAlpha.value = spreadOn * (1 - peel) * (0.65 + intensity * 0.35);
    });

    const smokeCount = Math.round(smoke.length * quality);
    smoke.forEach((s, i) => {
      const phase = reduced ? (i + 0.5) / smoke.length : (anim * 0.22 + i / smoke.length) % 1;
      const active = isFire && i < smokeCount;
      s.visible = active && peel < 0.995;
      if (!s.visible) return;
      const rise = (0.55 + intensity * 1.65) * scale;
      const swirl = Math.sin(i * 12.73 + phase * 4) * 0.16;
      s.position.copy(anchor.position)
        .addScaledVector(anchor.normal, 0.12 + phase * 0.65 * scale)
        .addScaledVector(tangent, swirl * scale + phase * 0.32 * scale);
      s.position.y += 0.08 + phase * rise;
      const size = (0.18 + phase * (0.65 + intensity * 0.65)) * scale * (0.65 + intensity * 0.35);
      s.scale.set(size, size, 1);
      s.material.rotation = i * 1.7 + phase * 0.8;
      s.material.color.setHex(fr.night ? (i % 2 ? 0x777b80 : 0x929497) : (i % 3 === 0 ? 0x45484b : i % 3 === 1 ? 0x626568 : 0x77797a));
      const fadeIn = smooth(0, 0.12, phase);
      s.material.opacity = fadeIn * (1 - phase) * (0.38 + intensity * 0.5) * (1 - peel);
    });

    const inside = V(fr.hazard.x, Y(anchor.level) + 0.07, fr.hazard.z);
    interiorFlames.forEach((m, i) => {
      m.visible = isFire && peel > 0.01 && hazardFloorVis > 0.01;
      const a = i * 2.399;
      const radius = i === 0 ? 0 : 0.12 + intensity * 0.25;
      m.position.set(inside.x + Math.cos(a) * radius, inside.y, inside.z + Math.sin(a) * radius);
      m.quaternion.copy(billboard);
      const size = (0.18 + intensity * 0.38) * (i === 0 ? 1.2 : 0.8);
      m.scale.set(size * 0.65, size, 1);
      m.material.uniforms.uTime.value = anim;
      m.material.uniforms.uAlpha.value = peel * hazardFloorVis;
    });
    interiorSmoke.forEach((s, i) => {
      const phase = reduced ? (i + 0.5) / interiorSmoke.length : (anim * 0.3 + i / interiorSmoke.length) % 1;
      s.visible = isFire && peel > 0.01 && hazardFloorVis > 0.01 && i < Math.ceil(interiorSmoke.length * quality);
      s.position.set(inside.x + Math.sin(i * 2.1) * 0.18 + phase * 0.15, inside.y + 0.25 + phase * 0.65, inside.z + Math.cos(i * 2.1) * 0.18);
      const size = 0.15 + phase * 0.4;
      s.scale.setScalar(size);
      s.material.opacity = (1 - phase) * 0.32 * intensity * peel * hazardFloorVis;
    });

    const nonFire = fr.emergency !== "fire" && fr.emergency !== "none";
    const social = fr.emergency === "none" && (fr.fn === "pass" || fr.fn === "meetup");
    const kind = isFire ? "fire" : nonFire ? fr.emergency : fr.fn === "pass" ? "custody" : "meetup";
    const color = kind === "medical" ? 0x168575 : kind === "threat" ? 0x365ca8 : kind === "structural" ? 0xc58425 :
      kind === "custody" ? 0x7560a8 : kind === "meetup" ? 0x356fae : 0xe54832;
    const active = fr.emergency !== "none" || social;

    beacon.visible = active && (peel < 0.98 || hazardFloorVis > 0.1);
    beacon.position.copy(anchor.position).addScaledVector(tangent, anchor.width * 0.8).addScaledVector(anchor.normal, 0.06);
    beacon.position.y += anchor.height * 0.55;
    if (peel > 0.5) beacon.position.copy(inside).add(V(0.38, 0.12, 0.25));
    const pulse = reduced ? 0.7 : 0.5 + 0.5 * Math.sin(anim * 5);
    beacon.scale.setScalar((0.035 + pulse * 0.025) * scale);
    (beacon.material as THREE.MeshBasicMaterial).color.setHex(color);
    (beacon.material as THREE.MeshBasicMaterial).opacity = 0.65 + pulse * 0.35;

    spread.visible = fr.emergency !== "none" && peel > 0.01 && hazardFloorVis > 0.01;
    spread.position.copy(inside);
    spread.position.y += 0.005;
    spread.scale.setScalar(0.2 + intensity * 0.65);
    (spread.material as THREE.MeshBasicMaterial).color.setHex(color);
    (spread.material as THREE.MeshBasicMaterial).opacity = 0.28 * peel * hazardFloorVis;

    indicator.visible = (nonFire || social) && peel < 0.8;
    if (indicator.visible) {
      const names: Record<string, string> = {
        medical: "MEDICAL", threat: "SECURITY", structural: "BLOCKED",
        custody: "CUSTODY HANDOFF", meetup: "MEET-UP",
      };
      const suiteNames: Record<string, string> = {
        missing: "MISSING CHILD", shelter: "SHELTER IN PLACE",
      };
      const indicatorName = (fr.suiteFunction && suiteNames[fr.suiteFunction]) || names[kind] || "ALERT";
      const tex = indicatorTexture(kind, indicatorName + " · " + floorName(b.env, anchor.level, true));
      if (indicator.material.map !== tex) {
        indicator.material.map = tex;
        indicator.material.needsUpdate = true;
      }
      indicator.position.copy(anchor.position).addScaledVector(anchor.normal, 0.18);
      indicator.position.y += 0.22;
      const world = indicator.getWorldPosition(new THREE.Vector3());
      const depth = Math.max(0.1, -world.applyMatrix4(fr.camera.matrixWorldInverse).z);
      const upp = 2 * Math.tan(THREE.MathUtils.degToRad(fr.camera.fov / 2)) * depth / fr.height;
      const pw = fr.width < 500 ? 125 : 165;
      indicator.scale.set(pw * upp, pw * upp / 4, 1);
      indicator.material.opacity = 1 - smooth(0.3, 0.8, peel);
    }

    ambulanceLights.forEach((m, i) => {
      m.visible = b.env === "hospital";
      const on = reduced || (Math.floor(anim * 2.5) % 2 === i);
      m.scale.setScalar(on ? 1 : 0.65);
    });

    if (!reduced) {
      const water = textureCache.get("water");
      if (water && b.env === "ship") water.offset.set(anim * 0.008, anim * 0.004);
    }

    // Show only nearby floor labels, keeping the cutaway readable.
    const wanted = new Set<number>();
    if (peel > 0.35) {
      if (sliced) {
        for (let i = Math.max(b.env === "building" ? -3 : 0, cutLevel - 2); i <= cutLevel; i++) wanted.add(i);
      } else if (b.env === "building") {
        wanted.add(0);
        for (const lv of fr.activeLevels ?? []) if (lv >= 0 && lv < b.total) wanted.add(Math.round(lv));
        wanted.add(b.total - 1);
      } else {
        const step = Math.max(1, Math.ceil(b.total / 6));
        for (let i = 0; i < b.total; i += step) wanted.add(i);
        wanted.add(b.total - 1);
      }
    }
    if (b.env === "building" && peel > 0.35 && (!sliced || cutLevel < 0)) {
      for (let lv = -3; lv <= -1; lv++) if (!sliced || lv <= cutLevel) wanted.add(lv);
    }
    for (const lv of wanted) getFloorLabel(lv);
    for (const [lv, sprite] of floorLabels) {
      sprite.visible = wanted.has(lv) && visibilityAt(lv) > 0.05;
      if (!sprite.visible) continue;
      const f = footprint(lv);
      if (b.env === "arena") sprite.position.set(f.w * 0.5, Y(lv) + 0.12, f.d * 0.12);
      else sprite.position.set(f.x + f.w / 2 + 0.18, Y(lv) + 0.08, f.z + f.d / 2 - 0.05);
      const world = sprite.getWorldPosition(new THREE.Vector3());
      const projected = world.clone().project(fr.camera);
      const depth = Math.max(0.1, -world.applyMatrix4(fr.camera.matrixWorldInverse).z);
      const upp = 2 * Math.tan(THREE.MathUtils.degToRad(fr.camera.fov / 2)) * depth / fr.height;
      const pw = (fr.width < 500 ? 43 : 54) * (lv === cutLevel ? 1.12 : 0.92);
      sprite.scale.set(pw * upp, pw * upp / 3, 1);
      // Keep the active floor's label inside the viewport during close-up views.
      const mx = 1 - (pw + 24) / Math.max(1, fr.width);
      const top = 1 - 330 / Math.max(400, fr.height);
      const bottom = -1 + 150 / Math.max(300, fr.height);
      if (lv === cutLevel && projected.z < 1) {
        const cx = clamp(projected.x, -mx, mx);
        const cy = clamp(projected.y, bottom, Math.max(bottom, top));
        if (cx !== projected.x || cy !== projected.y) {
          const adjusted = new THREE.Vector3(cx, cy, projected.z).unproject(fr.camera);
          sprite.position.copy(sprite.parent!.worldToLocal(adjusted));
        }
      }
      sprite.material.opacity = smooth(0.35, 0.9, peel) * visibilityAt(lv);
    }

    return { peel, level: cutLevel, intensity };
  };

  const isPickVisible = (hit: THREE.Intersection) => {
    const ud = hit.object.userData;
    if (ud.architectural && hit.instanceId !== undefined) {
      const role = (ud.archRoles as number[])[hit.instanceId];
      const lv = (ud.archLevels as number[])[hit.instanceId];
      if (role === SITE) return false;
      if (role === INT) return peel > 0.5 && visibilityAt(lv) > 0.5;
      if (role === SUB) return visibilityAt(lv) > 0.5;
      if (role === GROUND_COVER) return uniforms.uArchBasementCut.value < 0.5;
      if (role === BAND) return peel < 0.5;
      return peel < 0.5;
    }
    if (ud.archRole === HIDE) return false;
    if (ud.archRole === INT) {
      let lv = ud.archLevel as number;
      const inst = hit.object as THREE.InstancedMesh;
      if (inst.isInstancedMesh && hit.instanceId !== undefined && typeof ud.startLevel === "number") lv = ud.startLevel + hit.instanceId;
      return peel > 0.5 && visibilityAt(lv) > 0.5;
    }
    return true;
  };

  const releaseFacility = (facility: THREE.Object3D) => {
    facility.traverse((o) => {
      const material = (o as THREE.Mesh).material;
      if (material) (Array.isArray(material) ? material : [material]).forEach((m) => {
        if (m?.userData.facilityOwned) legacyMaterials.delete(m);
      });
    });
  };

  const dispose = () => {
    clearBuild();
    for (const m of materials.values()) m.dispose();
    for (const g of baseGeometries.values()) g.dispose();
    for (const t of labelTextures.values()) t.dispose();
    for (const t of indicatorTextures.values()) t.dispose();
    floorTexture.dispose();
    if (ownedEnvironment.users > 0) {
      ownedEnvironment.users--;
      if (ownedEnvironment.users === 0) {
        envTarget.dispose();
        environmentMaps.delete(renderer);
      }
    }
    scene.environment = null;
    fx.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    });
    flameGeo.dispose(); paneGeo.dispose(); beaconGeo.dispose(); spreadGeo.dispose(); ambGeo.dispose();
  };

  return {
    group, rebuild, update, dispose, releaseFacility, clear: clearBuild, isPickVisible, nearestLevel, floorBelow,
    getPeel: () => peel,
    getCutLevel: () => cutLevel,
    floorVisibility: (lv: number) => visibilityAt(lv),
    getStats: () => {
      let instances = 0, triangles = 0;
      for (const m of [...builtMeshes, ...interiorMeshes]) {
        instances += m.count;
        triangles += ((m.geometry.index?.count ?? m.geometry.getAttribute("position").count) / 3) * m.count;
      }
      return {
        meshes: builtMeshes.length + interiorMeshes.length + (garageConnector ? 1 : 0),
        instances, triangles,
        interiorLevels: interiorKey,
      };
    },
  };
}

export type ArchitecturalVenues = ReturnType<typeof createArchitecturalVenues>;
