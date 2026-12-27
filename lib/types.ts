export type Vec3 = [number, number, number];

export type Metric = {
  label: string;
  value: number | number[];
  unit: string;
  note?: string;
};

export type KeyframeActor = {
  position: Vec3;
  path_from_previous: Vec3[];
  cep_m: number;
  status: string;
};

export type Keyframe = {
  t: number;
  title: string;
  caption: string;
  active_barriers?: string[];
  active_hazards?: string[];
  active_routes?: string[];
  internet?: string;
  fusion_sources?: { source: string; reliability: string }[];
  actors: Record<string, KeyframeActor>;
  list_deg?: number;
  trim_deg?: number;
  lifeboats?: { id: string; available: boolean; capacity: number; assigned: number }[];
  unassigned?: number;
  cluster?: { body_count: number; unresolved_tokens: string[]; resolved_count: number };
  release?: string;
  custody_session?: string;
  perimeter_alert?: { tier: string; status: string } | null;
  active_receivers?: string[];
  cones?: { receiver_id: string; origin: Vec3; bearing_deg: number; half_angle_deg: number; range_m: number }[];
  cep_readout?: { cep50_m: number; cep90_m: number; endpoint: string; attribution: string };
  disambiguation?: {
    gate: string;
    candidate_ids: string[];
    selected_candidate_id: string | null;
    human_review_required: boolean;
  };
  travel_area?: { center: Vec3; reachable_node_ids: string[] };
  rf_transmissions?: number;
};

export type Scenario = {
  id: string;
  title: string;
  display_label: string;
  description: string;
  coordinate_system: { bounds: { min: Vec3; max: Vec3 } };
  playback: { duration_s: number; loop: boolean; time_basis: string };
  nodes: { id: string; label: string; position: Vec3; type: string }[];
  edges: { id: string; from: string; to: string }[];
  routes: { id: string; label: string; node_ids: string[]; points: Vec3[] }[];
  barriers: { id: string; label: string; line?: number[][]; polygon?: number[][]; z?: number }[];
  hazards: { id: string; label: string; type: string; polygon: number[][]; z?: number }[];
  actors: { id: string; label: string; color: string; people?: number; render_offset?: Vec3 }[];
  keyframes: Keyframe[];
  zones?: { id: string; label: string; polygon: number[][] }[];
  sensors?: { id: string; label: string; position: Vec3; mode: string }[];
  hull?: {
    outline: number[][];
    datum_node: string;
    decks: { deck: number; height_above_datum_m: number }[];
    total_passengers: number;
  };
  demo_gate?: { cep50_max_m: number; note: string };
};

export type SimFile = {
  id: string;
  title: string;
  data_kind: string;
  summary: string;
  display_label?: string;
  disclaimers: string[];
  product_rules: Record<string, string>;
  patent_pending: { application_number: string; badge: string }[];
  scenario: Scenario;
  alternate_scenarios?: Record<string, Scenario>;
  capabilities?: string[];
  operating_mode?: Record<string, string | number | boolean>;
  definitions?: Record<string, string>;
  field_data?: {
    display_label: string;
    title: string;
    metadata: Record<string, unknown>;
    groups: {
      id: string;
      period: string;
      display_label: string;
      metadata: { source_title?: string; limitations?: string[] };
      metrics: Metric[];
    }[];
  };
  benchmarks?: {
    flagship: {
      display_label: string;
      metadata: { venue: string; date: string; limitations: string[] };
      scenarios: Record<
        string,
        { label: string; metrics: Record<string, Metric> }
      >;
    };
    multi_venue: {
      display_label: string;
      metadata: { date: string; definitions: Record<string, string>; limitations: string[] };
      total_scenarios: Metric;
      default_configuration: string;
      venues: Record<
        string,
        {
          label: string;
          configurations: Record<string, Record<string, Metric>>;
        }
      >;
    };
  };
};
