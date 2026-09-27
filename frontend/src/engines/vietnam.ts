/**
 * Offline port of GET /api/vietnam/standards and POST /api/vietnam/cable-sizing.
 */
import { CalcError } from "./errors.ts";
import tcvnRaw from "@standards/vietnam/electrical/tcvn_7447.json";
import overcurrentRaw from "@standards/vietnam/electrical/tcvn_7447_4_43.json";
import shockRaw from "@standards/vietnam/electrical/tcvn_7447_4_41.json";
import peRaw from "@standards/vietnam/electrical/tcvn_7447_5_54.json";
import registryRaw from "@standards/vietnam/registry.json";

type Body = Record<string, unknown>;

interface AmpacityTable {
  table: string;
  pdf_page: number;
  [key: string]: string | number | (number | null)[];
}

interface TcvnData {
  method_columns: Record<string, number>;
  free_air_sources: Record<string, { table: string; pdf_page: number }>;
  free_air_columns: Record<string, Record<string, number>>;
  ground_ambient: Record<string, { temperatures: number[]; factors: number[] }>;
  ground_grouping: Record<string, { factors: number[]; reference: string; pdf_page: number }>;
  method_notes: Record<string, string>;
  version: string;
  standard: string;
  source_url: string;
  sizes_mm2: number[];
  methods: Record<string, string>;
  ampacity: Record<string, Record<string, AmpacityTable>>;
  ambient: Record<string, { temperatures: number[]; factors: number[] } | string>;
  grouping: { factors: number[] };
  breaker_ratings_a: number[];
  limitations: string[];
  min_phase_size_mm2: { values: Record<string, number>; reference: string; pdf_page: number };
  harmonic_reduction: {
    reference: string;
    pdf_page: number;
    bands: { third_harmonic_max_pct: number | null; basis: "phase" | "neutral"; factor: number }[];
  };
}

interface OvercurrentData {
  source_url: string;
  fault_k_values: { values: Record<string, number>; pdf_page: number };
}

interface ShockData {
  source_url: string;
  disconnection_times: {
    pdf_page: number;
    final_circuit_max_a: number;
    ac_by_u0: Record<string, { u0_min_v: number; u0_max_v: number | null; seconds: number }[]>;
    distribution_seconds: Record<string, number>;
  };
}

interface PeData {
  source_url: string;
  pe_size_rule: { pdf_page: number };
  pe_k_values_same_insulation: { values: Record<string, number> };
  tt_pe_maximum: { copper_mm2: number; aluminium_mm2: number };
}

interface RegistryStandard {
  id: string;
  title: string;
  verification: string;
  catalog_url: string;
  checked_at: string;
  implementation: string;
  equivalent?: string;
  catalog_status?: string;
  document_url?: string;
  document_sha256?: string;
}

const data = tcvnRaw as unknown as TcvnData;
const overcurrent = overcurrentRaw as unknown as OvercurrentData;
const shock = shockRaw as unknown as ShockData;
const pe = peRaw as unknown as PeData;
const registry = registryRaw as unknown as { standards: RegistryStandard[] };

const MULTICORE_METHODS = ["A1", "A2", "B1", "B2", "C", "D1", "D2", "E"];
const SINGLE_CORE_METHODS = ["F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL"];
const DEFAULT_RHO: Record<string, number> = {
  PVC_CU: 0.0225, XLPE_CU: 0.0237, PVC_AL: 0.0369, XLPE_AL: 0.0389,
};

const FIELDS = [
  "load_kw", "phases", "voltage_v", "power_factor", "demand_factor", "cable_type",
  "installation_method", "cable_length_m", "ambient_temp_c", "num_grouped_circuits",
  "circuit_type", "upstream_voltage_drop_pct", "max_voltage_drop_pct",
  "resistivity_ohm_mm2_m", "reactance_ohm_km", "breaker_rating_a", "breaker_i2_factor",
  "fault_current_ka", "breaking_capacity_ka", "protection_trip_time_s", "third_harmonic_pct",
  "parallel_runs", "earthing_system", "circuit_role", "fault_loop_zs_ohm", "protection_ia_a",
  "rcd_idn_ma", "earth_resistance_ra_ohm", "pe_size_mm2",
] as const;



function fail(field: string, msg: string): never {
  throw new CalcError(`${field}: ${msg}`, 422);
}

function present(body: Body, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined;
}

function pyFloat(n: number): string {
  if (Number.isInteger(n)) return `${n < 0 ? "-" : ""}${Math.abs(n)}.0`;
  return String(n);
}

function formatG(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toPrecision(6)));
}

function literalMessage(allowed: readonly (string | number)[]): string {
  const quote = (v: string | number): string => (typeof v === "string" ? `'${v}'` : String(v));
  if (allowed.length === 2) return `Giá trị phải là ${quote(allowed[0])} hoặc ${quote(allowed[1])}`;
  return `Giá trị phải là ${allowed.slice(0, -1).map(quote).join(", ")} hoặc ${quote(allowed[allowed.length - 1])}`;
}

interface Bounds { gt?: number; ge?: number; lt?: number; le?: number }

function checkBounds(field: string, n: number, opts: Bounds): void {
  if (opts.gt !== undefined && !(n > opts.gt)) fail(field, `Giá trị phải lớn hơn ${opts.gt}`);
  if (opts.ge !== undefined && !(n >= opts.ge)) fail(field, `Giá trị phải lớn hơn hoặc bằng ${opts.ge}`);
  if (opts.lt !== undefined && !(n < opts.lt)) fail(field, `Giá trị phải nhỏ hơn ${opts.lt}`);
  if (opts.le !== undefined && !(n <= opts.le)) fail(field, `Giá trị phải nhỏ hơn hoặc bằng ${opts.le}`);
}

function coerce(field: string, raw: unknown, kind: "float" | "strict"): number {
  if (typeof raw === "boolean") fail(field, kind === "strict" ? "Giá trị phải là số nguyên hợp lệ" : "Giá trị phải là một số hợp lệ");
  if (typeof raw === "string") {
    fail(field, kind === "strict"
      ? "Giá trị phải là số nguyên hợp lệ"
      : "Giá trị phải là một số hợp lệ, không thể phân tích chuỗi thành số");
  }
  if (typeof raw !== "number") fail(field, kind === "strict" ? "Giá trị phải là số nguyên hợp lệ" : "Giá trị phải là một số hợp lệ");
  if (!Number.isFinite(raw)) fail(field, "Giá trị phải là một số hữu hạn");
  if (kind === "strict" && !Number.isInteger(raw)) fail(field, "Giá trị phải là số nguyên hợp lệ");
  return raw;
}

function readFloat(body: Body, field: string, opts: Bounds, fallback?: number): number {
  if (!present(body, field)) {
    if (fallback === undefined) fail(field, "Trường bắt buộc");
    return fallback;
  }
  if (body[field] === null) fail(field, "Giá trị phải là một số hợp lệ");
  const n = coerce(field, body[field], "float");
  checkBounds(field, n, opts);
  return n;
}

function readOptional(body: Body, field: string, opts: Bounds): number | null {
  if (!present(body, field) || body[field] === null) return null;
  const n = coerce(field, body[field], "float");
  checkBounds(field, n, opts);
  return n;
}

function readStrictInt(body: Body, field: string, opts: Bounds, fallback: number): number {
  if (!present(body, field)) return fallback;
  if (body[field] === null) fail(field, "Giá trị phải là số nguyên hợp lệ");
  const n = coerce(field, body[field], "strict");
  checkBounds(field, n, opts);
  return n;
}

function readChoice<T extends string | number>(body: Body, field: string, allowed: readonly T[], fallback: T): T {
  if (!present(body, field) || body[field] === null) {
    if (!present(body, field)) return fallback;
    fail(field, literalMessage(allowed));
  }
  const raw = body[field];
  if (!(allowed as readonly unknown[]).includes(raw)) fail(field, literalMessage(allowed));
  return raw as T;
}

function readChoiceOrNull<T extends string>(body: Body, field: string, allowed: readonly T[]): T | null {
  if (!present(body, field) || body[field] === null) return null;
  const raw = body[field];
  if (!(allowed as readonly unknown[]).includes(raw)) fail(field, literalMessage(allowed));
  return raw as T;
}

function rejectExtra(body: Body): void {
  for (const key of Object.keys(body)) {
    if (!(FIELDS as readonly string[]).includes(key)) fail(key, "Không chấp nhận trường nhập thừa");
  }
}

function ambientTable(cableType: string, method: string): { temperatures: number[]; factors: number[] } {
  const table = (method === "D1" || method === "D2" ? data.ground_ambient : data.ambient)[cableType];
  if (!table || typeof table === "string") {
    throw new CalcError(`${cableType}: nhiệt độ đã đối chiếu chỉ từ 10 đến 45 °C.`, 422);
  }
  return table;
}

function ambientFactor(cableType: string, temperature: number, method: string): [number, number] {
  const table = ambientTable(cableType, method);
  const temps = table.temperatures;
  if (!(temps[0] <= temperature && temperature <= temps[temps.length - 1])) {
    throw new CalcError(`${cableType}: nhiệt độ đã đối chiếu chỉ từ ${temps[0]} đến ${temps[temps.length - 1]} °C.`, 422);
  }
  const index = temps.findIndex((temp) => temp >= temperature);
  return [table.factors[index], temps[index]];
}

function ratingTable(cableType: string, loaded: number, method: string): AmpacityTable {
  if (!(method in data.methods)) {
    throw new CalcError("Phương pháp lắp đặt không được hỗ trợ; không tự đổi phương pháp.", 422);
  }
  const table = data.ampacity[cableType]?.[String(loaded)];
  if (!table) throw new CalcError("Chỉ hỗ trợ dây đồng hoặc nhôm PVC/XLPE với 2 hoặc 3 dây mang tải.", 422);
  if (!Array.isArray(table[method])) throw new CalcError("Phương pháp này chỉ hỗ trợ ba pha; chọn cách lắp phù hợp cho một pha.", 422);
  return table;
}

function harmonicBand(pct: number): { basis: "phase" | "neutral"; factor: number } {
  if (!(pct >= 0 && pct <= 100)) fail("third_harmonic_pct", "Thành phần hài bậc ba phải trong khoảng 0–100%.");
  for (const band of data.harmonic_reduction.bands) {
    if (band.third_harmonic_max_pct === null || pct <= band.third_harmonic_max_pct) return band;
  }
  fail("third_harmonic_pct", "Không tìm được dải hệ số hài.");
}

function disconnectionSeconds(system: "TN" | "TT", u0: number): number {
  for (const band of shock.disconnection_times.ac_by_u0[system]) {
    if (u0 > band.u0_min_v && (band.u0_max_v === null || u0 <= band.u0_max_v)) return band.seconds;
  }
  fail("voltage_v", "Điện áp pha–đất ngoài phạm vi Bảng 41.1.");
}

export interface VietnamCatalog {
  region: "vietnam";
  data_version: string;
  methods: Record<string, string>;
  cable_types: Record<string, string>;
  sizes_mm2: number[];
  breaker_ratings_a: number[];
  ambient_ranges: Record<string, [number, number]>;
  ground_ambient_ranges: Record<string, [number, number]>;
  method_notes: Record<string, string>;
  limitations: string[];
  min_phase_size_mm2: { values: Record<string, number>; reference: string; pdf_page: number };
  harmonic_reduction: TcvnData["harmonic_reduction"];
  standards: RegistryStandard[];
}

export function vietnamStandards(): VietnamCatalog {
  const ambientRanges: Record<string, [number, number]> = {};
  for (const [key, value] of Object.entries(data.ambient)) {
    if (typeof value === "object" && value !== null && "temperatures" in value) {
      const temps = value.temperatures;
      ambientRanges[key] = [temps[0], temps[temps.length - 1]];
    }
  }
  return {
    region: "vietnam",
    data_version: data.version,
    methods: data.methods,
    cable_types: {
      PVC_CU: "Đồng / PVC — 70 °C",
      XLPE_CU: "Đồng / XLPE — 90 °C",
      PVC_AL: "Nhôm / PVC — 70 °C",
      XLPE_AL: "Nhôm / XLPE — 90 °C",
    },
    sizes_mm2: data.sizes_mm2,
    breaker_ratings_a: data.breaker_ratings_a,
    ambient_ranges: ambientRanges,
    ground_ambient_ranges: Object.fromEntries(Object.entries(data.ground_ambient).map(([key, table]) => [key, [table.temperatures[0], table.temperatures[table.temperatures.length - 1]] as [number, number]])),
    method_notes: data.method_notes,
    limitations: data.limitations,
    min_phase_size_mm2: data.min_phase_size_mm2,
    harmonic_reduction: data.harmonic_reduction,
    standards: registry.standards,
  };
}

export interface VietnamCandidate {
  size_mm2: number;
  tabulated_rating_a: number;
  iz_a: number;
  voltage_drop_v: number;
  voltage_drop_pct: number;
  total_voltage_drop_pct: number;
  current_pass: boolean;
  i2_pass: boolean | null;
  voltage_drop_pass: boolean;
}

export interface VietnamCheck {
  id: string;
  title: string;
  status: "pass" | "fail" | "not_checked";
  reference: string;
  detail: string | null;
}

export interface VietnamSizingResult {
  status: "preliminary" | "failed";
  data_version: string;
  region: "vietnam";
  inputs: Record<string, number | string | null>;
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
  ambient_lookup_c: number;
  resistivity_ohm_mm2_m: number;
  voltage_drop_limit_pct: number;
  thermal_min_size_mm2: number | null;
  pe_required_mm2: number | null;
  required_disconnection_s: number | null;
  u0_v: number;
  selected_cable: VietnamCandidate | null;
  largest_candidate: VietnamCandidate | null;
  checks: VietnamCheck[];
  warnings: string[];
  assumptions: string[];
  sources: { title: string; url: string; pdf_page: number | null }[];
}

export function vietnamCableSizing(body: Body): VietnamSizingResult {
  rejectExtra(body);
  const loadKw = readFloat(body, "load_kw", { gt: 0, le: 1000 });
  const phases = readChoice(body, "phases", [1, 3] as const, 3);
  const voltage = readFloat(body, "voltage_v", { ge: 100, le: 1000 }, 380);
  const powerFactor = readFloat(body, "power_factor", { ge: 0.1, le: 1 }, 0.85);
  const demand = readFloat(body, "demand_factor", { gt: 0, le: 1 }, 1);
  const cableType = readChoice(body, "cable_type", ["PVC_CU", "XLPE_CU", "PVC_AL", "XLPE_AL"] as const, "XLPE_CU");
  const method = readChoice(body, "installation_method", Object.keys(data.methods), "C");
  const lengthM = readFloat(body, "cable_length_m", { gt: 0, le: 10000 }, 30);
  const ambient = readFloat(body, "ambient_temp_c", { ge: 10, le: 80 }, 30);
  const grouped = readStrictInt(body, "num_grouped_circuits", { ge: 1, le: 9 }, 1);
  const circuitType = readChoice(body, "circuit_type", ["power", "lighting"] as const, "power");
  const upstream = readFloat(body, "upstream_voltage_drop_pct", { ge: 0, le: 100 }, 0);
  const maxDrop = readOptional(body, "max_voltage_drop_pct", { gt: 0, le: 5 });
  const rhoIn = readOptional(body, "resistivity_ohm_mm2_m", { ge: 0.0175, le: 0.04 });
  const reactance = readFloat(body, "reactance_ohm_km", { ge: 0, le: 2 }, 0.08);
  const breakerIn = readOptional(body, "breaker_rating_a", { ge: 1, le: 630 });
  const i2Factor = readOptional(body, "breaker_i2_factor", { ge: 1, le: 3 });
  const faultKa = readOptional(body, "fault_current_ka", { gt: 0, le: 100 });
  const breakingKa = readOptional(body, "breaking_capacity_ka", { gt: 0, le: 200 });
  const tripTime = readOptional(body, "protection_trip_time_s", { gt: 0, le: 5 });
  const thirdHarmonic = readOptional(body, "third_harmonic_pct", { ge: 0, le: 100 });
  const parallelRuns = readStrictInt(body, "parallel_runs", { ge: 1, le: 6 }, 1);
  const earthingSystem = readChoiceOrNull(body, "earthing_system", ["TN", "TT"] as const);
  const circuitRole = readChoice(body, "circuit_role", ["final", "distribution"] as const, "final");
  const zs = readOptional(body, "fault_loop_zs_ohm", { gt: 0, le: 1000 });
  const ia = readOptional(body, "protection_ia_a", { gt: 0, le: 100000 });
  const rcdMa = readOptional(body, "rcd_idn_ma", { gt: 0, le: 1000 });
  const ra = readOptional(body, "earth_resistance_ra_ohm", { gt: 0, le: 10000 });
  const peSize = readOptional(body, "pe_size_mm2", { gt: 0, le: 630 });

  if (grouped < 1 || grouped > 9 || !Number.isInteger(grouped)) {
    throw new CalcError("Chỉ hỗ trợ từ 1 đến 9 mạch đồng nhất bó sát nhau.", 422);
  }
  const loaded = phases === 1 ? 2 : 3;
  const table = ratingTable(cableType, loaded, method);
  const [ca, tabulatedTemp] = ambientFactor(cableType, ambient, method);
  const ground = method === "D1" || method === "D2";
  const freeAir = Object.prototype.hasOwnProperty.call(data.free_air_columns, method);
  const singleCore = SINGLE_CORE_METHODS.includes(method);
  if (freeAir && grouped !== 1 && method.startsWith("G")) {
    throw new CalcError("G hiện chỉ hỗ trợ một mạch độc lập; B.52.1 không cho G hệ số nhóm.", 422);
  }
  const cg = freeAir ? (grouped === 1 ? 1 : data.grouping.factors[grouped - 1]) : (data.ground_grouping[method] ?? data.grouping).factors[grouped - 1];
  const source = freeAir ? data.free_air_sources[cableType] : table;
  const column = freeAir ? data.free_air_columns[method][String(loaded)] : data.method_columns[method];
  const groupSource = data.ground_grouping[method] ?? { reference: "B.52.17 hàng 1", pdf_page: 59 };
  const phaseFactor = phases === 1 ? 1 : Math.sqrt(3);
  const ib = (loadKw * 1000 * demand) / (phaseFactor * voltage * powerFactor);

  let hf = 1;
  let harmonicBasis: "phase" | "neutral" | null = null;
  let neutralCurrent: number | null = null;
  if (thirdHarmonic !== null && thirdHarmonic > 0) {
    if (!MULTICORE_METHODS.includes(method)) {
      throw new CalcError("third_harmonic_pct: Bảng E.52.1 chỉ áp dụng cho cáp bốn lõi/năm lõi; cáp một lõi (F/G) cần chọn riêng theo dòng trung tính.", 422);
    }
    const band = harmonicBand(thirdHarmonic);
    hf = band.factor;
    harmonicBasis = band.basis;
    if (band.basis === "neutral") neutralCurrent = (ib * 3 * thirdHarmonic) / 100;
  }
  const requiredCurrent = harmonicBasis === "neutral" ? neutralCurrent! : ib;

  let nominal = breakerIn;
  if (nominal === null) {
    const found = data.breaker_ratings_a.find((rating) => rating >= ib);
    nominal = found === undefined ? null : found;
  }
  const i2 = nominal === null || i2Factor === null ? null : nominal * i2Factor;
  const referenceLimit = circuitType === "lighting" ? 3 : 5;
  const limit = maxDrop ?? referenceLimit;
  if (limit > referenceLimit) {
    throw new CalcError(`Giới hạn dự án không được lớn hơn ${pyFloat(referenceLimit)}% trong phạm vi nguồn hạ áp công cộng.`, 422);
  }
  const rho = rhoIn ?? DEFAULT_RHO[cableType];
  const sinPhi = Math.sqrt(Math.max(0, 1 - powerFactor ** 2));
  const vdMultiplier = phases === 1 ? 2 : Math.sqrt(3);
  const minSize = data.min_phase_size_mm2.values[cableType];
  const ratings = table[method] as (number | null)[];
  const candidates: VietnamCandidate[] = data.sizes_mm2.flatMap((size, index) => {
    const rating = ratings[index];
    if (rating === null || size < minSize) return [];
    const iz = rating * ca * cg * hf;
    const perRun = ib / parallelRuns;
    const vdV = vdMultiplier * perRun * lengthM * (rho / size * powerFactor + (reactance / 1000) * sinPhi);
    const vdPct = (100 * vdV) / voltage;
    const izTotal = iz * parallelRuns;
    return {
      size_mm2: size,
      tabulated_rating_a: rating,
      iz_a: iz,
      voltage_drop_v: vdV,
      voltage_drop_pct: vdPct,
      total_voltage_drop_pct: vdPct + upstream,
      current_pass: nominal !== null && ib <= nominal && nominal <= izTotal && izTotal >= requiredCurrent,
      i2_pass: i2 === null ? null : i2 <= 1.45 * izTotal,
      voltage_drop_pass: vdPct + upstream <= limit,
    };
  });
  const selected = candidates.find((candidate) => candidate.current_pass && candidate.i2_pass !== false && candidate.voltage_drop_pass) ?? null;
  const evaluated = selected ?? candidates[candidates.length - 1];

  const check = (key: string, title: string, passed: boolean | null, reference: string, detail: string | null): VietnamCheck => ({
    id: key,
    title,
    status: passed === null ? "not_checked" : passed ? "pass" : "fail",
    reference,
    detail,
  });
  let breakingOk: boolean | null = null;
  if (faultKa !== null && breakingKa !== null) breakingOk = breakingKa >= faultKa;

  let thermalOk: boolean | null = null;
  let thermalMinSize: number | null = null;
  if (faultKa !== null && tripTime !== null) {
    const kValue = overcurrent.fault_k_values.values[cableType];
    thermalMinSize = (faultKa * 1000 * Math.sqrt(tripTime)) / kValue;
    if (selected !== null) thermalOk = selected.size_mm2 >= thermalMinSize;
  }

  const u0 = phases === 1 ? voltage : voltage / Math.sqrt(3);
  let requiredTime: number | null = null;
  let shockOk: boolean | null = null;
  if (earthingSystem !== null) {
    const times = shock.disconnection_times;
    const finalCircuit = circuitRole === "final" && (nominal === null || nominal <= times.final_circuit_max_a);
    requiredTime = finalCircuit ? disconnectionSeconds(earthingSystem, u0) : times.distribution_seconds[earthingSystem];
    if (earthingSystem === "TN") {
      const effectiveIa = rcdMa !== null ? rcdMa / 1000 : ia;
      if (effectiveIa !== null && zs !== null) shockOk = zs * effectiveIa <= u0;
    } else if (ra !== null && rcdMa !== null) {
      shockOk = ra * (rcdMa / 1000) <= 50;
    }
  }

  let peOk: boolean | null = null;
  let peRequired: number | null = null;
  if (peSize !== null && selected !== null) {
    const phaseSize = selected.size_mm2;
    peRequired = phaseSize <= 16 ? phaseSize : phaseSize <= 35 ? 16 : phaseSize / 2;
    if (faultKa !== null && tripTime !== null) {
      const kPe = pe.pe_k_values_same_insulation.values[cableType];
      peRequired = Math.max(peRequired, (faultKa * 1000 * Math.sqrt(tripTime)) / kPe);
    }
    peOk = peSize >= peRequired;
  }

  const checks: VietnamCheck[] = [
    check("current", "Phối hợp dòng tải, CB và dây", evaluated.current_pass, "TCVN 7447-4-43:2010, 433.1", "Ib ≤ In ≤ Iz"),
    check("overload", "Tác động bảo vệ quá tải", evaluated.i2_pass, "TCVN 7447-4-43:2010, 433.1", "I2 ≤ 1,45 × Iz; cần hệ số I2/In từ dữ liệu thiết bị."),
    check("voltage_drop", "Sụt áp toàn tuyến", evaluated.voltage_drop_pass, "TCVN 7447-5-52:2010, Phụ lục G (tham khảo)", "Sụt áp đoạn đang tính + sụt áp phía trước ≤ giới hạn dự án."),
    check("breaking", "Khả năng cắt tại điểm đặt CB", breakingOk, "TCVN 7447-4-43:2010, 434.5.1", "Khả năng cắt khai báo ≥ dòng ngắn mạch dự kiến tại CB; đúng điện áp sử dụng, chưa xét bảo vệ dự phòng."),
    check(
      "thermal_fault", "Chịu nhiệt ngắn mạch của dây", thermalOk, "TCVN 7447-4-43:2010, 434.5.2; Bảng 43A",
      thermalMinSize === null ? null : `S ≥ I·√t / k = ${thermalMinSize.toFixed(1)} mm² (k = ${overcurrent.fault_k_values.values[cableType]}). Dưới 0,1 s phải đối chiếu I²t cho qua của thiết bị.`,
    ),
    check(
      "pe_size", "Tiết diện dây bảo vệ PE", peOk, "TCVN 7447-5-54:2015, Bảng 54.2; 543.1.2; Bảng A.54.4",
      peRequired === null ? null : `PE tối thiểu ${peRequired.toFixed(1)} mm² (cùng vật liệu với dây pha, theo Bảng 54.2${faultKa !== null && tripTime !== null ? ", kèm công thức 543.1.2" : ""}).`,
    ),
    check(
      "shock", "Thời gian cắt khi chạm chập", shockOk, "TCVN 7447-4-41:2010, Bảng 41.1; 411.4.4; 411.5.3",
      requiredTime === null ? null : `Hệ ${earthingSystem}, U0 = ${u0.toFixed(0)} V, thời gian ngắt yêu cầu ≤ ${formatG(requiredTime)} s. `
        + (earthingSystem === "TN" ? "TN: kiểm tra Zs × Ia ≤ U0." : "TT: kiểm tra RA × IΔn ≤ 50 V.")
        + " Ổ cắm ≤ 20 A dùng chung cần RCD ≤ 30 mA theo 415.1.",
    ),
  ];
  const warnings: string[] = [];
  if (selected === null) warnings.push("Không tìm được dây thỏa các điều kiện trong dải hỗ trợ. Kiểm tra tải, CB, cách lắp và chiều dài.");
  if (breakingOk === false) warnings.push("Khả năng cắt đã nhập nhỏ hơn dòng ngắn mạch dự kiến. Cần chọn lại CB.");
  if (tabulatedTemp !== ambient) warnings.push(`Nhiệt độ ${formatG(ambient)} °C dùng hệ số tại mốc cao hơn ${formatG(tabulatedTemp)} °C để bảo thủ.`);
  if (cableType.endsWith("_AL")) warnings.push("Nhôm: tiết diện tối thiểu 10 mm² cho mạch động lực/chiếu sáng theo Bảng 52.2 (524.1).");
  if (parallelRuns > 1) {
    warnings.push("Tuyến song song: các tuyến phải cùng vật liệu, tiết diện, chiều dài xấp xỉ và không có nhánh dọc tuyến (523.7); nhóm cách lắp cần tính cả các tuyến này khi nhóm mạch.");
    if (singleCore && selected !== null) {
      const limitSingle = cableType.endsWith("_CU") ? 50 : 70;
      if (selected.size_mm2 > limitSingle) {
        warnings.push(`Cáp một lõi song song trên ${limitSingle} mm² (${cableType.endsWith("_CU") ? "đồng" : "nhôm"}) cần cấu hình cụ thể theo Phụ lục H và xem xét đặc biệt để chia dòng đều (523.7).`);
      }
    }
  }
  if (harmonicBasis === "neutral") {
    warnings.push("Hài bậc ba trên 33%: dây được chọn theo dòng trung tính; thiết bị bảo vệ cần phát hiện quá tải trên dây trung tính theo 431.2.3 của TCVN 7447-4-43:2010.");
  }
  if (harmonicBasis === "phase" && thirdHarmonic !== null && thirdHarmonic >= 15) {
    warnings.push("Hài bậc ba 15–33%: hệ số suy giảm 0,86 theo Bảng E.52.1; dây trung tính cần cùng tiết diện với dây pha theo 524.2.1.");
  }
  if (earthingSystem === "TT" && peSize !== null) {
    const peCap = cableType.endsWith("_CU") ? pe.tt_pe_maximum.copper_mm2 : pe.tt_pe_maximum.aluminium_mm2;
    if (peSize > peCap) {
      warnings.push(`Hệ TT với điện cực đất độc lập: PE không vượt quá ${peCap} mm² (${cableType.endsWith("_CU") ? "đồng" : "nhôm"}) theo 543.1.1 của TCVN 7447-5-54:2015.`);
    }
  }
  if (circuitRole === "final" && nominal !== null && nominal > 32) {
    warnings.push("Mạch cuối trên 32 A dùng thời gian ngắt của mạch phân phối (411.3.2.3/411.3.2.4).");
  }
  const assumptions = [
    `Nguồn hạ áp công cộng, ${formatG(voltage)} V; điện áp là pha–trung tính cho 1 pha, dây–dây cho 3 pha.`,
    thirdHarmonic === null
      ? `${loaded} dây mang tải, tải xoay chiều hình sin có cosφ trễ; ba pha cân bằng, chưa xét sóng hài.`
      : `Hài bậc ba ${formatG(thirdHarmonic)}% theo Bảng E.52.1: hệ số suy giảm ${formatG(hf)}, chọn trên dòng ${harmonicBasis === "neutral" ? "trung tính" : "pha"}.`,
    "Chiều dài nhập là một chiều. " + data.method_notes[method],
    `Điện trở suất dùng tính sụt áp: ${formatG(rho)} Ω·mm²/m; điện kháng: ${formatG(reactance)} Ω/km, là giả thiết có thể thay bằng dữ liệu cáp.`,
    "Mặc định rho PVC theo Phụ lục G; rho XLPE và điện kháng theo Schneider EIG; nhôm lấy theo tỉ lệ 1,64 lần đồng của cùng nguồn. Không tự thay hệ số đang khác nhau giữa các nguồn.",
    "Dòng CB là In hoặc giá trị chỉnh định tương ứng. Dãy tự chọn là dãy ứng viên, chưa chọn mã thiết bị/hãng.",
    "Giới hạn sụt áp 3% chiếu sáng / 5% tải khác cho toàn tuyến nguồn công cộng; không áp dụng phần tăng thêm cho đường dài.",
    "Kết quả chưa kiểm tra đầy đủ TCVN; cần xử lý các mục chưa kiểm tra trước khi chốt thiết kế.",
  ];
  const freeAirGrouped = freeAir && grouped > 1 && !method.startsWith("G");
  const sources: VietnamSizingResult["sources"] = [
    { title: `${data.standard} — ${source.table}, cột ${column}`, url: data.source_url, pdf_page: source.pdf_page as number },
    { title: "TCVN 7447-5-52:2010 — " + (ground ? "B.52.15 (nhiệt độ đất); B.52.16 (đất 2,5 K·m/W)" : "B.52.14 (nhiệt độ)"), url: data.source_url, pdf_page: ground ? 58 : 57 },
    {
      title: "TCVN 7447-5-52:2010 — " + (freeAirGrouped ? `B.52.17 hàng 1 (nhóm ${grouped} mạch)` : !freeAir ? groupSource.reference : "B.52.1; một mạch độc lập"),
      url: data.source_url,
      pdf_page: freeAirGrouped ? 59 : freeAir ? 44 : groupSource.pdf_page,
    },
    { title: "TCVN 7447-5-52:2010 — Phụ lục G (sụt áp)", url: data.source_url, pdf_page: 79 },
    { title: "TCVN 7447-4-43:2010 — 433.1, 434.5", url: overcurrent.source_url, pdf_page: 11 },
    { title: "Schneider Electric EIG — giả thiết R/X cho sụt áp", url: "https://www.electrical-installation.org/enwiki/Calculation_of_voltage_drop_in_steady_load_conditions", pdf_page: null },
  ];
  if (cableType.endsWith("_AL")) {
    sources.push({ title: "TCVN 7447-5-52:2010 — Bảng 52.2 (tiết diện nhỏ nhất, 524.1)", url: data.source_url, pdf_page: data.min_phase_size_mm2.pdf_page });
  }
  if (parallelRuns > 1) {
    sources.push({ title: "TCVN 7447-5-52:2010 — 523.7 (ruột dẫn song song); Phụ lục H (cấu hình)", url: data.source_url, pdf_page: 19 });
  }
  if (harmonicBasis !== null) {
    sources.push({ title: "TCVN 7447-5-52:2010 — Bảng E.52.1 (hệ số suy giảm dòng hài)", url: data.source_url, pdf_page: data.harmonic_reduction.pdf_page });
  }
  if (thermalMinSize !== null) {
    sources.push({ title: "TCVN 7447-4-43:2010 — Bảng 43A (giá trị k dùng cho dây dẫn)", url: overcurrent.source_url, pdf_page: overcurrent.fault_k_values.pdf_page });
  }
  if (requiredTime !== null) {
    sources.push({ title: "TCVN 7447-4-41:2010 — Bảng 41.1; 411.3.2; 411.4.4; 411.5.3", url: shock.source_url, pdf_page: shock.disconnection_times.pdf_page });
  }
  if (peSize !== null) {
    sources.push({ title: "TCVN 7447-5-54:2015 — Bảng 54.2; 543.1.2; Bảng A.54.4", url: pe.source_url, pdf_page: pe.pe_size_rule.pdf_page });
  }
  const knownPass = selected !== null && !checks.some((item) => item.status === "fail");
  return {
    status: knownPass ? "preliminary" : "failed",
    data_version: data.version,
    region: "vietnam",
    inputs: {
      load_kw: loadKw,
      phases,
      voltage_v: voltage,
      power_factor: powerFactor,
      demand_factor: demand,
      cable_type: cableType,
      installation_method: method,
      cable_length_m: lengthM,
      ambient_temp_c: ambient,
      num_grouped_circuits: grouped,
      circuit_type: circuitType,
      upstream_voltage_drop_pct: upstream,
      max_voltage_drop_pct: maxDrop,
      resistivity_ohm_mm2_m: rhoIn,
      reactance_ohm_km: reactance,
      breaker_rating_a: breakerIn,
      breaker_i2_factor: i2Factor,
      fault_current_ka: faultKa,
      breaking_capacity_ka: breakingKa,
      protection_trip_time_s: tripTime,
      third_harmonic_pct: thirdHarmonic,
      parallel_runs: parallelRuns,
      earthing_system: earthingSystem,
      circuit_role: circuitRole,
      fault_loop_zs_ohm: zs,
      protection_ia_a: ia,
      rcd_idn_ma: rcdMa,
      earth_resistance_ra_ohm: ra,
      pe_size_mm2: peSize,
    },
    design_current_a: ib,
    loaded_conductors: loaded,
    parallel_runs: parallelRuns,
    per_run_current_a: ib / parallelRuns,
    harmonic_factor: hf,
    harmonic_basis: harmonicBasis,
    neutral_current_a: neutralCurrent,
    breaker_rating_a: nominal,
    breaker_i2_a: i2,
    ca_factor: ca,
    cg_factor: cg,
    ambient_lookup_c: tabulatedTemp,
    resistivity_ohm_mm2_m: rho,
    voltage_drop_limit_pct: limit,
    thermal_min_size_mm2: thermalMinSize,
    pe_required_mm2: peRequired,
    required_disconnection_s: requiredTime,
    u0_v: u0,
    selected_cable: selected,
    largest_candidate: selected === null ? candidates[candidates.length - 1] : null,
    checks,
    warnings,
    assumptions,
    sources,
  };
}
