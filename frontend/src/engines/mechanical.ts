/**
 * Offline HVAC calculations. Request bodies and JSON responses match
 * backend/api/routes/mechanical.py (FastAPI / Pydantic v2).
 */
import { CalcError } from "./errors.ts";
import { VIETNAM_CLIMATE_LOCATIONS } from "../data/vietnamClimate.ts";

type Body = Record<string, unknown>;

interface ValidationIssue {
  type: string;
  loc: ["body", string];
  msg: string;
  input: unknown;
  ctx?: Record<string, number | string>;
}

const REGIONS = ["vietnam", "gcc", "europe", "india", "australia"] as const;
type Region = (typeof REGIONS)[number];

const SOLAR_GAIN_W_M2: Record<Region, Record<string, number>> = {
  gcc: { N: 90, NE: 320, E: 480, SE: 420, S: 200, SW: 420, W: 480, NW: 320, H: 800 },
  vietnam: { N: 80, NE: 300, E: 450, SE: 400, S: 250, SW: 400, W: 450, NW: 300, H: 750 },
  europe: { N: 60, NE: 200, E: 350, SE: 320, S: 250, SW: 320, W: 350, NW: 200, H: 650 },
  india: { N: 80, NE: 300, E: 450, SE: 400, S: 250, SW: 400, W: 450, NW: 300, H: 750 },
  australia: { N: 250, NE: 380, E: 450, SE: 320, S: 120, SW: 320, W: 450, NW: 380, H: 700 },
};

const DESIGN_CONDITIONS: Record<
  Region,
  { db: number; wb: number; indoor_db: number; indoor_rh: number; standard: string }
> = {
  gcc: { db: 46, wb: 28, indoor_db: 24, indoor_rh: 50, standard: "ASHRAE 55 / CIBSE A / DEWA" },
  vietnam: { db: 35, wb: 28, indoor_db: 24, indoor_rh: 50, standard: "Việt Nam — giả thiết sơ bộ 35 °C DB / 28 °C WB, bức xạ mẫu nhiệt đới (tham khảo ASHRAE)" },
  europe: { db: 32, wb: 23, indoor_db: 24, indoor_rh: 50, standard: "EN 15251 / CIBSE Guide A" },
  india: { db: 42, wb: 28, indoor_db: 24, indoor_rh: 55, standard: "NBC 2016 Part 8 / ASHRAE 55" },
  australia: { db: 38, wb: 27, indoor_db: 24, indoor_rh: 50, standard: "AS 1668.2 / ASHRAE 55 / NCC" },
};

const HEATING_STANDARDS: Record<string, string> = {
  gcc: "ASHRAE 90.1 / ADM Guidelines",
  vietnam: "Việt Nam — tổn thất nhiệt mùa đông tham khảo EN 12831",
  europe: "EN 12831:2017 / CIBSE Guide A",
  india: "NBC 2016 Part 8 / IS SP7",
  australia: "NCC 2022 Section J / AS/NZS 4600",
};

const VENTILATION_STANDARDS: Record<string, string> = {
  gcc: "ASHRAE 62.1 / DEWA / ADDC Guidelines",
  vietnam: "Việt Nam — định mức gió tươi tham khảo ASHRAE 62.1",
  europe: "CIBSE Guide B2 / BS EN 15251 / BS EN 16798",
  india: "NBC 2016 / IS 3103 / ECBC 2017",
  australia: "AS 1668.2 / NCC 2022 / AIRAH DA19",
};

interface FloatOpts {
  required?: boolean;
  def?: number;
  gt?: number;
  ge?: number;
  le?: number;
}

function has(body: Body, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, name) && body[name] !== undefined;
}

function throwIssues(errors: ValidationIssue[]): void {
  if (errors.length > 0) throw new CalcError(JSON.stringify(errors), 422);
}

function parseNumericString(value: string): number | undefined {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function readFloat(body: Body, name: string, opts: FloatOpts, errors: ValidationIssue[]): number {
  const fallback = opts.def ?? 0;
  if (!has(body, name)) {
    if (opts.required) {
      errors.push({ type: "missing", loc: ["body", name], msg: `Trường '${name}' bắt buộc`, input: body });
    }
    return fallback;
  }
  const raw = body[name];
  let n: number;
  if (typeof raw === "boolean") n = raw ? 1 : 0;
  else if (typeof raw === "number" && Number.isFinite(raw)) n = raw;
  else if (typeof raw === "string") {
    const parsed = parseNumericString(raw);
    if (parsed === undefined) {
      errors.push({
        type: "float_parsing",
        loc: ["body", name],
        msg: "Không thể phân tích chuỗi thành một số hợp lệ",
        input: raw,
      });
      return fallback;
    }
    n = parsed;
  } else {
    errors.push({ type: "float_type", loc: ["body", name], msg: "Giá trị phải là một số hợp lệ", input: raw });
    return fallback;
  }
  if (opts.gt !== undefined && !(n > opts.gt)) {
    errors.push({
      type: "greater_than",
      loc: ["body", name],
      msg: `Giá trị phải lớn hơn ${opts.gt}`,
      input: raw,
      ctx: { gt: opts.gt },
    });
    return fallback;
  }
  if (opts.ge !== undefined && !(n >= opts.ge)) {
    errors.push({
      type: "greater_than_equal",
      loc: ["body", name],
      msg: `Giá trị phải lớn hơn hoặc bằng ${opts.ge}`,
      input: raw,
      ctx: { ge: opts.ge },
    });
    return fallback;
  }
  if (opts.le !== undefined && !(n <= opts.le)) {
    errors.push({
      type: "less_than_equal",
      loc: ["body", name],
      msg: `Giá trị phải nhỏ hơn hoặc bằng ${opts.le}`,
      input: raw,
      ctx: { le: opts.le },
    });
    return fallback;
  }
  return n;
}

function readInt(body: Body, name: string, opts: FloatOpts, errors: ValidationIssue[]): number {
  const fallback = opts.def ?? 0;
  if (!has(body, name)) {
    if (opts.required) {
      errors.push({ type: "missing", loc: ["body", name], msg: `Trường '${name}' bắt buộc`, input: body });
    }
    return fallback;
  }
  const raw = body[name];
  if (typeof raw === "boolean") return raw ? 1 : 0;
  if (typeof raw === "number" && Number.isInteger(raw)) {
    if (opts.ge !== undefined && !(raw >= opts.ge)) {
      errors.push({
        type: "greater_than_equal",
        loc: ["body", name],
        msg: `Giá trị phải lớn hơn hoặc bằng ${opts.ge}`,
        input: raw,
        ctx: { ge: opts.ge },
      });
      return fallback;
    }
    return raw;
  }
  if (typeof raw === "number") {
    errors.push({
      type: "int_from_float",
      loc: ["body", name],
      msg: "Giá trị phải là số nguyên hợp lệ, không được có phần thập phân",
      input: raw,
    });
    return fallback;
  }
  if (typeof raw === "string") {
    const parsed = parseNumericString(raw);
    if (parsed === undefined || !Number.isInteger(parsed)) {
      errors.push({
        type: "int_parsing",
        loc: ["body", name],
        msg: "Không thể phân tích chuỗi thành một số nguyên hợp lệ",
        input: raw,
      });
      return fallback;
    }
    if (opts.ge !== undefined && !(parsed >= opts.ge)) {
      errors.push({
        type: "greater_than_equal",
        loc: ["body", name],
        msg: `Giá trị phải lớn hơn hoặc bằng ${opts.ge}`,
        input: raw,
        ctx: { ge: opts.ge },
      });
      return fallback;
    }
    return parsed;
  }
  errors.push({ type: "int_type", loc: ["body", name], msg: "Giá trị phải là một số nguyên hợp lệ", input: raw });
  return fallback;
}

function readString(body: Body, name: string, def: string, errors: ValidationIssue[]): string {
  if (!has(body, name)) return def;
  const raw = body[name];
  if (typeof raw === "string") return raw;
  errors.push({ type: "string_type", loc: ["body", name], msg: "Giá trị phải là một chuỗi hợp lệ", input: raw });
  return def;
}

function readCoolingRegion(body: Body, errors: ValidationIssue[]): Region {
  if (!has(body, "region")) return "vietnam";
  const raw = body.region;
  if (typeof raw === "string" && (REGIONS as readonly string[]).includes(raw)) return raw as Region;
  errors.push({
    type: "enum",
    loc: ["body", "region"],
    msg: "Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'",
    input: raw,
    ctx: { expected: "'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'" },
  });
  return "vietnam";
}

/** Python 3 round: ties to even. */
function pyRound(value: number, ndigits: number): number {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** ndigits;
  const scaled = value * factor;
  const neg = scaled < 0;
  const abs = Math.abs(scaled);
  const floor = Math.floor(abs);
  const diff = abs - floor;
  let roundedAbs: number;
  if (Math.abs(diff - 0.5) <= 1e-9) roundedAbs = floor % 2 === 0 ? floor : floor + 1;
  else if (diff > 0.5) roundedAbs = floor + 1;
  else roundedAbs = floor;
  const result = ((neg ? -1 : 1) * roundedAbs) / factor;
  return Object.is(result, -0) ? 0 : result;
}

function pyFixed(value: number, digits: number): string {
  const rounded = pyRound(value, digits);
  const neg = rounded < 0;
  const factor = 10 ** digits;
  const scaled = Math.round(Math.abs(rounded) * factor + 1e-8);
  const intPart = Math.trunc(scaled / factor);
  const frac = scaled % factor;
  const body = digits > 0 ? `${intPart}.${String(frac).padStart(digits, "0")}` : String(intPart);
  return neg && scaled !== 0 ? `-${body}` : body;
}

function pyGrouped(value: number, digits: number, width: number): string {
  const text = pyFixed(value, digits);
  const neg = text.startsWith("-");
  const raw = neg ? text.slice(1) : text;
  const dot = raw.indexOf(".");
  const intPart = dot === -1 ? raw : raw.slice(0, dot);
  const frac = dot === -1 ? "" : raw.slice(dot);
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = `${neg ? "-" : ""}${grouped}${frac}`;
  return body.length >= width ? body : " ".repeat(width - body.length) + body;
}

/** Python str() of a float: whole numbers keep a trailing .0. */
function pyRepr(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Object.is(n, -0)) return "-0.0";
  if (Number.isInteger(n)) return `${n}.0`;
  for (let digits = 1; digits <= 15; digits++) {
    if (Math.abs(pyRound(n, digits) - n) <= 1e-9) {
      const trimmed = pyFixed(n, digits).replace(/0+$/, "");
      return trimmed.includes(".") ? trimmed : `${trimmed}.0`;
    }
  }
  return String(n);
}

interface CoolingInputs {
  region: Region;
  zone_name: string;
  floor_area_m2: number;
  height_m: number;
  glass_area_m2: number;
  glass_u_value: number;
  glass_shgc: number;
  glass_orientation: string;
  wall_area_m2: number;
  wall_u_value: number;
  roof_area_m2: number;
  roof_u_value: number;
  occupancy: number;
  metabolic_rate_w: number;
  equipment_w_m2: number;
  lighting_w_m2: number;
  fresh_air_l_s_person: number;
  cop: number;
  safety_factor: number;
}

function parseCooling(body: Body): CoolingInputs {
  const errors: ValidationIssue[] = [];
  const region = readCoolingRegion(body, errors);
  const zoneName = readString(body, "zone_name", "Zone 1", errors);
  readString(body, "zone_type", "office", errors);
  const parsed: CoolingInputs = {
    region,
    zone_name: zoneName,
    floor_area_m2: readFloat(body, "floor_area_m2", { required: true, gt: 0 }, errors),
    height_m: readFloat(body, "height_m", { def: 3, gt: 0 }, errors),
    glass_area_m2: readFloat(body, "glass_area_m2", { def: 10, ge: 0 }, errors),
    glass_u_value: readFloat(body, "glass_u_value", { def: 2.8, gt: 0 }, errors),
    glass_shgc: readFloat(body, "glass_shgc", { def: 0.4, ge: 0, le: 1 }, errors),
    glass_orientation: readString(body, "glass_orientation", "W", errors),
    wall_area_m2: readFloat(body, "wall_area_m2", { def: 60, ge: 0 }, errors),
    wall_u_value: readFloat(body, "wall_u_value", { def: 0.45, gt: 0 }, errors),
    roof_area_m2: readFloat(body, "roof_area_m2", { def: 0, ge: 0 }, errors),
    roof_u_value: readFloat(body, "roof_u_value", { def: 0.35, gt: 0 }, errors),
    occupancy: readInt(body, "occupancy", { def: 10, ge: 0 }, errors),
    metabolic_rate_w: readFloat(body, "metabolic_rate_w", { def: 90, gt: 0 }, errors),
    equipment_w_m2: readFloat(body, "equipment_w_m2", { def: 20, ge: 0 }, errors),
    lighting_w_m2: readFloat(body, "lighting_w_m2", { def: 10, ge: 0 }, errors),
    fresh_air_l_s_person: readFloat(body, "fresh_air_l_s_person", { def: 10, ge: 0 }, errors),
    cop: readFloat(body, "cop", { def: 3, gt: 0 }, errors),
    safety_factor: readFloat(body, "safety_factor", { def: 1.1, ge: 1, le: 2 }, errors),
  };
  throwIssues(errors);
  return parsed;
}

export function coolingLoad(body: Body) {
  const zone = parseCooling(body);
  const baseCond = DESIGN_CONDITIONS[zone.region];
  const cond = { ...baseCond };

  const locKey = typeof body.location === "string" ? body.location : undefined;
  if (zone.region === "vietnam" && locKey && VIETNAM_CLIMATE_LOCATIONS[locKey]) {
    const loc = VIETNAM_CLIMATE_LOCATIONS[locKey];
    cond.db = loc.summerDbC;
    cond.wb = loc.summerWbC;
    cond.standard = `QCVN 02:2022/BXD & TCVN 5687:2024 (${loc.name}: ${loc.summerDbC} °C DB / ${loc.summerWbC} °C WB)`;
  }
  if (typeof body.outdoor_db_c === "number" && Number.isFinite(body.outdoor_db_c)) {
    cond.db = body.outdoor_db_c;
  }
  if (typeof body.outdoor_wb_c === "number" && Number.isFinite(body.outdoor_wb_c)) {
    cond.wb = body.outdoor_wb_c;
  }

  const dt = cond.db - cond.indoor_db;
  const isol = SOLAR_GAIN_W_M2[zone.region][zone.glass_orientation.toUpperCase()] ?? 400;
  const solarW = zone.glass_area_m2 * isol * zone.glass_shgc;
  const condGlassW = zone.glass_area_m2 * zone.glass_u_value * dt;
  const condWallW = (zone.wall_area_m2 - zone.glass_area_m2) * zone.wall_u_value * dt;
  const condRoofW = zone.roof_area_m2 * zone.roof_u_value * (cond.db + 10 - cond.indoor_db);
  const occSensibleW = zone.occupancy * zone.metabolic_rate_w;
  const occLatentW = zone.occupancy * 55;
  const lightingW = zone.floor_area_m2 * zone.lighting_w_m2;
  const equipmentW = zone.floor_area_m2 * zone.equipment_w_m2;
  const freshLs = zone.occupancy * zone.fresh_air_l_s_person;
  const rho = 1.2;
  const cp = 1006;
  const ventSensibleW = rho * (freshLs / 1000) * cp * dt;
  const ventLatentW = rho * (freshLs / 1000) * 2501000 * (0.019 - 0.01);
  const ventilationLoadW = ventSensibleW + Math.max(ventLatentW, 0);
  const totalSensibleW =
    solarW + condGlassW + condWallW + condRoofW + occSensibleW + lightingW + equipmentW + ventSensibleW;
  const totalLatentW = occLatentW + Math.max(ventLatentW, 0);
  const totalW = (totalSensibleW + totalLatentW) * zone.safety_factor;
  const solarGain = pyRound(solarW, 1);
  const conductionGlass = pyRound(condGlassW, 1);
  const conductionWall = pyRound(condWallW, 1);
  const conductionRoof = pyRound(condRoofW, 1);
  const occupants = pyRound(occSensibleW, 1);
  const lighting = pyRound(lightingW, 1);
  const equipment = pyRound(equipmentW, 1);
  const ventilation = pyRound(ventilationLoadW, 1);
  const totalSensible = pyRound(totalSensibleW, 0);
  const totalLatent = pyRound(totalLatentW, 0);
  const totalCooling = pyRound(totalW, 0);
  const totalCoolingKw = pyRound(totalW / 1000, 2);
  const totalCoolingTr = pyRound(totalW / 3517, 2);
  const coolingWPerM2 = pyRound(totalW / zone.floor_area_m2, 1);
  const coolingTrPer100 = pyRound(((totalW / zone.floor_area_m2) * 100) / 3517, 2);
  const freshAir = pyRound(freshLs, 1);
  const chillerPowerKw = pyRound(totalW / 1000 / zone.cop, 2);
  const vol = zone.floor_area_m2 * zone.height_m;
  const supplyM3s = totalSensibleW / (rho * cp * 8);
  const supplyAir = pyRound(supplyM3s * 1000, 1);
  const ach = pyRound((supplyM3s * 3600) / vol, 1);
  const summary = [
    "═══════════════════════════════════════════════════════════",
    `  TẢI LẠNH THIẾT KẾ — ${zone.zone_name}`,
    `  Tiêu chuẩn: ${cond.standard}`,
    "───────────────────────────────────────────────────────────",
    `  Điều kiện thiết kế: ODB ${cond.db}°C / OWB ${cond.wb}°C`,
    `  Trong nhà: ${cond.indoor_db}°C / ${cond.indoor_rh}% RH`,
    `  Diện tích sàn: ${pyRepr(zone.floor_area_m2)}m²  |  Chiều cao: ${pyRepr(zone.height_m)}m`,
    "───────────────────────────────────────────────────────────",
    "  PHÂN TÍCH TẢI:",
    `    Tích nhiệt (kính):       ${pyGrouped(solarW, 0, 10)} W`,
    `    Truyền nhiệt (kính):     ${pyGrouped(condGlassW, 0, 10)} W`,
    `    Truyền nhiệt (tường):    ${pyGrouped(condWallW, 0, 10)} W`,
    `    Truyền nhiệt (mái):      ${pyGrouped(condRoofW, 0, 10)} W`,
    `    Người sử dụng (cảm nhiệt): ${pyGrouped(occSensibleW, 0, 10)} W`,
    `    Chiếu sáng:              ${pyGrouped(lightingW, 0, 10)} W`,
    `    Thiết bị:                ${pyGrouped(equipmentW, 0, 10)} W`,
    `    Thông gió:               ${pyGrouped(ventilation, 0, 10)} W`,
    `    Hệ số an toàn (${pyRepr(zone.safety_factor)}):   đã áp dụng`,
    "───────────────────────────────────────────────────────────",
    `  Tổng cảm nhiệt:  ${pyGrouped(totalSensible, 0, 10)} W`,
    `  Tổng ẩn nhiệt:   ${pyGrouped(totalLatent, 0, 10)} W`,
    `  TỔNG TẢI LẠNH:   ${pyGrouped(totalCooling, 0, 10)} W  =  ${pyFixed(totalCoolingKw, 2)} kW  =  ${pyFixed(totalCoolingTr, 2)} TR`,
    `  Cường độ lạnh:   ${pyFixed(coolingWPerM2, 1)} W/m²  (${pyFixed(coolingTrPer100, 2)} TR/100m²)`,
    "───────────────────────────────────────────────────────────",
    `  Lưu lượng gió cấp: ${pyFixed(supplyAir, 1)} L/s  (${pyFixed(ach, 1)} ACH)`,
    `  Không khí tươi:  ${pyFixed(freshAir, 1)} L/s`,
    `  Công suất chiller: ${pyFixed(chillerPowerKw, 2)} kW  (COP = ${pyRepr(zone.cop)})`,
    "═══════════════════════════════════════════════════════════",
  ].join("\n");

  return {
    status: "success" as const,
    zone_name: zone.zone_name,
    standard_reference: cond.standard,
    outdoor_db_c: cond.db,
    outdoor_wb_c: cond.wb,
    indoor_db_c: cond.indoor_db,
    indoor_rh_pct: cond.indoor_rh,
    floor_area_m2: zone.floor_area_m2,
    load_breakdown_w: {
      solar_gain: solarGain,
      conduction_glass: conductionGlass,
      conduction_wall: conductionWall,
      conduction_roof: conductionRoof,
      occupants,
      lighting,
      equipment,
      ventilation,
    },
    total_sensible_w: totalSensible,
    total_latent_w: totalLatent,
    total_cooling_w: totalCooling,
    total_cooling_kw: totalCoolingKw,
    total_cooling_tr: totalCoolingTr,
    cooling_w_per_m2: coolingWPerM2,
    cooling_tr_per_100m2: coolingTrPer100,
    supply_airflow_l_s: supplyAir,
    fresh_air_l_s: freshAir,
    room_air_changes_per_hour: ach,
    chiller_power_kw: chillerPowerKw,
    summary,
  };
}

function parseDuct(body: Body) {
  const errors: ValidationIssue[] = [];
  const parsed = {
    segment_id: readString(body, "segment_id", "S1", errors),
    airflow_l_s: readFloat(body, "airflow_l_s", { required: true, gt: 0 }, errors),
    duct_type: readString(body, "duct_type", "rectangular", errors),
    max_velocity_m_s: readFloat(body, "max_velocity_m_s", { def: 8, gt: 0 }, errors),
    friction_rate_pa_m: readFloat(body, "friction_rate_pa_m", { def: 0.8, gt: 0 }, errors),
  };
  throwIssues(errors);
  return parsed;
}

export function ductSizing(body: Body) {
  const seg = parseDuct(body);
  const q = seg.airflow_l_s / 1000;
  const rho = 1.2;
  const f = 0.02;
  let d = (f * rho * 8 * q ** 2 / (Math.PI ** 2 * seg.friction_rate_pa_m)) ** (1 / 5);
  let v = q / ((Math.PI * d ** 2) / 4);
  let velocityLimited = false;
  let note = "";
  let pressureDrop: number;
  if (v > seg.max_velocity_m_s) {
    velocityLimited = true;
    v = seg.max_velocity_m_s;
    d = Math.sqrt((4 * q) / (Math.PI * v));
    pressureDrop = (f * rho * v ** 2) / (2 * d);
    note =
      `Giới hạn vận tốc ở ${pyRepr(seg.max_velocity_m_s)} m/s; ống gió được nâng cỡ, ` +
      `ma sát thực tế ${pyFixed(pressureDrop, 3)} Pa/m khác mục tiêu ` +
      `${pyRepr(seg.friction_rate_pa_m)} Pa/m.`;
  } else {
    pressureDrop = seg.friction_rate_pa_m;
  }
  const areaRound = (Math.PI * d ** 2) / 4;
  let diameterMm: number | null = null;
  let widthMm: number | null = null;
  let heightMm: number | null = null;
  let velocity: number;
  let hydraulicMm: number;
  let pressure: number;
  let ductArea: number;
  let dimStr: string;
  if (seg.duct_type === "circular") {
    diameterMm = pyRound(d * 1000, 0);
    velocity = pyRound(v, 2);
    hydraulicMm = pyRound(d * 1000, 0);
    pressure = pyRound(pressureDrop, 3);
    ductArea = pyRound(areaRound, 4);
    dimStr = `\u00d8${pyRepr(diameterMm)}mm`;
  } else {
    const w = Math.sqrt(areaRound * 2);
    const h = w / 2;
    const wStd = Math.ceil((w * 1000) / 50) * 50;
    const hStd = Math.ceil((h * 1000) / 50) * 50;
    const wM = wStd / 1000;
    const hM = hStd / 1000;
    const areaRect = wM * hM;
    const vActual = q / areaRect;
    const dh = (2 * wM * hM) / (wM + hM);
    widthMm = wStd;
    heightMm = hStd;
    velocity = pyRound(vActual, 2);
    hydraulicMm = pyRound(dh * 1000, 1);
    pressure = pyRound((f * rho * vActual ** 2) / (2 * dh), 3);
    ductArea = pyRound(areaRect, 4);
    dimStr = `${pyRepr(widthMm)}\u00d7${pyRepr(heightMm)}mm`;
  }
  const summary =
    `Đoạn ${seg.segment_id}: ${pyRepr(seg.airflow_l_s)} L/s | ${dimStr} | ` +
    `v = ${pyRepr(velocity)} m/s | \u0394P = ${pyRepr(pressure)} Pa/m` +
    (velocityLimited ? ` | \u26a0 ${note}` : "");
  return {
    status: "success" as const,
    region: body.region ?? "vietnam",
    standard: (body.region ?? "vietnam") === "vietnam" ? "Việt Nam — vận tốc giới hạn đường ống tham khảo ASHRAE / CIBSE" : "ASHRAE / CIBSE",
    segment_id: seg.segment_id,
    airflow_l_s: seg.airflow_l_s,
    duct_type: seg.duct_type,
    velocity_m_s: velocity,
    diameter_mm: diameterMm,
    width_mm: widthMm,
    height_mm: heightMm,
    hydraulic_diameter_mm: hydraulicMm,
    pressure_drop_pa_m: pressure,
    duct_area_m2: ductArea,
    summary,
  };
}

function parseHeating(body: Body) {
  const errors: ValidationIssue[] = [];
  const parsed = {
    region: readString(body, "region", "vietnam", errors),
    zone_name: readString(body, "zone_name", "Zone 1", errors),
    zone_type: readString(body, "zone_type", "office", errors),
    floor_area_m2: readFloat(body, "floor_area_m2", { def: 100 }, errors),
    height_m: readFloat(body, "height_m", { def: 3 }, errors),
    wall_area_m2: readFloat(body, "wall_area_m2", { def: 80 }, errors),
    wall_u_value: readFloat(body, "wall_u_value", { def: 0.3 }, errors),
    roof_area_m2: readFloat(body, "roof_area_m2", { def: 100 }, errors),
    roof_u_value: readFloat(body, "roof_u_value", { def: 0.2 }, errors),
    window_area_m2: readFloat(body, "window_area_m2", { def: 20 }, errors),
    window_u_value: readFloat(body, "window_u_value", { def: 1.4 }, errors),
    floor_area_m2_uninsulated: readFloat(body, "floor_area_m2_uninsulated", { def: 0 }, errors),
    floor_u_value: readFloat(body, "floor_u_value", { def: 0.25 }, errors),
    infiltration_ach: readFloat(body, "infiltration_ach", { def: 0.5 }, errors),
    outdoor_design_temp_c: readFloat(body, "outdoor_design_temp_c", { def: -5 }, errors),
    indoor_design_temp_c: readFloat(body, "indoor_design_temp_c", { def: 21 }, errors),
    safety_factor: readFloat(body, "safety_factor", { def: 1.15 }, errors),
  };
  throwIssues(errors);
  return parsed;
}

export function heatingLoad(body: Body) {
  const req = parseHeating(body);
  const dt = req.indoor_design_temp_c - req.outdoor_design_temp_c;
  const fabricW =
    (req.wall_area_m2 * req.wall_u_value +
      req.roof_area_m2 * req.roof_u_value +
      req.window_area_m2 * req.window_u_value +
      req.floor_area_m2_uninsulated * req.floor_u_value) *
    dt;
  const infiltrationW = req.infiltration_ach * req.floor_area_m2 * req.height_m * 0.33 * dt;
  const totalW = (fabricW + infiltrationW) * req.safety_factor;
  const perM2 = totalW / Math.max(req.floor_area_m2, 1);
  const standard = HEATING_STANDARDS[req.region] ?? "EN 12831:2017";
  const summaryStandard = HEATING_STANDARDS[req.region] ?? "EN 12831";
  return {
    status: "success" as const,
    zone_name: req.zone_name,
    zone_type: req.zone_type,
    region: req.region,
    standard,
    outdoor_design_temp_c: req.outdoor_design_temp_c,
    indoor_design_temp_c: req.indoor_design_temp_c,
    delta_t_k: pyRound(dt, 1),
    fabric_heat_loss_w: pyRound(fabricW, 0),
    infiltration_heat_loss_w: pyRound(infiltrationW, 0),
    total_heat_loss_w: pyRound(totalW, 0),
    total_heat_loss_kw: pyRound(totalW / 1000, 2),
    heat_load_w_per_m2: pyRound(perM2, 1),
    safety_factor: req.safety_factor,
    summary:
      `Tải sưởi: ${pyFixed(totalW / 1000, 2)} kW (${pyFixed(perM2, 0)} W/m\u00b2) | ` +
      `Kết cấu: ${pyFixed(fabricW, 0)} W | Thông gió tự nhiên: ${pyFixed(infiltrationW, 0)} W | ` +
      `\u0394T = ${pyFixed(dt, 1)} K | ${summaryStandard}`,
  };
}

function parseVentilation(body: Body) {
  const errors: ValidationIssue[] = [];
  const region = readString(body, "region", "vietnam", errors);
  const zoneName = readString(body, "zone_name", "Zone 1", errors);
  readString(body, "zone_type", "office", errors);
  const parsed = {
    region,
    zone_name: zoneName,
    floor_area_m2: readFloat(body, "floor_area_m2", { def: 200 }, errors),
    height_m: readFloat(body, "height_m", { def: 3 }, errors),
    occupancy: readInt(body, "occupancy", { def: 20 }, errors),
    fresh_air_method: readString(body, "fresh_air_method", "occupancy", errors),
    fresh_air_l_s_person: readFloat(body, "fresh_air_l_s_person", { def: 10 }, errors),
    fresh_air_ach: readFloat(body, "fresh_air_ach", { def: 6 }, errors),
    fresh_air_l_s_m2: readFloat(body, "fresh_air_l_s_m2", { def: 1.5 }, errors),
    supply_air_temp_c: readFloat(body, "supply_air_temp_c", { def: 18 }, errors),
    room_temp_c: readFloat(body, "room_temp_c", { def: 22 }, errors),
    cooling_load_kw: readFloat(body, "cooling_load_kw", { def: 10 }, errors),
  };
  throwIssues(errors);
  return parsed;
}

export function ventilation(body: Body) {
  const req = parseVentilation(body);
  const volume = req.floor_area_m2 * req.height_m;
  let freshAirLs: number;
  let methodDesc: string;
  if (req.fresh_air_method === "occupancy") {
    freshAirLs = req.occupancy * req.fresh_air_l_s_person;
    methodDesc = `${req.occupancy} người \u00d7 ${pyRepr(req.fresh_air_l_s_person)} L/s\u00b7người`;
  } else if (req.fresh_air_method === "ach") {
    freshAirLs = (req.fresh_air_ach * volume) / 3.6;
    methodDesc = `${pyRepr(req.fresh_air_ach)} ACH \u00d7 ${pyFixed(volume, 0)} m\u00b3`;
  } else {
    freshAirLs = req.fresh_air_l_s_m2 * req.floor_area_m2;
    methodDesc = `${pyRepr(req.fresh_air_l_s_m2)} L/s\u00b7m\u00b2 \u00d7 ${pyFixed(req.floor_area_m2, 0)} m\u00b2`;
  }
  const freshAirM3h = freshAirLs * 3.6;
  const achAchieved = freshAirM3h / Math.max(volume, 1);
  const rawDt = req.room_temp_c - req.supply_air_temp_c;
  const deltaT = rawDt >= 2 ? rawDt : 2;
  const supplyAirM3h = (req.cooling_load_kw * 3600) / (1.2 * 1.005 * deltaT);
  const totalSupplyM3h = Math.max(supplyAirM3h, freshAirM3h);
  const standard = VENTILATION_STANDARDS[req.region] ?? "ASHRAE 62.1";
  return {
    status: "success" as const,
    zone_name: req.zone_name,
    region: req.region,
    standard,
    fresh_air_method: req.fresh_air_method,
    method_description: methodDesc,
    fresh_air_l_s: pyRound(freshAirLs, 1),
    fresh_air_m3_h: pyRound(freshAirM3h, 0),
    ach_achieved: pyRound(achAchieved, 2),
    supply_air_delta_t_k: pyRound(deltaT, 1),
    supply_air_from_cooling_m3_h: pyRound(supplyAirM3h, 0),
    total_supply_air_m3_h: pyRound(totalSupplyM3h, 0),
    fresh_air_l_s_person: pyRound(freshAirLs / Math.max(req.occupancy, 1), 1),
    fresh_air_l_s_m2: pyRound(freshAirLs / Math.max(req.floor_area_m2, 1), 2),
    summary:
      `Không khí tươi: ${pyFixed(freshAirM3h, 0)} m\u00b3/h (${pyFixed(freshAirLs, 0)} L/s) ` +
      ({ occupancy: "theo số người", ach: "theo số lần trao đổi gió", area: "theo diện tích" } as Record<string, string>)[req.fresh_air_method] +
      ` | ACH: ${pyFixed(achAchieved, 1)} | Gió cấp: ${pyFixed(totalSupplyM3h, 0)} m\u00b3/h | ${standard}`,
  };
}
