export interface VietnamCatalog {
  data_version: string;
  methods: Record<string, string>;
  cable_types: Record<string, string>;
  method_notes: Record<string, string>;
  ground_ambient_ranges: Record<string, [number, number]>;
  ambient_ranges: Record<string, [number, number]>;
  sizes_mm2: number[];
  breaker_ratings_a: number[];
  limitations: string[];
  min_phase_size_mm2: { values: Record<string, number>; reference: string; pdf_page: number };
  harmonic_reduction: {
    reference: string;
    pdf_page: number;
    bands: { third_harmonic_max_pct: number | null; basis: "phase" | "neutral"; factor: number }[];
  };
  standards: { id: string; title: string; verification: string; catalog_url: string; checked_at: string; implementation: string }[];
}

export interface VietnamCable {
  size_mm2: number;
  tabulated_rating_a: number;
  iz_a: number;
  voltage_drop_v: number;
  voltage_drop_pct: number;
  total_voltage_drop_pct: number;
}

export interface VietnamResult {
  status: "preliminary" | "failed";
  data_version: string;
  design_current_a: number;
  loaded_conductors: number;
  parallel_runs: number;
  per_run_current_a: number;
  harmonic_factor: number;
  harmonic_basis: "phase" | "neutral" | null;
  neutral_current_a: number | null;
  breaker_rating_a: number | null;
  breaker_i2_a: number | null;
  ca_factor: number;
  cg_factor: number;
  voltage_drop_limit_pct: number;
  thermal_min_size_mm2: number | null;
  pe_required_mm2: number | null;
  required_disconnection_s: number | null;
  u0_v: number;
  selected_cable: VietnamCable | null;
  largest_candidate: VietnamCable | null;
  checks: { id: string; title: string; status: "pass" | "fail" | "not_checked"; reference: string; detail: string | null }[];
  warnings: string[];
  assumptions: string[];
  sources: { title: string; url: string; pdf_page: number | null }[];
}
