import { CalcError } from "./errors.ts";

/** JSON body posted by the calculator UI. */
type Body = Record<string, unknown>;

const RULE = "═══════════════════════════════════════════════════════════";
const RULE_THIN = "───────────────────────────────────────────────────────────";

const SPRINKLER_STANDARDS: Record<string, string> = {
  gcc: "BS EN 12845:2015 / NFPA 13 (2022 Ed.) / Civil Defence",
  vietnam: "Việt Nam — bảng mật độ phun tham khảo BS EN 12845:2015 (Bảng 3)",
  europe: "BS EN 12845:2015 / BS 9251",
  india: "IS 15105:2002 / NBC 2016 Part 4 / TAC",
  australia: "AS 2118.1:2017 / AS 2118.6",
};

/** BS EN 12845 Table 3: LH, OH1–OH4 (đối chiếu hai tóm tắt thứ cấp + bảng trong backend/api/routes/reports.py). EH1/EH2 là giả thiết của công cụ, chưa đối chiếu nguồn. */
const HAZARD_PARAMS = {
  LH: { density_mm_min: 2.25, area_m2: 84, duration_min: 30 },
  OH1: { density_mm_min: 5.0, area_m2: 72, duration_min: 60 },
  OH2: { density_mm_min: 5.0, area_m2: 144, duration_min: 60 },
  OH3: { density_mm_min: 5.0, area_m2: 216, duration_min: 60 },
  OH4: { density_mm_min: 5.0, area_m2: 360, duration_min: 60 },
  EH1: { density_mm_min: 7.5, area_m2: 260, duration_min: 90 },
  EH2: { density_mm_min: 10.0, area_m2: 260, duration_min: 90 },
} as const;

type HazardKey = keyof typeof HAZARD_PARAMS;

const PUMP_STANDARDS: Record<string, string> = {
  gcc: "BS EN 12845 / NFPA 13/20 / UAE Civil Defence SOP",
  vietnam: "Việt Nam — công thức thủy lực chung và giả thiết sơ bộ của công cụ (tham khảo BS EN 12845 / NFPA 20)",
  europe: "BS EN 12845:2015+A1:2019 / BS EN 12259 / FM Global",
  india: "NBC 2016 Part 4 / IS 908 / NFPA 13 / TAC",
  australia: "AS 2941:2013 / AS/NZS 1221 / NCC Spec C2.3",
};

const TANK_STANDARDS: Record<string, string> = {
  gcc: "BS EN 12845 / NFPA 22 / UAE Civil Defence SOP 2021",
  vietnam: "Việt Nam — dung tích = lưu lượng × thời gian cấp nước theo đầu vào (tham khảo BS EN 12845)",
  europe: "BS EN 12845:2015+A1 / FM Global DS 10-2",
  india: "NBC 2016 Part 4 / IS 3844 / TAC Guidelines",
  australia: "AS 2118 series / NCC Spec C2.3 / AS 2941",
};

const STANDPIPE_STANDARDS: Record<string, string> = {
  gcc: "NFPA 14 / UAE Civil Defence SOP / BS 5306-1",
  vietnam: "Việt Nam — giả thiết sơ bộ của công cụ (tham khảo NFPA 14)",
  europe: "BS 5306-1:2016 / BS EN 671 / PD 7974-1",
  india: "NBC 2016 Part 4 / IS 3844 / NFPA 14",
  australia: "AS 2118.1:2017 / NCC Spec C2.3 / AFAC",
};

/** Standard motor sizes. Labels match Python's int-vs-float str(). */
const STD_MOTORS: ReadonlyArray<{ kw: number; label: string }> = [
  { kw: 1.5, label: "1.5" },
  { kw: 2.2, label: "2.2" },
  { kw: 3, label: "3.0" },
  { kw: 4, label: "4.0" },
  { kw: 5.5, label: "5.5" },
  { kw: 7.5, label: "7.5" },
  { kw: 11, label: "11" },
  { kw: 15, label: "15" },
  { kw: 18.5, label: "18.5" },
  { kw: 22, label: "22" },
  { kw: 30, label: "30" },
  { kw: 37, label: "37" },
  { kw: 45, label: "45" },
  { kw: 55, label: "55" },
  { kw: 75, label: "75" },
  { kw: 90, label: "90" },
  { kw: 110, label: "110" },
  { kw: 132, label: "132" },
];

const STD_TANKS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500];
const STD_PIPES = [50, 65, 80, 100, 125, 150, 200];

const REGIONS = ["vietnam", "gcc", "europe", "india", "australia"] as const;

const TRUE_WORDS = new Set(["true", "1", "yes", "y", "on", "t"]);
const FALSE_WORDS = new Set(["false", "0", "no", "n", "off", "f"]);

function fail(message: string): never {
  throw new CalcError(message, 422);
}

function missing(body: Body, key: string): boolean {
  return !Object.prototype.hasOwnProperty.call(body, key) || body[key] === undefined;
}

function asFloat(value: unknown): number {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const text = value.trim();
    if (text !== "") {
      const n = Number(text);
      if (!Number.isNaN(n)) return n;
    }
    fail("Giá trị phải là một số hợp lệ, không thể phân tích chuỗi thành số");
  }
  fail("Giá trị phải là một số hợp lệ");
}

function asInt(value: unknown): number {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") {
    if (Number.isInteger(value)) return value;
    fail("Giá trị phải là số nguyên hợp lệ, số đã cho có phần thập phân");
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (text !== "") {
      const n = Number(text);
      if (Number.isFinite(n) && Number.isInteger(n)) return n;
    }
    fail("Giá trị phải là số nguyên hợp lệ, không thể phân tích chuỗi thành số nguyên");
  }
  fail("Giá trị phải là một số nguyên hợp lệ");
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (value === null) fail("Giá trị phải là giá trị boolean hợp lệ");
  if (typeof value === "number" && (value === 0 || value === 1)) return value === 1;
  if (typeof value === "string") {
    const text = value.trim().toLowerCase();
    if (TRUE_WORDS.has(text)) return true;
    if (FALSE_WORDS.has(text)) return false;
  }
  fail("Giá trị phải là giá trị boolean hợp lệ, không thể diễn giải dữ liệu nhập vào");
}

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  fail("Giá trị phải là một chuỗi hợp lệ");
}

function floatField(body: Body, key: string, def: number | undefined, rule?: "gt0" | "ge0"): number {
  if (missing(body, key)) {
    if (def === undefined) fail(`Trường '${key}' bắt buộc`);
    return def;
  }
  if (body[key] === null) fail("Giá trị phải là một số hợp lệ");
  const n = asFloat(body[key]);
  if (rule === "gt0" && !(n > 0)) fail("Giá trị phải lớn hơn 0");
  if (rule === "ge0" && !(n >= 0)) fail("Giá trị phải lớn hơn hoặc bằng 0");
  return n;
}

function optionalFloat(body: Body, key: string): number | null {
  if (missing(body, key) || body[key] === null) return null;
  return asFloat(body[key]);
}

function intField(body: Body, key: string, def: number): number {
  if (missing(body, key)) return def;
  if (body[key] === null) fail("Giá trị phải là một số nguyên hợp lệ");
  return asInt(body[key]);
}

function stringField(body: Body, key: string, def: string): string {
  if (missing(body, key)) return def;
  if (body[key] === null) fail("Giá trị phải là một chuỗi hợp lệ");
  return asString(body[key]);
}

function boolField(body: Body, key: string, def: boolean): boolean {
  if (missing(body, key)) return def;
  return asBool(body[key]);
}

function regionEnum(body: Body): string {
  if (missing(body, "region")) return "vietnam";
  const value = body.region;
  if (typeof value === "string" && (REGIONS as readonly string[]).includes(value)) return value;
  fail("Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'");
}

function cited(table: Record<string, string>, region: string, fallback: string): string {
  return Object.prototype.hasOwnProperty.call(table, region) ? table[region] : fallback;
}

function firstAtLeast(values: readonly number[], target: number, fallback: number): number {
  for (const value of values) {
    if (value >= target) return value;
  }
  return fallback;
}

function selectMotor(target: number, fallback: "first" | "last"): { kw: number; label: string } {
  for (const motor of STD_MOTORS) {
    if (motor.kw >= target) return motor;
  }
  const last = STD_MOTORS.length - 1;
  return fallback === "last" ? STD_MOTORS[last] : STD_MOTORS[0];
}

/** Exact decimal digits of a non-negative finite double. */
function splitExact(abs: number): { intPart: string; fracPart: string } {
  if (abs === 0) return { intPart: "0", fracPart: "" };
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setFloat64(0, abs, false);
  const bits = view.getBigUint64(0, false);
  const biased = Number((bits >> 52n) & 0x7ffn);
  let mantissa = bits & 0xfffffffffffffn;
  let exp2: number;
  if (biased === 0) {
    exp2 = -1022 - 52;
  } else {
    mantissa |= 1n << 52n;
    exp2 = biased - 1023 - 52;
  }
  if (exp2 >= 0) {
    return { intPart: (mantissa << BigInt(exp2)).toString(), fracPart: "" };
  }
  const denom = 1n << BigInt(-exp2);
  const intPart = mantissa / denom;
  let rem = mantissa % denom;
  let fracPart = "";
  while (rem !== 0n) {
    rem *= 10n;
    fracPart += (rem / denom).toString();
    rem %= denom;
  }
  return { intPart: intPart.toString(), fracPart };
}

function bump(intPart: string, keep: string): { intPart: string; frac: string } {
  const width = intPart.length + keep.length;
  const combined = (BigInt(intPart + keep) + 1n).toString().padStart(width, "0");
  if (keep.length === 0) return { intPart: combined, frac: "" };
  return {
    intPart: combined.slice(0, combined.length - keep.length),
    frac: combined.slice(combined.length - keep.length),
  };
}

/** Python 3 round / format, half-to-even on the exact decimal of the double. */
function pyFixed(n: number, digits: number): string {
  if (!Number.isFinite(n)) {
    if (Number.isNaN(n)) return "nan";
    return n > 0 ? "inf" : "-inf";
  }
  const neg = n < 0;
  const { intPart, fracPart } = splitExact(Math.abs(n));
  let ip = intPart;
  let frac = "";
  if (fracPart.length <= digits) {
    frac = fracPart;
  } else {
    const keep = fracPart.slice(0, digits);
    const next = fracPart[digits] ?? "0";
    const rest = fracPart.slice(digits + 1);
    let up = false;
    if (next > "5") up = true;
    else if (next === "5") {
      const nonzero = /[1-9]/.test(rest);
      if (nonzero) up = true;
      else {
        const last = digits > 0 ? keep[keep.length - 1] : intPart[intPart.length - 1];
        up = Number(last) % 2 === 1;
      }
    }
    if (!up) {
      frac = keep;
    } else {
      const bumped = bump(intPart, keep);
      ip = bumped.intPart;
      frac = bumped.frac;
    }
  }
  let text = digits === 0 ? ip : `${ip}.${frac.padEnd(digits, "0")}`;
  if (neg && !/^0(?:\.0+)?$/.test(text)) text = `-${text}`;
  return text;
}

function pyRound(n: number, digits: number): number {
  if (!Number.isFinite(n)) return n;
  return Number(pyFixed(n, digits));
}

/** Python's default float rendering (`str(5.0) == "5.0"`). */
function pyStr(n: number): string {
  if (!Number.isFinite(n)) return pyFixed(n, 0);
  if (Number.isInteger(n)) return pyFixed(n, 1);
  return String(n);
}

export interface SprinklerResult {
  status: "success";
  hazard_class: string;
  design_standard: string;
  num_sprinklers_design_area: number;
  design_flow_l_min: number;
  hose_allowance_l_min: number;
  total_system_flow_l_min: number;
  residual_pressure_bar: number;
  pump_flow_l_min: number;
  pump_head_m: number;
  pump_power_kw: number;
  tank_capacity_m3: number;
  supply_duration_min: number;
  summary: string;
}

export function sprinkler(body: Body): SprinklerResult {
  const region = regionEnum(body);
  const occupancy = stringField(body, "occupancy_hazard", "OH1");
  const areaProtected = floatField(body, "area_protected_m2", undefined, "gt0");
  const ceiling = floatField(body, "ceiling_height_m", 4, "gt0");
  const coverage = floatField(body, "sprinkler_coverage_m2", 9, "gt0");
  const kFactor = floatField(body, "sprinkler_k_factor", 80, "gt0");
  const designAreaInput = optionalFloat(body, "design_area_m2");
  const designDensityInput = optionalFloat(body, "design_density_mm_min");
  const hose = floatField(body, "hose_allowance_l_min", 500, "ge0");
  // Validated (gt 0) to match the request model. The design-area method does not use it.
  void areaProtected;

  const hazardKey = occupancy.toUpperCase();
  const params = hazardKey in HAZARD_PARAMS ? HAZARD_PARAMS[hazardKey as HazardKey] : HAZARD_PARAMS.OH1;
  const designDensity = designDensityInput !== null && designDensityInput > 0 ? designDensityInput : params.density_mm_min;
  const useTableArea = !(designAreaInput !== null && designAreaInput > 0);
  const designArea = designAreaInput !== null && designAreaInput > 0 ? designAreaInput : params.area_m2;
  const duration = params.duration_min;
  const standard = cited(SPRINKLER_STANDARDS, region, "BS EN 12845");

  const nSprinklers = Math.ceil(designArea / coverage);
  const qDesign = designDensity * designArea;
  const qTotal = qDesign + hose;
  const qPer = qDesign / nSprinklers;
  const pResidual = (qPer / kFactor) ** 2;
  const residual = pyRound(Math.max(pResidual, 0.5), 2);

  const staticHead = Math.max(ceiling * 1.5, 30);
  const pumpHead = pyRound(staticHead + pResidual * 10.2 + 10, 1);
  const qM3s = qTotal / 60000;
  const efficiency = 0.65;
  const pumpKw = (1000 * 9.81 * qM3s * pumpHead) / (1000 * efficiency);
  const tank = pyRound(((qTotal * duration) / 1000) * 1.1, 1);

  const areaText = useTableArea ? String(designArea) : pyStr(designArea);
  const summary = [
    RULE,
    `  HỆ THỐNG SPRINKLER — Nguy hiểm cấp ${occupancy}`,
    `  Tiêu chuẩn: ${standard}`,
    RULE_THIN,
    `  Vùng thiết kế: ${areaText} m²  |  ${nSprinklers} đầu phun`,
    `  Cường độ thiết kế: ${pyStr(designDensity)} mm/phút`,
    `  Lưu lượng thiết kế: ${pyFixed(qDesign, 1)} L/phút`,
    `  Phân bổ vòi: ${pyFixed(hose, 1)} L/phút`,
    `  TỔNG LƯU LƯỢNG HỆ THỐNG: ${pyFixed(qTotal, 1)} L/phút`,
    `  Áp suất dư (đầu xa): ${pyFixed(pResidual, 2)} bar`,
    RULE_THIN,
    `  Bơm PCCC: ${pyFixed(qTotal, 0)} L/phút @ ${pyFixed(pumpHead, 1)} m TDH`,
    `  Công suất bơm: ${pyFixed(pumpKw, 2)} kW (η = ${pyFixed(efficiency * 100, 0)}%)`,
    `  Bể chứa: ${pyFixed(tank, 1)} m³ (${duration} phút cấp nước)`,
    RULE,
  ].join("\n");

  return {
    status: "success",
    hazard_class: occupancy,
    design_standard: standard,
    num_sprinklers_design_area: nSprinklers,
    design_flow_l_min: pyRound(qDesign, 1),
    hose_allowance_l_min: hose,
    total_system_flow_l_min: pyRound(qTotal, 1),
    residual_pressure_bar: residual,
    pump_flow_l_min: pyRound(qTotal, 1),
    pump_head_m: pumpHead,
    pump_power_kw: pyRound(pumpKw, 2),
    tank_capacity_m3: tank,
    supply_duration_min: duration,
    summary,
  };
}

export interface FirePumpResult {
  status: "success";
  region: string;
  standard: string;
  system_type: string;
  total_flow_l_min: number;
  total_flow_m3_h: number;
  total_dynamic_head_bar: number;
  total_dynamic_head_m: number;
  hydraulic_power_kw: number;
  duty_pump_kw: number;
  selected_motor_kw: number;
  jockey_pump_flow_l_min: number;
  jockey_pump_kw: number;
  jockey_motor_kw: number;
  duty_standby_jockey: boolean;
  pump_set_description: string;
  summary: string;
}

export function firePump(body: Body): FirePumpResult {
  const region = stringField(body, "region", "vietnam");
  const systemType = stringField(body, "system_type", "wet_riser");
  const sprinklerDemand = floatField(body, "sprinkler_demand_l_min", 2000);
  const hoseReel = floatField(body, "hose_reel_demand_l_min", 600);
  const hydrant = floatField(body, "hydrant_demand_l_min", 0);
  const staticPressure = floatField(body, "static_pressure_required_bar", 6.5);
  const friction = floatField(body, "friction_loss_bar", 1.5);
  const elevation = floatField(body, "elevation_loss_bar", 2);
  const pumpEfficiency = floatField(body, "pump_efficiency", 0.72);
  const motorEfficiency = floatField(body, "motor_efficiency", 0.9);
  const dutyStandby = boolField(body, "duty_standby_jockey", true);

  const standard = cited(PUMP_STANDARDS, region, "BS EN 12845");
  const totalFlow = sprinklerDemand + hoseReel + hydrant;
  const totalHeadBar = staticPressure + friction + elevation;
  const totalHeadM = totalHeadBar * 10.2;
  const flowM3s = totalFlow / 60000;
  const hydraulicKw = (1000 * 9.81 * flowM3s * totalHeadM) / 1000;
  const shaftKw = hydraulicKw / pumpEfficiency;
  const motorKw = shaftKw / motorEfficiency;
  const jockeyFlow = Math.max(totalFlow * 0.05, 100);
  const jockeyKw = motorKw * 0.08;
  const dutyMotor = selectMotor(motorKw, "last");
  const jockeyMotor = selectMotor(jockeyKw, "first");
  const description = dutyStandby
    ? `1 bơm chính + 1 bơm dự phòng ${dutyMotor.label} kW + 1 bơm tăng áp ${jockeyMotor.label} kW`
    : `1 bơm chính ${dutyMotor.label} kW + 1 bơm tăng áp ${jockeyMotor.label} kW`;

  return {
    status: "success",
    region,
    standard,
    system_type: systemType,
    total_flow_l_min: pyRound(totalFlow, 0),
    total_flow_m3_h: pyRound(totalFlow * 0.06, 1),
    total_dynamic_head_bar: pyRound(totalHeadBar, 2),
    total_dynamic_head_m: pyRound(totalHeadM, 1),
    hydraulic_power_kw: pyRound(hydraulicKw, 2),
    duty_pump_kw: pyRound(motorKw, 2),
    selected_motor_kw: dutyMotor.kw,
    jockey_pump_flow_l_min: pyRound(jockeyFlow, 0),
    jockey_pump_kw: pyRound(jockeyKw, 2),
    jockey_motor_kw: jockeyMotor.kw,
    duty_standby_jockey: dutyStandby,
    pump_set_description: description,
    summary:
      `Lưu lượng: ${pyFixed(totalFlow, 0)} L/phút | Cột áp toàn phần: ${pyFixed(totalHeadM, 1)} m (${pyFixed(totalHeadBar, 1)} bar) | ` +
      `Động cơ: ${dutyMotor.label} kW | Bơm tăng áp: ${jockeyMotor.label} kW | ${standard}`,
  };
}

export interface FireTankResult {
  status: "success";
  region: string;
  standard: string;
  system_type: string;
  design_flow_l_min: number;
  supply_duration_min: number;
  base_volume_l: number;
  hose_allowance_l: number;
  additional_allowance_pct: number;
  total_volume_required_l: number;
  total_volume_required_m3: number;
  number_of_compartments: number;
  volume_per_compartment_m3: number;
  selected_tank_per_compartment_m3: number;
  total_tank_capacity_m3: number;
  refill_time_hr: number;
  inlet_flow_l_min: number;
  summary: string;
}

export function fireTank(body: Body): FireTankResult {
  const region = stringField(body, "region", "vietnam");
  const systemType = stringField(body, "system_type", "sprinkler");
  const totalFlow = floatField(body, "total_flow_l_min", 2000);
  const duration = floatField(body, "supply_duration_min", 60);
  const hose = floatField(body, "hose_allowance_l", 3000);
  const allowancePct = floatField(body, "additional_allowance_pct", 10);
  const compartments = intField(body, "number_of_compartments", 2);
  const refillHr = floatField(body, "refill_time_hr", 4);

  const standard = cited(TANK_STANDARDS, region, "BS EN 12845");
  const baseVolume = totalFlow * duration;
  const withHose = baseVolume + hose;
  const totalVolume = withHose * (1 + allowancePct / 100);
  const totalM3 = totalVolume / 1000;
  const perM3 = totalM3 / compartments;
  const selectedPer = firstAtLeast(STD_TANKS, perM3, STD_TANKS[STD_TANKS.length - 1]);
  const totalSelected = selectedPer * compartments;
  const inlet = (totalSelected * 1000) / (refillHr * 60);

  return {
    status: "success",
    region,
    standard,
    system_type: systemType,
    design_flow_l_min: totalFlow,
    supply_duration_min: duration,
    base_volume_l: pyRound(baseVolume, 0),
    hose_allowance_l: hose,
    additional_allowance_pct: allowancePct,
    total_volume_required_l: pyRound(totalVolume, 0),
    total_volume_required_m3: pyRound(totalM3, 1),
    number_of_compartments: compartments,
    volume_per_compartment_m3: pyRound(perM3, 1),
    selected_tank_per_compartment_m3: selectedPer,
    total_tank_capacity_m3: totalSelected,
    refill_time_hr: refillHr,
    inlet_flow_l_min: pyRound(inlet, 0),
    summary:
      `Thể tích yêu cầu: ${pyFixed(totalM3, 1)} m³ | ${compartments} × ${selectedPer} m³ bể | ` +
      `Thời gian cấp: ${pyStr(duration)} phút với ${pyFixed(totalFlow, 0)} L/phút | ` +
      `Bơm đầy lại: ${pyStr(refillHr)} giờ | ${standard}`,
  };
}

export interface StandpipeResult {
  status: "success";
  region: string;
  standard: string;
  system_class: string;
  building_height_m: number;
  num_floors: number;
  total_flow_l_min: number;
  total_flow_m3_h: number;
  num_operating_standpipes: number;
  num_hose_stations: number;
  elevation_head_bar: number;
  friction_loss_bar: number;
  total_pressure_required_bar: number;
  riser_main_diameter_mm: number;
  selected_dn: number;
  pipe_material: string;
  summary: string;
}

export function standpipe(body: Body): StandpipeResult {
  const region = stringField(body, "region", "vietnam");
  const systemClass = stringField(body, "system_class", "III");
  const height = floatField(body, "building_height_m", 30);
  const floors = intField(body, "num_floors", 10);
  floatField(body, "floor_height_m", 3);
  const spacing = floatField(body, "hose_connection_spacing_m", 30);
  const outlet = floatField(body, "pressure_at_outlet_bar", 6.5);
  const flowEach = floatField(body, "flow_per_standpipe_l_min", 950);
  const operating = intField(body, "num_operating_standpipes", 2);
  const material = stringField(body, "pipe_material", "steel_galvanised");

  const standard = cited(STANDPIPE_STANDARDS, region, "NFPA 14");
  const totalFlow = flowEach * operating;
  const hoseStations = Math.ceil(height / spacing) * 2;
  const elevationBar = height * 0.0981;
  const frictionBar = (height / 30) * 0.05;
  const totalPressure = outlet + elevationBar + frictionBar;
  const flowM3s = totalFlow / 60000;
  const area = flowM3s / 2.5;
  const diameterMm = Math.sqrt((4 * area) / Math.PI) * 1000;
  const selectedDn = firstAtLeast(STD_PIPES, diameterMm, STD_PIPES[STD_PIPES.length - 1]);

  return {
    status: "success",
    region,
    standard,
    system_class: systemClass,
    building_height_m: height,
    num_floors: floors,
    total_flow_l_min: pyRound(totalFlow, 0),
    total_flow_m3_h: pyRound(totalFlow * 0.06, 1),
    num_operating_standpipes: operating,
    num_hose_stations: hoseStations,
    elevation_head_bar: pyRound(elevationBar, 2),
    friction_loss_bar: pyRound(frictionBar, 2),
    total_pressure_required_bar: pyRound(totalPressure, 2),
    riser_main_diameter_mm: pyRound(diameterMm, 1),
    selected_dn: selectedDn,
    pipe_material: material,
    summary:
      `Ống đứng DN${selectedDn} ${material} | Lưu lượng: ${pyFixed(totalFlow, 0)} L/phút | ` +
      `Áp suất hệ thống: ${pyFixed(totalPressure, 1)} bar | ${hoseStations} trạm vòi | ` +
      `Hạng ${systemClass} | ${standard}`,
  };
}
