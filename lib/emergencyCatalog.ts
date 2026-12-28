import type { ActiveEncounterType, EnvironmentConfig, EnvironmentId, GraphNode } from "@/lib/buildingGraph";
import type { EmergencyFunction } from "@/lib/pierceEmergencyList";

export type EmergencyIconId =
  | "fire" | "explosion" | "missing" | "medical" | "security" | "blocked" | "shelter"
  | "earthquake" | "flood" | "gas" | "power" | "fall" | "chemical" | "structural";

export type EmergencyIconDef = {
  id: EmergencyIconId;
  short: string;
  label: string;
  base: EmergencyFunction;
  color: string;
  guidance: string;
  encounter: ActiveEncounterType;
  hazard: boolean;
};

export const EMERGENCY_ICONS: Record<EmergencyIconId, EmergencyIconDef> = {
  fire: { id: "fire", short: "Fire", label: "Fire & Smoke", base: "fire", color: "#DC4A16", guidance: "Avoid the affected corridors and elevators.", encounter: "secondary-smoke", hazard: true },
  explosion: { id: "explosion", short: "Explosion", label: "Explosion / Blast", base: "fire", color: "#C2410C", guidance: "Evacuate away from the blast area and follow responders to a safe exit.", encounter: "secondary-smoke", hazard: true },
  missing: { id: "missing", short: "Lost Child", label: "Lost Child", base: "missing", color: "#B77908", guidance: "Staff are monitoring perimeter doors and guiding authorized parents to the last-known location.", encounter: "separated-child", hazard: false },
  medical: { id: "medical", short: "Medical", label: "Medical / Cardiac", base: "medical", color: "#D92D4A", guidance: "The nearest responder is dispatched; keep the access route clear.", encounter: "medical-collapse", hazard: false },
  security: { id: "security", short: "Threat", label: "Active Threat", base: "security", color: "#7E3FA8", guidance: "Follow silent visual directions away from the threat.", encounter: "jammed-exit", hazard: true },
  blocked: { id: "blocked", short: "Blocked Exit", label: "Blocked Exit", base: "blocked", color: "#B45309", guidance: "Use the alternate safe route around the closed passage.", encounter: "jammed-exit", hazard: true },
  shelter: { id: "shelter", short: "Weather", label: "Severe Weather", base: "shelter", color: "#475569", guidance: "Move to an interior reinforced shelter away from exterior glass.", encounter: "wheelchair-assist", hazard: false },
  earthquake: { id: "earthquake", short: "Earthquake", label: "Earthquake", base: "blocked", color: "#9A5B32", guidance: "Avoid damaged areas and elevators, and follow staff to safety.", encounter: "jammed-exit", hazard: true },
  flood: { id: "flood", short: "Flood", label: "Flooding", base: "blocked", color: "#087EA4", guidance: "Avoid the flooded area and use an alternate route to a safe location.", encounter: "jammed-exit", hazard: true },
  gas: { id: "gas", short: "Gas Leak", label: "Gas Leak", base: "fire", color: "#657A16", guidance: "Evacuate the area and avoid elevators while responders isolate the leak.", encounter: "secondary-smoke", hazard: true },
  power: { id: "power", short: "Power", label: "Power Outage", base: "shelter", color: "#4F46A5", guidance: "Follow emergency lighting to an interior safe area and wait for staff.", encounter: "wheelchair-assist", hazard: false },
  fall: { id: "fall", short: "Fall", label: "Fall / Injury", base: "medical", color: "#C2416B", guidance: "A responder is on the way to assist the injured person.", encounter: "twisted-ankle", hazard: false },
  chemical: { id: "chemical", short: "Chemical", label: "Chemical Spill", base: "security", color: "#0F766E", guidance: "Keep away from the spill and follow directions to a safe exit.", encounter: "secondary-smoke", hazard: true },
  structural: { id: "structural", short: "Collapse", label: "Structural Collapse", base: "blocked", color: "#A16207", guidance: "Avoid the unstable area and take an alternate safe route.", encounter: "jammed-exit", hazard: true },
};

export const VENUE_PRIMARY_EMERGENCIES: Record<EnvironmentId, EmergencyIconId[]> = {
  building: ["fire", "explosion", "missing", "medical", "security"],
  ship: ["fire", "explosion", "missing", "medical", "flood"],
  arena: ["fire", "explosion", "missing", "medical", "security"],
  hospital: ["medical", "fire", "power", "missing", "explosion"],
  museum: ["fire", "missing", "medical", "explosion", "security"],
  daycare: ["missing", "fire", "medical", "security", "explosion"],
};

export function venueEmergencies(env: EnvironmentId) {
  const primary = VENUE_PRIMARY_EMERGENCIES[env];
  const more = (Object.keys(EMERGENCY_ICONS) as EmergencyIconId[]).filter((id) => !primary.includes(id));
  return { primary, more };
}

export type StackedEmergency = { kind: EmergencyIconId; nodeId: string };
export type TrayScenario = { primary: EmergencyIconId; stacked: StackedEmergency[] };

export function emergencyLocation(env: EnvironmentConfig, n: GraphNode): string {
  if (env.id === "building" && n.zone === "building") {
    if (n.level < 0) return n.floorTag + " · " + n.label.replace(/^B\d\s*/, "");
    const name = n.label.startsWith(n.floorTag) ? n.label.slice(n.floorTag.length).trim() : n.label;
    return "Floor " + n.floorTag + (name ? " · " + name : "");
  }
  if (env.id === "ship" && n.zone === "ship") {
    const part = n.x < -0.85 ? "Aft" : n.x > 0.75 ? "Forward" : "Midship";
    return n.floorTag + " · " + part;
  }
  if (n.label.toLowerCase().startsWith(n.floorTag.toLowerCase())) return n.label;
  return n.floorTag + " · " + n.label;
}

export function defaultEmergencyNode(env: EnvironmentConfig, kind: EmergencyIconId): GraphNode {
  const inside = env.nodes.filter((n) => n.zone !== "exterior" && n.zone !== "port" && n.zone !== "garage" && n.level >= 0 && !n.id.startsWith("amenity_"));
  const pool = inside.length ? inside : env.nodes;
  const levels = [...new Set(pool.map((n) => n.level))].sort((a, b) => a - b);
  const ids = Object.keys(EMERGENCY_ICONS) as EmergencyIconId[];
  const index = Math.max(0, ids.indexOf(kind));
  let level = levels[Math.min(levels.length - 1, Math.floor(levels.length / 2))] ?? 0;
  if (kind === "missing") level = levels[0] ?? 0;
  else if (kind === "flood") level = env.id === "building" ? -1 : levels[0] ?? 0;
  else if (levels.length > 1) level = levels[(Math.floor(levels.length / 2) + index) % levels.length] ?? level;
  const candidates = env.nodes.filter((n) => n.level === level && n.zone !== "exterior" && n.zone !== "port" && n.zone !== "garage" && !n.id.startsWith("amenity_"));
  const list = candidates.length ? candidates : pool;
  return list.find((n) => /_center$|_mid$|_core$|_rotunda$|a_court|dc_hall/.test(n.id)) ?? list[0];
}
