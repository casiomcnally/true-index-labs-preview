export type EnvironmentId = "building" | "ship" | "hospital" | "arena" | "museum" | "daycare";
export type ArenaScale = "compact" | "pro" | "mega";
export type PierceFunction = "guidance" | "meetup" | "pass";
export type EmergencyType = "none" | "fire" | "threat" | "structural" | "medical";
export type EncounterType =
  | "none"
  | "twisted-ankle"
  | "wheelchair-assist"
  | "secondary-smoke"
  | "separated-child"
  | "jammed-exit"
  | "medical-collapse";

export type EncounterAlertState = "idle" | "sent" | "acknowledged";

export type ActiveEncounterType = Exclude<EncounterType, "none">;

export type ScheduledEncounter = {
  id: string;
  type: ActiveEncounterType;
  timeSec: number;
};

export type ChaosPreset = {
  id: string;
  label: string;
  tagline: string;
  events: { type: ActiveEncounterType; fracOfBlue: number }[];
};

export type EncounterOption = {
  id: EncounterType;
  label: string;
  shortLabel: string;
  pinLabel: string;
};

export const MID_ROUTE_ENCOUNTERS: EncounterOption[] = [
  {
    id: "none",
    label: "None (Clear Route)",
    shortLabel: "None",
    pinLabel: "",
  },
  {
    id: "twisted-ankle",
    label: "Fall / Twisted Ankle on Stairs (Needs Assist)",
    shortLabel: "Twisted Ankle on Stairs",
    pinLabel: "Encounter: Twisted Ankle",
  },
  {
    id: "wheelchair-assist",
    label: "Mobility / Wheelchair Assist Needed",
    shortLabel: "Wheelchair Assist Needed",
    pinLabel: "Encounter: Mobility Assist",
  },
  {
    id: "secondary-smoke",
    label: "Secondary Smoke Seeping into Stairwell",
    shortLabel: "Secondary Smoke in Stairwell",
    pinLabel: "Encounter: Secondary Smoke",
  },
  {
    id: "separated-child",
    label: "Separated Child / Missing Party Member",
    shortLabel: "Separated Child / Missing Party",
    pinLabel: "Encounter: Missing Party",
  },
  {
    id: "jammed-exit",
    label: "Locked / Jammed Exit Door",
    shortLabel: "Jammed Exit Door",
    pinLabel: "Encounter: Jammed Exit",
  },
  {
    id: "medical-collapse",
    label: "Medical Emergency (Chest Pain / Collapse)",
    shortLabel: "Medical Emergency",
    pinLabel: "Encounter: Medical Assist",
  },
];
export type GarageDockSide = "east" | "west" | "south" | "north";
export type DaycareScale = "compact" | "standard" | "multiwing";

export type FacilityConfig = {
  buildingFloors: number; // Discrete rendered story presets
  garageEnabled: boolean;
  garageDecks: number; // 1..8
  garageSide: GarageDockSide;
  shipDecks: number; // 3..20
  shipDocked: boolean;
  hospitalFloors: number; // 3..12
  arenaScale: ArenaScale;
  museumFloors: number; // 2..5
  daycareScale: DaycareScale;
};

export const BUILDING_FLOOR_PRESETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 25, 50, 75, 125] as const;

export function normalizeBuildingFloors(value: number): number {
  if (!Number.isFinite(value)) return 6;
  let best: number = BUILDING_FLOOR_PRESETS[0];
  for (const preset of BUILDING_FLOOR_PRESETS) {
    if (Math.abs(preset - value) < Math.abs(best - value)) best = preset;
  }
  return best;
}

export function buildingFloorTag(level: number): string {
  const lv = Math.round(level);
  return lv < 0 ? "B" + Math.abs(lv) : (lv + 1) + "F";
}

export const DEFAULT_FACILITY_CONFIG: FacilityConfig = {
  buildingFloors: 6,
  garageEnabled: true,
  garageDecks: 4,
  garageSide: "east",
  shipDecks: 11,
  shipDocked: true,
  hospitalFloors: 6,
  arenaScale: "pro",
  museumFloors: 3,
  daycareScale: "standard",
};

export type CustomHazardPoint = {
  x: number;
  z: number;
  level: number;
  floorTag: string;
  zoneLabel: string;
};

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

export type TimelineEventKind =
  | "alert"
  | "move"
  | "stairs"
  | "blockage"
  | "bottleneck"
  | "wander"
  | "muster";

export type TimelineEvent = {
  id: string;
  startSec: number;
  durationSec: number;
  endSec: number;
  kind: TimelineEventKind;
  title: string;
  detail: string;
  pathStartFrac: number;
  pathEndFrac: number;
  startFloorLabel: string;
  endFloorLabel: string;
};

export type RouteSample = {
  position3D: [number, number, number];
  tracedPolylineFrac: number;
  currentFloorLabel: string;
  currentLocationLabel: string;
  activeEvent: TimelineEvent;
  activeStepIndex: number;
  stepFraction: number;
  stepRemainingFt: number;
  remainingFt: number;
  remainingSec: number;
  eventRemainingSec: number;
  statusBadge: string;
  instruction: string;
  safe: boolean;
};

export type SampleRouteOptions = {
  track?: "red" | "blue";
  totalDistFt?: number;
  steps?: RouteStep[];
  nodeIds?: string[];
  env?: EnvironmentConfig;
  targetLabel?: string;
  fn?: PierceFunction;
  hazardLabel?: string;
};

export type EvacuationTimeline = {
  durationSec?: number;
  suiteMode?: "normal" | "emergency";
  redEvents: TimelineEvent[];
  blueEvents: TimelineEvent[];
  withoutPierceSec: number;
  withPierceSec: number;
  savedSec: number;
  savedPct: number;
  crowdBottleneckSec: number;
  wanderSec: number;
  flightsDescended: number;
  levelUnit: "flights of stairs" | "ship decks" | "parking decks" | "floors";
  hazardLabel: string;
  summaryNote: string;
};

export function formatMinSec(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

export type SolvedRoute = {
  suite?: {
    blue: import("@/lib/pierceSuite").Track;
    red: import("@/lib/pierceSuite").Track;
    duration: number;
    emergency: boolean;
  };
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
  timeline: EvacuationTimeline;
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

export function getGarageAnchor(side: GarageDockSide): { gx: number; gz: number } {
  switch (side) {
    case "east":
      return { gx: 3.35, gz: 0.1 };
    case "west":
      return { gx: -5.35, gz: 0.1 };
    case "south":
      return { gx: -1.0, gz: 3.85 };
    case "north":
      return { gx: -1.0, gz: -3.75 };
  }
}

export function getShipScale(shipDecks: number) {
  const decks = Math.max(3, Math.min(20, shipDecks));
  const t = (decks - 3) / 17; // 0 for 3D -> 1 for 20D
  // Elongated modern cruise-liner proportions: length-to-beam ~7.4:1 (3 decks) up to ~8.2:1 (20 decks).
  const baseBeam = 1.28 + t * 0.72; // 1.28 -> 2.00
  const baseLength = baseBeam * (7.4 + t * 0.8); // ~9.5 -> ~16.4
  return { decks, baseLength, baseBeam, t };
}

export function getLevelY(
  envId: EnvironmentId,
  level: number,
  explode: number,
  totalLevels = 6,
) {
  if (envId === "daycare") {
    return 0.12 + level * (0.62 + explode * 0.42);
  }
  if (envId === "arena") {
    return 0.14 + level * (0.52 + explode * 0.36);
  }
  if (envId === "museum") {
    return 0.14 + level * (0.54 + explode * 0.34);
  }
  if (envId === "hospital") {
    const step = totalLevels > 8 ? 0.34 : 0.44;
    const exp = totalLevels > 8 ? 0.2 : 0.28;
    return 0.14 + level * (step + explode * exp);
  }
  if (envId === "ship") {
    // Port terminal levels use negative or 0..1 on pier; ship decks use 0..totalLevels-1
    const baseStep =
      totalLevels <= 6 ? 0.44 : totalLevels <= 12 ? 0.3 : 0.21;
    const expStep =
      totalLevels <= 6 ? 0.28 : totalLevels <= 12 ? 0.18 : 0.11;
    return 0.22 + level * (baseStep + explode * expStep);
  }
  // Building: Grand Resort Podium 1F-3F have generous height; upper tower floors scale cleanly up to 125F
  const podiumStep = 0.52 + explode * 0.22;
  if (level < 0) return -0.64 + (level + 1) * (0.56 + explode * 0.12);
  if (level <= 2) {
    return 0.14 + level * podiumStep;
  }
  const podiumTop = 0.14 + 2 * podiumStep;
  const towerPitch =
    totalLevels <= 10
      ? 0.46 + explode * 0.24
      : totalLevels <= 30
        ? 0.24 + explode * 0.12
        : totalLevels <= 65
          ? 0.135 + explode * 0.065
          : totalLevels <= 100
          ? 0.088 + explode * 0.042
          : 0.072 + explode * 0.034;
  return podiumTop + (level - 2) * towerPitch;
}

// ============================================================================
// GENERATOR 1: DISCRETE-PRESET RESORT-CASINO HIGH-RISE + BASEMENTS + FULL SITE
// ============================================================================
function buildBuildingEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const floors = normalizeBuildingFloors(cfg.buildingFloors);
  const garageOn = cfg.garageEnabled;
  const gDecks = garageOn ? Math.max(1, Math.min(8, cfg.garageDecks)) : 0;
  const side = cfg.garageSide;
  const { gx, gz } = getGarageAnchor(side);

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const starts: StartOption[] = [];

  // Every floor is selectable as a starting location for you and your group.
  const keyLevels = Array.from({ length: floors }, (_, i) => i);

  for (let idx = 0; idx < keyLevels.length; idx++) {
    const lv = keyLevels[idx];
    const k = lv + 1;
    const tag = `L${k}`;
    const isTop = lv === floors - 1;
    const isSkyLobby = k === 25 || k === 50 || k === 75;

    // 4 Pressurized Stairwell Cores + Express Elevator Bank + Central Core
    const centerLabel =
      k === 1
        ? "L1 Grand Lobby & Casino Floor"
        : k === 2
          ? "L2 Retail Promenade & Atrium"
          : k === 3
            ? "L3 Resort Pool & Ballroom Deck"
            : isTop
              ? `${tag} Penthouse & Rooftop Helipad`
              : isSkyLobby
                ? `${tag} Sky-Lobby & Refuge Floor`
                : `${tag} Tower Guest Corridor`;

    nodes.push(
      { id: `l${k}_center`, label: centerLabel, zone: "building", level: lv, floorTag: tag, x: -1.0, z: 0.1 },
      { id: `l${k}_nw_stair`, label: `NW Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: -2.05, z: -0.65 },
      { id: `l${k}_ne_stair`, label: `NE Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: 0.05, z: -0.65 },
      { id: `l${k}_sw_stair`, label: `SW Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: -2.05, z: 0.85 },
      { id: `l${k}_se_stair`, label: `SE Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: 0.05, z: 0.85 },
      { id: `l${k}_elev`, label: `Express Elevator Bank (${tag})`, zone: "building", level: lv, floorTag: tag, x: -1.0, z: -0.55 },
    );

    edges.push(
      { from: `l${k}_center`, to: `l${k}_nw_stair`, kind: "corridor", distFt: 62 },
      { from: `l${k}_center`, to: `l${k}_ne_stair`, kind: "corridor", distFt: 62 },
      { from: `l${k}_center`, to: `l${k}_sw_stair`, kind: "corridor", distFt: 62 },
      { from: `l${k}_center`, to: `l${k}_se_stair`, kind: "corridor", distFt: 62 },
      { from: `l${k}_center`, to: `l${k}_elev`, kind: "corridor", distFt: 32 },
      { from: `l${k}_nw_stair`, to: `l${k}_sw_stair`, kind: "corridor", distFt: 74 },
      { from: `l${k}_ne_stair`, to: `l${k}_se_stair`, kind: "corridor", distFt: 74 },
    );

    // Connect vertical stairwell & express elevator shafts weighted by EXACT floor delta
    if (idx > 0) {
      const prevLv = keyLevels[idx - 1];
      const pk = prevLv + 1;
      const floorDelta = lv - prevLv;
      const stairDist = floorDelta * 26;
      const elevDist = Math.max(18, floorDelta * 8);
      edges.push(
        { from: `l${pk}_nw_stair`, to: `l${k}_nw_stair`, kind: "stairs", distFt: stairDist, label: "NW Pressurized Stair" },
        { from: `l${pk}_ne_stair`, to: `l${k}_ne_stair`, kind: "stairs", distFt: stairDist, label: "NE Pressurized Stair" },
        { from: `l${pk}_sw_stair`, to: `l${k}_sw_stair`, kind: "stairs", distFt: stairDist, label: "SW Pressurized Stair" },
        { from: `l${pk}_se_stair`, to: `l${k}_se_stair`, kind: "stairs", distFt: stairDist, label: "SE Pressurized Stair" },
        { from: `l${pk}_elev`, to: `l${k}_elev`, kind: "elevator", distFt: elevDist, label: "Express Elevator Bank" },
      );
    }

    if (isTop && floors === 1) {
      starts.unshift({ id: `l${k}_center`, label: centerLabel, group: "High-Rise Tower" });
    } else if (isTop) {
      starts.unshift({ id: `l${k}_center`, label: `${tag} Penthouse / Sky Deck (Top)`, group: "High-Rise Tower" });
    } else if (isSkyLobby) {
      starts.push({ id: `l${k}_center`, label: `${tag} Sky-Lobby / Refuge Floor`, group: "High-Rise Tower" });
    }
  }

  // Grand Resort Podium Wings & Supporting Site Infrastructure (L1)
  const northMusterZ = garageOn && side === "north" ? -5.6 : -2.95;
  const southMusterX = garageOn && side === "east" ? 3.35 : garageOn && side === "west" ? -5.35 : -1.0;
  const southMusterZ = garageOn && side === "south" ? 5.65 : 2.95;

  nodes.push(
    { id: "l1_casino", label: "L1 Main Casino / Gaming Floor", zone: "building", level: 0, floorTag: "L1", x: -1.0, z: 1.05 },
    { id: "l1_convention", label: "L1 Convention & Ballroom Wing", zone: "building", level: 0, floorTag: "L1", x: -2.95, z: 0.25 },
    { id: "l1_theater", label: "L1 Theater & Arena Pavilion", zone: "building", level: 0, floorTag: "L1", x: 1.15, z: -0.75 },
    { id: "l1_porte_cochere", label: "Grand Porte-Cochère / Valet Loop", zone: "building", level: 0, floorTag: "L1", x: -1.0, z: -1.85 },
    { id: "l1_loading_dock", label: "Rear Loading Dock & Service Bay", zone: "building", level: 0, floorTag: "L1", x: -3.15, z: -1.45 },
    { id: "l1_clinic", label: "L1 In-Building Medical Clinic / Urgent Care", zone: "building", level: 0, floorTag: "L1 Clinic", x: -2.25, z: 1.45 },
    { id: "l2_daycare", label: "L2 In-Building Daycare & Youth Wing", zone: "building", level: 1, floorTag: "L2 Daycare", x: 1.05, z: 0.95 },
    { id: "muster_north", label: "North Valet Plaza Muster", zone: "exterior", level: 0, floorTag: "Exterior", x: -1.0, z: northMusterZ },
    { id: "muster_south", label: garageOn ? "South Garage & Fire-Lane Muster" : "South Promenade Muster", zone: "exterior", level: 0, floorTag: "Exterior", x: southMusterX, z: southMusterZ },
  );

  edges.push(
    { from: "l1_center", to: "l1_casino", kind: "corridor", distFt: 65 },
    { from: "l1_sw_stair", to: "l1_casino", kind: "corridor", distFt: 48 },
    { from: "l1_se_stair", to: "l1_casino", kind: "corridor", distFt: 48 },
    { from: "l1_sw_stair", to: "l1_convention", kind: "corridor", distFt: 68 },
    { from: "l1_nw_stair", to: "l1_convention", kind: "corridor", distFt: 68 },
    { from: "l1_ne_stair", to: "l1_theater", kind: "corridor", distFt: 72 },
    { from: "l1_se_stair", to: "l1_theater", kind: "corridor", distFt: 72 },
    { from: "l1_center", to: "l1_porte_cochere", kind: "corridor", distFt: 75 },
    { from: "l1_elev", to: "l1_porte_cochere", kind: "corridor", distFt: 58 },
    { from: "l1_convention", to: "l1_loading_dock", kind: "corridor", distFt: 64 },
    { from: "l1_porte_cochere", to: "muster_north", kind: "exit", distFt: 72, label: "Grand Valet Plaza Doors" },
    { from: "l1_loading_dock", to: "muster_north", kind: "exit", distFt: 95, label: "Service Fire-Lane Gate" },
    { from: "l1_casino", to: "muster_south", kind: "exit", distFt: 84, label: "South Promenade Exit" },
    { from: "l1_theater", to: "muster_south", kind: "exit", distFt: 88, label: "Theater East Exit" },
    { from: "l1_clinic", to: "l1_sw_stair", kind: "corridor", distFt: 42 },
    { from: "l1_clinic", to: "l1_casino", kind: "corridor", distFt: 54 },
    { from: "l1_clinic", to: "muster_south", kind: "exit", distFt: 62, label: "Clinic Ambulance Priority Exit" },
    { from: "l2_daycare", to: "l2_se_stair", kind: "corridor", distFt: 38 },
    { from: "l2_daycare", to: "l2_ne_stair", kind: "corridor", distFt: 48 },
  );

  starts.push(
    { id: "l1_casino", label: "L1 Casino / Gaming Floor", group: "Resort Podium" },
    { id: "l1_convention", label: "L1 Convention & Ballroom Wing", group: "Resort Podium" },
    { id: "l1_theater", label: "L1 Theater & Arena Pavilion", group: "Resort Podium" },
    { id: "l2_daycare", label: "L2 In-Building Daycare & Youth Wing", group: "Embedded Facilities" },
    { id: "l1_clinic", label: "L1 In-Building Medical Clinic / Urgent Care", group: "Embedded Facilities" },
  );

  // Draggable / Dockable Multi-Deck Parking Garage (1..8 decks)
  if (garageOn && gDecks > 0) {
    const gKeyLevels = Array.from(new Set([0, ...(gDecks >= 2 ? [1] : []), gDecks - 1])).sort((a, b) => a - b);
    for (let gi = 0; gi < gKeyLevels.length; gi++) {
      const lv = gKeyLevels[gi];
      const k = lv + 1;
      const tag = `P${k}`;
      const entryX = side === "east" ? gx - 0.85 : side === "west" ? gx + 0.85 : gx;
      const entryZ = side === "south" ? gz - 0.85 : side === "north" ? gz + 0.85 : gz + 0.1;

      nodes.push(
        { id: `p${k}_entry`, label: `Garage ${tag} Connector Lobby`, zone: "garage", level: lv, floorTag: tag, x: entryX, z: entryZ },
        { id: `p${k}_stair`, label: `Garage Stair Tower (${tag})`, zone: "garage", level: lv, floorTag: tag, x: gx - 0.65, z: gz - 0.65 },
        { id: `p${k}_ramp`, label: `Garage ${tag} Deck / Ramp`, zone: "garage", level: lv, floorTag: tag, x: gx + 0.65, z: gz + 0.2 },
      );

      edges.push(
        { from: `p${k}_entry`, to: `p${k}_stair`, kind: "corridor", distFt: 38 },
        { from: `p${k}_entry`, to: `p${k}_ramp`, kind: "corridor", distFt: 54 },
        { from: `p${k}_stair`, to: `p${k}_ramp`, kind: "corridor", distFt: 56 },
      );

      if (gi > 0) {
        const prevLv = gKeyLevels[gi - 1];
        const pk = prevLv + 1;
        const delta = lv - prevLv;
        edges.push(
          { from: `p${pk}_stair`, to: `p${k}_stair`, kind: "stairs", distFt: delta * 26, label: "Garage Stair Tower" },
          { from: `p${pk}_ramp`, to: `p${k}_ramp`, kind: "ramp", distFt: delta * 44, label: "Garage Vehicle Ramp" },
        );
      }
    }

    const gExitTarget = side === "north" ? "muster_north" : "muster_south";
    edges.push(
      { from: "p1_entry", to: gExitTarget, kind: "exit", distFt: 54, label: "Garage Ground Exit" },
      { from: "p1_ramp", to: gExitTarget, kind: "exit", distFt: 58, label: "Garage Fire-Lane Exit" },
    );

    const bldgL1Anchor =
      side === "east"
        ? "l1_theater"
        : side === "west"
          ? "l1_convention"
          : side === "north"
            ? "l1_porte_cochere"
            : "l1_casino";
    edges.push({ from: bldgL1Anchor, to: "p1_entry", kind: "breezeway", distFt: 42, label: "Ground Covered Breezeway" });

    if (gDecks >= 2 && floors >= 2) {
      const bldgL2Anchor = side === "east" ? "l2_se_stair" : side === "west" ? "l2_sw_stair" : "l2_center";
      edges.push({ from: bldgL2Anchor, to: "p2_entry", kind: "skybridge", distFt: 44, label: "L2 Glass Skybridge" });
    }

    starts.push({ id: `p${gDecks}_ramp`, label: `Parking Garage P${gDecks} Top Deck`, group: "Parking Garage" });
  }

  // A single-story building keeps its youth wing on the ground floor.
  if (floors === 1) {
    const daycare = nodes.find((n) => n.id === "l2_daycare")!;
    daycare.level = 0;
    daycare.floorTag = "L1 Daycare";
    daycare.label = "L1 In-Building Daycare & Youth Wing";
    const start = starts.find((n) => n.id === "l2_daycare");
    if (start) start.label = daycare.label;
    for (let i = edges.length - 1; i >= 0; i--) {
      if (edges[i].from === "l2_daycare" || edges[i].to === "l2_daycare") edges.splice(i, 1);
    }
    edges.push(
      { from: "l2_daycare", to: "l1_se_stair", kind: "corridor", distFt: 38 },
      { from: "l2_daycare", to: "l1_ne_stair", kind: "corridor", distFt: 48 },
    );
  }

  // Three subterranean levels, appended so existing ground-floor defaults remain stable.
  const basementRooms = [
    { id: "parking", name: "Underground Parking", x: -0.45, z: 0.65 },
    { id: "mechanical", name: "Mechanical & Utility Room", x: -1.55, z: -0.15 },
    { id: "vault", name: "Secure Storage Vault", x: -1.55, z: 0.65 },
  ];
  for (let bi = 1; bi <= 3; bi++) {
    const lv = -bi;
    const tag = `B${bi}`;
    const pre = `b${bi}`;
    const main = basementRooms[bi - 1];
    const upper = bi === 1 ? "l1" : `b${bi - 1}`;
    nodes.push(
      { id: `${pre}_center`, label: `${tag} ${main.name} Concourse`, zone: "building", level: lv, floorTag: tag, x: -1.0, z: 0.1 },
      { id: `${pre}_nw_stair`, label: `NW Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: -2.05, z: -0.65 },
      { id: `${pre}_ne_stair`, label: `NE Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: 0.05, z: -0.65 },
      { id: `${pre}_sw_stair`, label: `SW Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: -2.05, z: 0.85 },
      { id: `${pre}_se_stair`, label: `SE Pressurized Stair (${tag})`, zone: "building", level: lv, floorTag: tag, x: 0.05, z: 0.85 },
      { id: `${pre}_elev`, label: `Express Elevator Bank (${tag})`, zone: "building", level: lv, floorTag: tag, x: -1.0, z: -0.55 },
    );
    for (const suffix of ["nw_stair", "ne_stair", "sw_stair", "se_stair", "elev"]) {
      edges.push({ from: `${pre}_center`, to: `${pre}_${suffix}`, kind: "corridor", distFt: suffix === "elev" ? 32 : 62 });
      edges.push({
        from: `${pre}_${suffix}`, to: `${upper}_${suffix}`,
        kind: suffix === "elev" ? "elevator" : "stairs",
        distFt: suffix === "elev" ? 18 : 26,
        label: suffix === "elev" ? "Express Elevator Bank" : `${suffix.slice(0, 2).toUpperCase()} Pressurized Stair`,
      });
    }
    edges.push(
      { from: `${pre}_nw_stair`, to: `${pre}_sw_stair`, kind: "corridor", distFt: 74 },
      { from: `${pre}_ne_stair`, to: `${pre}_se_stair`, kind: "corridor", distFt: 74 },
    );
    for (const room of basementRooms) {
      nodes.push({ id: `${pre}_${room.id}`, label: `${tag} ${room.name}`, zone: "building", level: lv, floorTag: tag, x: room.x, z: room.z });
      edges.push({ from: `${pre}_center`, to: `${pre}_${room.id}`, kind: "corridor", distFt: 28 });
    }
    starts.push({ id: `${pre}_center`, label: `${tag} ${main.name} Concourse`, group: "Basement Levels" });
  }
  if (garageOn && gDecks > 0) {
    edges.push({ from: "b1_parking", to: "p1_entry", kind: "ramp", distFt: 110, label: "B1 Parking Garage Connector" });
  }

  const nwAll = keyLevels.map((lv) => `l${lv + 1}_nw_stair`);
  const neAll = keyLevels.map((lv) => `l${lv + 1}_ne_stair`);
  const topTag = `L${floors}`;

  const hazards: HazardPlacement[] = [
    {
      id: "hz_nw_stair",
      label: `NW Pressurized Stair Core (L1–${topTag})`,
      level: Math.min(2, floors - 1),
      floorTag: `L1–${topTag}`,
      x: -2.05,
      z: -0.65,
      size: [0.78, 0.62, 0.78],
      blockedNodes: nwAll,
      wideStandOffNodes: [...nwAll, "l1_convention"],
      bottleneckPenaltyMin: Number((3.6 + floors * 0.14).toFixed(1)),
    },
    {
      id: "hz_casino_lobby",
      label: "L1 Grand Casino & Valet Lobby",
      level: 0,
      floorTag: "L1 Podium",
      x: -1.0,
      z: 0.45,
      size: [1.6, 0.52, 1.5],
      blockedNodes: ["l1_center", "l1_casino", "l1_elev"],
      wideStandOffNodes: ["l1_center", "l1_casino", "l1_elev", "l1_porte_cochere"],
      bottleneckPenaltyMin: Number((4.8 + floors * 0.16).toFixed(1)),
    },
    {
      id: "hz_ne_stair",
      label: `NE Pressurized Stair & Theater Wing`,
      level: Math.min(1, floors - 1),
      floorTag: `L1–${topTag}`,
      x: 0.05,
      z: -0.65,
      size: [0.82, 0.6, 0.82],
      blockedNodes: neAll,
      wideStandOffNodes: [...neAll, "l1_theater"],
      bottleneckPenaltyMin: Number((3.4 + floors * 0.13).toFixed(1)),
    },
  ];

  const tierName =
    floors >= 80
      ? "Supertall Resort-Casino High-Rise"
      : floors >= 40
        ? "Vegas-Scale Resort-Casino"
        : floors >= 15
          ? "High-Rise Hotel & Convention Complex"
          : "Multi-Wing Commercial & Resort Complex";

  const estOccupants = Math.round(420 + floors * 108 + (garageOn ? gDecks * 45 : 0));
  const baseClearMin = Number((8.5 + floors * 0.56 + (garageOn ? gDecks * 0.25 : 0)).toFixed(1));

  const result: EnvironmentConfig = {
    id: "building",
    label: "Resort High-Rise + Garage",
    shortLabel: "On Land",
    subtitle: `${floors}-floor ${tierName} with three basement levels (B1–B3), Casino Podium, Convention & Theater Wings, Porte-Cochère, Loading Dock, Chiller Plant, ${garageOn ? `${gDecks}-deck garage docked ${side.toUpperCase()}` : "standalone site"}, and Rooftop Helipad.`,
    occupantLabel: `~${estOccupants.toLocaleString("en-US")} guests, staff & occupants (illustrative model)`,
    baseClearMin,
    benchmarkRef: "Audited 10,000-incident venue benchmark: 30.92 min mean clearance with Pierce vs. 33.9 min baseline; 60M-scenario mean CEP 4.00 m.",
    defaultStart: `l${floors}_center`,
    defaultGuidanceDest: "muster_north",
    defaultMeetupDest: "meet_alex",
    defaultPassDest: "pass_land_muster",
    defaultHazard: "hz_nw_stair",
    musterNodeIds: ["muster_north", "muster_south"],
    nodes,
    edges,
    starts,
    destinations: [
      { id: "muster_north", label: "North Valet Plaza Muster", mode: "guidance", nodeId: "muster_north" },
      { id: "muster_south", label: garageOn ? "South Garage & Fire-Lane Muster" : "South Promenade Muster", mode: "guidance", nodeId: "muster_south" },
      { id: "nearest_exit", label: "Nearest Open Muster Plaza", mode: "guidance", nodeId: "nearest_exit" },
      floors === 1
        ? { id: "meet_alex", label: "Meet Alex — L1 Convention & Ballroom Wing", mode: "meetup", nodeId: "l1_convention", partnerName: "Alex", partnerLocationLabel: "L1 Convention & Ballroom Wing" }
        : { id: "meet_alex", label: "Meet Alex — L2 Retail Promenade", mode: "meetup", nodeId: "l2_center", partnerName: "Alex", partnerLocationLabel: "L2 Retail Promenade" },
      { id: "meet_daycare", label: floors === 1 ? "Reunite — L1 In-Building Daycare Wing" : "Reunite — L2 In-Building Daycare Wing", mode: "meetup", nodeId: "l2_daycare", partnerName: "Youth Care Lead", partnerLocationLabel: "L2 In-Building Daycare Wing" },
      { id: "meet_team", label: "Meet Group — North Valet Muster", mode: "meetup", nodeId: "muster_north", partnerName: "Floor Warden", partnerLocationLabel: "North Valet Plaza Muster" },
      {
        id: "pass_land_muster",
        label: "North Plaza Muster Check-In Pass",
        mode: "pass",
        nodeId: "muster_north",
        passCode: "TIL-MSTR-4082",
        passRole: "Verified Guest · Offline Mesh",
        passDetail: "Zero-signal QR & local-mesh headcount check-in at exterior muster.",
      },
      {
        id: "pass_inbldg_daycare",
        label: "L2 In-Building Daycare Custody Pass",
        mode: "pass",
        nodeId: "l2_daycare",
        passCode: "TIL-KID-8814",
        passRole: "Opt-in Group Reunification · Zero Facial Recognition",
        passDetail: "Encrypted local-mesh guardian custody pass for the embedded L2 Daycare Wing.",
      },
      {
        id: "pass_south_muster",
        label: "South Fire-Lane Accountability Pass",
        mode: "pass",
        nodeId: "muster_south",
        passCode: "TIL-EXIT-9120",
        passRole: "Staff / Guest · Verified Safe",
        passDetail: "Offline accountability confirmation synced to Super Sky responder tablet.",
      },
    ],
    hazards,
  };

  for (let bi = 1; bi <= 3; bi++) {
    const pre = `b${bi}`;
    result.hazards.push({
      id: `hz_${pre}`,
      label: `B${bi} ${basementRooms[bi - 1].name}`,
      level: -bi,
      floorTag: `B${bi}`,
      x: -1,
      z: 0.1,
      size: [1.2, 0.4, 1.0],
      blockedNodes: [`${pre}_center`],
      wideStandOffNodes: [`${pre}_center`],
      bottleneckPenaltyMin: 3.2 + bi * 0.4,
    });
  }

  // Consistent public floor names throughout routes, timelines, and devices.
  const rename = (text: string) => text.replace(/\bL(\d+)\b/g, "$1F");
  for (const n of result.nodes) { n.label = rename(n.label); n.floorTag = rename(n.floorTag); }
  for (const e of result.edges) { if (e.label) e.label = rename(e.label); }
  for (const st of result.starts) st.label = rename(st.label);
  for (const h of result.hazards) { h.label = rename(h.label); h.floorTag = rename(h.floorTag); }
  for (const d of result.destinations) {
    d.label = rename(d.label);
    if (d.partnerLocationLabel) d.partnerLocationLabel = rename(d.partnerLocationLabel);
    if (d.passDetail) d.passDetail = rename(d.passDetail);
    if (floors === 1 && d.id === "meet_daycare") d.partnerLocationLabel = "1F In-Building Daycare & Youth Wing";
    if (floors === 1 && d.id === "pass_inbldg_daycare") {
      d.label = d.label.replace("2F", "1F");
      d.passDetail = d.passDetail?.replace("2F", "1F");
    }
  }
  return result;
}

// ============================================================================
// GENERATOR 2: 3-TO-20-DECK MEGA-VESSEL + FULL CRUISE TERMINAL & PORT DOCK
// ============================================================================
function buildShipEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const { decks, baseLength, baseBeam } = getShipScale(cfg.shipDecks);
  const docked = cfg.shipDocked;
  const aftX = -baseLength * 0.3;
  const fwdX = baseLength * 0.25;
  const midX = -0.05;
  const musterIdx = Math.min(decks - 2, Math.max(1, Math.floor(decks * 0.45)));
  const musterNum = musterIdx + 1;

  const keyDecks = Array.from({ length: decks }, (_, i) => i);

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const starts: StartOption[] = [];

  for (let idx = 0; idx < keyDecks.length; idx++) {
    const lv = keyDecks[idx];
    const k = lv + 1;
    const tag = `Deck ${k}`;
    const isTop = lv === decks - 1;
    const midLabel =
      k === 1
        ? "Deck 1 — Lower Cabins & Crew"
        : k === 2
          ? "Deck 2 — Central Atrium & Gangway"
          : k === musterNum
            ? `Deck ${k} — Lifeboat Muster Promenade`
            : isTop
              ? `Deck ${k} — Bridge & Aft Helipad`
              : `Deck ${k} — Upper Staterooms / Lido`;

    nodes.push(
      { id: `s_d${k}_aft`, label: `Aft Stair Core (D${k})`, zone: "ship", level: lv, floorTag: tag, x: aftX, z: 0 },
      { id: `s_d${k}_mid`, label: midLabel, zone: "ship", level: lv, floorTag: tag, x: midX, z: 0.1 },
      { id: `s_d${k}_fwd`, label: `Forward Stair Core (D${k})`, zone: "ship", level: lv, floorTag: tag, x: fwdX, z: 0 },
    );

    const hDist = Math.round(baseLength * 22);
    edges.push(
      { from: `s_d${k}_aft`, to: `s_d${k}_mid`, kind: "corridor", distFt: hDist },
      { from: `s_d${k}_mid`, to: `s_d${k}_fwd`, kind: "corridor", distFt: hDist },
    );

    if (idx > 0) {
      const prevLv = keyDecks[idx - 1];
      const pk = prevLv + 1;
      const dDelta = lv - prevLv;
      edges.push(
        { from: `s_d${pk}_aft`, to: `s_d${k}_aft`, kind: "stairs", distFt: dDelta * 24, label: "Aft Stair Core" },
        { from: `s_d${pk}_fwd`, to: `s_d${k}_fwd`, kind: "stairs", distFt: dDelta * 24, label: "Forward Stair Core" },
        { from: `s_d${pk}_mid`, to: `s_d${k}_mid`, kind: "elevator", distFt: Math.max(16, dDelta * 9), label: "Atrium Passenger Lift" },
      );
    }
  }

  // Onboard Muster Stations (Starboard Lifeboat Bays)
  nodes.push(
    { id: "s_muster_aft", label: `Muster Station A (Deck ${musterNum} Aft)`, zone: "ship", level: musterIdx, floorTag: `Deck ${musterNum}`, x: aftX, z: -baseBeam * 0.44 },
    { id: "s_muster_stbd", label: `Muster Station B (Deck ${musterNum} Fwd)`, zone: "ship", level: musterIdx, floorTag: `Deck ${musterNum}`, x: fwdX * 0.55, z: -baseBeam * 0.44 },
  );
  edges.push(
    { from: `s_d${musterNum}_aft`, to: "s_muster_aft", kind: "exit", distFt: 36, label: "Aft Lifeboat Promenade" },
    { from: `s_d${musterNum}_mid`, to: "s_muster_stbd", kind: "exit", distFt: 48, label: "Midship Muster Doors" },
    { from: `s_d${musterNum}_fwd`, to: "s_muster_stbd", kind: "exit", distFt: 38, label: "Forward Lifeboat Bay" },
  );

  const musterNodeIds = ["s_muster_aft", "s_muster_stbd"];

  // Attached Cruise Terminal & Port Dock Complex (when Docked at Pier)
  const pierZ = baseBeam * 0.55 + 1.15;
  const termZ = pierZ + 1.35;
  if (docked) {
    nodes.push(
      { id: "port_gangway", label: "Articulated Passenger Gangway", zone: "port", level: 1, floorTag: "Gangway", x: midX, z: pierZ - 0.35 },
      { id: "port_terminal_l2", label: "Cruise Terminal L2 Boarding Gates", zone: "port", level: 1, floorTag: "Terminal L2", x: midX, z: termZ },
      { id: "port_terminal_l1", label: "Cruise Terminal L1 Customs & Security", zone: "port", level: 0, floorTag: "Terminal L1", x: midX, z: termZ },
      { id: "port_parking", label: "Port Parking Structure & Shuttle Bay", zone: "port", level: 0, floorTag: "Port Garage", x: 2.35, z: termZ + 0.15 },
      { id: "port_shore_muster", label: "Shoreline Port Muster Assembly", zone: "exterior", level: 0, floorTag: "Shoreline", x: -2.35, z: termZ + 0.25 },
    );

    edges.push(
      { from: "s_d2_mid", to: "port_gangway", kind: "skybridge", distFt: 58, label: "Articulated Passenger Gangway" },
      { from: "port_gangway", to: "port_terminal_l2", kind: "corridor", distFt: 64 },
      { from: "port_terminal_l2", to: "port_terminal_l1", kind: "stairs", distFt: 28, label: "Terminal Concourse Stairs" },
      { from: "port_terminal_l1", to: "port_parking", kind: "corridor", distFt: 92 },
      { from: "port_terminal_l1", to: "port_shore_muster", kind: "exit", distFt: 84, label: "Shoreline Assembly Gate" },
      { from: "port_parking", to: "port_shore_muster", kind: "exit", distFt: 110, label: "Port Promenade Walkway" },
    );
    musterNodeIds.push("port_shore_muster");
  }

  starts.push(
    { id: `s_d${decks}_mid`, label: `Deck ${decks} — Bridge / Top Lounge`, group: "Upper Decks" },
    { id: "s_d1_mid", label: "Deck 1 — Lower Cabins (Mid)", group: "Lower Decks" },
    { id: "s_d2_mid", label: "Deck 2 — Central Atrium", group: "Main Decks" },
  );
  if (docked) {
    starts.push({ id: "port_terminal_l2", label: "Cruise Terminal L2 Boarding Gates (Ashore)", group: "Port & Terminal" });
  }

  const aftAll = keyDecks.map((lv) => `s_d${lv + 1}_aft`);
  const fwdAll = keyDecks.map((lv) => `s_d${lv + 1}_fwd`);

  const scaleLabel =
    decks <= 4 ? "Coastal Vessel" : decks <= 8 ? "Mid-Size Vessel" : decks <= 13 ? "Ocean Voyager Class" : "Mega-Vessel";
  const estOccupants = Math.round(220 + decks * 290 + (docked ? 650 : 0));
  const baseClearMin = Number((10.0 + decks * 1.45).toFixed(1));

  return {
    id: "ship",
    label: "Ship + Cruise Terminal",
    shortLabel: "At Sea / Port",
    subtitle: `${scaleLabel} (${decks} synthetic decks) ${docked ? "docked at Two-Story Cruise Terminal with articulated gangway, port parking, shuttle bays & cargo crane" : "operating At Sea"} with offline multi-deck & shore routing.`,
    occupantLabel: `~${estOccupants.toLocaleString("en-US")} passengers, crew${docked ? " & terminal guests" : ""} (illustrative model)`,
    baseClearMin,
    benchmarkRef: "Maritime multi-deck egress & port-embarkation model: offline deck-confidence guidance, balanced lifeboat muster, and On board / Ashore accountability.",
    defaultStart: `s_d${decks}_mid`,
    defaultGuidanceDest: docked ? "port_shore_muster" : "s_muster_stbd",
    defaultMeetupDest: "s_meet_maya",
    defaultPassDest: "s_pass_muster",
    defaultHazard: "s_hz_fwd_stair",
    musterNodeIds,
    nodes,
    edges,
    starts,
    destinations: [
      ...(docked ? [{ id: "port_shore_muster", label: "Shoreline Port Muster Assembly (Ashore)", mode: "guidance" as const, nodeId: "port_shore_muster" }] : []),
      { id: "s_muster_stbd", label: `Muster Station B (Deck ${musterNum} Fwd)`, mode: "guidance", nodeId: "s_muster_stbd" },
      { id: "s_muster_aft", label: `Muster Station A (Deck ${musterNum} Aft)`, mode: "guidance", nodeId: "s_muster_aft" },
      { id: "nearest_exit", label: "Nearest Open Muster / Assembly", mode: "guidance", nodeId: "nearest_exit" },
      { id: "s_meet_maya", label: "Meet Maya — Deck 2 Central Atrium", mode: "meetup", nodeId: "s_d2_mid", partnerName: "Maya", partnerLocationLabel: "Deck 2 Central Atrium" },
      ...(docked ? [{ id: "s_meet_terminal", label: "Meet Family — Cruise Terminal L2 (Ashore)", mode: "meetup" as const, nodeId: "port_terminal_l2", partnerName: "Family Group", partnerLocationLabel: "Cruise Terminal L2 Boarding Gates" }] : []),
      {
        id: "s_pass_muster",
        label: docked ? "Terminal Boarding & Muster Pierce Pass" : "Muster Station B Embarkation Pass",
        mode: "pass",
        nodeId: docked ? "port_terminal_l2" : "s_muster_stbd",
        passCode: "TIL-SEA-7714",
        passRole: "Cabin 1104 · Party of 4 · On board / Ashore",
        passDetail: "Offline vessel-to-terminal boarding gate & muster accountability pass.",
      },
    ],
    hazards: [
      {
        id: "s_hz_fwd_stair",
        label: `Forward Stair Core (Decks 1–${decks})`,
        level: Math.min(2, decks - 1),
        floorTag: `Decks 1–${decks}`,
        x: fwdX,
        z: 0,
        size: [0.7, 0.48, 0.7],
        blockedNodes: fwdAll,
        wideStandOffNodes: fwdAll,
        bottleneckPenaltyMin: Number((4.5 + decks * 0.42).toFixed(1)),
      },
      ...(docked
        ? [
            {
              id: "s_hz_gangway",
              label: "Passenger Gangway & Pier Apron",
              level: 1,
              floorTag: "Gangway",
              x: midX,
              z: pierZ - 0.35,
              size: [1.1, 0.44, 0.9] as [number, number, number],
              blockedNodes: ["port_gangway"],
              wideStandOffNodes: ["port_gangway", "port_terminal_l2"],
              bottleneckPenaltyMin: 6.4,
            },
          ]
        : []),
      {
        id: "s_hz_aft_stair",
        label: `Aft Stair Core (Decks 1–${decks})`,
        level: Math.min(2, decks - 1),
        floorTag: `Decks 1–${decks}`,
        x: aftX,
        z: 0,
        size: [0.7, 0.48, 0.7],
        blockedNodes: aftAll,
        wideStandOffNodes: aftAll,
        bottleneckPenaltyMin: Number((4.2 + decks * 0.38).toFixed(1)),
      },
    ],
  };
}

// ============================================================================
// GENERATOR 3: RECONFIGURABLE DAYCARE / YOUTH CENTER
// ============================================================================
function buildDaycareEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const scale = cfg.daycareScale;
  const isCompact = scale === "compact";
  const isMulti = scale === "multiwing";

  const nodes: GraphNode[] = [
    { id: "dc_lobby", label: "Check-In / Guardian Lobby", zone: "daycare", level: 0, floorTag: "L1 Wing A", x: -2.15, z: 0.75 },
    { id: "dc_infant", label: "Infant Room (West)", zone: "daycare", level: 0, floorTag: "L1 Wing W", x: -2.15, z: -0.75 },
    { id: "dc_hall", label: "Central Activity Hall", zone: "daycare", level: 0, floorTag: "L1 Center", x: -0.25, z: 0.15 },
    { id: "dc_prek", label: "Pre-K Classroom (East)", zone: "daycare", level: 0, floorTag: "L1 Wing E", x: 1.65, z: -0.45 },
    { id: "dc_gate_north", label: "North Safe Pickup Gate", zone: "exterior", level: 0, floorTag: "Exterior", x: 0.0, z: -1.95 },
    { id: "dc_gate_south", label: "South Courtyard Pickup Gate", zone: "exterior", level: 0, floorTag: "Exterior", x: 1.55, z: 1.95 },
  ];

  const edges: GraphEdge[] = [
    { from: "dc_lobby", to: "dc_infant", kind: "corridor", distFt: 36 },
    { from: "dc_lobby", to: "dc_hall", kind: "corridor", distFt: 48 },
    { from: "dc_infant", to: "dc_hall", kind: "corridor", distFt: 52 },
    { from: "dc_hall", to: "dc_prek", kind: "corridor", distFt: 48 },
    { from: "dc_infant", to: "dc_gate_north", kind: "exit", distFt: 58, label: "West Corridor North Exit" },
    { from: "dc_prek", to: "dc_gate_south", kind: "exit", distFt: 54, label: "East Courtyard Gate" },
  ];

  if (!isCompact) {
    nodes.push(
      { id: "dc_toddler", label: "Toddler Room (North)", zone: "daycare", level: 0, floorTag: "L1 Wing N", x: 0.0, z: -0.85 },
      { id: "dc_courtyard", label: "Fenced Play Courtyard", zone: "daycare", level: 0, floorTag: "Courtyard", x: 1.55, z: 0.85 },
    );
    edges.push(
      { from: "dc_infant", to: "dc_toddler", kind: "corridor", distFt: 46 },
      { from: "dc_toddler", to: "dc_hall", kind: "corridor", distFt: 32 },
      { from: "dc_toddler", to: "dc_prek", kind: "corridor", distFt: 46 },
      { from: "dc_toddler", to: "dc_gate_north", kind: "exit", distFt: 38, label: "North Safe Pickup Gate" },
      { from: "dc_hall", to: "dc_courtyard", kind: "corridor", distFt: 44 },
      { from: "dc_prek", to: "dc_courtyard", kind: "corridor", distFt: 36 },
      { from: "dc_courtyard", to: "dc_gate_south", kind: "exit", distFt: 34, label: "South Courtyard Gate" },
    );
  } else {
    edges.push({ from: "dc_hall", to: "dc_gate_north", kind: "exit", distFt: 46, label: "North Safe Pickup Gate" });
  }

  if (isMulti) {
    nodes.push(
      { id: "dc_l2_stem", label: "L2 After-School STEM Room", zone: "daycare", level: 1, floorTag: "L2 Upper", x: -1.15, z: -0.35 },
      { id: "dc_l2_art", label: "L2 Youth Art Studio", zone: "daycare", level: 1, floorTag: "L2 Upper", x: 0.95, z: -0.35 },
    );
    edges.push(
      { from: "dc_l2_stem", to: "dc_l2_art", kind: "corridor", distFt: 46 },
      { from: "dc_infant", to: "dc_l2_stem", kind: "stairs", distFt: 26, label: "West Youth Stair" },
      { from: "dc_prek", to: "dc_l2_art", kind: "stairs", distFt: 26, label: "East Youth Stair" },
    );
  }

  const starts: StartOption[] = [
    ...(isMulti ? [{ id: "dc_l2_stem", label: "L2 After-School STEM Room", group: "Upper Wing" }] : []),
    { id: "dc_prek", label: "Pre-K Classroom (East)", group: "Classrooms" },
    { id: "dc_infant", label: "Infant Room (West)", group: "Classrooms" },
    { id: "dc_lobby", label: "Check-In / Guardian Lobby", group: "Entrance" },
  ];

  const occupantLabel = isCompact
    ? "~55 children & staff (compact youth model)"
    : isMulti
      ? "~165 children & staff (2-story multi-wing model)"
      : "~95 children & staff (standard youth custody model)";

  return {
    id: "daycare",
    label: "Daycare / Youth Center",
    shortLabel: "Daycare",
    subtitle: isMulti
      ? "2-story multi-wing youth center with Ground classrooms, L2 STEM & Art wing, parent pickup lane, fenced Courtyard, and verified Safe Pickup Gates."
      : isCompact
        ? "Compact 3-room early-learning center with Infant & Pre-K suites, parent pickup lane, and Safe Pickup Gates."
        : "Standard 6-room early-learning center with Infant, Toddler & Pre-K classrooms, Activity Hall, parent pickup drive-through, Courtyard, and Safe Pickup Gates.",
    occupantLabel,
    baseClearMin: isCompact ? 5.2 : isMulti ? 8.6 : 6.8,
    benchmarkRef: "Illustrative youth custody & guardian-reunification model: offline perimeter custody, Zero Facial Recognition, and verified parent release.",
    defaultStart: isMulti ? "dc_l2_stem" : "dc_prek",
    defaultGuidanceDest: "dc_gate_north",
    defaultMeetupDest: "dc_meet_child",
    defaultPassDest: "dc_pass_pickup",
    defaultHazard: "dc_hz_hall",
    musterNodeIds: ["dc_gate_north", "dc_gate_south"],
    nodes,
    edges,
    starts,
    destinations: [
      { id: "dc_gate_north", label: "North Safe Pickup Gate", mode: "guidance", nodeId: "dc_gate_north" },
      { id: "dc_gate_south", label: "South Courtyard Pickup Gate", mode: "guidance", nodeId: "dc_gate_south" },
      { id: "nearest_exit", label: "Nearest Open Safe Pickup Gate", mode: "guidance", nodeId: "nearest_exit" },
      { id: "dc_meet_child", label: "Reunite — Infant Room / Safe Gate", mode: "meetup", nodeId: "dc_infant", partnerName: "Guardian", partnerLocationLabel: "Infant Room Wing" },
      {
        id: "dc_pass_pickup",
        label: "Opt-in Group Reunification Pass",
        mode: "pass",
        nodeId: "dc_gate_north",
        passCode: "TIL-KID-2241",
        passRole: "Opt-in Group Reunification · Zero Facial Recognition",
        passDetail: "Encrypted local-mesh custody token matching parent to child at Safe Pickup Gate.",
      },
    ],
    hazards: [
      {
        id: "dc_hz_hall",
        label: "Central Activity Hall",
        level: 0,
        floorTag: "L1 Center",
        x: -0.25,
        z: 0.15,
        size: [1.2, 0.45, 0.9],
        blockedNodes: ["dc_hall"],
        wideStandOffNodes: ["dc_hall"],
        bottleneckPenaltyMin: 3.1,
      },
      {
        id: "dc_hz_lobby",
        label: "Check-In / Guardian Lobby",
        level: 0,
        floorTag: "L1 Wing A",
        x: -2.15,
        z: 0.75,
        size: [1.1, 0.45, 0.9],
        blockedNodes: ["dc_lobby"],
        wideStandOffNodes: ["dc_lobby", "dc_infant"],
        bottleneckPenaltyMin: 2.8,
      },
    ],
  };
}

// ============================================================================
// GENERATOR 4: DEDICATED HOSPITAL CAMPUS (3 TO 12 FLOORS)
// ============================================================================
function buildHospitalEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const floors = Math.max(3, Math.min(12, cfg.hospitalFloors));
  const keyLevels = Array.from({ length: floors }, (_, i) => i);

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const starts: StartOption[] = [];

  for (let idx = 0; idx < keyLevels.length; idx++) {
    const lv = keyLevels[idx];
    const k = lv + 1;
    const tag = `L${k}`;
    const isTop = lv === floors - 1;
    const centerLabel =
      k === 1
        ? "L1 ER Triage & Main Lobby"
        : k === 2
          ? "L2 Surgical & ICU Wing"
          : isTop
            ? `${tag} Inpatient Penthouse & Medevac Helipad`
            : `${tag} Inpatient Care Tower`;

    nodes.push(
      { id: `h_l${k}_core`, label: centerLabel, zone: "hospital", level: lv, floorTag: tag, x: -0.6, z: 0.0 },
      { id: `h_l${k}_w_stair`, label: `West Medical Stair (${tag})`, zone: "hospital", level: lv, floorTag: tag, x: -1.85, z: -0.45 },
      { id: `h_l${k}_e_stair`, label: `East Medical Stair (${tag})`, zone: "hospital", level: lv, floorTag: tag, x: 0.65, z: -0.45 },
      { id: `h_l${k}_elev`, label: `Priority Patient Lift (${tag})`, zone: "hospital", level: lv, floorTag: tag, x: -0.6, z: -0.6 },
    );

    edges.push(
      { from: `h_l${k}_core`, to: `h_l${k}_w_stair`, kind: "corridor", distFt: 54 },
      { from: `h_l${k}_core`, to: `h_l${k}_e_stair`, kind: "corridor", distFt: 54 },
      { from: `h_l${k}_core`, to: `h_l${k}_elev`, kind: "corridor", distFt: 28 },
    );

    if (idx > 0) {
      const pk = keyLevels[idx - 1] + 1;
      const d = lv - keyLevels[idx - 1];
      edges.push(
        { from: `h_l${pk}_w_stair`, to: `h_l${k}_w_stair`, kind: "stairs", distFt: d * 28, label: "West Medical Stair" },
        { from: `h_l${pk}_e_stair`, to: `h_l${k}_e_stair`, kind: "stairs", distFt: d * 28, label: "East Medical Stair" },
        { from: `h_l${pk}_elev`, to: `h_l${k}_elev`, kind: "elevator", distFt: d * 12, label: "Priority Patient Lift" },
      );
    }

    if (isTop) starts.unshift({ id: `h_l${k}_core`, label: `${tag} Inpatient Ward / Medevac Deck`, group: "Inpatient Tower" });
  }

  nodes.push(
    { id: "h_er_bay", label: "ER & Ambulance Bay (West)", zone: "hospital", level: 0, floorTag: "L1 ER", x: -2.85, z: 0.65 },
    { id: "h_imaging", label: "L1 Diagnostic Imaging Wing", zone: "hospital", level: 0, floorTag: "L1 Imaging", x: 1.25, z: 0.55 },
    { id: "h_garage", label: "Attached Visitor Parking Garage", zone: "garage", level: 0, floorTag: "Garage P1", x: 2.85, z: 0.1 },
    { id: "h_muster_north", label: "North Medical Staging Plaza", zone: "exterior", level: 0, floorTag: "Exterior", x: -0.6, z: -2.35 },
    { id: "h_muster_south", label: "South Ambulance & Patient Staging", zone: "exterior", level: 0, floorTag: "Exterior", x: -2.35, z: 2.35 },
  );

  edges.push(
    { from: "h_l1_w_stair", to: "h_er_bay", kind: "corridor", distFt: 48 },
    { from: "h_l1_core", to: "h_er_bay", kind: "corridor", distFt: 72 },
    { from: "h_l1_e_stair", to: "h_imaging", kind: "corridor", distFt: 46 },
    { from: "h_imaging", to: "h_garage", kind: "breezeway", distFt: 58, label: "Hospital Visitor Breezeway" },
    { from: "h_l1_core", to: "h_muster_north", kind: "exit", distFt: 68, label: "North Main Medical Doors" },
    { from: "h_er_bay", to: "h_muster_south", kind: "exit", distFt: 54, label: "ER Ambulance Apron" },
    { from: "h_garage", to: "h_muster_north", kind: "exit", distFt: 95, label: "Garage North Walkway" },
  );

  starts.push(
    { id: "h_l2_core", label: "L2 Surgical & ICU Wing", group: "Clinical Wings" },
    { id: "h_er_bay", label: "L1 ER & Ambulance Bay", group: "Clinical Wings" },
    { id: "h_imaging", label: "L1 Diagnostic Imaging Wing", group: "Clinical Wings" },
  );

  const wAll = keyLevels.map((lv) => `h_l${lv + 1}_w_stair`);
  const eAll = keyLevels.map((lv) => `h_l${lv + 1}_e_stair`);
  const estOcc = Math.round(320 + floors * 135);

  return {
    id: "hospital",
    label: "Hospital Campus",
    shortLabel: "Hospital",
    subtitle: `${floors}-floor dedicated Hospital Campus with ER & Ambulance Bay, Surgical/ICU Wing, Diagnostic Imaging, Inpatient Tower, Medevac Helipad, and Attached Visitor Garage.`,
    occupantLabel: `~${estOcc.toLocaleString("en-US")} patients, clinicians & visitors (illustrative medical model)`,
    baseClearMin: Number((12.5 + floors * 1.25).toFixed(1)),
    benchmarkRef: "Illustrative medical-priority egress model: balances non-ambulatory / clinical transfer routes, ICU staging, and offline staff-patient accountability.",
    defaultStart: `h_l${floors}_core`,
    defaultGuidanceDest: "h_muster_north",
    defaultMeetupDest: "h_meet_charge",
    defaultPassDest: "h_pass_patient",
    defaultHazard: "h_hz_w_stair",
    musterNodeIds: ["h_muster_north", "h_muster_south"],
    nodes,
    edges,
    starts,
    destinations: [
      { id: "h_muster_north", label: "North Medical Staging Plaza", mode: "guidance", nodeId: "h_muster_north" },
      { id: "h_muster_south", label: "South Ambulance & Patient Staging", mode: "guidance", nodeId: "h_muster_south" },
      { id: "nearest_exit", label: "Nearest Open Medical Staging Plaza", mode: "guidance", nodeId: "nearest_exit" },
      { id: "h_meet_charge", label: "Meet Charge Nurse — L2 ICU / Staging", mode: "meetup", nodeId: "h_l2_core", partnerName: "Charge Nurse", partnerLocationLabel: "L2 Surgical & ICU Wing" },
      {
        id: "h_pass_patient",
        label: "Patient & Staff Accountability Pierce Pass",
        mode: "pass",
        nodeId: "h_muster_north",
        passCode: "TIL-MED-5509",
        passRole: "Clinical Staff & Patient Transfer · Offline",
        passDetail: "Encrypted local-mesh patient-to-clinician accountability at safe medical staging.",
      },
    ],
    hazards: [
      { id: "h_hz_w_stair", label: `West Medical Stair Core (L1–L${floors})`, level: 1, floorTag: `L1–L${floors}`, x: -1.85, z: -0.45, size: [0.74, 0.52, 0.74], blockedNodes: wAll, wideStandOffNodes: [...wAll, "h_er_bay"], bottleneckPenaltyMin: 5.2 },
      { id: "h_hz_er", label: "L1 ER & Ambulance Entry", level: 0, floorTag: "L1 ER", x: -2.85, z: 0.65, size: [1.15, 0.48, 1.05], blockedNodes: ["h_er_bay"], wideStandOffNodes: ["h_er_bay", "h_l1_w_stair"], bottleneckPenaltyMin: 4.8 },
      { id: "h_hz_e_stair", label: `East Medical Stair & Imaging`, level: 1, floorTag: `L1–L${floors}`, x: 0.65, z: -0.45, size: [0.74, 0.52, 0.74], blockedNodes: eAll, wideStandOffNodes: [...eAll, "h_imaging"], bottleneckPenaltyMin: 4.6 },
    ],
  };
}

// ============================================================================
// GENERATOR 5: GENERIC SPORTING ARENA (8,000 TO 22,000 CAPACITY)
// ============================================================================
function buildArenaEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const scale = cfg.arenaScale;
  const cap = scale === "compact" ? 8000 : scale === "mega" ? 22000 : 15000;
  const r = scale === "compact" ? 2.1 : scale === "mega" ? 2.85 : 2.45;

  const nodes: GraphNode[] = [
    // Level 0: Event Floor / Court + 4 Quadrant Tunnels + Exterior Plazas
    { id: "a_court", label: "Event Floor / Center Court", zone: "arena", level: 0, floorTag: "Floor", x: 0, z: 0 },
    { id: "a_t_nw", label: "NW Quadrant Exit Tunnel", zone: "arena", level: 0, floorTag: "Lower", x: -r * 0.65, z: -r * 0.55 },
    { id: "a_t_ne", label: "NE Quadrant Exit Tunnel", zone: "arena", level: 0, floorTag: "Lower", x: r * 0.65, z: -r * 0.55 },
    { id: "a_t_sw", label: "SW Quadrant Exit Tunnel", zone: "arena", level: 0, floorTag: "Lower", x: -r * 0.65, z: r * 0.55 },
    { id: "a_t_se", label: "SE Quadrant Exit Tunnel", zone: "arena", level: 0, floorTag: "Lower", x: r * 0.65, z: r * 0.55 },
    { id: "a_muster_n", label: "North Box Office & Transit Plaza", zone: "exterior", level: 0, floorTag: "Exterior", x: 0, z: -r - 1.15 },
    { id: "a_muster_s", label: "South Parking & Muster Plaza", zone: "exterior", level: 0, floorTag: "Exterior", x: 0, z: r + 1.15 },
    // Level 1: Lower Concourse Ring & Luxury Suites
    { id: "a_c1_n", label: "Lower Concourse North (Sec 101–108)", zone: "arena", level: 1, floorTag: "L1 Ring", x: 0, z: -r * 0.78 },
    { id: "a_c1_s", label: "Lower Concourse South (Sec 112–120)", zone: "arena", level: 1, floorTag: "L1 Ring", x: 0, z: r * 0.78 },
    { id: "a_c1_w", label: "Lower Concourse West / Club Suites", zone: "arena", level: 1, floorTag: "L1 Ring", x: -r * 0.85, z: 0 },
    { id: "a_c1_e", label: "Lower Concourse East / Suite Level", zone: "arena", level: 1, floorTag: "L1 Ring", x: r * 0.85, z: 0 },
    // Level 2: Upper Bowl Concourse
    { id: "a_c2_n", label: "Upper Bowl North (Sec 301–310)", zone: "arena", level: 2, floorTag: "Upper Bowl", x: 0, z: -r * 0.82 },
    { id: "a_c2_s", label: "Upper Bowl South (Sec 315–324)", zone: "arena", level: 2, floorTag: "Upper Bowl", x: 0, z: r * 0.82 },
  ];

  const edges: GraphEdge[] = [
    { from: "a_court", to: "a_t_nw", kind: "corridor", distFt: 75 },
    { from: "a_court", to: "a_t_ne", kind: "corridor", distFt: 75 },
    { from: "a_court", to: "a_t_sw", kind: "corridor", distFt: 75 },
    { from: "a_court", to: "a_t_se", kind: "corridor", distFt: 75 },
    { from: "a_t_nw", to: "a_muster_n", kind: "exit", distFt: 95, label: "NW Plaza Portal" },
    { from: "a_t_ne", to: "a_muster_n", kind: "exit", distFt: 95, label: "NE Plaza Portal" },
    { from: "a_t_sw", to: "a_muster_s", kind: "exit", distFt: 95, label: "SW Parking Portal" },
    { from: "a_t_se", to: "a_muster_s", kind: "exit", distFt: 95, label: "SE Parking Portal" },
    // Concourse ring
    { from: "a_c1_n", to: "a_c1_w", kind: "corridor", distFt: 110 },
    { from: "a_c1_n", to: "a_c1_e", kind: "corridor", distFt: 110 },
    { from: "a_c1_s", to: "a_c1_w", kind: "corridor", distFt: 110 },
    { from: "a_c1_s", to: "a_c1_e", kind: "corridor", distFt: 110 },
    { from: "a_c1_n", to: "a_t_nw", kind: "stairs", distFt: 42, label: "NW Bowl Vomitory" },
    { from: "a_c1_n", to: "a_t_ne", kind: "stairs", distFt: 42, label: "NE Bowl Vomitory" },
    { from: "a_c1_s", to: "a_t_sw", kind: "stairs", distFt: 42, label: "SW Bowl Vomitory" },
    { from: "a_c1_s", to: "a_t_se", kind: "stairs", distFt: 42, label: "SE Bowl Vomitory" },
    { from: "a_c2_n", to: "a_c1_n", kind: "stairs", distFt: 54, label: "North Upper Vomitory" },
    { from: "a_c2_s", to: "a_c1_s", kind: "stairs", distFt: 54, label: "South Upper Vomitory" },
    { from: "a_c2_n", to: "a_c2_s", kind: "corridor", distFt: 240 },
  ];

  return {
    id: "arena",
    label: "Sporting Arena",
    shortLabel: "Arena",
    subtitle: `${cap.toLocaleString("en-US")}-seat generic Sporting Arena with tiered Seating Bowl, Lower & Upper Concourse Rings, Luxury Suites, 4 Quadrant Exit Tunnels, and Exterior Transit Plazas.`,
    occupantLabel: `~${cap.toLocaleString("en-US")} spectators & event staff (illustrative crowd-egress model)`,
    baseClearMin: scale === "compact" ? 14.5 : scale === "mega" ? 28.4 : 21.2,
    benchmarkRef: "Crowd-balanced arena egress model: routes spectators dynamically around blocked concourse quadrants to balance all 4 exterior exit portals.",
    defaultStart: "a_c2_n",
    defaultGuidanceDest: "a_muster_n",
    defaultMeetupDest: "a_meet_friends",
    defaultPassDest: "a_pass_gate",
    defaultHazard: "a_hz_north_ring",
    musterNodeIds: ["a_muster_n", "a_muster_s"],
    nodes,
    edges,
    starts: [
      { id: "a_c2_n", label: "Upper Bowl North (Sec 301–310)", group: "Seating Bowl" },
      { id: "a_c1_w", label: "Luxury Suite Level (West)", group: "Concourse & Suites" },
      { id: "a_court", label: "Event Floor / Center Court", group: "Arena Floor" },
    ],
    destinations: [
      { id: "a_muster_n", label: "North Box Office & Transit Plaza", mode: "guidance", nodeId: "a_muster_n" },
      { id: "a_muster_s", label: "South Parking & Muster Plaza", mode: "guidance", nodeId: "a_muster_s" },
      { id: "nearest_exit", label: "Nearest Open Arena Exit Plaza", mode: "guidance", nodeId: "nearest_exit" },
      { id: "a_meet_friends", label: "Meet Group — West Club Concourse", mode: "meetup", nodeId: "a_c1_w", partnerName: "Group", partnerLocationLabel: "West Club Concourse" },
      {
        id: "a_pass_gate",
        label: "Arena Group Check-In Pierce Pass",
        mode: "pass",
        nodeId: "a_muster_n",
        passCode: "TIL-ARN-3308",
        passRole: "Section 304 · Family of 5 · Offline",
        passDetail: "Offline crowd-reunification & verified family check-in at North Transit Plaza.",
      },
    ],
    hazards: [
      { id: "a_hz_north_ring", label: "North Lower Concourse & Vomitory", level: 1, floorTag: "L1 Ring", x: 0, z: -r * 0.78, size: [1.35, 0.45, 0.85], blockedNodes: ["a_c1_n", "a_t_nw"], wideStandOffNodes: ["a_c1_n", "a_t_nw", "a_t_ne"], bottleneckPenaltyMin: 7.4 },
      { id: "a_hz_west_suite", label: "West Club Concourse Corridor", level: 1, floorTag: "L1 Ring", x: -r * 0.85, z: 0, size: [0.95, 0.45, 1.25], blockedNodes: ["a_c1_w"], wideStandOffNodes: ["a_c1_w", "a_t_sw"], bottleneckPenaltyMin: 5.8 },
    ],
  };
}

// ============================================================================
// GENERATOR 6: SYNTHETIC HORIZON SCIENCE MUSEUM (2 TO 5 FLOORS)
// ============================================================================
function buildMuseumEnvironment(cfg: FacilityConfig): EnvironmentConfig {
  const floors = Math.max(2, Math.min(5, cfg.museumFloors));
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const starts: StartOption[] = [];

  for (let i = 0; i < floors; i++) {
    const k = i + 1;
    const tag = `L${k}`;
    nodes.push(
      { id: `m_l${k}_rotunda`, label: k === 1 ? "L1 Central Rotunda & School Check-In" : `${tag} Skylight Rotunda Gallery`, zone: "museum", level: i, floorTag: tag, x: -0.4, z: 0.0 },
      { id: `m_l${k}_w_gal`, label: `${tag} West Exhibition Gallery`, zone: "museum", level: i, floorTag: tag, x: -2.15, z: 0.25 },
      { id: `m_l${k}_e_gal`, label: `${tag} East Science Hall`, zone: "museum", level: i, floorTag: tag, x: 1.35, z: 0.25 },
    );
    edges.push(
      { from: `m_l${k}_rotunda`, to: `m_l${k}_w_gal`, kind: "corridor", distFt: 64 },
      { from: `m_l${k}_rotunda`, to: `m_l${k}_e_gal`, kind: "corridor", distFt: 64 },
    );
    if (i > 0) {
      edges.push(
        { from: `m_l${k - 1}_w_gal`, to: `m_l${k}_w_gal`, kind: "stairs", distFt: 28, label: "West Gallery Stair" },
        { from: `m_l${k - 1}_e_gal`, to: `m_l${k}_e_gal`, kind: "stairs", distFt: 28, label: "East Gallery Stair" },
        { from: `m_l${k - 1}_rotunda`, to: `m_l${k}_rotunda`, kind: "elevator", distFt: 18, label: "Rotunda Glass Lift" },
      );
    }
    if (i === floors - 1) starts.unshift({ id: `m_l${k}_e_gal`, label: `${tag} Top Exhibition Hall`, group: "Galleries" });
  }

  nodes.push(
    { id: "m_dome", label: "Planetarium / IMAX Dome Theater", zone: "museum", level: 0, floorTag: "L1 Dome", x: 1.85, z: -0.95 },
    { id: "m_cafe", label: "L1 Meridian Terrace Café & Shop", zone: "museum", level: 0, floorTag: "L1 Café", x: -2.05, z: -0.95 },
    { id: "m_muster_garden", label: "Sculpture Garden Muster Plaza", zone: "exterior", level: 0, floorTag: "Exterior", x: -0.4, z: 2.25 },
    { id: "m_muster_north", label: "North School-Bus Staging Plaza", zone: "exterior", level: 0, floorTag: "Exterior", x: -0.4, z: -2.35 },
  );

  edges.push(
    { from: "m_l1_e_gal", to: "m_dome", kind: "corridor", distFt: 48 },
    { from: "m_l1_w_gal", to: "m_cafe", kind: "corridor", distFt: 44 },
    { from: "m_l1_rotunda", to: "m_muster_garden", kind: "exit", distFt: 62, label: "South Sculpture Garden Doors" },
    { from: "m_cafe", to: "m_muster_north", kind: "exit", distFt: 58, label: "North School-Group Exit" },
    { from: "m_dome", to: "m_muster_north", kind: "exit", distFt: 64, label: "Planetarium North Exit" },
  );

  starts.push(
    { id: "m_dome", label: "Planetarium / IMAX Dome Theater", group: "Attraction" },
    { id: "m_l1_rotunda", label: "L1 Central Rotunda & School Check-In", group: "Main Lobby" },
  );

  const estOcc = Math.round(380 + floors * 240);
  return {
    id: "museum",
    label: "Horizon Museum",
    shortLabel: "Museum",
    subtitle: `${floors}-floor synthetic Horizon Science Museum with Central Skylight Rotunda, Planetarium/IMAX Dome, Exhibition Galleries, School-Group Check-In, and Sculpture Garden Muster.`,
    occupantLabel: `~${estOcc.toLocaleString("en-US")} visitors, school groups & docents (illustrative model)`,
    baseClearMin: Number((11.2 + floors * 2.4).toFixed(1)),
    benchmarkRef: "Audited 10,000-incident museum benchmark: 30.92 min mean clearance with Pierce vs. 33.9 min baseline; 100% offline indoor wayfinding.",
    defaultStart: `m_l${floors}_e_gal`,
    defaultGuidanceDest: "m_muster_garden",
    defaultMeetupDest: "m_meet_class",
    defaultPassDest: "m_pass_school",
    defaultHazard: "m_hz_rotunda",
    musterNodeIds: ["m_muster_garden", "m_muster_north"],
    nodes,
    edges,
    starts,
    destinations: [
      { id: "m_muster_garden", label: "Sculpture Garden Muster Plaza", mode: "guidance", nodeId: "m_muster_garden" },
      { id: "m_muster_north", label: "North School-Bus Staging Plaza", mode: "guidance", nodeId: "m_muster_north" },
      { id: "nearest_exit", label: "Nearest Open Museum Muster Plaza", mode: "guidance", nodeId: "nearest_exit" },
      { id: "m_meet_class", label: "Meet School Group — Meridian Café", mode: "meetup", nodeId: "m_cafe", partnerName: "Chaperone", partnerLocationLabel: "L1 Meridian Terrace Café" },
      {
        id: "m_pass_school",
        label: "School-Group Constellation Pierce Pass",
        mode: "pass",
        nodeId: "m_muster_garden",
        passCode: "TIL-MUS-6190",
        passRole: "Grade 5 Field Trip · 28 Stars · Offline",
        passDetail: "Offline chaperone-to-student Constellation headcount at Sculpture Garden Muster.",
      },
    ],
    hazards: [
      { id: "m_hz_rotunda", label: "L1 Central Rotunda & Glass Lift", level: 0, floorTag: "L1 Rotunda", x: -0.4, z: 0.0, size: [1.3, 0.48, 1.2], blockedNodes: ["m_l1_rotunda"], wideStandOffNodes: ["m_l1_rotunda", "m_l2_rotunda"], bottleneckPenaltyMin: 4.9 },
      { id: "m_hz_dome", label: "Planetarium / IMAX Dome Entry", level: 0, floorTag: "L1 Dome", x: 1.85, z: -0.95, size: [1.1, 0.48, 1.1], blockedNodes: ["m_dome"], wideStandOffNodes: ["m_dome", "m_l1_e_gal"], bottleneckPenaltyMin: 3.8 },
    ],
  };
}

export function buildEnvironmentConfig(envId: EnvironmentId, cfg: FacilityConfig = DEFAULT_FACILITY_CONFIG): EnvironmentConfig {
  if (envId === "ship") return buildShipEnvironment(cfg);
  if (envId === "hospital") return buildHospitalEnvironment(cfg);
  if (envId === "arena") return buildArenaEnvironment(cfg);
  if (envId === "museum") return buildMuseumEnvironment(cfg);
  if (envId === "daycare") return buildDaycareEnvironment(cfg);
  return buildBuildingEnvironment(cfg);
}

export const ENVIRONMENTS: Record<EnvironmentId, EnvironmentConfig> = {
  building: buildBuildingEnvironment(DEFAULT_FACILITY_CONFIG),
  ship: buildShipEnvironment(DEFAULT_FACILITY_CONFIG),
  hospital: buildHospitalEnvironment(DEFAULT_FACILITY_CONFIG),
  arena: buildArenaEnvironment(DEFAULT_FACILITY_CONFIG),
  museum: buildMuseumEnvironment(DEFAULT_FACILITY_CONFIG),
  daycare: buildDaycareEnvironment(DEFAULT_FACILITY_CONFIG),
};

export function buildCustomHazard(env: EnvironmentConfig, pt: CustomHazardPoint): HazardPlacement {
  // High-rise incidents affect only the exact selected floor, including basements.
  const allInterior = env.nodes.filter((n) => n.zone !== "exterior");
  const sameFloor = env.id === "building" ? allInterior.filter((n) => n.level === pt.level) : [];
  const interior = sameFloor.length ? sameFloor : allInterior;
  const near = interior
    .map((n) => ({
      n,
      d: Math.hypot(n.x - pt.x, n.z - pt.z) + Math.abs(n.level - pt.level) * 0.25,
    }))
    .sort((a, b) => a.d - b.d);

  const blocked = new Set<string>();
  const wide = new Set<string>();
  for (const item of near) {
    if (item.d <= 1.25) blocked.add(item.n.id);
    if (item.d <= 1.75) wide.add(item.n.id);
  }
  if (blocked.size === 0 && near.length > 0) {
    blocked.add(near[0].n.id);
    wide.add(near[0].n.id);
  }

  return {
    id: "__custom__",
    label: `Custom 3D Point (${pt.floorTag} · ${pt.zoneLabel})`,
    level: pt.level,
    floorTag: pt.floorTag,
    x: pt.x,
    z: pt.z,
    size: [0.95, 0.48, 0.95],
    blockedNodes: Array.from(blocked),
    wideStandOffNodes: Array.from(wide),
    bottleneckPenaltyMin: 4.4,
  };
}

// ============================================================================
// DIJKSTRA 3D GRAPH SOLVER + RED LINE VS BLUE LINE TELEMETRY
// ============================================================================
const adjacencyCache = new WeakMap<EnvironmentConfig, Map<string, { to: string; edge: GraphEdge }[]>>();
const adjacencyEdges = new WeakMap<EnvironmentConfig, GraphEdge[]>();
const adjacencyCounts = new WeakMap<EnvironmentConfig, number>();

export function dijkstra(
  env: EnvironmentConfig,
  startId: string,
  goalId: string,
  blocked: Set<string>,
  disallowElevators: boolean,
): { path: string[]; cost: number } | null {
  if (startId === goalId) return { path: [startId], cost: 0 };
  let adj = adjacencyCache.get(env);
  if (!adj || adjacencyEdges.get(env) !== env.edges || adjacencyCounts.get(env) !== env.edges.length) {
    adj = new Map();
    for (const n of env.nodes) adj.set(n.id, []);
    for (const e of env.edges) {
      adj.get(e.from)?.push({ to: e.to, edge: e });
      adj.get(e.to)?.push({ to: e.from, edge: e });
    }
    adjacencyCache.set(env, adj);
    adjacencyEdges.set(env, env.edges);
    adjacencyCounts.set(env, env.edges.length);
  }

  const dist = new Map<string, number>([[startId, 0]]);
  const prev = new Map<string, string | null>([[startId, null]]);
  const visited = new Set<string>();
  const heap: { id: string; d: number }[] = [{ id: startId, d: 0 }];
  const push = (id: string, d: number) => {
    let i = heap.length;
    heap.push({ id, d });
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].d <= d) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = { id, d };
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1, right = left + 1;
        if (left >= heap.length) break;
        const child = right < heap.length && heap[right].d < heap[left].d ? right : left;
        if (heap[child].d >= last.d) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };

  while (heap.length > 0) {
    const { id: u, d } = pop();
    if (visited.has(u)) continue;
    visited.add(u);
    if (u === goalId) break;
    for (const { to, edge } of adj.get(u) || []) {
      if (disallowElevators && edge.kind === "elevator") continue;
      if (blocked.has(to) && to !== startId) continue;
      const alt = d + edge.distFt;
      if (alt < (dist.get(to) ?? Infinity)) {
        dist.set(to, alt);
        prev.set(to, u);
        push(to, alt);
      }
    }
  }

  if (!dist.has(goalId)) return null;
  const path: string[] = [];
  let cur: string | null = goalId;
  while (cur) {
    path.push(cur);
    cur = prev.get(cur) ?? null;
  }
  path.reverse();
  return { path, cost: dist.get(goalId)! };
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
      icon = "elevator";
      const down = b.level < a.level;
      instruction = `Take ${edge.label || "Elevator"} ${down ? "down" : "up"} to ${b.floorTag}`;
    } else if (edge.kind === "skybridge") {
      icon = "skybridge";
      instruction = edge.label?.includes("Gangway")
        ? "Cross Articulated Passenger Gangway to Cruise Terminal"
        : b.zone === "garage"
          ? "Cross L2 Skybridge into Attached Parking Garage"
          : "Cross L2 Skybridge into Main Building";
    } else if (edge.kind === "breezeway") {
      icon = "skybridge";
      instruction =
        b.zone === "garage"
          ? "Take Ground Breezeway into Parking Garage"
          : "Take Ground Breezeway into Main Facility";
    } else if (edge.kind === "ramp") {
      const down = b.level < a.level;
      icon = down ? "stairs-down" : "stairs-up";
      instruction = `Follow Garage Pedestrian Walkway ${down ? "down" : "up"} to ${b.floorTag}`;
    } else if (edge.kind === "exit") {
      icon = fn === "pass" ? "pass" : "exit";
      instruction = `Exit via ${edge.label || "Exterior Doors"} to ${b.label}`;
    }

    if (i === nodeIds.length - 2 && fn === "meetup") {
      icon = "meetup";
      instruction = `Meet ${partnerName || "group member"} at ${b.label}`;
    } else if (i === nodeIds.length - 2 && fn === "pass") {
      icon = "pass";
      instruction = `Present Pierce Pass at ${b.label}`;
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


function packEvents(
  raw: Omit<TimelineEvent, "startSec" | "endSec">[],
): { events: TimelineEvent[]; totalSec: number } {
  let cursor = 0;
  const events: TimelineEvent[] = raw.map((ev) => {
    const dur = Math.max(1, Math.round(ev.durationSec));
    const out: TimelineEvent = {
      ...ev,
      startSec: cursor,
      durationSec: dur,
      endSec: cursor + dur,
    };
    cursor += dur;
    return out;
  });
  return { events, totalSec: cursor };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function parseFloorNum(label: string): { prefix: string; num: number } | null {
  const m = label.trim().match(/^([A-Za-z]+\s*)(\d+)$/);
  if (!m) return null;
  return { prefix: m[1], num: parseInt(m[2], 10) };
}

export function interpolateFloorLabel(startLabel: string, endLabel: string, frac: number): string {
  const f = clamp01(frac);
  if (!startLabel) return endLabel || "";
  if (!endLabel || startLabel === endLabel || f <= 0.001) return startLabel;
  if (f >= 0.999) return endLabel;

  const buildingIndex = (label: string): number | null => {
    const t = label.trim();
    const above = t.match(/^(\d+)F$/);
    if (above) return parseInt(above[1], 10) - 1;
    const below = t.match(/^B(\d+)$/);
    if (below) return -parseInt(below[1], 10);
    return null;
  };
  const ba = buildingIndex(startLabel);
  const bb = buildingIndex(endLabel);
  if (ba !== null && bb !== null) return buildingFloorTag(Math.round(ba + (bb - ba) * f));
  if (ba !== null) {
    if (f > 0.88) return endLabel;
    return buildingFloorTag(Math.round(ba + (0 - ba) * (f / 0.88)));
  }
  if (bb !== null) {
    if (f < 0.12) return startLabel;
    return buildingFloorTag(Math.round(bb * ((f - 0.12) / 0.88)));
  }

  const a = parseFloorNum(startLabel);
  const b = parseFloorNum(endLabel);
  if (a && b && a.prefix.trim().toLowerCase() === b.prefix.trim().toLowerCase()) {
    const val = Math.round(a.num + (b.num - a.num) * f);
    return `${a.prefix}${val}`;
  }
  // Handle transitions like "L100" -> "Exterior" or "Deck 20" -> "Shore" by stepping to level 1 near the end
  if (a && !b) {
    if (f > 0.88) return endLabel;
    const val = Math.max(1, Math.round(a.num + (1 - a.num) * (f / 0.88)));
    return `${a.prefix}${val}`;
  }
  if (!a && b) {
    if (f < 0.12) return startLabel;
    const val = Math.max(1, Math.round(1 + (b.num - 1) * ((f - 0.12) / 0.88)));
    return `${b.prefix}${val}`;
  }
  return f < 0.5 ? startLabel : endLabel;
}

export function computeNodeCumulativeFractions(
  nodes: GraphNode[],
  envId?: EnvironmentId,
  totalLevels?: number,
): number[] {
  if (nodes.length <= 1) return nodes.map(() => 0);
  const tot = totalLevels ?? Math.max(1, nodes.reduce((m, n) => Math.max(m, n.level + 1), 1));
  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1];
    const b = nodes[i];
    const ay = envId ? getLevelY(envId, a.level, 0, tot) : a.level * 0.85;
    const by = envId ? getLevelY(envId, b.level, 0, tot) : b.level * 0.85;
    const d = Math.hypot(b.x - a.x, by - ay, b.z - a.z);
    total += Math.max(0.01, d);
    cum.push(total);
  }
  return total > 0 ? cum.map((v) => v / total) : nodes.map((_, i) => i / Math.max(1, nodes.length - 1));
}

export function remapEventsTo3DBreakpoints(
  events: TimelineEvent[],
  breakpoints: { blockageFrac?: number; wanderEndFrac?: number; stairEntryFrac?: number },
): TimelineEvent[] {
  const fBlock = breakpoints.blockageFrac !== undefined ? clamp01(breakpoints.blockageFrac) : undefined;
  const fWanderEnd = breakpoints.wanderEndFrac !== undefined ? clamp01(breakpoints.wanderEndFrac) : undefined;
  if (fBlock === undefined || fWanderEnd === undefined) return events;

  const fStair =
    breakpoints.stairEntryFrac !== undefined
      ? Math.max(0.02, Math.min(fBlock * 0.72, breakpoints.stairEntryFrac))
      : fBlock * 0.28;

  return events.map((ev) => {
    if (ev.id === "r-alarm" || ev.kind === "alert") {
      return { ...ev, pathStartFrac: 0, pathEndFrac: 0 };
    }
    if (ev.id === "r-approach") {
      return { ...ev, pathStartFrac: 0, pathEndFrac: fStair };
    }
    if (ev.id === "r-stairs" || ev.id === "r-corridor") {
      return { ...ev, pathStartFrac: fStair, pathEndFrac: fBlock };
    }
    if (ev.kind === "blockage" || ev.kind === "bottleneck") {
      return { ...ev, pathStartFrac: fBlock, pathEndFrac: fBlock };
    }
    if (ev.kind === "wander") {
      return { ...ev, pathStartFrac: fBlock, pathEndFrac: fWanderEnd };
    }
    if (ev.id === "r-exit" || ev.kind === "muster") {
      return { ...ev, pathStartFrac: fWanderEnd, pathEndFrac: 1 };
    }
    return ev;
  });
}

function samplePolyline3D(
  polyline3D: [number, number, number][],
  frac: number,
): [number, number, number] {
  if (!polyline3D.length) return [0, 0, 0];
  if (polyline3D.length === 1) return polyline3D[0];
  const f = clamp01(frac);
  if (f <= 0) return polyline3D[0];
  if (f >= 1) return polyline3D[polyline3D.length - 1];

  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < polyline3D.length; i++) {
    const a = polyline3D[i - 1];
    const b = polyline3D[i];
    total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    cum.push(total);
  }
  if (total <= 1e-6) return polyline3D[0];

  const target = f * total;
  for (let i = 1; i < cum.length; i++) {
    if (target <= cum[i] || i === cum.length - 1) {
      const segLen = cum[i] - cum[i - 1];
      const u = segLen > 1e-6 ? clamp01((target - cum[i - 1]) / segLen) : 0;
      const a = polyline3D[i - 1];
      const b = polyline3D[i];
      return [
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u,
        a[2] + (b[2] - a[2]) * u,
      ];
    }
  }
  return polyline3D[polyline3D.length - 1];
}

export function sampleRouteAtTime(
  events: TimelineEvent[],
  polyline3D: [number, number, number][],
  simTimeSec: number,
  options?: SampleRouteOptions,
): RouteSample {
  const track = options?.track ?? "blue";
  const fallbackEv: TimelineEvent = {
    id: "fallback",
    startSec: 0,
    durationSec: 1,
    endSec: 1,
    kind: "muster",
    title: "Arrive at destination",
    detail: "",
    pathStartFrac: 0,
    pathEndFrac: 1,
    startFloorLabel: "",
    endFloorLabel: "",
  };
  const lastEv = events.length > 0 ? events[events.length - 1] : fallbackEv;
  const totalSec = Math.max(1, lastEv.endSec);
  const t = Math.max(0, simTimeSec);
  const safe = t >= totalSec;

  const activeEvent = safe
    ? lastEv
    : events.find((e) => t >= e.startSec && t < e.endSec) ?? lastEv;

  const evFrac = safe
    ? 1
    : clamp01((t - activeEvent.startSec) / Math.max(1e-6, activeEvent.durationSec));

  const tracedPolylineFrac = safe
    ? 1
    : clamp01(activeEvent.pathStartFrac + (activeEvent.pathEndFrac - activeEvent.pathStartFrac) * evFrac);

  const position3D = samplePolyline3D(polyline3D, tracedPolylineFrac);
  const currentFloorLabel = safe
    ? activeEvent.endFloorLabel
    : interpolateFloorLabel(activeEvent.startFloorLabel, activeEvent.endFloorLabel, evFrac);

  const remainingSec = safe ? 0 : Math.max(0, Math.ceil(totalSec - t));
  const eventRemainingSec = safe ? 0 : Math.max(0, Math.ceil(activeEvent.endSec - t));
  const totalDistFt = options?.totalDistFt ?? 0;
  const remainingFt = safe ? 0 : Math.max(0, Math.round(totalDistFt * (1 - tracedPolylineFrac)));

  // Map tracedPolylineFrac directly onto turn-by-turn steps & location label
  let activeStepIndex = 0;
  let stepFraction = 0;
  let stepRemainingFt = 0;
  let currentLocationLabel = options?.targetLabel ?? "";
  let instruction = options?.targetLabel ? `Proceed to ${options.targetLabel}.` : activeEvent.title;

  const steps = options?.steps ?? [];
  const env = options?.env;
  const nodeIds = options?.nodeIds ?? [];
  const nodeMap = env ? new Map(env.nodes.map((n) => [n.id, n])) : null;

  if (nodeMap && nodeIds.length > 0) {
    const firstNode = nodeMap.get(nodeIds[0]);
    const endNode = nodeMap.get(nodeIds[nodeIds.length - 1]);
    if (firstNode) currentLocationLabel = firstNode.label;
    if (safe && endNode) currentLocationLabel = endNode.label;
  }

  if (steps.length > 0 && nodeMap && env && nodeIds.length > 0) {
    const lengths = steps.map((step) => {
      const a = nodeIds.indexOf(step.fromId);
      const b = nodeIds.indexOf(step.toId);
      let len = 0;
      if (a >= 0 && b > a) {
        for (let i = a; i < b; i++) {
          const p = nodeMap.get(nodeIds[i]);
          const q = nodeMap.get(nodeIds[i + 1]);
          if (p && q) { const tot = Math.max(1, env.nodes.reduce((m, n) => Math.max(m, n.level + 1), 1)); len += Math.hypot(q.x - p.x, getLevelY(env.id, q.level, 0, tot) - getLevelY(env.id, p.level, 0, tot), q.z - p.z); }
        }
      }
      return Math.max(0.001, len || step.distanceFt);
    });
    const totalLen = lengths.reduce((acc, v) => acc + v, 0);

    if (safe) {
      activeStepIndex = steps.length - 1;
      stepFraction = 1;
      stepRemainingFt = 0;
    } else if (tracedPolylineFrac <= 0) {
      activeStepIndex = 0;
      stepFraction = 0;
      stepRemainingFt = steps[0].distanceFt;
    } else {
      let d = tracedPolylineFrac * totalLen;
      activeStepIndex = steps.length - 1;
      for (let i = 0; i < lengths.length; i++) {
        if (d < lengths[i] || i === lengths.length - 1) {
          activeStepIndex = i;
          stepFraction = clamp01(d / lengths[i]);
          break;
        }
        d -= lengths[i];
      }
      stepRemainingFt = Math.max(0, Math.round(steps[activeStepIndex].distanceFt * (1 - stepFraction)));
    }

    const activeStep = steps[activeStepIndex];
    if (activeStep && !safe) {
      const p = nodeMap.get(activeStep.fromId);
      const q = nodeMap.get(activeStep.toId);
      if (p && q) {
        currentLocationLabel = stepFraction < 0.5 ? p.label : q.label;
      } else if (p) {
        currentLocationLabel = p.label;
      }
      instruction = activeStep.instruction;
    }
  }

  if (safe && options?.targetLabel) {
    currentLocationLabel = options.targetLabel;
    instruction = `You have arrived at ${options.targetLabel}.`;
  } else if (track === "red") {
    if (activeEvent.kind === "blockage" || activeEvent.kind === "bottleneck") {
      currentLocationLabel = options?.hazardLabel ?? activeEvent.title;
    } else if (activeEvent.kind === "wander") {
      currentLocationLabel = `Detour corridor (${currentFloorLabel})`;
    }
    instruction = activeEvent.detail || activeEvent.title;
  }

  let statusBadge = "Following Blue Line";
  if (track === "blue") {
    if (safe) {
      statusBadge = options?.fn === "guidance" ? "Safe at Muster" : "Arrived at Destination";
    } else if (activeEvent.kind === "alert") {
      statusBadge = activeEvent.title.toLowerCase().includes("reroute")
        ? "Rerouted Around Hazard"
        : "Offline Blue Line Ready";
    } else if (activeEvent.kind === "stairs") {
      statusBadge = activeEvent.title.startsWith("Ascend")
        ? "Ascending Clear Stair"
        : "Descending Clear Stair";
    } else if (activeEvent.id === "b-enter") {
      statusBadge = activeEvent.title.toLowerCase().includes("corridor")
        ? "Entering Clear Corridor"
        : "Entering Clear Stair";
    } else if (activeEvent.id === "b-bypass") {
      statusBadge = "Bypassing Blocked Zone";
    } else if (activeEvent.kind === "muster") {
      statusBadge = "Approaching Muster";
    }
  } else {
    if (safe) {
      statusBadge = "Arrived at Muster (Delayed)";
    } else if (activeEvent.kind === "alert") {
      statusBadge = activeEvent.id === "r-orient" ? "Checking Floor Map" : "Alarm Sounding";
    } else if (activeEvent.kind === "blockage") {
      statusBadge = "Stopped at Blockage";
    } else if (activeEvent.kind === "bottleneck") {
      statusBadge = "Stalled in Bottleneck";
    } else if (activeEvent.kind === "wander") {
      statusBadge = "Backtracking / Wandering";
    } else if (activeEvent.kind === "stairs") {
      statusBadge = activeEvent.title.startsWith("Ascend")
        ? "Ascending Primary Stair"
        : "Descending Primary Stair";
    } else if (activeEvent.kind === "muster") {
      statusBadge = "Exiting via Secondary Route";
    } else {
      statusBadge = "Moving on Primary Route";
    }
  }

  return {
    position3D,
    tracedPolylineFrac,
    currentFloorLabel,
    currentLocationLabel,
    activeEvent,
    activeStepIndex,
    stepFraction,
    stepRemainingFt,
    remainingFt,
    remainingSec,
    eventRemainingSec,
    statusBadge,
    instruction,
    safe,
  };
}

export function buildEvacuationTimeline(params: {
  env: EnvironmentConfig;
  fn: PierceFunction;
  startNode: GraphNode;
  targetNode: GraphNode;
  targetLabel: string;
  emergencyType: EmergencyType;
  hazard: HazardPlacement;
  baselineCostFt: number;
  safeCostFt: number;
  rerouted: boolean;
  avoidedElevator: boolean;
  baselineNodeIds?: string[];
  safeNodeIds?: string[];
}): EvacuationTimeline {
  const {
    env,
    fn,
    startNode,
    targetNode,
    targetLabel,
    emergencyType,
    hazard,
    baselineCostFt,
    safeCostFt,
    rerouted,
    avoidedElevator,
    baselineNodeIds = [],
    safeNodeIds = [],
  } = params;

  const emMeta = EMERGENCY_TYPES.find((e) => e.id === emergencyType) ?? EMERGENCY_TYPES[0];
  const isEmergency = emergencyType !== "none";
  const totalLevels = Math.max(1, env.nodes.reduce((m, n) => Math.max(m, n.level + 1), 1));
  const startLv = startNode.level;
  const targetLv = targetNode.level;
  const hazardLv = hazard.level;
  const levelSpan = Math.abs(startLv - targetLv);

  const nodeMap = new Map(env.nodes.map((n) => [n.id, n]));
  const safeNodes = safeNodeIds.map((id) => nodeMap.get(id)).filter((n): n is GraphNode => !!n);
  const baseNodes = baselineNodeIds.map((id) => nodeMap.get(id)).filter((n): n is GraphNode => !!n);
  const safeFracs = computeNodeCumulativeFractions(safeNodes, env.id, totalLevels);
  const baseFracs = computeNodeCumulativeFractions(baseNodes, env.id, totalLevels);
  const hazardPointFloorTag = /[–-]/.test(hazard.floorTag)
    ? env.id === "ship"
      ? `Deck ${hazard.level + 1}`
      : env.id === "building" ? buildingFloorTag(hazard.level) : `L${hazard.level + 1}`
    : hazard.floorTag;

  // Derive exact waypoint fractions from the real solved graph polylines
  let firstBlueVertIdx = -1;
  let lastBlueVertEndIdx = -1;
  for (let i = 0; i < safeNodes.length - 1; i++) {
    if (safeNodes[i].level !== safeNodes[i + 1].level) {
      if (firstBlueVertIdx < 0) firstBlueVertIdx = i;
      lastBlueVertEndIdx = i + 1;
    }
  }
  const blueStairEntryFrac =
    firstBlueVertIdx > 0
      ? Math.max(0.06, Math.min(0.38, safeFracs[firstBlueVertIdx]))
      : firstBlueVertIdx === 0
        ? 0.08
        : safeNodes.length >= 3
          ? Math.max(0.14, Math.min(0.34, safeFracs[1]))
          : 0.22;

  const blueStairExitFrac =
    lastBlueVertEndIdx > firstBlueVertIdx && lastBlueVertEndIdx >= 0
      ? Math.max(blueStairEntryFrac + 0.18, Math.min(0.84, safeFracs[lastBlueVertEndIdx]))
      : Math.max(blueStairEntryFrac + 0.22, 0.72);

  const bluePenultimateFrac =
    safeNodes.length >= 3 ? safeFracs[safeNodes.length - 2] : 0.86;
  const blueBypassEndFrac = Math.max(
    blueStairExitFrac + (1 - blueStairExitFrac) * 0.45,
    Math.min(0.92, bluePenultimateFrac),
  );

  // Red polyline waypoint fractions (start -> primary stair -> blockage -> wander -> exit -> muster)
  let firstRedVertIdx = -1;
  for (let i = 0; i < baseNodes.length - 1; i++) {
    if (baseNodes[i].level !== baseNodes[i + 1].level) {
      firstRedVertIdx = i;
      break;
    }
  }
  const redBlockageFrac = 0.46;
  const redWanderEndFrac = 0.72;
  const redStairEntryFrac =
    firstRedVertIdx > 0
      ? Math.max(0.05, Math.min(redBlockageFrac * 0.55, baseFracs[firstRedVertIdx] * redBlockageFrac))
      : redBlockageFrac * 0.26;

  const levelUnit: EvacuationTimeline["levelUnit"] =
    env.id === "ship"
      ? "ship decks"
      : startNode.zone === "garage"
        ? "parking decks"
        : "flights of stairs";

  const unitSingular =
    levelUnit === "ship decks"
      ? "deck"
      : levelUnit === "parking decks"
        ? "parking deck"
        : "flight";

  const stairsNoun =
    env.id === "ship"
      ? "companionway stair core"
      : env.id === "arena"
        ? "concourse ramp / stair"
        : "stairwell";

  // Realistic stair descent pacing: ~11s/flight for mid-rise, smoothly compressing toward ~8s/flight for 100F supertalls
  const secPerFlightRed = totalLevels >= 50 ? 8.6 : totalLevels >= 20 ? 10.0 : 11.5;
  const secPerFlightBlue = totalLevels >= 50 ? 7.6 : totalLevels >= 20 ? 8.8 : 10.0;

  if (!isEmergency) {
    // Normal operations wayfinding timeline (no blockage, no crowd-flood stall)
    const orientSec = 18;
    const walkRedSec = Math.max(25, Math.round(baselineCostFt / 3.6));
    const stairRedSec = levelSpan > 0 ? Math.max(18, Math.round(levelSpan * 9.0)) : 0;
    const arriveRedSec = 15;

    const normRedStairEntry = levelSpan > 0 ? blueStairEntryFrac : 0.82;
    const normRedStairExit = levelSpan > 0 ? blueStairExitFrac : 0.82;

    const redRaw: Omit<TimelineEvent, "startSec" | "endSec">[] = [
      {
        id: "r-orient",
        kind: "alert",
        durationSec: orientSec,
        title: "Check static floor map & signage",
        detail: `Locate ${targetLabel} from ${startNode.floorTag} using posted corridor signage.`,
        pathStartFrac: 0,
        pathEndFrac: 0,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: startNode.floorTag,
      },
      {
        id: "r-walk",
        kind: "move",
        durationSec: walkRedSec,
        title: `Walk primary corridor from ${startNode.floorTag}`,
        detail: "Standard foot traffic along main concourse / hallway.",
        pathStartFrac: 0,
        pathEndFrac: normRedStairEntry,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: startNode.floorTag,
      },
    ];
    if (levelSpan > 0) {
      redRaw.push({
        id: "r-stairs",
        kind: "stairs",
        durationSec: stairRedSec,
        title: `${startLv > targetLv ? "Descend" : "Ascend"} ${levelSpan} ${levelSpan === 1 ? unitSingular : levelUnit}`,
        detail: `Travel from ${startNode.floorTag} to ${targetNode.floorTag} via standard vertical core.`,
        pathStartFrac: normRedStairEntry,
        pathEndFrac: normRedStairExit,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: targetNode.floorTag,
      });
    }
    redRaw.push({
      id: "r-arrive",
      kind: "muster",
      durationSec: arriveRedSec,
      title: `Arrive at ${targetLabel}`,
      detail: fn === "pass" ? "Check in at gate." : fn === "meetup" ? "Locate group member manually." : "Reach destination.",
      pathStartFrac: levelSpan > 0 ? normRedStairExit : normRedStairEntry,
      pathEndFrac: 1,
      startFloorLabel: targetNode.floorTag,
      endFloorLabel: targetNode.floorTag,
    });

    const blueWalkSec = Math.max(22, Math.round(safeCostFt / 4.0));
    const stairBlueSec = levelSpan > 0 ? Math.max(15, Math.round(levelSpan * 8.2)) : 0;
    const blueRaw: Omit<TimelineEvent, "startSec" | "endSec">[] = [
      {
        id: "b-alert",
        kind: "alert",
        durationSec: 6,
        title: "Offline Blue Line guidance ready",
        detail: `Turn-by-turn route locked from ${startNode.floorTag} with zero cell dependency.`,
        pathStartFrac: 0,
        pathEndFrac: 0,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: startNode.floorTag,
      },
      {
        id: "b-walk",
        kind: "move",
        durationSec: blueWalkSec,
        title: `Follow direct Blue Line from ${startNode.floorTag}`,
        detail: "Direct optimal path with continuous step countdown.",
        pathStartFrac: 0,
        pathEndFrac: levelSpan > 0 ? blueStairEntryFrac : blueBypassEndFrac,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: startNode.floorTag,
      },
    ];
    if (levelSpan > 0) {
      blueRaw.push({
        id: "b-stairs",
        kind: "stairs",
        durationSec: stairBlueSec,
        title: `${startLv > targetLv ? "Descend" : "Ascend"} ${levelSpan} ${levelSpan === 1 ? unitSingular : levelUnit}`,
        detail: `Direct vertical transition from ${startNode.floorTag} to ${targetNode.floorTag}.`,
        pathStartFrac: blueStairEntryFrac,
        pathEndFrac: blueStairExitFrac,
        startFloorLabel: startNode.floorTag,
        endFloorLabel: targetNode.floorTag,
      });
    }
    blueRaw.push({
      id: "b-arrive",
      kind: "muster",
      durationSec: 12,
      title: `Arrive at ${targetLabel}`,
      detail: fn === "pass" ? "Verified offline Pierce Pass check-in." : fn === "meetup" ? "Instant Constellation arrival sync." : "Destination reached.",
      pathStartFrac: levelSpan > 0 ? blueStairExitFrac : blueBypassEndFrac,
      pathEndFrac: 1,
      startFloorLabel: targetNode.floorTag,
      endFloorLabel: targetNode.floorTag,
    });

    const redPacked = packEvents(redRaw);
    const bluePacked = packEvents(blueRaw);
    const savedSec = Math.max(0, redPacked.totalSec - bluePacked.totalSec);
    const savedPct = Math.round((savedSec / Math.max(1, redPacked.totalSec)) * 100);

    return {
      redEvents: redPacked.events,
      blueEvents: bluePacked.events,
      withoutPierceSec: redPacked.totalSec,
      withPierceSec: bluePacked.totalSec,
      savedSec,
      savedPct,
      crowdBottleneckSec: 0,
      wanderSec: 0,
      flightsDescended: levelSpan,
      levelUnit,
      hazardLabel: hazard.label,
      summaryNote: "Normal offline wayfinding active. Inject an emergency above or click anywhere in 3D to model blockage discovery, crowd-flood bottleneck delays, and route wandering.",
    };
  }

  // === EMERGENCY TIMELINE ===
  const scaleFactor =
    env.id === "building"
      ? Math.min(2.6, 0.85 + totalLevels * 0.024)
      : env.id === "ship"
        ? Math.min(2.3, 0.9 + totalLevels * 0.065)
        : env.id === "arena"
          ? 1.75
          : env.id === "hospital"
            ? Math.min(1.8, 0.95 + totalLevels * 0.065)
            : env.id === "museum"
              ? 1.25
              : 0.92;

  const emMult = emMeta.delayMult; // fire 1.45, threat 1.6, structural 1.3, medical 1.15

  // Flights down to the blockage vs remaining flights after bypassing blockage
  const goingDown = startLv >= targetLv;
  const flightsToHazard =
    levelSpan === 0
      ? 0
      : goingDown && hazardLv < startLv && hazardLv >= targetLv
        ? Math.max(1, startLv - hazardLv)
        : !goingDown && hazardLv > startLv && hazardLv <= targetLv
          ? Math.max(1, hazardLv - startLv)
          : Math.max(1, Math.round(levelSpan * 0.72));
  const flightsAfterHazard = Math.max(0, levelSpan - flightsToHazard);

  // Red track durations (Without Pierce)
  const redAlarmSec = Math.round(28 + 10 * Math.min(1.4, emMult * 0.75)); // 35-42s
  const redToStairSec = Math.max(18, Math.min(48, Math.round((baselineCostFt * 0.22) / 3.4)));
  const redDescendSec = flightsToHazard > 0 ? Math.max(22, Math.round(flightsToHazard * secPerFlightRed)) : 0;
  const redBlockageSec = Math.round((rerouted ? 32 : 24) * Math.min(1.35, emMult * 0.85));

  // Crowd-flood bottleneck delay: scaled realistically by facility size & emergency severity (+1m 35s to +6m 15s)
  const rawBottleneck =
    (95 + (rerouted ? 48 : 22) + (avoidedElevator ? 32 : 0)) * scaleFactor * (0.72 + 0.28 * emMult);
  const crowdBottleneckSec = Math.max(95, Math.min(375, Math.round(rawBottleneck / 5) * 5));

  // Backtrack & wander searching for an unblocked route (+1m 15s to +3m 45s)
  const rawWander =
    (75 + (rerouted ? 36 : 18)) * (0.75 + 0.35 * scaleFactor) * (0.78 + 0.22 * emMult);
  const wanderSec = Math.max(75, Math.min(225, Math.round(rawWander / 5) * 5));

  const redFinalExitSec = Math.max(
    32,
    Math.round(flightsAfterHazard * secPerFlightRed + Math.min(60, (baselineCostFt * 0.22) / 3.5) + 18),
  );

  const redRaw: Omit<TimelineEvent, "startSec" | "endSec">[] = [
    {
      id: "r-alarm",
      kind: "alert",
      durationSec: redAlarmSec,
      title: "Baseline alarm & initial reaction",
      detail: `Standard horns/strobes and generic PA sound without showing that ${hazard.label} is blocked.`,
      pathStartFrac: 0,
      pathEndFrac: 0,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: startNode.floorTag,
    },
    {
      id: "r-approach",
      kind: "move",
      durationSec: redToStairSec,
      title: levelSpan > 0 ? `Enter primary ${stairsNoun} at ${startNode.floorTag}` : `Walk primary corridor from ${startNode.floorTag}`,
      detail: avoidedElevator
        ? "Evacuees briefly check elevator lobby before discovering lifts are recalled, then move to nearest stair."
        : `Head toward nearest familiar ${levelSpan > 0 ? stairsNoun : "exit corridor"} under normal signage.`,
      pathStartFrac: 0,
      pathEndFrac: redStairEntryFrac,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: startNode.floorTag,
    },
  ];

  if (flightsToHazard > 0) {
    redRaw.push({
      id: "r-stairs",
      kind: "stairs",
      durationSec: redDescendSec,
      title: `${goingDown ? "Descend" : "Ascend"} ${flightsToHazard} ${flightsToHazard === 1 ? unitSingular : levelUnit}`,
      detail: `Move from ${startNode.floorTag} toward ${hazard.floorTag} inside the primary ${stairsNoun} alongside converging evacuees.`,
      pathStartFrac: redStairEntryFrac,
      pathEndFrac: redBlockageFrac,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: hazardPointFloorTag,
    });
  } else {
    redRaw.push({
      id: "r-corridor",
      kind: "move",
      durationSec: Math.max(24, Math.round((baselineCostFt * 0.32) / 3.2)),
      title: `Traverse primary corridor toward ${hazard.floorTag}`,
      detail: "Follow standard exit signs straight into the affected corridor segment.",
      pathStartFrac: redStairEntryFrac,
      pathEndFrac: redBlockageFrac,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: hazardPointFloorTag,
    });
  }

  redRaw.push(
    {
      id: "r-blockage",
      kind: "blockage",
      durationSec: redBlockageSec,
      title: `Find ${emMeta.shortLabel} blockage at ${hazard.label}`,
      detail: `Primary path at ${hazard.floorTag} is obstructed; front of the evacuee column halts.`,
      pathStartFrac: redBlockageFrac,
      pathEndFrac: redBlockageFrac,
      startFloorLabel: hazardPointFloorTag,
      endFloorLabel: hazardPointFloorTag,
    },
    {
      id: "r-bottleneck",
      kind: "bottleneck",
      durationSec: crowdBottleneckSec,
      title: `Crowd-flood bottleneck delay (est. +${formatDuration(crowdBottleneckSec)})`,
      detail:
        levelSpan > 0
          ? `Flood of evacuees descending from upper ${levelUnit} backs up behind the blocked ${hazard.floorTag} landing, creating a dense compression stall.`
          : `Surge of evacuees from adjacent wings floods into the blocked ${hazard.label} corridor, stalling both forward flow and turn-around space.`,
      pathStartFrac: redBlockageFrac,
      pathEndFrac: redBlockageFrac,
      startFloorLabel: hazardPointFloorTag,
      endFloorLabel: hazardPointFloorTag,
    },
    {
      id: "r-wander",
      kind: "wander",
      durationSec: wanderSec,
      title: `Backtrack & wander searching for new route (est. +${formatDuration(wanderSec)})`,
      detail:
        levelSpan > 0
          ? `Climb back up to a cross-corridor and search unfamiliar wings for an unblocked secondary ${stairsNoun}.`
          : "Reverse out of the congested hallway and search alternate wings/doors for an open exit.",
      pathStartFrac: redBlockageFrac,
      pathEndFrac: redWanderEndFrac,
      startFloorLabel: hazardPointFloorTag,
      endFloorLabel: hazardPointFloorTag,
    },
    {
      id: "r-exit",
      kind: "muster",
      durationSec: redFinalExitSec,
      title: `Exit via secondary route to ${targetLabel}`,
      detail:
        flightsAfterHazard > 0
          ? `Descend remaining ${flightsAfterHazard} ${flightsAfterHazard === 1 ? unitSingular : levelUnit} via alternate core and clear to ${targetLabel}.`
          : `Clear secondary exit doors and reach ${targetLabel}.`,
      pathStartFrac: redWanderEndFrac,
      pathEndFrac: 1,
      startFloorLabel: hazardPointFloorTag,
      endFloorLabel: targetNode.floorTag,
    },
  );

  // Blue track durations (With Pierce — instant offline hazard-aware Blue Line)
  const blueAlertSec = 10;
  const blueEnterSec = Math.max(14, Math.min(34, Math.round((safeCostFt * 0.18) / 4.0)));
  const blueStairSec = levelSpan > 0 ? Math.max(18, Math.round(levelSpan * secPerFlightBlue)) : 0;
  const blueBypassSec = Math.max(24, Math.min(68, Math.round((safeCostFt * 0.28) / 3.9)));
  const blueArriveSec = 22;

  const blueRaw: Omit<TimelineEvent, "startSec" | "endSec">[] = [
    {
      id: "b-alert",
      kind: "alert",
      durationSec: blueAlertSec,
      title: "Instant offline hazard alert & Blue Line reroute",
      detail: `Phone flags ${emMeta.shortLabel} at ${hazard.label} before departure and computes an unblocked offline route.`,
      pathStartFrac: 0,
      pathEndFrac: 0,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: startNode.floorTag,
    },
    {
      id: "b-enter",
      kind: "move",
      durationSec: blueEnterSec,
      title: levelSpan > 0 ? `Enter clear load-balanced ${stairsNoun} at ${startNode.floorTag}` : `Take clear alternate corridor from ${startNode.floorTag}`,
      detail: "Crowds are balanced away from the blocked core so no stairwell flood forms.",
      pathStartFrac: 0,
      pathEndFrac: blueStairEntryFrac,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: startNode.floorTag,
    },
  ];

  if (levelSpan > 0) {
    blueRaw.push({
      id: "b-stairs",
      kind: "stairs",
      durationSec: blueStairSec,
      title: `${goingDown ? "Descend" : "Ascend"} ${levelSpan} ${levelSpan === 1 ? unitSingular : levelUnit} smoothly`,
      detail: `Steady vertical movement from ${startNode.floorTag} to ${targetNode.floorTag} with zero blockage or stall.`,
      pathStartFrac: blueStairEntryFrac,
      pathEndFrac: blueStairExitFrac,
      startFloorLabel: startNode.floorTag,
      endFloorLabel: targetNode.floorTag,
    });
  }

  blueRaw.push(
    {
      id: "b-bypass",
      kind: "move",
      durationSec: blueBypassSec,
      title: `Bypass ${hazard.floorTag} hazard zone via clear wing`,
      detail: `Turn-by-turn Blue Line keeps full stand-off clearance around ${hazard.label}.`,
      pathStartFrac: levelSpan > 0 ? blueStairExitFrac : blueStairEntryFrac,
      pathEndFrac: blueBypassEndFrac,
      startFloorLabel: targetNode.floorTag,
      endFloorLabel: targetNode.floorTag,
    },
    {
      id: "b-arrive",
      kind: "muster",
      durationSec: blueArriveSec,
      title: `Arrive at ${targetLabel}`,
      detail:
        fn === "pass"
          ? "Verified offline Pierce Pass arrival and accountability check-in."
          : fn === "meetup"
            ? "Both phones synced at safe rendezvous point."
            : "Verified arrival at exterior muster — no bottleneck, no wandering.",
      pathStartFrac: blueBypassEndFrac,
      pathEndFrac: 1,
      startFloorLabel: targetNode.floorTag,
      endFloorLabel: targetNode.floorTag,
    },
  );

  const redPacked = packEvents(redRaw);
  const bluePacked = packEvents(blueRaw);
  const savedSec = Math.max(0, redPacked.totalSec - bluePacked.totalSec);
  const savedPct = Math.round((savedSec / Math.max(1, redPacked.totalSec)) * 100);

  return {
    redEvents: redPacked.events,
    blueEvents: bluePacked.events,
    withoutPierceSec: redPacked.totalSec,
    withPierceSec: bluePacked.totalSec,
    savedSec,
    savedPct,
    crowdBottleneckSec,
    wanderSec,
    flightsDescended: levelSpan,
    levelUnit,
    hazardLabel: hazard.label,
    summaryNote: `Illustrative modeled scenario: under normal circumstances, evacuees encounter ${hazard.label}, stall for an estimated ${formatDuration(crowdBottleneckSec)} in a crowd-flood bottleneck, and spend ${formatDuration(wanderSec)} backtracking/wandering for an open exit.`,
  };
}

export function facilityClearance(
  env: EnvironmentConfig,
  incidents: { emergencyType: EmergencyType; penaltyMin: number }[],
) {
  const active = incidents.filter((i) => i.emergencyType !== "none");
  const isEmergency = active.length > 0;
  const penalty = active.reduce((sum, i) => {
    const meta = EMERGENCY_TYPES.find((e) => e.id === i.emergencyType) ?? EMERGENCY_TYPES[0];
    return sum + i.penaltyMin * meta.delayMult;
  }, 0);
  const facilityWithoutMin = Number((env.baseClearMin + penalty).toFixed(1));
  const pierceEfficiency = isEmergency ? 0.63 : 0.88;
  const facilityWithMin = Number(Math.max(2.6, facilityWithoutMin * pierceEfficiency).toFixed(1));
  const facilitySavedMin = Number(Math.max(0, facilityWithoutMin - facilityWithMin).toFixed(1));
  const facilitySavedPct = Math.round((facilitySavedMin / Math.max(0.1, facilityWithoutMin)) * 100);
  return { facilityWithoutMin, facilityWithMin, facilitySavedMin, facilitySavedPct };
}

export function solveScenario(
  envInput: EnvironmentId | EnvironmentConfig,
  fn: PierceFunction,
  startId: string,
  destId: string,
  emergencyType: EmergencyType,
  hazardId: string,
  customHazard?: CustomHazardPoint | null,
): SolvedRoute {
  const env = typeof envInput === "string" ? ENVIRONMENTS[envInput] : envInput;
  const nodeMap = Object.fromEntries(env.nodes.map((n) => [n.id, n]));
  const safeStartId = nodeMap[startId] ? startId : env.defaultStart;

  const emMeta = EMERGENCY_TYPES.find((e) => e.id === emergencyType) ?? EMERGENCY_TYPES[0];
  const dest =
    env.destinations.find((d) => d.id === destId && d.mode === fn) ??
    env.destinations.find((d) => d.mode === fn) ??
    env.destinations[0];

  const hazard: HazardPlacement =
    hazardId === "__custom__" && customHazard
      ? buildCustomHazard(env, customHazard)
      : env.hazards.find((h) => h.id === hazardId) ?? env.hazards[0];

  const isEmergency = emergencyType !== "none";
  const disallowElevators = emergencyType === "fire" || emergencyType === "structural" || emergencyType === "threat";
  const blockedList =
    !isEmergency
      ? []
      : emergencyType === "threat" || emergencyType === "fire"
        ? hazard.wideStandOffNodes
        : hazard.blockedNodes;
  const blocked = new Set<string>(blockedList);

  let targetNodeId = dest.nodeId;
  let targetLabel = dest.label;
  let meetupRedirected = false;
  let redirectReason: string | undefined;

  if (targetNodeId === "nearest_exit") {
    let best: { id: string; cost: number } | null = null;
    for (const mId of env.musterNodeIds) {
      const res = dijkstra(env, safeStartId, mId, blocked, disallowElevators);
      if (res && (!best || res.cost < best.cost)) best = { id: mId, cost: res.cost };
    }
    targetNodeId = best?.id ?? env.musterNodeIds[0];
    targetLabel = nodeMap[targetNodeId]?.label ?? "Nearest Safe Muster";
  } else if (fn === "meetup" && isEmergency && blocked.has(targetNodeId)) {
    let best: { id: string; cost: number } | null = null;
    for (const mId of env.musterNodeIds) {
      const res = dijkstra(env, safeStartId, mId, blocked, disallowElevators);
      if (res && (!best || res.cost < best.cost)) best = { id: mId, cost: res.cost };
    }
    targetNodeId = best?.id ?? env.musterNodeIds[0];
    targetLabel = nodeMap[targetNodeId]?.label ?? "Safe Exterior Rendezvous";
    meetupRedirected = true;
    redirectReason = `${dest.partnerLocationLabel || "Original meetup"} is inside the ${emMeta.shortLabel} zone — both phones auto-rerouted to ${targetLabel}.`;
  }

  const baselineRes =
    dijkstra(env, safeStartId, targetNodeId, new Set<string>(), false) ??
    { path: [safeStartId, targetNodeId], cost: 220 };

  let safeRes = dijkstra(env, safeStartId, targetNodeId, blocked, disallowElevators);
  if (!safeRes) {
    for (const mId of env.musterNodeIds) {
      const alt = dijkstra(env, safeStartId, mId, blocked, disallowElevators);
      if (alt) {
        safeRes = alt;
        targetNodeId = mId;
        targetLabel = nodeMap[mId]?.label ?? targetLabel;
        break;
      }
    }
  }
  if (!safeRes) safeRes = baselineRes;

  const rerouted = isEmergency && baselineRes.path.join(",") !== safeRes.path.join(",");
  const avoidedElevator =
    disallowElevators &&
    baselineRes.path.some((id, idx) => {
      const next = baselineRes.path[idx + 1];
      if (!next) return false;
      const e = env.edges.find((ed) => (ed.from === id && ed.to === next) || (ed.from === next && ed.to === id));
      return e?.kind === "elevator";
    });

  const startNode = nodeMap[safeStartId] ?? env.nodes[0];
  const targetNode = nodeMap[targetNodeId] ?? env.nodes[env.nodes.length - 1];
  const timeline = buildEvacuationTimeline({
    env,
    fn,
    startNode,
    targetNode,
    targetLabel,
    emergencyType,
    hazard,
    baselineCostFt: baselineRes.cost,
    safeCostFt: safeRes.cost,
    rerouted,
    avoidedElevator,
    baselineNodeIds: baselineRes.path,
    safeNodeIds: safeRes.path,
  });

  const individualWithSec = timeline.withPierceSec;
  const individualWithoutSec = timeline.withoutPierceSec;
  const individualSavedSec = timeline.savedSec;
  const individualSavedPct = timeline.savedPct;

  const { facilityWithoutMin, facilityWithMin, facilitySavedMin, facilitySavedPct } =
    facilityClearance(env, [{ emergencyType, penaltyMin: hazard.bottleneckPenaltyMin }]);

  const impactNote = isEmergency
    ? `Without Pierce, occupants converge on ${hazard.label} and stall under stairwell/corridor bottlenecks. Pierce balances egress offline around the ${emMeta.shortLabel}.`
    : "Normal offline wayfinding active — inject any emergency type or click anywhere in 3D to compare Red vs. Blue rerouting.";

  const steps = buildSteps(env, safeRes.path, fn, dest.partnerName);

  return {
    env: env.id,
    fn,
    baselineNodeIds: baselineRes.path,
    safeNodeIds: safeRes.path,
    steps,
    totalDistFt: safeRes.cost,
    estWalkSec: individualWithSec,
    rerouted,
    avoidedElevator,
    targetNodeId,
    targetLabel,
    meetupRedirected,
    partnerName: dest.partnerName,
    partnerNodeId: fn === "meetup" ? targetNodeId : undefined,
    redirectReason,
    passCode: dest.passCode,
    passRole: dest.passRole,
    passDetail: dest.passDetail,
    metrics: {
      occupantLabel: env.occupantLabel,
      individualWithoutSec,
      individualWithSec,
      individualSavedSec,
      individualSavedPct,
      facilityWithoutMin,
      facilityWithMin,
      facilitySavedMin,
      facilitySavedPct,
      impactNote,
      benchmarkRef: env.benchmarkRef,
    },
    timeline,
  };
}


export type NormalAlarmBrief = {
  signal: string;
  paQuote: string;
  blindSpot: string;
  pierceAdvantage: string;
};

export function getNormalAlarms(
  envId: EnvironmentId,
  emergencyType: EmergencyType,
  hazardLabel: string,
): NormalAlarmBrief {
  if (emergencyType === "none") {
    return {
      signal: "NORMAL OPERATIONS · NO ACTIVE ALARM",
      paQuote: "Standard venue signage and static floor maps only.",
      blindSpot: "Inject any emergency type above or click anywhere in 3D to compare baseline alarms against Pierce.",
      pierceAdvantage: "Pierce runs 100% offline in the background for group Meet Up, Fair Meetup, and Pierce Pass check-in.",
    };
  }

  if (emergencyType === "fire") {
    if (envId === "ship") {
      return {
        signal: "GENERAL EMERGENCY SIGNAL (7 short + 1 prolonged blast) · Deck Strobes",
        paQuote: "“Attention all passengers and crew: proceed immediately to your assigned Muster Station.”",
        blindSpot: `Generic bridge PA does not show which stair core or corridor (${hazardLabel}) is smoke-filled, causing deck bottlenecks.`,
        pierceAdvantage: `Pierce routes each phone offline around ${hazardLabel}, disables lifts, and balances Muster Station load.`,
      };
    }
    if (envId === "hospital") {
      return {
        signal: "CODE RED · Overhead Paging + Magnetic Fire Doors Closing",
        paQuote: "“Code Red — close all corridor doors and prepare for horizontal patient relocation.”",
        blindSpot: `Visitors and clinical float staff cannot see which stairwell or wing (${hazardLabel}) is sealed behind smoke doors.`,
        pierceAdvantage: `Pierce provides offline clinical-priority routing around ${hazardLabel} plus patient/staff accountability check-in.`,
      };
    }
    if (envId === "arena") {
      return {
        signal: "BOWL HORN/STROBE (85 dB) + Scoreboard Evacuation Banner",
        paQuote: "“Attention fans, an emergency has been reported. Please exit via the nearest concourse tunnel.”",
        blindSpot: `Spectators default to the closest vomitory even when ${hazardLabel} is blocked, creating dangerous crowd surges.`,
        pierceAdvantage: `Pierce balances spectator flow offline across open quadrant tunnels away from ${hazardLabel}.`,
      };
    }
    if (envId === "museum") {
      return {
        signal: "GALLERY HORN/STROBE · Overhead Docent PA",
        paQuote: "“Please leave the exhibition halls calmly via the nearest stairs to the exterior plaza.”",
        blindSpot: `School groups and families lose orientation across multi-floor galleries when ${hazardLabel} is blocked.`,
        pierceAdvantage: `Pierce keeps every Constellation star routed offline around ${hazardLabel} to Sculpture Garden Muster.`,
      };
    }
    if (envId === "daycare") {
      return {
        signal: "PULL-STATION HORN/STROBE · Delayed Parent SMS Blast",
        paQuote: "“Evacuate classrooms immediately to exterior safe pickup gates.”",
        blindSpot: `Indoor cell dead zones delay parent notifications, and ${hazardLabel} blocks the main hall.`,
        pierceAdvantage: `Pierce routes staff offline around ${hazardLabel} and verifies guardian pickup with encrypted Pierce Pass.`,
      };
    }
    return {
      signal: "FIRE ALARM HORN/STROBE (85 dB) · Generic Voice-Evac PA",
      paQuote: "“Attention, an emergency has been reported in the building. Proceed to the nearest exit. Do not use elevators.”",
      blindSpot: `Standard voice-evac does not tell occupants that ${hazardLabel} is compromised—people walk into smoke and backtrack.`,
      pierceAdvantage: `Pierce immediately recalculates an offline stairwell route around ${hazardLabel} on every guest and staff phone.`,
    };
  }

  if (emergencyType === "threat") {
    return {
      signal:
        envId === "hospital"
          ? "CODE SILVER · Security Overhead Page + Lockdown Doors"
          : envId === "daycare"
            ? "LOCKDOWN CHIME / SILENT STAFF ALERT · Delayed Carrier SMS"
            : "SECURITY LOCKDOWN ALERT · Generic PA / Mass Text (Cell Congestion)",
      paQuote: "“Security alert in progress. Avoid the affected area and follow responder instructions.”",
      blindSpot: `Mass texts stall under cellular overload and fail to give live stand-off routing away from ${hazardLabel}.`,
      pierceAdvantage: `Pierce operates 100% offline with wide stand-off rerouting away from ${hazardLabel} and auto-shifts Meet Up points.`,
    };
  }

  if (emergencyType === "structural") {
    return {
      signal: "FACILITY PA ANNOUNCEMENT · Manual Cones / Security Radio",
      paQuote: "“Caution: corridor closure reported. Please use an alternate stairwell or exit.”",
      blindSpot: `Occupants on other floors have no visibility into ${hazardLabel} until they hit the barricade and turn back.`,
      pierceAdvantage: `Pierce propagates the ${hazardLabel} closure across the local mesh and reroutes every phone before arrival.`,
    };
  }

  return {
    signal:
      envId === "hospital"
        ? "CODE BLUE · Rapid Response Paging"
        : "LOCAL SECURITY RADIO · EMS Dispatch (No Public Corridor Guidance)",
    paQuote: "“Medical response in progress — please keep corridors clear for emergency personnel.”",
    blindSpot: `Bystanders and foot traffic still crowd ${hazardLabel}, slowing responder access.`,
    pierceAdvantage: `Pierce routes general foot traffic cleanly around ${hazardLabel} while guiding authorized responders straight in.`,
  };
}

export const findVenuePath = dijkstra;
