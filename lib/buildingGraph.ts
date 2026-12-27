export type EnvironmentId = "building" | "ship" | "daycare";
export type PierceFunction = "guidance" | "meetup" | "pass";
export type EmergencyType = "none" | "fire" | "threat" | "structural" | "medical";

export type StepIcon =
  | "straight"
  | "left"
  | "right"
  | "stairs-down"
  | "stairs-up"
  | "elevator"
  | "skybridge"
  | "exit"
  | "meetup"
  | "pass";

export type GraphNode = {
  id: string;
  label: string;
  zone: string;
  level: number;
  floorTag: string;
  x: number;
  z: number;
};

export type GraphEdge = {
  from: string;
  to: string;
  kind: "corridor" | "stairs" | "elevator" | "skybridge" | "breezeway" | "ramp" | "exit";
  distFt: number;
  label?: string;
};

export type StartOption = {
  id: string;
  label: string;
  group: string;
};

export type DestinationOption = {
  id: string;
  label: string;
  mode: PierceFunction;
  nodeId: string;
  partnerName?: string;
  partnerLocationLabel?: string;
  passCode?: string;
  passRole?: string;
  passDetail?: string;
};

export type HazardPlacement = {
  id: string;
  label: string;
  level: number;
  floorTag: string;
  x: number;
  z: number;
  size: [number, number, number];
  blockedNodes: string[];
  wideStandOffNodes: string[];
  bottleneckPenaltyMin: number;
};

export type RouteStep = {
  index: number;
  fromId: string;
  toId: string;
  icon: StepIcon;
  instruction: string;
  distanceFt: number;
  floorLabel: string;
};

export type ScenarioMetrics = {
  occupantLabel: string;
  individualWithoutSec: number;
  individualWithSec: number;
  individualSavedSec: number;
  individualSavedPct: number;
  facilityWithoutMin: number;
  facilityWithMin: number;
  facilitySavedMin: number;
  facilitySavedPct: number;
  impactNote: string;
  benchmarkRef: string;
};

export type SolvedRoute = {
  env: EnvironmentId;
  fn: PierceFunction;
  baselineNodeIds: string[];
  safeNodeIds: string[];
  steps: RouteStep[];
  totalDistFt: number;
  estWalkSec: number;
  rerouted: boolean;
  avoidedElevator: boolean;
  targetNodeId: string;
  targetLabel: string;
  meetupRedirected: boolean;
  partnerName?: string;
  partnerNodeId?: string;
  redirectReason?: string;
  passCode?: string;
  passRole?: string;
  passDetail?: string;
  metrics: ScenarioMetrics;
};

export type EnvironmentConfig = {
  id: EnvironmentId;
  label: string;
  shortLabel: string;
  subtitle: string;
  occupantLabel: string;
  baseClearMin: number;
  benchmarkRef: string;
  defaultStart: string;
  defaultGuidanceDest: string;
  defaultMeetupDest: string;
  defaultPassDest: string;
  defaultHazard: string;
  musterNodeIds: string[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  starts: StartOption[];
  destinations: DestinationOption[];
  hazards: HazardPlacement[];
};

export const EMERGENCY_TYPES: {
  id: EmergencyType;
  label: string;
  shortLabel: string;
  severity: "none" | "warn" | "critical";
  delayMult: number;
}[] = [
  { id: "fire", label: "Fire / Smoke", shortLabel: "Fire / Smoke", severity: "critical", delayMult: 1.35 },
  { id: "threat", label: "Active Threat", shortLabel: "Active Threat", severity: "critical", delayMult: 1.45 },
  { id: "structural", label: "Blocked Corridor / Structural", shortLabel: "Blocked Corridor", severity: "warn", delayMult: 1.15 },
  { id: "medical", label: "Medical Incident", shortLabel: "Medical Incident", severity: "warn", delayMult: 0.9 },
  { id: "none", label: "None (Normal Guidance)", shortLabel: "Normal", severity: "none", delayMult: 0 },
];

// ============================================================================
// ENVIRONMENT 1: MULTI-STORY BUILDING + ATTACHED PARKING GARAGE (ON LAND)
// ============================================================================
const BUILDING_ENV: EnvironmentConfig = {
  id: "building",
  label: "Building + Parking Garage",
  shortLabel: "On Land",
  subtitle: "4-floor main building with attached 3-deck parking garage, L2 Skybridge, Ground Breezeway, and exterior muster plazas.",
  occupantLabel: "~420 building & garage occupants (illustrative model)",
  baseClearMin: 11.4,
  benchmarkRef: "Audited 10,000-incident venue benchmark: 30.92 min mean clearance with Pierce vs. 33.9 min baseline; 60M-scenario mean CEP 4.00 m.",
  defaultStart: "l3_west_suite",
  defaultGuidanceDest: "muster_north",
  defaultMeetupDest: "meet_alex",
  defaultPassDest: "pass_land_muster",
  defaultHazard: "hz_west_stair",
  musterNodeIds: ["muster_north", "muster_south"],
  nodes: [
    // Main Building L1
    { id: "l1_lobby", label: "L1 Main Lobby", zone: "building", level: 0, floorTag: "L1", x: -1.35, z: 0.35 },
    { id: "l1_west_stair", label: "West Stairwell (L1)", zone: "building", level: 0, floorTag: "L1", x: -2.45, z: -0.35 },
    { id: "l1_east_stair", label: "East Stairwell (L1)", zone: "building", level: 0, floorTag: "L1", x: -0.25, z: -0.35 },
    { id: "l1_elev", label: "Central Elevator (L1)", zone: "building", level: 0, floorTag: "L1", x: -1.35, z: -0.55 },
    { id: "l1_north_exit", label: "North Lobby Exit", zone: "building", level: 0, floorTag: "L1", x: -1.35, z: -1.12 },
    { id: "l1_east_door", label: "L1 East Breezeway Door", zone: "building", level: 0, floorTag: "L1", x: 0.25, z: 0.35 },
    // L2
    { id: "l2_atrium", label: "L2 Central Atrium", zone: "building", level: 1, floorTag: "L2", x: -1.35, z: 0.35 },
    { id: "l2_west_stair", label: "West Stairwell (L2)", zone: "building", level: 1, floorTag: "L2", x: -2.45, z: -0.35 },
    { id: "l2_east_stair", label: "East Stairwell (L2)", zone: "building", level: 1, floorTag: "L2", x: -0.25, z: -0.35 },
    { id: "l2_elev", label: "Central Elevator (L2)", zone: "building", level: 1, floorTag: "L2", x: -1.35, z: -0.55 },
    { id: "l2_east_lounge", label: "L2 East Lounge", zone: "building", level: 1, floorTag: "L2", x: 0.15, z: 0.45 },
    { id: "l2_skybridge_w", label: "L2 Skybridge West", zone: "building", level: 1, floorTag: "L2", x: 0.35, z: 0.0 },
    // L3
    { id: "l3_west_suite", label: "L3 West Suite", zone: "building", level: 2, floorTag: "L3", x: -2.35, z: 0.65 },
    { id: "l3_center", label: "L3 Central Corridor", zone: "building", level: 2, floorTag: "L3", x: -1.35, z: 0.35 },
    { id: "l3_east_corr", label: "L3 East Corridor", zone: "building", level: 2, floorTag: "L3", x: -0.25, z: 0.55 },
    { id: "l3_west_stair", label: "West Stairwell (L3)", zone: "building", level: 2, floorTag: "L3", x: -2.45, z: -0.35 },
    { id: "l3_east_stair", label: "East Stairwell (L3)", zone: "building", level: 2, floorTag: "L3", x: -0.25, z: -0.35 },
    { id: "l3_elev", label: "Central Elevator (L3)", zone: "building", level: 2, floorTag: "L3", x: -1.35, z: -0.55 },
    // L4
    { id: "l4_north_conf", label: "L4 North Conference", zone: "building", level: 3, floorTag: "L4", x: -1.35, z: 0.65 },
    { id: "l4_west_stair", label: "West Stairwell (L4)", zone: "building", level: 3, floorTag: "L4", x: -2.45, z: -0.35 },
    { id: "l4_east_stair", label: "East Stairwell (L4)", zone: "building", level: 3, floorTag: "L4", x: -0.25, z: -0.35 },
    { id: "l4_elev", label: "Central Elevator (L4)", zone: "building", level: 3, floorTag: "L4", x: -1.35, z: -0.55 },
    // Garage P1
    { id: "p1_lobby", label: "Garage P1 Lobby", zone: "garage", level: 0, floorTag: "P1", x: 1.25, z: 0.35 },
    { id: "p1_stair", label: "Garage Stair Tower (P1)", zone: "garage", level: 0, floorTag: "P1", x: 1.35, z: -0.55 },
    { id: "p1_east_ramp", label: "Garage P1 East Ramp", zone: "garage", level: 0, floorTag: "P1", x: 2.65, z: 0.35 },
    { id: "p1_south_exit", label: "Garage South Exit", zone: "garage", level: 0, floorTag: "P1", x: 2.05, z: 1.15 },
    // Garage P2
    { id: "p2_skybridge_entry", label: "Garage P2 Skybridge Entry", zone: "garage", level: 1, floorTag: "P2", x: 1.12, z: 0.0 },
    { id: "p2_stair", label: "Garage Stair Tower (P2)", zone: "garage", level: 1, floorTag: "P2", x: 1.35, z: -0.55 },
    { id: "p2_ramp", label: "Garage P2 Ramp", zone: "garage", level: 1, floorTag: "P2", x: 2.65, z: 0.35 },
    // Garage P3
    { id: "p3_upper", label: "Garage P3 Upper Deck", zone: "garage", level: 2, floorTag: "P3", x: 2.15, z: 0.45 },
    { id: "p3_stair", label: "Garage Stair Tower (P3)", zone: "garage", level: 2, floorTag: "P3", x: 1.35, z: -0.55 },
    { id: "p3_ramp", label: "Garage P3 Ramp Top", zone: "garage", level: 2, floorTag: "P3", x: 2.65, z: 0.35 },
    // Muster
    { id: "muster_north", label: "North Plaza Muster", zone: "exterior", level: 0, floorTag: "Exterior", x: -1.35, z: -2.05 },
    { id: "muster_south", label: "South Garage Apron Muster", zone: "exterior", level: 0, floorTag: "Exterior", x: 2.05, z: 2.02 },
  ],
  edges: [
    { from: "l1_lobby", to: "l1_west_stair", kind: "corridor", distFt: 48 },
    { from: "l1_lobby", to: "l1_east_stair", kind: "corridor", distFt: 48 },
    { from: "l1_lobby", to: "l1_elev", kind: "corridor", distFt: 32 },
    { from: "l1_lobby", to: "l1_north_exit", kind: "corridor", distFt: 54 },
    { from: "l1_west_stair", to: "l1_north_exit", kind: "corridor", distFt: 52 },
    { from: "l1_east_stair", to: "l1_north_exit", kind: "corridor", distFt: 52 },
    { from: "l1_lobby", to: "l1_east_door", kind: "corridor", distFt: 56 },
    { from: "l1_east_stair", to: "l1_east_door", kind: "corridor", distFt: 34 },
    { from: "l1_north_exit", to: "muster_north", kind: "exit", distFt: 45, label: "North Lobby Exit" },
    { from: "l1_east_door", to: "p1_lobby", kind: "breezeway", distFt: 44, label: "Ground Breezeway" },
    { from: "l2_atrium", to: "l2_west_stair", kind: "corridor", distFt: 48 },
    { from: "l2_atrium", to: "l2_east_stair", kind: "corridor", distFt: 48 },
    { from: "l2_atrium", to: "l2_elev", kind: "corridor", distFt: 32 },
    { from: "l2_atrium", to: "l2_east_lounge", kind: "corridor", distFt: 52 },
    { from: "l2_east_stair", to: "l2_east_lounge", kind: "corridor", distFt: 32 },
    { from: "l2_east_stair", to: "l2_skybridge_w", kind: "corridor", distFt: 28 },
    { from: "l2_east_lounge", to: "l2_skybridge_w", kind: "corridor", distFt: 24 },
    { from: "l2_west_stair", to: "l2_elev", kind: "corridor", distFt: 42 },
    { from: "l2_east_stair", to: "l2_elev", kind: "corridor", distFt: 42 },
    { from: "l2_skybridge_w", to: "p2_skybridge_entry", kind: "skybridge", distFt: 46, label: "L2 Garage Skybridge" },
    { from: "l3_west_suite", to: "l3_west_stair", kind: "corridor", distFt: 38 },
    { from: "l3_west_suite", to: "l3_center", kind: "corridor", distFt: 44 },
    { from: "l3_center", to: "l3_west_stair", kind: "corridor", distFt: 46 },
    { from: "l3_center", to: "l3_east_corr", kind: "corridor", distFt: 44 },
    { from: "l3_center", to: "l3_elev", kind: "corridor", distFt: 32 },
    { from: "l3_east_corr", to: "l3_east_stair", kind: "corridor", distFt: 34 },
    { from: "l3_west_stair", to: "l3_elev", kind: "corridor", distFt: 42 },
    { from: "l3_east_stair", to: "l3_elev", kind: "corridor", distFt: 42 },
    { from: "l4_north_conf", to: "l4_west_stair", kind: "corridor", distFt: 52 },
    { from: "l4_north_conf", to: "l4_east_stair", kind: "corridor", distFt: 52 },
    { from: "l4_north_conf", to: "l4_elev", kind: "corridor", distFt: 40 },
    { from: "l4_west_stair", to: "l4_elev", kind: "corridor", distFt: 42 },
    { from: "l4_east_stair", to: "l4_elev", kind: "corridor", distFt: 42 },
    { from: "l1_west_stair", to: "l2_west_stair", kind: "stairs", distFt: 28, label: "West Stairwell" },
    { from: "l2_west_stair", to: "l3_west_stair", kind: "stairs", distFt: 28, label: "West Stairwell" },
    { from: "l3_west_stair", to: "l4_west_stair", kind: "stairs", distFt: 28, label: "West Stairwell" },
    { from: "l1_east_stair", to: "l2_east_stair", kind: "stairs", distFt: 28, label: "East Stairwell" },
    { from: "l2_east_stair", to: "l3_east_stair", kind: "stairs", distFt: 28, label: "East Stairwell" },
    { from: "l3_east_stair", to: "l4_east_stair", kind: "stairs", distFt: 28, label: "East Stairwell" },
    { from: "l1_elev", to: "l2_elev", kind: "elevator", distFt: 18, label: "Central Elevator" },
    { from: "l2_elev", to: "l3_elev", kind: "elevator", distFt: 18, label: "Central Elevator" },
    { from: "l3_elev", to: "l4_elev", kind: "elevator", distFt: 18, label: "Central Elevator" },
    { from: "p1_lobby", to: "p1_stair", kind: "corridor", distFt: 36 },
    { from: "p1_lobby", to: "p1_east_ramp", kind: "corridor", distFt: 54 },
    { from: "p1_lobby", to: "p1_south_exit", kind: "corridor", distFt: 44 },
    { from: "p1_east_ramp", to: "p1_south_exit", kind: "corridor", distFt: 42 },
    { from: "p1_stair", to: "p1_east_ramp", kind: "corridor", distFt: 58 },
    { from: "p1_south_exit", to: "muster_south", kind: "exit", distFt: 42, label: "Garage South Exit" },
    { from: "p2_skybridge_entry", to: "p2_stair", kind: "corridor", distFt: 28 },
    { from: "p2_skybridge_entry", to: "p2_ramp", kind: "corridor", distFt: 58 },
    { from: "p2_stair", to: "p2_ramp", kind: "corridor", distFt: 56 },
    { from: "p3_upper", to: "p3_stair", kind: "corridor", distFt: 48 },
    { from: "p3_upper", to: "p3_ramp", kind: "corridor", distFt: 28 },
    { from: "p1_stair", to: "p2_stair", kind: "stairs", distFt: 26, label: "Garage Stair Tower" },
    { from: "p2_stair", to: "p3_stair", kind: "stairs", distFt: 26, label: "Garage Stair Tower" },
    { from: "p1_east_ramp", to: "p2_ramp", kind: "ramp", distFt: 44, label: "Garage Vehicle Ramp" },
    { from: "p2_ramp", to: "p3_ramp", kind: "ramp", distFt: 44, label: "Garage Vehicle Ramp" },
  ],
  starts: [
    { id: "l4_north_conf", label: "L4 North Conference", group: "Main Building" },
    { id: "l3_west_suite", label: "L3 West Suite", group: "Main Building" },
    { id: "l2_atrium", label: "L2 Central Atrium", group: "Main Building" },
    { id: "l1_lobby", label: "L1 Main Lobby", group: "Main Building" },
    { id: "p3_upper", label: "Garage P3 Upper Deck", group: "Parking Garage" },
    { id: "p2_skybridge_entry", label: "Garage P2 Skybridge Entry", group: "Parking Garage" },
    { id: "p1_east_ramp", label: "Garage P1 East Ramp", group: "Parking Garage" },
  ],
  destinations: [
    { id: "muster_north", label: "North Plaza Muster", mode: "guidance", nodeId: "muster_north" },
    { id: "muster_south", label: "South Garage Apron Muster", mode: "guidance", nodeId: "muster_south" },
    { id: "nearest_exit", label: "Nearest Safe Exit", mode: "guidance", nodeId: "nearest_exit" },
    { id: "meet_alex", label: "Meet Alex — L2 East Lounge", mode: "meetup", nodeId: "l2_east_lounge", partnerName: "Alex", partnerLocationLabel: "L2 East Lounge" },
    { id: "meet_jordan", label: "Meet Jordan — Garage P1 Lobby", mode: "meetup", nodeId: "p1_lobby", partnerName: "Jordan", partnerLocationLabel: "Garage P1 Lobby" },
    { id: "meet_sam", label: "Meet Sam — L3 West Suite", mode: "meetup", nodeId: "l3_west_suite", partnerName: "Sam", partnerLocationLabel: "L3 West Suite" },
    { id: "meet_taylor", label: "Meet Taylor — North Plaza Muster", mode: "meetup", nodeId: "muster_north", partnerName: "Taylor", partnerLocationLabel: "North Plaza Muster" },
    {
      id: "pass_land_muster",
      label: "North Plaza Muster Check-In",
      mode: "pass",
      nodeId: "muster_north",
      passCode: "TIL-LAND-4092",
      passRole: "Verified Occupant · Suite 3B",
      passDetail: "Offline venue & garage accountability check-in at North Plaza Muster.",
    },
    {
      id: "pass_garage_gate",
      label: "Garage P1 Express Release",
      mode: "pass",
      nodeId: "muster_south",
      passCode: "TIL-GARAGE-8140",
      passRole: "Verified Visitor · P2 Pass",
      passDetail: "Offline garage egress verification & South Apron headcount clearance.",
    },
  ],
  hazards: [
    { id: "hz_l2_atrium", label: "L2 Central Atrium", level: 1, floorTag: "L2", x: -1.35, z: 0.35, size: [1.05, 0.34, 0.85], blockedNodes: ["l2_atrium", "l2_elev"], wideStandOffNodes: ["l2_atrium", "l2_elev", "l2_west_stair"], bottleneckPenaltyMin: 3.1 },
    { id: "hz_west_stair", label: "West Stairwell Core", level: 1, floorTag: "L1–L4", x: -2.45, z: -0.35, size: [0.68, 0.52, 0.68], blockedNodes: ["l1_west_stair", "l2_west_stair", "l3_west_stair", "l4_west_stair"], wideStandOffNodes: ["l1_west_stair", "l2_west_stair", "l3_west_stair", "l4_west_stair", "l3_west_suite"], bottleneckPenaltyMin: 4.2 },
    { id: "hz_skybridge", label: "L2 Garage Skybridge", level: 1, floorTag: "L2", x: 0.72, z: 0.0, size: [0.85, 0.36, 0.58], blockedNodes: ["l2_skybridge_w", "p2_skybridge_entry"], wideStandOffNodes: ["l2_skybridge_w", "p2_skybridge_entry", "l2_east_lounge"], bottleneckPenaltyMin: 2.8 },
    { id: "hz_l3_east", label: "L3 East Corridor", level: 2, floorTag: "L3", x: -0.25, z: 0.45, size: [0.82, 0.34, 0.82], blockedNodes: ["l3_east_corr", "l3_east_stair"], wideStandOffNodes: ["l3_east_corr", "l3_east_stair", "l3_center"], bottleneckPenaltyMin: 2.9 },
    { id: "hz_l1_lobby", label: "L1 Main Lobby", level: 0, floorTag: "L1", x: -1.35, z: 0.25, size: [1.15, 0.36, 0.95], blockedNodes: ["l1_lobby", "l1_elev"], wideStandOffNodes: ["l1_lobby", "l1_elev", "l1_north_exit"], bottleneckPenaltyMin: 4.6 },
    { id: "hz_p2_ramp", label: "Garage P2 Ramp", level: 1, floorTag: "P2", x: 2.65, z: 0.35, size: [0.76, 0.38, 0.86], blockedNodes: ["p2_ramp"], wideStandOffNodes: ["p2_ramp", "p3_ramp"], bottleneckPenaltyMin: 2.5 },
  ],
};

// ============================================================================
// ENVIRONMENT 2: COMMERCIAL SHIP (4-DECK MARITIME CUTAWAY)
// ============================================================================
const SHIP_ENV: EnvironmentConfig = {
  id: "ship",
  label: "Commercial Ship",
  shortLabel: "Maritime",
  subtitle: "4-deck tapered commercial vessel hull cutaway with vertical stair cores, watertight corridors, and Promenade muster stations.",
  occupantLabel: "~1,800 passengers & crew (illustrative vessel model)",
  baseClearMin: 24.5,
  benchmarkRef: "Audited 7-day commercial cruise vessel field trial (69.59 recorded hrs): 99.6% / 99.7% deck accuracy vs. 77.8% baseline (tuned on recorded replay).",
  defaultStart: "s_d1_mid",
  defaultGuidanceDest: "s_muster_stbd",
  defaultMeetupDest: "s_meet_maya",
  defaultPassDest: "s_pass_muster",
  defaultHazard: "s_hz_d2_mid",
  musterNodeIds: ["s_muster_stbd", "s_muster_aft"],
  nodes: [
    // Deck 1 (Lower)
    { id: "s_d1_aft", label: "Lower Deck Aft Stair", zone: "ship", level: 0, floorTag: "Deck 1", x: -1.35, z: 0.0 },
    { id: "s_d1_mid", label: "Lower Deck Cabins (Mid)", zone: "ship", level: 0, floorTag: "Deck 1", x: -0.15, z: 0.35 },
    { id: "s_d1_fwd", label: "Lower Deck Forward Stair", zone: "ship", level: 0, floorTag: "Deck 1", x: 0.95, z: 0.0 },
    // Deck 2 (Main)
    { id: "s_d2_aft", label: "Main Deck Aft Stair", zone: "ship", level: 1, floorTag: "Deck 2", x: -1.35, z: 0.0 },
    { id: "s_d2_mid", label: "Main Deck Dining Atrium", zone: "ship", level: 1, floorTag: "Deck 2", x: -0.15, z: 0.25 },
    { id: "s_d2_port", label: "Main Deck Port Passage", zone: "ship", level: 1, floorTag: "Deck 2", x: -0.15, z: -0.45 },
    { id: "s_d2_fwd", label: "Main Deck Forward Stair", zone: "ship", level: 1, floorTag: "Deck 2", x: 0.95, z: 0.0 },
    // Deck 3 (Promenade / Muster)
    { id: "s_d3_aft", label: "Promenade Aft Stair", zone: "ship", level: 2, floorTag: "Deck 3", x: -1.35, z: 0.0 },
    { id: "s_d3_fwd", label: "Promenade Forward Stair", zone: "ship", level: 2, floorTag: "Deck 3", x: 0.95, z: 0.0 },
    { id: "s_muster_aft", label: "Muster Station A (Aft)", zone: "exterior", level: 2, floorTag: "Deck 3 Muster", x: -1.35, z: 0.72 },
    { id: "s_muster_stbd", label: "Muster Station B (Starboard)", zone: "exterior", level: 2, floorTag: "Deck 3 Muster", x: 0.35, z: 0.74 },
    // Deck 4 (Upper / Bridge)
    { id: "s_d4_lounge", label: "Upper Observation Lounge", zone: "ship", level: 3, floorTag: "Deck 4", x: -0.45, z: 0.0 },
    { id: "s_d4_aft", label: "Upper Deck Aft Stair", zone: "ship", level: 3, floorTag: "Deck 4", x: -1.35, z: 0.0 },
    { id: "s_d4_fwd", label: "Upper Deck Forward Stair", zone: "ship", level: 3, floorTag: "Deck 4", x: 0.95, z: 0.0 },
  ],
  edges: [
    { from: "s_d1_aft", to: "s_d1_mid", kind: "corridor", distFt: 64 },
    { from: "s_d1_mid", to: "s_d1_fwd", kind: "corridor", distFt: 62 },
    { from: "s_d2_aft", to: "s_d2_mid", kind: "corridor", distFt: 64 },
    { from: "s_d2_mid", to: "s_d2_fwd", kind: "corridor", distFt: 62 },
    { from: "s_d2_aft", to: "s_d2_port", kind: "corridor", distFt: 68 },
    { from: "s_d2_port", to: "s_d2_fwd", kind: "corridor", distFt: 66 },
    { from: "s_d3_aft", to: "s_muster_aft", kind: "exit", distFt: 38, label: "Starboard Muster Door A" },
    { from: "s_d3_fwd", to: "s_muster_stbd", kind: "exit", distFt: 42, label: "Starboard Muster Door B" },
    { from: "s_muster_aft", to: "s_muster_stbd", kind: "corridor", distFt: 84 },
    { from: "s_d4_aft", to: "s_d4_lounge", kind: "corridor", distFt: 50 },
    { from: "s_d4_lounge", to: "s_d4_fwd", kind: "corridor", distFt: 72 },
    { from: "s_d1_aft", to: "s_d2_aft", kind: "stairs", distFt: 26, label: "Aft Stair Core" },
    { from: "s_d2_aft", to: "s_d3_aft", kind: "stairs", distFt: 26, label: "Aft Stair Core" },
    { from: "s_d3_aft", to: "s_d4_aft", kind: "stairs", distFt: 26, label: "Aft Stair Core" },
    { from: "s_d1_fwd", to: "s_d2_fwd", kind: "stairs", distFt: 26, label: "Forward Stair Core" },
    { from: "s_d2_fwd", to: "s_d3_fwd", kind: "stairs", distFt: 26, label: "Forward Stair Core" },
    { from: "s_d3_fwd", to: "s_d4_fwd", kind: "stairs", distFt: 26, label: "Forward Stair Core" },
  ],
  starts: [
    { id: "s_d1_mid", label: "Deck 1 — Lower Cabins (Mid)", group: "Passenger Decks" },
    { id: "s_d2_mid", label: "Deck 2 — Dining Atrium", group: "Passenger Decks" },
    { id: "s_d4_lounge", label: "Deck 4 — Observation Lounge", group: "Upper Decks" },
  ],
  destinations: [
    { id: "s_muster_stbd", label: "Muster Station B (Starboard)", mode: "guidance", nodeId: "s_muster_stbd" },
    { id: "s_muster_aft", label: "Muster Station A (Aft)", mode: "guidance", nodeId: "s_muster_aft" },
    { id: "nearest_exit", label: "Nearest Open Muster Station", mode: "guidance", nodeId: "nearest_exit" },
    { id: "s_meet_maya", label: "Meet Maya — Deck 2 Dining", mode: "meetup", nodeId: "s_d2_mid", partnerName: "Maya", partnerLocationLabel: "Deck 2 Dining Atrium" },
    { id: "s_meet_liam", label: "Meet Liam — Muster Station A", mode: "meetup", nodeId: "s_muster_aft", partnerName: "Liam", partnerLocationLabel: "Muster Station A" },
    {
      id: "s_pass_muster",
      label: "Muster Station B Embarkation Pass",
      mode: "pass",
      nodeId: "s_muster_stbd",
      passCode: "TIL-SEA-7714",
      passRole: "Cabin 412 · Party of 4",
      passDetail: "Offline cabin-to-muster accountability scan & lifeboat capacity balancing.",
    },
  ],
  hazards: [
    { id: "s_hz_d2_mid", label: "Main Deck Midship Corridor", level: 1, floorTag: "Deck 2", x: -0.15, z: 0.25, size: [1.0, 0.3, 0.65], blockedNodes: ["s_d2_mid"], wideStandOffNodes: ["s_d2_mid", "s_d2_fwd"], bottleneckPenaltyMin: 6.2 },
    { id: "s_hz_fwd_stair", label: "Forward Stair Core", level: 1, floorTag: "Decks 1–4", x: 0.95, z: 0.0, size: [0.64, 0.45, 0.64], blockedNodes: ["s_d1_fwd", "s_d2_fwd", "s_d3_fwd", "s_d4_fwd"], wideStandOffNodes: ["s_d1_fwd", "s_d2_fwd", "s_d3_fwd", "s_d4_fwd"], bottleneckPenaltyMin: 7.4 },
    { id: "s_hz_aft_stair", label: "Aft Stair Core", level: 1, floorTag: "Decks 1–4", x: -1.35, z: 0.0, size: [0.64, 0.45, 0.64], blockedNodes: ["s_d1_aft", "s_d2_aft", "s_d3_aft", "s_d4_aft"], wideStandOffNodes: ["s_d1_aft", "s_d2_aft", "s_d3_aft", "s_d4_aft"], bottleneckPenaltyMin: 6.8 },
  ],
};

// ============================================================================
// ENVIRONMENT 3: DAYCARE / YOUTH CENTER (SINGLE-LEVEL MULTI-WING CAMPUS)
// ============================================================================
const DAYCARE_ENV: EnvironmentConfig = {
  id: "daycare",
  label: "Daycare / Youth Center",
  shortLabel: "Daycare",
  subtitle: "Multi-wing early-learning center with Infant, Toddler & Pre-K classrooms, Central Activity Hall, Courtyard, and verified Safe Pickup Gates.",
  occupantLabel: "~95 children & staff (illustrative youth custody model)",
  baseClearMin: 6.8,
  benchmarkRef: "Illustrative youth custody & guardian-reunification model: offline perimeter custody, classroom headcount accountability, and verified parent release.",
  defaultStart: "dc_prek",
  defaultGuidanceDest: "dc_gate_north",
  defaultMeetupDest: "dc_meet_child",
  defaultPassDest: "dc_pass_pickup",
  defaultHazard: "dc_hz_hall",
  musterNodeIds: ["dc_gate_north", "dc_gate_south"],
  nodes: [
    { id: "dc_lobby", label: "Check-In / Guardian Lobby", zone: "daycare", level: 0, floorTag: "Wing A", x: -2.15, z: 0.75 },
    { id: "dc_infant", label: "Infant Room (Wing W)", zone: "daycare", level: 0, floorTag: "Wing W", x: -2.15, z: -0.75 },
    { id: "dc_toddler", label: "Toddler Room (North)", zone: "daycare", level: 0, floorTag: "Wing N", x: 0.0, z: -0.85 },
    { id: "dc_hall", label: "Central Activity Hall", zone: "daycare", level: 0, floorTag: "Center", x: -0.25, z: 0.15 },
    { id: "dc_prek", label: "Pre-K Classroom (East)", zone: "daycare", level: 0, floorTag: "Wing E", x: 1.85, z: -0.45 },
    { id: "dc_courtyard", label: "Fenced Play Courtyard", zone: "daycare", level: 0, floorTag: "Courtyard", x: 1.55, z: 0.85 },
    { id: "dc_west_corr", label: "West Classroom Corridor", zone: "daycare", level: 0, floorTag: "Wing W", x: -1.35, z: -0.15 },
    { id: "dc_gate_north", label: "North Safe Pickup Gate", zone: "exterior", level: 0, floorTag: "Safe Gate N", x: 0.0, z: -1.95 },
    { id: "dc_gate_south", label: "South Courtyard Pickup Gate", zone: "exterior", level: 0, floorTag: "Safe Gate S", x: 1.55, z: 1.95 },
  ],
  edges: [
    { from: "dc_lobby", to: "dc_west_corr", kind: "corridor", distFt: 42 },
    { from: "dc_lobby", to: "dc_hall", kind: "corridor", distFt: 58 },
    { from: "dc_west_corr", to: "dc_infant", kind: "corridor", distFt: 34 },
    { from: "dc_west_corr", to: "dc_hall", kind: "corridor", distFt: 38 },
    { from: "dc_infant", to: "dc_toddler", kind: "corridor", distFt: 64 },
    { from: "dc_toddler", to: "dc_hall", kind: "corridor", distFt: 44 },
    { from: "dc_toddler", to: "dc_prek", kind: "corridor", distFt: 62 },
    { from: "dc_hall", to: "dc_prek", kind: "corridor", distFt: 64 },
    { from: "dc_hall", to: "dc_courtyard", kind: "corridor", distFt: 56 },
    { from: "dc_prek", to: "dc_courtyard", kind: "corridor", distFt: 48 },
    { from: "dc_toddler", to: "dc_gate_north", kind: "exit", distFt: 44, label: "North Safe Gate" },
    { from: "dc_courtyard", to: "dc_gate_south", kind: "exit", distFt: 42, label: "South Courtyard Gate" },
  ],
  starts: [
    { id: "dc_prek", label: "Pre-K Classroom (East)", group: "Classrooms" },
    { id: "dc_infant", label: "Infant Room (West)", group: "Classrooms" },
    { id: "dc_lobby", label: "Guardian Check-In Lobby", group: "Front Desk" },
  ],
  destinations: [
    { id: "dc_gate_north", label: "North Safe Pickup Gate", mode: "guidance", nodeId: "dc_gate_north" },
    { id: "dc_gate_south", label: "South Courtyard Pickup Gate", mode: "guidance", nodeId: "dc_gate_south" },
    { id: "nearest_exit", label: "Nearest Safe Pickup Gate", mode: "guidance", nodeId: "nearest_exit" },
    { id: "dc_meet_child", label: "Reunite w/ Emma — Toddler Room", mode: "meetup", nodeId: "dc_toddler", partnerName: "Emma (Classroom Group B)", partnerLocationLabel: "Toddler Room" },
    { id: "dc_meet_teacher", label: "Meet Ms. Rivera — South Gate", mode: "meetup", nodeId: "dc_gate_south", partnerName: "Ms. Rivera (Lead Staff)", partnerLocationLabel: "South Courtyard Gate" },
    {
      id: "dc_pass_pickup",
      label: "Verified Guardian Custody Release",
      mode: "pass",
      nodeId: "dc_gate_north",
      passCode: "TIL-YOUTH-2281",
      passRole: "Authorized Guardian · Child ID #104",
      passDetail: "Offline guardian identity verification & classroom custody handoff at North Safe Gate.",
    },
  ],
  hazards: [
    { id: "dc_hz_hall", label: "Central Activity Hall", level: 0, floorTag: "Center", x: -0.25, z: 0.15, size: [1.15, 0.34, 0.92], blockedNodes: ["dc_hall"], wideStandOffNodes: ["dc_hall", "dc_west_corr"], bottleneckPenaltyMin: 2.9 },
    { id: "dc_hz_lobby", label: "Main Check-In Lobby", level: 0, floorTag: "Wing A", x: -2.15, z: 0.75, size: [1.05, 0.34, 0.85], blockedNodes: ["dc_lobby"], wideStandOffNodes: ["dc_lobby", "dc_west_corr"], bottleneckPenaltyMin: 3.4 },
    { id: "dc_hz_courtyard", label: "Play Courtyard Access", level: 0, floorTag: "Courtyard", x: 1.55, z: 0.85, size: [1.0, 0.34, 0.85], blockedNodes: ["dc_courtyard"], wideStandOffNodes: ["dc_courtyard", "dc_gate_south"], bottleneckPenaltyMin: 2.6 },
  ],
};

export const ENVIRONMENTS: Record<EnvironmentId, EnvironmentConfig> = {
  building: BUILDING_ENV,
  ship: SHIP_ENV,
  daycare: DAYCARE_ENV,
};

function dijkstra(
  env: EnvironmentConfig,
  startId: string,
  goalId: string,
  blocked: Set<string>,
  disallowElevators: boolean,
): { path: string[]; cost: number } | null {
  if (startId === goalId) return { path: [startId], cost: 0 };
  const adj: Record<string, { to: string; edge: GraphEdge }[]> = {};
  for (const n of env.nodes) adj[n.id] = [];
  for (const e of env.edges) {
    adj[e.from].push({ to: e.to, edge: e });
    adj[e.to].push({ to: e.from, edge: e });
  }

  const dist: Record<string, number> = { [startId]: 0 };
  const prev: Record<string, string | null> = { [startId]: null };
  const visited = new Set<string>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    queue.sort((a, b) => (dist[a] ?? Infinity) - (dist[b] ?? Infinity));
    const u = queue.shift()!;
    if (visited.has(u)) continue;
    visited.add(u);
    if (u === goalId) break;

    for (const { to, edge } of adj[u] || []) {
      if (disallowElevators && edge.kind === "elevator") continue;
      if (blocked.has(to) && to !== startId) continue;
      const alt = (dist[u] ?? Infinity) + edge.distFt;
      if (alt < (dist[to] ?? Infinity)) {
        dist[to] = alt;
        prev[to] = u;
        queue.push(to);
      }
    }
  }

  if (dist[goalId] === undefined) return null;
  const path: string[] = [];
  let cur: string | null = goalId;
  while (cur) {
    path.unshift(cur);
    cur = prev[cur] ?? null;
  }
  return { path, cost: dist[goalId] };
}

function buildSteps(
  env: EnvironmentConfig,
  nodeIds: string[],
  fn: PierceFunction,
  partnerName?: string,
): RouteStep[] {
  if (nodeIds.length < 2) return [];
  const nodeMap = Object.fromEntries(env.nodes.map((n) => [n.id, n]));
  const rawSteps: RouteStep[] = [];

  for (let i = 0; i < nodeIds.length - 1; i++) {
    const a = nodeMap[nodeIds[i]];
    const b = nodeMap[nodeIds[i + 1]];
    const edge = env.edges.find((e) => (e.from === a.id && e.to === b.id) || (e.from === b.id && e.to === a.id));
    if (!a || !b || !edge) continue;

    const prev = rawSteps[rawSteps.length - 1];
    if (
      prev &&
      (edge.kind === "stairs" || edge.kind === "elevator") &&
      ((edge.kind === "stairs" && (prev.icon === "stairs-down" || prev.icon === "stairs-up")) ||
        (edge.kind === "elevator" && prev.icon === "elevator")) &&
      edge.label &&
      prev.instruction.includes(edge.label)
    ) {
      prev.toId = b.id;
      prev.distanceFt += edge.distFt;
      const fromFloor = nodeMap[prev.fromId].floorTag;
      prev.floorLabel = `${fromFloor} → ${b.floorTag}`;
      const dir = b.level < nodeMap[prev.fromId].level ? "down" : "up";
      prev.instruction = `Take ${edge.label} ${dir} to ${b.floorTag}`;
      continue;
    }

    let icon: StepIcon = "straight";
    let instruction = `Head toward ${b.label}`;
    const floorLabel = a.floorTag === b.floorTag ? a.floorTag : `${a.floorTag} → ${b.floorTag}`;

    if (edge.kind === "stairs") {
      const down = b.level < a.level;
      icon = down ? "stairs-down" : "stairs-up";
      instruction = `Take ${edge.label || "Stairwell"} ${down ? "down" : "up"} to ${b.floorTag}`;
    } else if (edge.kind === "elevator") {
      const down = b.level < a.level;
      icon = "elevator";
      instruction = `Take ${edge.label || "Elevator"} ${down ? "down" : "up"} to ${b.floorTag}`;
    } else if (edge.kind === "skybridge") {
      icon = "skybridge";
      instruction =
        b.zone === "garage"
          ? "Cross L2 Skybridge into Attached Parking Garage"
          : "Cross L2 Skybridge into Main Building";
    } else if (edge.kind === "breezeway") {
      icon = "skybridge";
      instruction =
        b.zone === "garage"
          ? "Take Ground Breezeway into Parking Garage P1"
          : "Take Ground Breezeway into Main Building L1";
    } else if (edge.kind === "ramp") {
      const down = b.level < a.level;
      icon = down ? "stairs-down" : "stairs-up";
      instruction = `Follow Garage Pedestrian Walkway ${down ? "down" : "up"} to ${b.floorTag}`;
    } else if (edge.kind === "exit") {
      icon = fn === "pass" ? "pass" : "exit";
      instruction =
        fn === "pass"
          ? `Exit via ${edge.label || "Gate"} and scan Pierce Pass at ${b.label}`
          : `Exit via ${edge.label || "Exterior Door"} to ${b.label}`;
    } else {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      icon = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? "right" : "left") : "straight";
    }

    if (i === nodeIds.length - 2 && fn === "meetup" && partnerName) {
      icon = "meetup";
      instruction = `Arrive at ${b.label} to meet ${partnerName}`;
    }

    rawSteps.push({
      index: rawSteps.length,
      fromId: a.id,
      toId: b.id,
      icon,
      instruction,
      distanceFt: edge.distFt,
      floorLabel,
    });
  }

  return rawSteps.map((s, idx) => ({ ...s, index: idx }));
}

export function solveScenario(
  envId: EnvironmentId,
  fn: PierceFunction,
  startId: string,
  destinationId: string,
  emergencyType: EmergencyType,
  hazardPlacementId: string,
): SolvedRoute {
  const env = ENVIRONMENTS[envId];
  const nodeMap = Object.fromEntries(env.nodes.map((n) => [n.id, n]));
  const dest =
    env.destinations.find((d) => d.id === destinationId) ||
    env.destinations.find((d) => d.mode === fn) ||
    env.destinations[0];
  const hazard = env.hazards.find((h) => h.id === hazardPlacementId) || env.hazards[0];
  const emInfo = EMERGENCY_TYPES.find((e) => e.id === emergencyType) || EMERGENCY_TYPES[0];

  const hasEmergency = emergencyType !== "none";
  const disallowElevators = emergencyType === "fire" || emergencyType === "structural" || emergencyType === "threat";

  const blocked = new Set<string>();
  if (hasEmergency) {
    const nodes = emergencyType === "threat" ? hazard.wideStandOffNodes : hazard.blockedNodes;
    for (const id of nodes) blocked.add(id);
  }

  const pickBestMuster = (useBlocked: Set<string>, noElev: boolean) => {
    let best: { id: string; res: { path: string[]; cost: number } } | null = null;
    for (const mId of env.musterNodeIds) {
      const r = dijkstra(env, startId, mId, useBlocked, noElev);
      if (r && (!best || r.cost < best.res.cost)) {
        best = { id: mId, res: r };
      }
    }
    return best || { id: env.musterNodeIds[0], res: { path: [startId, env.musterNodeIds[0]], cost: 160 } };
  };

  let targetNodeId = dest.nodeId;
  let baselineRes: { path: string[]; cost: number } | null = null;
  let safeRes: { path: string[]; cost: number } | null = null;
  let meetupRedirected = false;
  let redirectReason: string | undefined;

  if (dest.nodeId === "nearest_exit") {
    const basePick = pickBestMuster(new Set(), false);
    const safePick = pickBestMuster(blocked, disallowElevators);
    targetNodeId = safePick.id;
    baselineRes = basePick.res;
    safeRes = safePick.res;
  } else if (fn === "meetup") {
    baselineRes = dijkstra(env, startId, dest.nodeId, new Set(), false);
    if (hasEmergency && blocked.has(dest.nodeId)) {
      const alt = pickBestMuster(blocked, disallowElevators);
      targetNodeId = alt.id;
      safeRes = alt.res;
      meetupRedirected = true;
      redirectReason = `${dest.partnerName}'s area (${dest.partnerLocationLabel}) is affected — both routed to ${nodeMap[alt.id].label}.`;
    } else {
      safeRes = dijkstra(env, startId, dest.nodeId, blocked, disallowElevators);
      if (!safeRes) {
        const alt = pickBestMuster(blocked, disallowElevators);
        targetNodeId = alt.id;
        safeRes = alt.res;
        meetupRedirected = true;
        redirectReason = `Direct path to ${dest.partnerName} is blocked — safe alternate rendezvous at ${nodeMap[alt.id].label}.`;
      }
    }
  } else {
    baselineRes = dijkstra(env, startId, dest.nodeId, new Set(), false);
    safeRes = dijkstra(env, startId, dest.nodeId, blocked, disallowElevators);
    if (!safeRes) {
      const alt = pickBestMuster(blocked, disallowElevators);
      targetNodeId = alt.id;
      safeRes = alt.res;
    }
  }

  const basePath = baselineRes?.path || [startId, targetNodeId];
  const safePath = safeRes?.path || basePath;
  const totalDistFt = safeRes?.cost ?? 0;
  const withWalkSec = Math.max(18, Math.round(totalDistFt / 3.9));

  const baselineHitsHazard = hasEmergency && basePath.some((id) => blocked.has(id));
  const rerouted = hasEmergency && (basePath.join("->") !== safePath.join("->") || meetupRedirected);
  const avoidedElevator = disallowElevators && basePath.some((id) => id.includes("_elev"));

  // Compute realistic illustrative "Without Pierce" vs "With Pierce" scenario metrics
  const baseWalkSec = Math.max(18, Math.round((baselineRes?.cost ?? totalDistFt) / 3.5));
  const backtrackQueuePenaltySec = hasEmergency
    ? Math.round((baselineHitsHazard ? 145 : 68) * emInfo.delayMult)
    : 22;
  const individualWithoutSec = Math.max(withWalkSec + (hasEmergency ? 45 : 12), baseWalkSec + backtrackQueuePenaltySec);
  const individualSavedSec = Math.max(0, individualWithoutSec - withWalkSec);
  const individualSavedPct = Math.round((individualSavedSec / individualWithoutSec) * 100);

  const facilityWithoutMin = Number(
    (env.baseClearMin + (hasEmergency ? hazard.bottleneckPenaltyMin * emInfo.delayMult : 1.1)).toFixed(1),
  );
  const facilityReduction = hasEmergency
    ? Math.min(facilityWithoutMin * 0.34, hazard.bottleneckPenaltyMin * (0.72 + emInfo.delayMult * 0.28))
    : 0.9;
  const facilityWithMin = Number(Math.max(3.2, facilityWithoutMin - facilityReduction).toFixed(1));
  const facilitySavedMin = Number((facilityWithoutMin - facilityWithMin).toFixed(1));
  const facilitySavedPct = Math.round((facilitySavedMin / facilityWithoutMin) * 100);

  const impactNote = hasEmergency
    ? `Red baseline walks into ${hazard.label} congestion/backtracking. Blue Pierce route diverts early around ${emInfo.shortLabel.toLowerCase()} and balances open exits.`
    : `Normal conditions: Pierce still trims confusion with direct floor-by-floor guidance and offline accountability.`;

  const steps = buildSteps(env, safePath, fn, dest.partnerName);
  const targetLabel = nodeMap[targetNodeId]?.label || dest.label;

  return {
    env: envId,
    fn,
    baselineNodeIds: basePath,
    safeNodeIds: safePath,
    steps,
    totalDistFt,
    estWalkSec: withWalkSec,
    rerouted,
    avoidedElevator,
    targetNodeId,
    targetLabel,
    meetupRedirected,
    partnerName: dest.partnerName,
    partnerNodeId: fn === "meetup" ? (meetupRedirected ? targetNodeId : dest.nodeId) : undefined,
    redirectReason,
    passCode: dest.passCode,
    passRole: dest.passRole,
    passDetail: dest.passDetail,
    metrics: {
      occupantLabel: env.occupantLabel,
      individualWithoutSec,
      individualWithSec: withWalkSec,
      individualSavedSec,
      individualSavedPct,
      facilityWithoutMin,
      facilityWithMin,
      facilitySavedMin,
      facilitySavedPct,
      impactNote,
      benchmarkRef: env.benchmarkRef,
    },
  };
}

export function getLevelY(envId: EnvironmentId, level: number, explode: number): number {
  if (envId === "daycare") return 0.12;
  const step = envId === "ship" ? 0.56 : 0.72;
  return 0.14 + level * (step + explode * 0.52);
}
