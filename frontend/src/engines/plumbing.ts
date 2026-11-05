import { CalcError } from "./errors.ts";

/** Fixture-unit pipe sizing — BS EN 806 / IS 1172 / AS/NZS 3500. */

export const HW_C: Readonly<Record<string, number>> = {
  copper: 140,
  pvc: 150,
  ppr: 140,
  gi: 100,
  hdpe: 150,
  stainless: 145,
};

const STANDARD_DN = [15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300] as const;

const DN_TO_ID_MM: Readonly<Record<number, number>> = {
  15: 14,
  20: 19,
  25: 23,
  32: 30,
  40: 37,
  50: 50,
  65: 62,
  80: 77,
  100: 100,
  125: 122,
  150: 145,
  200: 192,
  250: 242,
  300: 290,
};

const PLUMBING_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "BS EN 806 / DEWA Plumbing Regulations",
  vietnam: "Việt Nam — TCVN 4513:1988 (Cấp nước bên trong - Giới hạn vận tốc dòng chảy 0.8–2.0 m/s)",
  europe: "BS EN 806 / BS 6700",
  india: "IS 1172:2011 / NBC 2016 Part 9",
  australia: "AS/NZS 3500.1:2021",
};

const REGIONS = ["vietnam", "gcc", "europe", "india", "australia"] as const;

const DRAIN_DN = [50, 75, 100, 150, 200, 250, 300] as const;

const DRAIN_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "BS EN 12056 / UAE Civil Defence Regs",
  vietnam: "Việt Nam — TCVN 4474:1987 (Thoát nước bên trong - Độ dốc tối thiểu và độ đầy giới hạn)",
  europe: "BS EN 12056-2:2000 / EN 12056-3",
  india: "IS 1742:1983 / NBC 2016 Part 9",
  australia: "AS/NZS 3500.2:2021 / NCC",
};

const PUMP_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "CIBSE Guide C / ASHRAE Applications / BS EN 806",
  vietnam: "Việt Nam — TCVN 4513:1988 (Mục 6: Trạm bơm và áp lực tự do cấp nước)",
  europe: "CIBSE Guide C / BS EN 806-3 / BREEAM",
  india: "IS 1011 / NBC 2016 / BIS Standards",
  australia: "AS 2941:2013 / AS/NZS 3500 / AIRAH DA",
};

/** Whole-number entries are Python ints; the rest are floats such as 3.0. */
const STD_MOTORS: readonly { kw: number; integer: boolean }[] = [
  { kw: 0.18, integer: false },
  { kw: 0.25, integer: false },
  { kw: 0.37, integer: false },
  { kw: 0.55, integer: false },
  { kw: 0.75, integer: false },
  { kw: 1.1, integer: false },
  { kw: 1.5, integer: false },
  { kw: 2.2, integer: false },
  { kw: 3, integer: false },
  { kw: 4, integer: false },
  { kw: 5.5, integer: false },
  { kw: 7.5, integer: false },
  { kw: 11, integer: true },
  { kw: 15, integer: true },
  { kw: 18.5, integer: false },
  { kw: 22, integer: true },
  { kw: 30, integer: true },
  { kw: 37, integer: true },
  { kw: 45, integer: true },
  { kw: 55, integer: true },
  { kw: 75, integer: true },
  { kw: 90, integer: true },
  { kw: 110, integer: true },
];

const HW_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "CIBSE TM13 / Dubai Municipality / BS 6700",
  vietnam: "Việt Nam — TCVN 4513:1988 (Chương 7: Cấp nước nóng sinh hoạt 50–60 °C)",
  europe: "CIBSE Guide W / BS EN 806-2 / L8 Legionella",
  india: "IS 2065:1983 / NBC 2016 Part 9 / BEE Star Rating",
  australia: "AS/NZS 3500.4:2021 / NCC Volume One / WELS",
};

const HW_TANKS = [100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000] as const;

const RAIN_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "BS 8515:2009+A1:2013 / Dubai Green Building Regulations / Estidama Pearl",
  vietnam: "Việt Nam — TCVN 4474:1987 / QCVN 02:2022/BXD (Cường độ mưa và thu gom nước mưa)",
  europe: "BS 8515:2009+A1:2013 / BS EN 16941-1:2018 / CIRIA C626",
  india: "NBC 2016 Part 9 / IS 15797 / CGWB Rainwater Harvesting Manual",
  australia: "AS/NZS 3500.1 / NCC Volume One / BASIX / AS 4020",
};

const RAIN_REQUIREMENTS: Readonly<Record<string, { minCatchmentM2: number; minStorageDays: number }>> = {
  gcc: { minCatchmentM2: 500, minStorageDays: 5 },
  vietnam: { minCatchmentM2: 200, minStorageDays: 21 },
  europe: { minCatchmentM2: 200, minStorageDays: 21 },
  india: { minCatchmentM2: 100, minStorageDays: 14 },
  australia: { minCatchmentM2: 150, minStorageDays: 30 },
};

const RAIN_TANKS: readonly { m3: number; integer: boolean }[] = [
  { m3: 2, integer: true },
  { m3: 3, integer: true },
  { m3: 5, integer: true },
  { m3: 7.5, integer: false },
  { m3: 10, integer: true },
  { m3: 15, integer: true },
  { m3: 20, integer: true },
  { m3: 25, integer: true },
  { m3: 30, integer: true },
  { m3: 40, integer: true },
  { m3: 50, integer: true },
  { m3: 75, integer: true },
  { m3: 100, integer: true },
];

const TANK_STANDARDS: Readonly<Record<string, string>> = {
  gcc: "BS EN 806-2 / Dubai Municipality Guidelines / NFPA 22 / CIBSE Guide G",
  vietnam: "Việt Nam — TCVN 4513:1988 (Mục 5: Bể chứa nước ngầm và két nước mái sinh hoạt)",
  europe: "BS EN 806-2:2005 / BS 6700 / WRAS / BS EN 12845",
  india: "IS 1172:1993 / NBC 2016 Part 9 / IS 9668 / CPWD Plumbing Manual",
  australia: "AS/NZS 3500.1:2018 / NCC Volume One / AS 2118.1",
};

const PER_CAPITA_L: Readonly<Record<string, number>> = {
  gcc: 250,
  vietnam: 150,
  europe: 150,
  india: 135,
  australia: 180,
};

const TANK_SIZES = [1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000, 150000, 200000] as const;

const FOOD_GRADE = new Set(["GRP", "MDPE", "Stainless Steel", "Concrete"]);

const TRUE_BOOL = new Set(["true", "1", "yes", "on", "t", "y"]);
const FALSE_BOOL = new Set(["false", "0", "no", "off", "f", "n"]);

export interface ComplianceCheck {
  check: string;
  required: string;
  actual: string;
  status: string;
}

export interface PipeSizingResult {
  status: "success";
  standard: string;
  flow_rate_l_s: number;
  pipe_nominal_dn: number;
  pipe_diameter_mm: number;
  pipe_material: string;
  velocity_m_s: number;
  pressure_drop_kpa_m: number;
  summary: string;
}

export interface DrainageSizingResult {
  status: "success";
  region: string;
  standard: string;
  system_type: string;
  discharge_units: number;
  design_flow_l_s: number;
  gradient_percent: number;
  pipe_material: string;
  selected_dn: number;
  pipe_capacity_l_s: number;
  pipe_velocity_m_s: number;
  self_cleaning_velocity: boolean;
  min_velocity_m_s: number;
  compliant: boolean;
  summary: string;
}

export interface PumpSizingResult {
  status: "success";
  region: string;
  standard: string;
  system_type: string;
  flow_rate_l_s: number;
  flow_rate_m3_h: number;
  static_head_m: number;
  pipe_friction_loss_m: number;
  total_dynamic_head_m: number;
  hydraulic_power_kw: number;
  shaft_power_kw: number;
  motor_power_kw: number;
  selected_motor_kw: number;
  pump_efficiency: number;
  motor_efficiency: number;
  duty_standby: boolean;
  num_pumps: number;
  summary: string;
}

export interface HotWaterResult {
  status: "success";
  region: string;
  standard: string;
  system_type: string;
  num_occupants: number;
  daily_demand_l: number;
  peak_hourly_demand_l: number;
  delta_t_k: number;
  energy_required_kwh_day: number;
  storage_volume_l: number;
  selected_tank_l: number;
  heater_output_kw: number;
  storage_temp_c: number;
  delivery_temp_c: number;
  legionella_pasteurisation: boolean;
  legionella_risk: string;
  summary: string;
}

export interface RainwaterResult {
  status: "success";
  region: string;
  sub_region: string;
  standard: string;
  roof_area_m2: number;
  annual_rainfall_mm: number;
  runoff_coefficient: number;
  filter_efficiency_pct: number;
  annual_harvestable_m3: number;
  monthly_harvestable_m3: number;
  daily_non_potable_demand_l: number;
  annual_non_potable_demand_m3: number;
  demand_offset_pct: number;
  storage_volume_required_m3: number;
  selected_tank_m3: number;
  first_flush_volume_l: number;
  peak_flow_l_s: number;
  compliance_checks: ComplianceCheck[];
  summary: string;
}

export interface PlumbingTankResult {
  status: "success";
  region: string;
  sub_region: string;
  standard: string;
  tank_type: string;
  num_occupants: number;
  total_daily_demand_l: number;
  cold_storage_l: number;
  fire_reserve_l: number;
  total_volume_required_l: number;
  gross_tank_volume_l: number;
  selected_tank_l: number;
  selected_tank_m3: number;
  peak_flow_l_min: number;
  inlet_flow_l_s: number;
  overflow_pipe_dn_mm: number;
  tank_material: string;
  compliance_checks: ComplianceCheck[];
  summary: string;
}

type Body = Record<string, unknown>;

function reject(message: string): never {
  throw new CalcError(message, 422);
}

function failCalc(message: string): never {
  throw new CalcError(message, 500);
}

function hasKey(body: Body, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined;
}

function boundText(bound: number): string {
  return String(bound);
}

function enumMessage(options: readonly string[]): string {
  const quoted = options.map((option) => `'${option}'`);
  const last = quoted[quoted.length - 1] ?? "";
  return `Giá trị phải là ${quoted.slice(0, -1).join(", ")} hoặc ${last}`;
}

function parseNumberString(raw: string): number | null {
  const trimmed = raw.trim();
  const token = trimmed.toLowerCase();
  if (token === "inf" || token === "+inf" || token === "infinity" || token === "+infinity") return Number.POSITIVE_INFINITY;
  if (token === "-inf" || token === "-infinity") return Number.NEGATIVE_INFINITY;
  if (token === "nan") return Number.NaN;
  if (token === "") return null;
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function coerceFloat(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "string") {
    const parsed = parseNumberString(value);
    if (parsed === null) reject("Không thể phân tích chuỗi thành một số hợp lệ");
    return parsed;
  }
  reject("Giá trị phải là một số hợp lệ");
}

function readFloat(body: Body, key: string, spec: { default?: number; gt?: number } = {}): number {
  if (!hasKey(body, key)) {
    if (spec.default !== undefined) return spec.default;
    reject(`Trường '${key}' bắt buộc`);
  }
  const parsed = coerceFloat(body[key]);
  if (spec.gt !== undefined && !(parsed > spec.gt)) {
    reject(`Giá trị phải lớn hơn ${boundText(spec.gt)}`);
  }
  return parsed;
}

function readInt(body: Body, key: string, fallback: number): number {
  if (!hasKey(body, key)) return fallback;
  const value = body[key];
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") {
    if (!Number.isInteger(value)) reject("Giá trị phải là số nguyên hợp lệ, không được có phần thập phân");
    return value;
  }
  if (typeof value === "string") {
    const parsed = parseNumberString(value);
    if (parsed === null || !Number.isInteger(parsed)) {
      reject("Không thể phân tích chuỗi thành một số nguyên hợp lệ");
    }
    return parsed;
  }
  reject("Giá trị phải là một số nguyên hợp lệ");
}

function readString(body: Body, key: string, fallback: string): string {
  if (!hasKey(body, key)) return fallback;
  const value = body[key];
  if (typeof value === "string") return value;
  reject("Giá trị phải là một chuỗi hợp lệ");
}

function readEnum(body: Body, key: string, options: readonly string[], fallback: string): string {
  if (!hasKey(body, key)) return fallback;
  const value = body[key];
  if (typeof value === "string" && options.includes(value)) return value;
  reject(enumMessage(options));
}

function readBool(body: Body, key: string, fallback: boolean): boolean {
  if (!hasKey(body, key)) return fallback;
  const value = body[key];
  if (typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
    reject(Number.isInteger(value) ? "Giá trị phải là giá trị boolean hợp lệ, không thể diễn giải dữ liệu nhập vào" : "Giá trị phải là giá trị boolean hợp lệ");
  }
  if (typeof value === "string") {
    const token = value.toLowerCase();
    if (TRUE_BOOL.has(token)) return true;
    if (FALSE_BOOL.has(token)) return false;
  }
  reject("Giá trị phải là giá trị boolean hợp lệ, không thể diễn giải dữ liệu nhập vào");
}

function fromMap(table: Readonly<Record<string, string>>, key: string, fallback: string): string {
  return table[key] ?? fallback;
}

/** CPython round(): half to even, after scaling by 10**ndigits. */
function halfEven(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const base = Math.floor(abs);
  const frac = abs - base;
  let magnitude = base;
  if (frac > 0.5) magnitude = base + 1;
  else if (frac < 0.5) magnitude = base;
  else magnitude = base % 2 === 0 ? base : base + 1;
  return sign * magnitude;
}

function pythonRound(value: number, ndigits = 0): number {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** ndigits;
  const rounded = halfEven(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function pyFixed(value: number, digits: number): string {
  if (!Number.isFinite(value)) {
    if (value === Number.POSITIVE_INFINITY) return "inf";
    if (value === Number.NEGATIVE_INFINITY) return "-inf";
    return "nan";
  }
  const factor = 10 ** digits;
  const roundedInt = halfEven(value * factor);
  const sign = roundedInt < 0 ? "-" : "";
  const abs = Math.abs(roundedInt);
  if (digits <= 0) return sign + String(abs);
  const raw = String(abs).padStart(digits + 1, "0");
  const whole = raw.slice(0, -digits);
  const frac = raw.slice(-digits);
  return `${sign}${whole}.${frac}`;
}

function pyNum(value: number): string {
  if (Object.is(value, -0)) return "-0.0";
  if (value === Number.POSITIVE_INFINITY) return "inf";
  if (value === Number.NEGATIVE_INFINITY) return "-inf";
  if (Number.isNaN(value)) return "nan";
  const text = String(value);
  if (/e/i.test(text) || text.includes(".")) return text;
  return `${text}.0`;
}

function pyCommaInt(value: number): string {
  const sign = value < 0 ? "-" : "";
  const digits = String(Math.trunc(Math.abs(value)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function firstAtLeast(options: readonly number[], target: number): number {
  for (const option of options) {
    if (option >= target) return option;
  }
  return options[options.length - 1] ?? target;
}

/** EN 806-3: Q = 0.25 L/s for DU <= 1, else Q = 0.682 × √DU. */
export function duToFlowLs(du: number): number {
  if (du <= 0) return 0;
  if (du <= 1) return 0.25;
  return 0.682 * Math.sqrt(du);
}

/** Hazen-Williams friction loss in Pa/m. Q is litres per second. */
export function hazenWilliamsPressureDrop(qLs: number, dM: number, c = 130): number {
  if (qLs <= 0 || dM <= 0) return 0;
  const qM3s = qLs / 1000;
  const hfPerM = (10.67 * qM3s ** 1.852) / ((c ** 1.852) * (dM ** 4.87));
  return hfPerM * 9810;
}

export function pipeSizing(body: Body): PipeSizingResult {
  const region = readEnum(body, "region", REGIONS, "vietnam");
  readString(body, "system", "CWDS");
  const flowUnits = readFloat(body, "flow_units", { gt: 0 });
  const pipeMaterial = readString(body, "pipe_material", "copper");
  const maxVelocity = readFloat(body, "max_velocity_m_s", { default: 2, gt: 0 });

  const standard = fromMap(PLUMBING_STANDARDS, region, "BS EN 806");
  const qLs = duToFlowLs(flowUnits);
  const c = HW_C[pipeMaterial] ?? 130;

  let selectedDn: number = STANDARD_DN[STANDARD_DN.length - 1] ?? 300;
  let velocity = 0;
  let pressurePa = 0;
  let matched = false;
  for (const dn of STANDARD_DN) {
    const dM = (DN_TO_ID_MM[dn] ?? dn) / 1000;
    const area = Math.PI * (dM / 2) ** 2;
    const v = qLs / 1000 / area;
    if (v <= maxVelocity) {
      selectedDn = dn;
      velocity = v;
      pressurePa = hazenWilliamsPressureDrop(qLs, dM, c);
      matched = true;
      break;
    }
  }
  if (!matched) {
    const dM = (DN_TO_ID_MM[selectedDn] ?? selectedDn) / 1000;
    velocity = qLs / 1000 / (Math.PI * (dM / 2) ** 2);
    pressurePa = hazenWilliamsPressureDrop(qLs, dM, c);
  }

  const flowRate = pythonRound(qLs, 3);
  const velocityOut = pythonRound(velocity, 2);
  const pressureKpa = pythonRound(pressurePa / 1000, 4);
  const diameter = DN_TO_ID_MM[selectedDn] ?? selectedDn;

  return {
    status: "success",
    standard,
    flow_rate_l_s: flowRate,
    pipe_nominal_dn: selectedDn,
    pipe_diameter_mm: diameter,
    pipe_material: pipeMaterial,
    velocity_m_s: velocityOut,
    pressure_drop_kpa_m: pressureKpa,
    summary:
      `TÍNH CỠ ỐNG NƯỚC [${region.toUpperCase()}]\n` +
      `  Tiêu chuẩn: ${standard}\n` +
      `  Đơn vị phụ tải: ${pyNum(flowUnits)} DU → Lưu lượng: ${pyFixed(qLs, 3)} L/s\n` +
      `  Ống: DN${selectedDn} ${pipeMaterial.toUpperCase()}\n` +
      `  Vận tốc: ${pyFixed(velocity, 2)} m/s (tối đa ${pyNum(maxVelocity)} m/s)\n` +
      `  Tổn thất ma sát: ${pyFixed(pressurePa / 1000, 4)} kPa/m`,
  };
}

export function drainageSizing(body: Body): DrainageSizingResult {
  const region = readString(body, "region", "vietnam");
  const systemType = readString(body, "system_type", "sanitary");
  const dischargeUnits = readFloat(body, "discharge_units", { default: 50 });
  const roofArea = readFloat(body, "roof_area_m2", { default: 0 });
  const rainfall = readFloat(body, "rainfall_intensity_mm_hr", { default: 100 });
  const gradientPercent = readFloat(body, "gradient_percent", { default: 1 });
  const pipeMaterial = readString(body, "pipe_material", "uPVC");
  const simultaneous = readFloat(body, "simultaneous_use_factor", { default: 0.7 });

  const standard = fromMap(DRAIN_STANDARDS, region, "BS EN 12056");
  let du = 0;
  let flowLs = 0;
  if (systemType === "rainwater" && roofArea > 0) {
    flowLs = (roofArea * rainfall) / 3600;
  } else {
    du = dischargeUnits;
    if (du < 0) failCalc("math domain error");
    flowLs = simultaneous * Math.sqrt(du);
  }

  const slope = Math.max(gradientPercent, 0.1) / 100;
  const manningN = 0.011;
  let selectedDn = 100;
  let capacityRaw = 0;
  let velocityRaw = 0;
  for (const dn of DRAIN_DN) {
    const rM = dn / 1000 / 4;
    const area = (Math.PI * (dn / 1000) ** 2) / 4;
    const q = (1 / manningN) * area * rM ** (2 / 3) * slope ** 0.5;
    const cap = q * 1000;
    const velocity = q / area;
    if (cap >= flowLs * 1.1) {
      selectedDn = dn;
      capacityRaw = cap;
      velocityRaw = velocity;
      break;
    }
  }
  const capacityLs = pythonRound(capacityRaw, 2);
  const velocityMs = pythonRound(velocityRaw, 2);

  const minVelocity = 0.75;
  const selfCleaning = velocityMs >= minVelocity;
  const velocityNote = selfCleaning ? "✓ Tự rửa" : "⚠ Kiểm tra độ dốc";

  return {
    status: "success",
    region,
    standard,
    system_type: systemType,
    discharge_units: du,
    design_flow_l_s: pythonRound(flowLs, 2),
    gradient_percent: gradientPercent,
    pipe_material: pipeMaterial,
    selected_dn: selectedDn,
    pipe_capacity_l_s: capacityLs,
    pipe_velocity_m_s: velocityMs,
    self_cleaning_velocity: selfCleaning,
    min_velocity_m_s: minVelocity,
    compliant: selfCleaning && capacityLs >= flowLs,
    summary:
      `DN${selectedDn} ${pipeMaterial} dốc ${pyNum(gradientPercent)}% | ` +
      `Lưu lượng: ${pyFixed(flowLs, 2)} L/s | Công suất: ${pyFixed(capacityRaw, 2)} L/s | ` +
      `Vận tốc: ${pyFixed(velocityRaw, 2)} m/s ${velocityNote} | ` +
      standard,
  };
}

export function pumpSizing(body: Body): PumpSizingResult {
  const region = readString(body, "region", "vietnam");
  const systemType = readString(body, "system_type", "cold_water");
  const flowLs = readFloat(body, "flow_rate_l_s", { default: 2 });
  const staticHead = readFloat(body, "static_head_m", { default: 20 });
  const friction = readFloat(body, "pipe_friction_loss_m", { default: 10 });
  const velocityHead = readFloat(body, "velocity_head_m", { default: 0.5 });
  const pumpEfficiency = readFloat(body, "pump_efficiency", { default: 0.75 });
  const motorEfficiency = readFloat(body, "motor_efficiency", { default: 0.92 });
  const safetyFactor = readFloat(body, "safety_factor", { default: 1.15 });
  const dutyStandby = readBool(body, "duty_standby", true);

  if (pumpEfficiency === 0 || motorEfficiency === 0) failCalc("float division by zero");

  const standard = fromMap(PUMP_STANDARDS, region, "CIBSE Guide C");
  const tdh = staticHead + friction + velocityHead;
  const flowM3s = flowLs / 1000;
  const hydraulicKw = (1000 * 9.81 * flowM3s * tdh) / 1000;
  const shaftKw = hydraulicKw / pumpEfficiency;
  const motorKw = (shaftKw / motorEfficiency) * safetyFactor;
  const selected = STD_MOTORS.find((motor) => motor.kw >= motorKw) ?? STD_MOTORS[STD_MOTORS.length - 1] ?? { kw: 110, integer: true };
  const motorLabel = selected.integer ? String(selected.kw) : pyNum(selected.kw);

  return {
    status: "success",
    region,
    standard,
    system_type: systemType,
    flow_rate_l_s: flowLs,
    flow_rate_m3_h: pythonRound(flowLs * 3.6, 1),
    static_head_m: staticHead,
    pipe_friction_loss_m: friction,
    total_dynamic_head_m: pythonRound(tdh, 1),
    hydraulic_power_kw: pythonRound(hydraulicKw, 2),
    shaft_power_kw: pythonRound(shaftKw, 2),
    motor_power_kw: pythonRound(motorKw, 2),
    selected_motor_kw: selected.kw,
    pump_efficiency: pumpEfficiency,
    motor_efficiency: motorEfficiency,
    duty_standby: dutyStandby,
    num_pumps: dutyStandby ? 2 : 1,
    summary:
      `Cột áp toàn phần: ${pyFixed(tdh, 1)} m | Lưu lượng: ${pyFixed(flowLs, 2)} L/s | ` +
      `Động cơ chọn: ${motorLabel} kW | Chính+dự phòng: ${dutyStandby ? "Có" : "Không"} | ` +
      standard,
  };
}

export function hotWaterSystem(body: Body): HotWaterResult {
  const region = readString(body, "region", "vietnam");
  const systemType = readString(body, "system_type", "domestic");
  const occupants = readInt(body, "num_occupants", 50);
  const litresPerPerson = readFloat(body, "hot_water_l_person_day", { default: 60 });
  const inletTemp = readFloat(body, "inlet_water_temp_c", { default: 15 });
  const storageTemp = readFloat(body, "storage_temp_c", { default: 60 });
  const deliveryTemp = readFloat(body, "delivery_temp_c", { default: 55 });
  const pasteurisation = readBool(body, "legionella_pasteurisation", true);
  const recoveryHours = readFloat(body, "recovery_time_hr", { default: 4 });
  const standbyPct = readFloat(body, "standby_loss_pct", { default: 5 });

  const standard = fromMap(HW_STANDARDS, region, "CIBSE Guide W");
  const dailyDemand = occupants * litresPerPerson;
  const deltaT = storageTemp - inletTemp;
  const energyKwh = (dailyDemand * 4.186 * deltaT) / 3600;
  const energyWithStandby = energyKwh * (1 + standbyPct / 100);
  const storageL = dailyDemand * 0.6;
  const recovery = Math.max(recoveryHours, 1e-6);
  const heaterKw = energyKwh / recovery;
  const selectedTank = firstAtLeast(HW_TANKS, storageL);
  const legionellaRisk = storageTemp >= 60 && pasteurisation ? "LOW" : "HIGH";

  return {
    status: "success",
    region,
    standard,
    system_type: systemType,
    num_occupants: occupants,
    daily_demand_l: pythonRound(dailyDemand, 0),
    peak_hourly_demand_l: pythonRound(dailyDemand / 8, 0),
    delta_t_k: pythonRound(deltaT, 1),
    energy_required_kwh_day: pythonRound(energyWithStandby, 1),
    storage_volume_l: pythonRound(storageL, 0),
    selected_tank_l: selectedTank,
    heater_output_kw: pythonRound(heaterKw, 1),
    storage_temp_c: storageTemp,
    delivery_temp_c: deliveryTemp,
    legionella_pasteurisation: pasteurisation,
    legionella_risk: legionellaRisk,
    summary:
      `Nhu cầu ngày: ${pyFixed(dailyDemand, 0)} L | Bể chứa: ${selectedTank} L | ` +
      `Máy gia nhiệt: ${pyFixed(heaterKw, 1)} kW | Năng lượng: ${pyFixed(energyWithStandby, 1)} kWh/ngày | ` +
      `Legionella: ${storageTemp >= 60 ? "Kiểm soát được" : "KIỂM TRA!"} | ` +
      standard,
  };
}

export function rainwaterHarvesting(body: Body): RainwaterResult {
  const region = readString(body, "region", "vietnam");
  const subRegion = readString(body, "sub_region", "");
  const roofArea = readFloat(body, "roof_area_m2", { default: 1000 });
  const rainfall = readFloat(body, "annual_rainfall_mm", { default: 120 });
  const runoff = readFloat(body, "runoff_coefficient", { default: 0.85 });
  const filterPct = readFloat(body, "filter_efficiency_pct", { default: 90 });
  const occupants = readInt(body, "num_occupants", 200);
  const nonPotable = readFloat(body, "non_potable_l_person_day", { default: 40 });
  const storageDays = readInt(body, "storage_days", 7);

  const regionKey = region.toLowerCase();
  const standard = fromMap(RAIN_STANDARDS, regionKey, RAIN_STANDARDS.gcc ?? "");
  const reqs = RAIN_REQUIREMENTS[regionKey] ?? RAIN_REQUIREMENTS.gcc ?? { minCatchmentM2: 500, minStorageDays: 5 };

  const annualHarvest = roofArea * (rainfall / 1000) * runoff * (filterPct / 100);
  const monthlyHarvest = annualHarvest / 12;
  const dailyNonPotable = occupants * nonPotable;
  const annualDemand = (dailyNonPotable * 365) / 1000;
  const offset = annualDemand > 0 ? Math.min(100, (annualHarvest / annualDemand) * 100) : 0;
  const storageM3 = (dailyNonPotable * storageDays) / 1000;
  const catchmentOk = roofArea >= reqs.minCatchmentM2;
  const firstFlush = roofArea * 2;
  const peakFlow = (dailyNonPotable * 1.5) / (8 * 3600);
  const selected = RAIN_TANKS.find((tank) => tank.m3 >= storageM3) ?? RAIN_TANKS[RAIN_TANKS.length - 1] ?? { m3: 100, integer: true };
  const tankLabel = selected.integer ? String(selected.m3) : pyNum(selected.m3);

  const checks: ComplianceCheck[] = [
    {
      check: "Diện tích hứng nước đạt",
      required: `≥${reqs.minCatchmentM2} m²`,
      actual: `${pyFixed(roofArea, 0)} m²`,
      status: catchmentOk ? "PASS" : "FAIL",
    },
    {
      check: "Số ngày chứa",
      required: `≥${reqs.minStorageDays} ngày`,
      actual: `${storageDays} ngày`,
      status: storageDays >= reqs.minStorageDays ? "PASS" : "INFO",
    },
    {
      check: "Bộ xả nước đầu",
      required: "2 mm/m² mái",
      actual: `${pyFixed(firstFlush, 0)} L`,
      status: "PASS",
    },
    {
      check: "Lọc nước",
      required: "Yêu cầu",
      actual: "Có lắp đặt",
      status: "PASS",
    },
    {
      check: "Mức bù nhu cầu năm",
      required: "≥30%",
      actual: `${pyFixed(offset, 1)}%`,
      status: offset >= 30 ? "PASS" : "REVIEW",
    },
  ];

  return {
    status: "success",
    region,
    sub_region: subRegion,
    standard,
    roof_area_m2: roofArea,
    annual_rainfall_mm: rainfall,
    runoff_coefficient: runoff,
    filter_efficiency_pct: filterPct,
    annual_harvestable_m3: pythonRound(annualHarvest, 1),
    monthly_harvestable_m3: pythonRound(monthlyHarvest, 1),
    daily_non_potable_demand_l: pythonRound(dailyNonPotable, 0),
    annual_non_potable_demand_m3: pythonRound(annualDemand, 1),
    demand_offset_pct: pythonRound(offset, 1),
    storage_volume_required_m3: pythonRound(storageM3, 1),
    selected_tank_m3: selected.m3,
    first_flush_volume_l: pythonRound(firstFlush, 0),
    peak_flow_l_s: pythonRound(peakFlow, 3),
    compliance_checks: checks,
    summary:
      `Lượng thu năm: ${pyFixed(annualHarvest, 1)} m³ | Nhu cầu: ${pyFixed(annualDemand, 1)} m³/năm | ` +
      `Mức bù: ${pyFixed(offset, 0)}% | Bể: ${tankLabel} m³ | ` +
      `Tiêu chuẩn: ${standard}`,
  };
}

export function plumbingTankSizing(body: Body): PlumbingTankResult {
  const region = readString(body, "region", "vietnam");
  const subRegion = readString(body, "sub_region", "");
  const tankType = readString(body, "tank_type", "cold_water");
  const occupants = readInt(body, "num_occupants", 500);
  const dwellings = readInt(body, "dwelling_units", 0);
  const dailyPerPerson = readFloat(body, "daily_demand_l_person", { default: 200 });
  const storageHours = readFloat(body, "storage_hours", { default: 24 });
  const fireReserve = readFloat(body, "fire_reserve_l", { default: 0 });
  const tankMaterial = readString(body, "tank_material", "GRP");
  readFloat(body, "operating_pressure_bar", { default: 3 });

  const regionKey = region.toLowerCase();
  const standard = fromMap(TANK_STANDARDS, regionKey, TANK_STANDARDS.gcc ?? "");
  const defaultPerCapita = PER_CAPITA_L[regionKey] ?? 200;
  const dailyDemand = occupants * dailyPerPerson;
  const dwellingDemand = dwellings * 450;
  const totalDaily = Math.max(dailyDemand, dwellingDemand);
  const coldStorage = totalDaily * (storageHours / 24);
  const totalVolume = coldStorage + fireReserve;
  const grossVolume = totalVolume / 0.9;
  const peakFlow = (totalDaily * 0.1) / 60;
  const inletFlow = coldStorage / (12 * 3600);
  const selectedTank = firstAtLeast(TANK_SIZES, grossVolume);
  const overflowDn = grossVolume < 5000 ? 50 : grossVolume < 25000 ? 80 : 100;
  const storageHoursOk = storageHours >= (regionKey === "gcc" || regionKey === "india" ? 24 : 12);

  const checks: ComplianceCheck[] = [
    {
      check: "Đủ chứa nước lạnh",
      required: `≥${defaultPerCapita} L/người/ngày`,
      actual: `${pyFixed(dailyPerPerson, 0)} L/người`,
      status: dailyPerPerson >= defaultPerCapita ? "PASS" : "REVIEW",
    },
    {
      check: "Thời gian chứa",
      required: "≥24 giờ (GCC/Ấn Độ) / ≥12 giờ (Châu Âu/Úc)",
      actual: `${pyFixed(storageHours, 0)} giờ`,
      status: storageHoursOk ? "PASS" : "REVIEW",
    },
    {
      check: "Tách khoang trữ nước PCCC",
      required: "Khu vực riêng hoặc bể riêng",
      actual: fireReserve > 0 ? "Có trữ" : "Không yêu cầu",
      status: "PASS",
    },
    {
      check: "Ống tràn",
      required: "DN≥50 / xả trọng lực tự do",
      actual: `DN${overflowDn}`,
      status: "PASS",
    },
    {
      check: "Vật liệu bể",
      required: "Chất lượng thực phẩm / đạt WRAS",
      actual: tankMaterial,
      status: FOOD_GRADE.has(tankMaterial) ? "PASS" : "REVIEW",
    },
  ];

  return {
    status: "success",
    region,
    sub_region: subRegion,
    standard,
    tank_type: tankType,
    num_occupants: occupants,
    total_daily_demand_l: pythonRound(totalDaily, 0),
    cold_storage_l: pythonRound(coldStorage, 0),
    fire_reserve_l: pythonRound(fireReserve, 0),
    total_volume_required_l: pythonRound(totalVolume, 0),
    gross_tank_volume_l: pythonRound(grossVolume, 0),
    selected_tank_l: selectedTank,
    selected_tank_m3: pythonRound(selectedTank / 1000, 1),
    peak_flow_l_min: pythonRound(peakFlow, 1),
    inlet_flow_l_s: pythonRound(inletFlow, 3),
    overflow_pipe_dn_mm: overflowDn,
    tank_material: tankMaterial,
    compliance_checks: checks,
    summary:
      `Nhu cầu ngày: ${pyFixed(totalDaily, 0)} L | Chứa nước lạnh: ${pyFixed(coldStorage, 0)} L | ` +
      `Trữ PCCC: ${pyFixed(fireReserve, 0)} L | Bể: ${pyCommaInt(selectedTank)} L (${pyFixed(selectedTank / 1000, 1)} m³) | ` +
      `Tiêu chuẩn: ${standard}`,
  };
}
