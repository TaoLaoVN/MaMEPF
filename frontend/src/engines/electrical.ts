/**
 * Offline ports of the FastAPI electrical routes.
 * Numeric behaviour follows the Python engines, including round-half-even.
 */
import { CalcError } from "./errors.ts";
import gccRaw from "@standards/gcc/electrical/bs7671_cable_tables.json";
import europeRaw from "@standards/europe/electrical/bs7671_18th_tables.json";
import indiaRaw from "@standards/india/electrical/is3961_cable_tables.json";
import australiaRaw from "@standards/australia/electrical/as3008_cable_tables.json";

type Body = Record<string, unknown>;
type Json = Record<string, unknown>;

const gcc = gccRaw as unknown as Json;
const europe = europeRaw as unknown as Json;
const india = indiaRaw as unknown as Json;
const australia = australiaRaw as unknown as Json;

const SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 630];

const REGIONS = ["vietnam", "gcc", "europe", "india", "australia"] as const;

class RatingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RatingError";
  }
}

function fail(field: string, msg: string): never {
  throw new CalcError(`${field}: ${msg}`, 422);
}

function failRequired(field: string): never {
  throw new CalcError(`Trường '${field}' bắt buộc`, 422);
}

function rec(v: unknown): Json {
  if (typeof v === "object" && v !== null && !Array.isArray(v)) return v as Json;
  return {};
}

function numList(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length === 0 || !v.every((x) => typeof x === "number")) return null;
  return v as number[];
}

function present(body: Body, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined;
}

function pyFloat(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n)) return `${n < 0 ? "-" : ""}${Math.abs(n)}.0`;
  return String(n);
}

function pyBound(n: number): string {
  return String(n);
}

/** Python 3 round: half to even, on the IEEE product n * 10**digits. */
function pythonRound(value: number, ndigits = 0): number {
  if (!Number.isFinite(value)) return value;
  const sign = value < 0 ? -1 : 1;
  const scaled = Math.abs(value) * 10 ** ndigits;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  let rounded: number;
  if (diff > 0.5) rounded = floor + 1;
  else if (diff < 0.5) rounded = floor;
  else rounded = floor % 2 === 0 ? floor : floor + 1;
  const out = (sign * rounded) / 10 ** ndigits;
  return out === 0 ? 0 : out;
}

function formatFixed(value: number, digits: number): string {
  const rounded = pythonRound(value, digits);
  const sign = rounded < 0 ? "-" : "";
  const abs = Math.abs(rounded);
  if (digits <= 0) return sign + String(Math.round(abs));
  const text = abs.toFixed(digits);
  return sign + text;
}

function interp(x: number, xp: number[], fp: number[]): number {
  if (x <= xp[0]) return fp[0];
  const last = xp.length - 1;
  if (x >= xp[last]) return fp[last];
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xp[mid] <= x) lo = mid;
    else hi = mid;
  }
  const span = xp[hi] - xp[lo];
  if (span === 0) return fp[lo];
  return fp[lo] + ((x - xp[lo]) * (fp[hi] - fp[lo])) / span;
}

function pyList(items: string[]): string {
  return `[${items.map((s) => `'${s}'`).join(", ")}]`;
}

function quoteLit(v: string | number): string {
  return typeof v === "string" ? `'${v}'` : String(v);
}

function literalMessage(allowed: readonly (string | number)[]): string {
  if (allowed.length === 2) return `Giá trị phải là ${quoteLit(allowed[0])} hoặc ${quoteLit(allowed[1])}`;
  const head = allowed.slice(0, -1).map(quoteLit).join(", ");
  return `Giá trị phải là ${head} hoặc ${quoteLit(allowed[allowed.length - 1])}`;
}

interface Bounds {
  gt?: number;
  ge?: number;
  lt?: number;
  le?: number;
}

function checkBounds(field: string, n: number, opts: Bounds): void {
  if (opts.gt !== undefined && !(n > opts.gt)) fail(field, `Giá trị phải lớn hơn ${pyBound(opts.gt)}`);
  if (opts.ge !== undefined && !(n >= opts.ge)) fail(field, `Giá trị phải lớn hơn hoặc bằng ${pyBound(opts.ge)}`);
  if (opts.lt !== undefined && !(n < opts.lt)) fail(field, `Giá trị phải nhỏ hơn ${pyBound(opts.lt)}`);
  if (opts.le !== undefined && !(n <= opts.le)) fail(field, `Giá trị phải nhỏ hơn hoặc bằng ${pyBound(opts.le)}`);
}

function coerceNumber(field: string, raw: unknown, kind: "float" | "lax" | "strict"): number {
  let value = raw;
  if (typeof value === "boolean") {
    if (kind === "strict") fail(field, "Giá trị phải là số nguyên hợp lệ");
    value = value ? 1 : 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "" || !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(trimmed)) {
      fail(
        field,
        kind === "float"
          ? "Giá trị phải là số hợp lệ, không thể phân tích chuỗi thành số"
          : "Giá trị phải là số nguyên hợp lệ, không thể phân tích chuỗi thành số nguyên",
      );
    }
    value = Number(trimmed);
  }
  if (typeof value !== "number" || Number.isNaN(value)) {
    fail(field, kind === "float" ? "Giá trị phải là số hợp lệ" : "Giá trị phải là số nguyên hợp lệ");
  }
  if (kind === "strict" && !Number.isInteger(value)) fail(field, "Giá trị phải là số nguyên hợp lệ");
  if (kind === "lax" && !Number.isInteger(value)) {
    fail(field, "Giá trị phải là số nguyên hợp lệ, số đã cho có phần thập phân");
  }
  return value;
}

function readFloat(body: Body, field: string, opts: Bounds, fallback?: number): number {
  if (!present(body, field)) {
    if (fallback === undefined) failRequired(field);
    return fallback;
  }
  if (body[field] === null) {
    if (fallback === undefined) fail(field, "Giá trị phải là số hợp lệ");
    return fallback;
  }
  const n = coerceNumber(field, body[field], "float");
  checkBounds(field, n, opts);
  return n;
}

function readOptionalFloat(body: Body, field: string, opts: Bounds): number | null {
  if (!present(body, field) || body[field] === null) return null;
  const n = coerceNumber(field, body[field], "float");
  checkBounds(field, n, opts);
  return n;
}

function readInt(body: Body, field: string, opts: Bounds, fallback?: number, strict = false): number {
  if (!present(body, field)) {
    if (fallback === undefined) failRequired(field);
    return fallback;
  }
  if (body[field] === null) fail(field, "Giá trị phải là số nguyên hợp lệ");
  const n = coerceNumber(field, body[field], strict ? "strict" : "lax");
  checkBounds(field, n, opts);
  return n;
}

function readLiteral<T extends string | number>(
  body: Body,
  field: string,
  allowed: readonly T[],
  fallback?: T,
): T {
  if (!present(body, field) || body[field] === null) {
    if (!present(body, field) && fallback !== undefined) return fallback;
    fail(field, literalMessage(allowed));
  }
  let raw = body[field];
  if (typeof allowed[0] === "number" && typeof raw === "string" && /^-?\d+$/.test(raw.trim())) raw = Number(raw.trim());
  if (typeof raw === "boolean" && typeof allowed[0] === "number") raw = raw ? 1 : 0;
  if (!(allowed as readonly unknown[]).includes(raw)) fail(field, literalMessage(allowed));
  return raw as T;
}

function readString(body: Body, field: string, fallback = ""): string {
  if (!present(body, field) || body[field] === null) return fallback;
  const raw = body[field];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  fail(field, "Giá trị phải là chuỗi hợp lệ");
}

function readBool(body: Body, field: string, fallback: boolean): boolean {
  if (!present(body, field) || body[field] === null) return fallback;
  const raw = body[field];
  if (typeof raw === "boolean") return raw;
  if (raw === 1 || raw === "1" || raw === "true" || raw === "True" || raw === "yes" || raw === "Yes") return true;
  if (raw === 0 || raw === "0" || raw === "false" || raw === "False" || raw === "no" || raw === "No") return false;
  fail(field, "Giá trị phải là giá trị boolean hợp lệ");
}

function readList(body: Body, field: string): Body[] {
  if (!present(body, field)) failRequired(field);
  const raw = body[field];
  if (!Array.isArray(raw)) fail(field, "Giá trị phải là danh sách hợp lệ");
  return raw.map((item, index) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      fail(`${field}.${index}`, "Giá trị phải là từ điển (đối tượng) hợp lệ");
    }
    return item as Body;
  });
}

function readRegionEnum(body: Body, fallback?: string): string {
  if (!present(body, fieldName("region"))) {
    if (fallback !== undefined) return fallback;
    failRequired("region");
  }
  return readLiteral(body, "region", REGIONS, fallback as (typeof REGIONS)[number] | undefined);
}

function fieldName(name: string): string {
  return name;
}

function readRegionFree(body: Body): string {
  if (!present(body, "region") || body.region === null) return "vietnam";
  return readString(body, "region", "vietnam");
}

function nestedFloat(item: Body, parent: string, index: number, field: string, opts: Bounds, fallback?: number): number {
  const key = `${parent}.${index}.${field}`;
  if (!present(item, field) || item[field] === null) {
    if (!present(item, field) && fallback !== undefined) return fallback;
    if (item[field] === null || fallback === undefined) fail(key, fallback === undefined && !present(item, field) ? "Trường bắt buộc" : "Giá trị phải là số hợp lệ");
    return fallback as number;
  }
  const n = coerceNumber(key, item[field], "float");
  checkBounds(key, n, opts);
  return n;
}

function nestedInt(item: Body, parent: string, index: number, field: string, opts: Bounds, fallback?: number): number {
  const key = `${parent}.${index}.${field}`;
  if (!present(item, field)) {
    if (fallback === undefined) fail(key, "Trường bắt buộc");
    return fallback;
  }
  const n = coerceNumber(key, item[field], "lax");
  checkBounds(key, n, opts);
  return n;
}

function nestedString(item: Body, parent: string, index: number, field: string, fallback = ""): string {
  if (!present(item, field) || item[field] === null) return fallback;
  const raw = item[field];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  fail(`${parent}.${index}.${field}`, "Giá trị phải là chuỗi hợp lệ");
}

function nestedBool(item: Body, field: string, fallback: boolean): boolean {
  if (!present(item, field) || item[field] === null) return fallback;
  const raw = item[field];
  if (typeof raw === "boolean") return raw;
  if (raw === 1 || raw === 0) return raw === 1;
  return fallback;
}

function indexOfSize(size: number): number {
  for (let i = 0; i < SIZES.length; i += 1) if (SIZES[i] === size) return i;
  return -1;
}

function nextOf(ratings: number[], minA: number): number {
  const all = [...ratings].sort((a, b) => a - b);
  for (const rating of all) if (rating >= minA) return rating;
  return all[all.length - 1];
}

interface Adapter {
  voltageLv: number;
  voltagePhase: number;
  designAmbientAir: number;
  cableSizingStandard: string;
  wiringStandard: string;
  protectionStandard: string;
  authority: string;
  sizes: number[];
  cableTypes(): Record<string, string>;
  methods(): Record<string, string>;
  current(cableType: string, method: string, size: number): number;
  ambient(cableType: string, temp: number): number;
  grouping(numCircuits: number, touching: boolean): number;
  voltageDropMv(cableType: string, size: number, phases: number): number;
  voltageDropLimit(circuitType: string): number;
  earth(phaseMm2: number): number;
  protection(minA: number): number;
  compliance(checkName: string, passed: boolean, details: string): string;
}

function resolveMethod(adapter: Adapter, cableType: string, method: string): string {
  const probe = adapter.sizes[0];
  try {
    adapter.current(cableType, method, probe);
    return method;
  } catch (error) {
    if (!(error instanceof RatingError)) throw error;
  }
  for (const candidate of Object.keys(adapter.methods())) {
    try {
      adapter.current(cableType, candidate, probe);
      return candidate;
    } catch (error) {
      if (!(error instanceof RatingError)) throw error;
    }
  }
  return method;
}

const GCC_MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63];
const GCC_MCCB = [63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];
const EU_MCB = GCC_MCB;
const EU_MCCB = GCC_MCCB;
const IN_MCB = [6, 10, 16, 20, 25, 32, 40, 50, 63];
const IN_MCCB = [63, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600];
const AU_MCB = [6, 10, 16, 20, 25, 32, 40, 50, 63];
const AU_MCCB = [63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200];

const EUROPE_XLPE_EXTRA: Record<string, number[]> = {
  A2: [16.5, 23, 30, 38, 51, 69, 90, 111, 133, 168, 203, 234, 268, 305, 358, 410, 481, 640],
  D2: [26, 35, 46, 57, 76, 99, 128, 157, 188, 237, 285, 330, 376, 430, 505, 580, 686, 924],
  F: [33, 44, 59, 73, 99, 132, 171, 210, 255, 326, 395, 456, 521, 595, 700, 804, 960, 1289],
};
const EUROPE_PVC: Record<string, number[]> = {
  A1: [13.5, 18, 24, 31, 42, 56, 73, 89, 108, 136, 164, 188, 216, 245, 286, 328, 382, 508],
  B1: [15.5, 21, 28, 36, 50, 68, 89, 110, 134, 171, 207, 239, 275, 314, 370, 424, 500, 668],
  B2: [17.5, 24, 32, 40, 54, 73, 95, 117, 141, 179, 216, 249, 285, 324, 380, 435, 511, 681],
  C: [19.5, 27, 36, 46, 63, 85, 110, 135, 163, 207, 250, 288, 330, 376, 442, 507, 600, 800],
  D1: [22, 29, 38, 47, 63, 83, 107, 130, 154, 194, 233, 269, 306, 349, 408, 466, 551, 741],
  E: [22, 30, 40, 51, 70, 94, 119, 147, 179, 229, 278, 322, 371, 424, 500, 576, 690, 930],
};
const EUROPE_XLPE_CA_T = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80];
const EUROPE_XLPE_CA_F = [1.15, 1.12, 1.08, 1.04, 1, 0.96, 0.91, 0.87, 0.82, 0.76, 0.71, 0.65, 0.58, 0.5, 0.41];
const EUROPE_PVC_CA_T = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
const EUROPE_PVC_CA_F = [1.22, 1.17, 1.12, 1.06, 1, 0.94, 0.87, 0.79, 0.71, 0.61, 0.5];
const EUROPE_CG_N = [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 16, 20];
const EUROPE_CG_T = [1, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5, 0.45, 0.41, 0.38];
const EUROPE_CG_S = [1, 0.88, 0.82, 0.77, 0.73, 0.72, 0.72, 0.71, 0.7, 0.7, 0.7, 0.7];
const EUROPE_VD_XLPE = [29, 18, 11, 7.3, 4.4, 2.8, 1.75, 1.25, 0.93, 0.63, 0.47, 0.37, 0.3, 0.24, 0.19, 0.15, 0.12, 0.077];
const EUROPE_VD_PVC = [31, 19, 12, 7.9, 4.7, 3, 1.85, 1.32, 0.98, 0.67, 0.49, 0.39, 0.31, 0.25, 0.2, 0.16, 0.12, 0.079];
const EUROPE_CPC_LINE = [1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
const EUROPE_CPC_MIN = [1, 1, 1, 1.5, 2.5, 4, 6, 10, 16, 16, 35, 50, 70, 70, 95, 120, 150];

const INDIA_PVC: Record<string, number[]> = {
  D: [22, 30, 40, 50, 67, 88, 112, 136, 163, 207, 249, 289, 328, 374, 438, 503, 587, 782],
  B: [16, 22, 29, 37, 49, 64, 83, 101, 122, 155, 187, 217, 248, 283, 333, 382, 446, 594],
};
const INDIA_XLPE_KEY: Record<string, string> = {
  D: "in_ground_30C",
  B: "on_tray_45C",
  C: "clipped_direct_45C",
  A: "in_conduit_45C",
};
const INDIA_XLPE_CA_T = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const INDIA_XLPE_CA_F = [1.13, 1.09, 1.05, 1.02, 1, 0.96, 0.91, 0.87, 0.82, 0.76];
const INDIA_PVC_CA_T = [25, 30, 35, 40, 45, 50, 55];
const INDIA_PVC_CA_F = [1.19, 1.14, 1.09, 1.04, 1, 0.94, 0.87];
const INDIA_CG_N = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const INDIA_CG_T = [1, 0.8, 0.7, 0.65, 0.6, 0.57, 0.52, 0.49, 0.46];
const INDIA_CG_TRAY = [1, 0.88, 0.77, 0.7, 0.66, 0.62, 0.58, 0.55, 0.52];
const INDIA_VD_3 = [29, 18, 11, 7.5, 4.5, 2.85, 1.8, 1.28, 0.95, 0.65, 0.48, 0.38, 0.31, 0.25, 0.19, 0.15, 0.12, 0.077];
const INDIA_VD_1 = [50, 31, 19, 13, 7.8, 4.9, 3.1, 2.2, 1.65, 1.12, 0.83, 0.65, 0.54, 0.43, 0.33, 0.26, 0.2, 0.13];
const INDIA_CPC_LINE = EUROPE_CPC_LINE;
const INDIA_CPC_MIN = [1.5, 1.5, 1.5, 2.5, 4, 6, 10, 16, 16, 25, 35, 50, 70, 70, 95, 120, 150];

const AU_X90_KEY: Record<string, string> = {
  col_6: "in_conduit_in_wall_col6",
  col_9: "direct_buried_col9",
  col_13: "buried_in_conduit_col13",
  col_22: "clipped_flat_col22",
  col_23: "on_tray_col23",
  col_24: "free_air_col24",
};
const AU_V75: Record<string, number[]> = {
  col_6: [12, 17, 22, 29, 39, 53, 68, 83, 100, 127, 153, 177, 202, 230, 272, 313, 368, 492],
  col_9: [23, 31, 41, 51, 68, 89, 114, 139, 167, 213, 256, 296, 337, 386, 454, 522, 611, 818],
  col_13: [19, 26, 34, 43, 58, 76, 97, 118, 142, 181, 218, 252, 287, 328, 386, 444, 521, 697],
  col_22: [19, 26, 34, 43, 58, 77, 99, 121, 147, 187, 226, 262, 300, 344, 407, 469, 551, 739],
  col_23: [21, 28, 38, 47, 63, 84, 108, 132, 160, 205, 247, 286, 327, 375, 444, 511, 601, 805],
};
const AU_V75_CA_T = [20, 25, 30, 35, 40, 45, 50, 55];
const AU_V75_CA_F = [1.2, 1.15, 1.1, 1.05, 1, 0.94, 0.87, 0.79];
const AU_VD_V75 = [30.3, 18.2, 11.4, 7.64, 4.55, 2.89, 1.82, 1.3, 0.96, 0.66, 0.48, 0.38, 0.31, 0.25, 0.196, 0.157, 0.122, 0.079];
const AU_CPC_LINE = EUROPE_CPC_LINE;
const AU_CPC_MIN = [1.5, 1.5, 1.5, 2.5, 4, 4, 6, 10, 16, 25, 35, 50, 70, 70, 95, 120, 150];

function tableAt(table: number[] | undefined, size: number, message: string): number {
  if (!table) throw new RatingError(message);
  const idx = indexOfSize(size);
  if (idx < 0 || idx >= table.length) throw new RatingError(message);
  return table[idx];
}

function gccAdapter(subAuthority: string): Adapter {
  const sub = subAuthority.toLowerCase();
  const names: Record<string, string> = {
    dewa: "DEWA (Dubai Electricity and Water Authority)",
    addc: "ADDC (Abu Dhabi Distribution Company)",
    kahramaa: "KAHRAMAA (Qatar General Electricity & Water Corporation)",
    sec: "SEC (Saudi Electricity Company) / SBC",
    mew: "MEW (Ministry of Electricity & Water, Kuwait)",
  };
  const methods: Record<string, string> = {
    A1: "Dây bọc trong ống đặt trong tường cách nhiệt",
    A2: "Dây bọc trong ống đặt trong tường gạch/xây",
    B1: "Dây bọc trong ống gắn trên tường hoặc trần (ống nổi)",
    B2: "Dây bọc trong máng cáp gắn trên tường",
    C: "Kẹp trực tiếp lên bề mặt (kẹp trên thang/khay cáp)",
    D1: "Trong cống ngầm (chôn dưới đất trong ống/ống bọc)",
    D2: "Chôn trực tiếp xuống đất",
    E: "Trên khay cáp có đục lỗ (nằm ngang, một lớp)",
    F: "Trên khay cáp (đặt dọc)",
  };
  const wiring = "BS 7671:2018 (IEE Wiring Regulations 18th Edition)";
  return {
    voltageLv: 400,
    voltagePhase: 230,
    designAmbientAir: 50,
    cableSizingStandard: "BS 7671:2018+A2:2022 Table 4D5A (XLPE) / 4D2A (PVC)",
    wiringStandard: wiring,
    protectionStandard: "BS EN 60898 (MCB) / BS EN 60947-2 (MCCB) / IEC 60947",
    authority: names[sub] ?? "Cơ quan GCC",
    sizes: numList(rec(gcc.current_ratings_xlpe_cu_multicore).sizes_mm2) ?? SIZES,
    cableTypes: () => ({
      XLPE_CU: "Đồng XLPE/SWA/PVC — BS 5467 (ưu tiên cho khu vực GCC, cáp bọc giáp)",
      PVC_CU: "Đồng PVC/SWA/PVC — BS 6346",
      XLPE_AL: "Nhôm XLPE/SWA/PVC — BS 5467 (chỉ dùng cho đường cấp nguồn trung thế)",
    }),
    methods: () => methods,
    current(cableType, method, size) {
      const key = method.toUpperCase();
      const block = cableType.toUpperCase().includes("XLPE")
        ? rec(gcc.current_ratings_xlpe_cu_multicore)
        : rec(gcc.current_ratings_pvc_cu_multicore);
      const ratings = numList(block[`method_${key}`]);
      const sizes = numList(block.sizes_mm2) ?? SIZES;
      if (ratings) return interp(size, sizes, ratings);
      throw new RatingError(`Phương pháp lắp đặt không hợp lệ '${key}'. Chọn một trong: ${pyList(Object.keys(methods))}`);
    },
    ambient(cableType, temp) {
      const block = cableType.toUpperCase().includes("XLPE")
        ? rec(gcc.ambient_temp_correction_xlpe)
        : rec(gcc.ambient_temp_correction_pvc);
      const temps = numList(block.temperatures);
      const factors = numList(block.factors);
      if (!temps || !factors) throw new RatingError("Thiếu bảng hệ số hiệu chỉnh nhiệt độ môi trường");
      return interp(temp, temps, factors);
    },
    grouping(numCircuits, touching) {
      const block = rec(gcc.grouping_correction_factors);
      const counts = numList(block.num_circuits);
      const factors = numList(touching ? block.factors_touching : block.factors_spaced);
      if (!counts || !factors) throw new RatingError("Thiếu bảng hệ số tổ chức dây");
      return interp(numCircuits, counts, factors);
    },
    voltageDropMv(cableType, size, phases) {
      const block = cableType.toUpperCase().includes("XLPE")
        ? rec(gcc.voltage_drop_xlpe_cu_mv_per_am)
        : rec(gcc.voltage_drop_pvc_cu_mv_per_am);
      const sizes = numList(block.sizes_mm2) ?? SIZES;
      const vd3 = numList(block.total_mv_am_3ph);
      if (!vd3) throw new RatingError("Thiếu bảng sụt áp");
      let mv = interp(size, sizes, vd3);
      if (phases === 1) mv *= 2 / Math.sqrt(3);
      return mv;
    },
    voltageDropLimit(circuitType) {
      const limits = rec(gcc.voltage_drop_limits);
      const jsonKey = sub !== "general" && sub !== "" ? `gcc_${sub}` : "general_bs7671";
      const chosen = rec(limits[jsonKey] ?? limits.general_bs7671);
      const ct = circuitType.toLowerCase();
      if (ct === "lighting" && typeof chosen.lighting === "number") return chosen.lighting;
      if ((ct === "power" || ct === "general") && typeof chosen.power === "number") return chosen.power;
      if (ct === "lighting") return sub === "sec" ? 2.5 : 3;
      if (sub === "dewa" || sub === "sec") return 4;
      return 5;
    },
    earth(phaseMm2) {
      const block = rec(gcc.earthing_conductor_sizes);
      const line = numList(block.line_conductor_mm2) ?? EUROPE_CPC_LINE;
      const min = numList(block.min_cpc_mm2) ?? EUROPE_CPC_MIN;
      return interp(phaseMm2, line, min);
    },
    protection: (minA) => nextOf([...GCC_MCB, ...GCC_MCCB], minA),
    compliance(checkName, passed, details) {
      const status = passed ? "✅ TUÂN THỦ" : "❌ KHÔNG TUÂN THỦ";
      return `${status} | ${checkName}\n  Tiêu chuẩn: ${wiring}\n  Cơ quan quản lý: ${names[sub] ?? "Cơ quan GCC"}\n  Chi tiết: ${details}`;
    },
  };
}

function europeXlpeRow(method: string): number[] | null {
  return numList(rec(europe.current_ratings_xlpe_cu_multicore)[`method_${method}`]) ?? EUROPE_XLPE_EXTRA[method] ?? null;
}

function europeAdapter(country: string): Adapter {
  const code = country.toLowerCase();
  const methods: Record<string, string> = {
    A1: "Trong ống đặt trong tường cách nhiệt (trường hợp xấu nhất)",
    A2: "Trong ống đặt trong tường gạch/xây",
    B1: "Trong ống gắn trên tường / trần (ống nổi)",
    B2: "Trong máng cáp gắn trên tường",
    C: "Kẹp trực tiếp lên bề mặt",
    D1: "Ngầm trong ống/đường ống",
    D2: "Chôn trực tiếp",
    E: "Trong không khí tự do / khay cáp (nằm ngang)",
    F: "Trên khay cáp (đặt dọc)",
  };
  const wiring = "BS 7671:2018+A2:2022 (IEE Wiring Regulations 18th Edition)";
  const standardName = "BS 7671:2018+A2:2022 (18th Edition)";
  return {
    voltageLv: 400,
    voltagePhase: 230,
    designAmbientAir: 30,
    cableSizingStandard: "BS 7671:2018+A2:2022 Appendix 4 (Table 4D5A XLPE / 4D2A PVC)",
    wiringStandard: wiring,
    protectionStandard: "BS EN 60898 (MCB) / BS EN 60947-2 (MCCB)",
    authority: standardName,
    sizes: SIZES,
    cableTypes: () => ({
      XLPE_CU: "Đồng XLPE/SWA/PVC — BS 5467 / BS 6724 / BS 7846",
      PVC_CU: "Đồng PVC/SWA/PVC — BS 6346",
      FP200: "Cáp chống cháy — BS 7629-1 / BS EN 50200",
    }),
    methods: () => methods,
    current(cableType, method, size) {
      const key = method.toUpperCase();
      const table = cableType.toUpperCase().includes("XLPE") ? europeXlpeRow(key) : EUROPE_PVC[key];
      if (!table) {
        const keys = cableType.toUpperCase().includes("XLPE")
          ? [...Object.keys(rec(europe.current_ratings_xlpe_cu_multicore)).filter((k) => k.startsWith("method_")).map((k) => k.slice(7)), ...Object.keys(EUROPE_XLPE_EXTRA)]
          : Object.keys(EUROPE_PVC);
        throw new RatingError(`Phương pháp lắp đặt không được nhận diện '${key}'. Các lựa chọn: ${pyList(keys)}`);
      }
      const idx = indexOfSize(size);
      if (idx < 0) throw new RatingError(`${size} không có trong danh sách`);
      return table[idx];
    },
    ambient(cableType, temp) {
      if (cableType.toUpperCase().includes("XLPE")) return interp(temp, EUROPE_XLPE_CA_T, EUROPE_XLPE_CA_F);
      return interp(temp, EUROPE_PVC_CA_T, EUROPE_PVC_CA_F);
    },
    grouping(numCircuits, touching) {
      return interp(numCircuits, EUROPE_CG_N, touching ? EUROPE_CG_T : EUROPE_CG_S);
    },
    voltageDropMv(cableType, size, phases) {
      const table = cableType.toUpperCase().includes("XLPE") ? EUROPE_VD_XLPE : EUROPE_VD_PVC;
      let mv = interp(size, SIZES, table);
      if (phases === 1) mv *= 2 / Math.sqrt(3);
      return mv;
    },
    voltageDropLimit: (circuitType) => (circuitType.toLowerCase() === "lighting" ? 3 : 5),
    earth: (phaseMm2) => interp(phaseMm2, EUROPE_CPC_LINE, EUROPE_CPC_MIN),
    protection: (minA) => nextOf([...EU_MCB, ...EU_MCCB], minA),
    compliance(checkName, passed, details) {
      const status = passed ? "✅ TUÂN THỦ" : "❌ KHÔNG TUÂN THỦ";
      return `${status} | ${checkName}\n  Tiêu chuẩn: ${wiring}\n  Quốc gia: ${code.toUpperCase()}\n  Chi tiết: ${details}`;
    },
  };
}

function pyTitle(value: string): string {
  return value.replace(/[A-Za-z]+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

function indiaAdapter(state: string): Adapter {
  const methods: Record<string, string> = {
    A: "Bọc trong ống (âm hoặc nổi)",
    B: "Trên khay cáp có đục lỗ hoặc giá thang",
    C: "Kẹp trực tiếp lên tường/kết cấu",
    D: "Chôn dưới đất (trực tiếp) hoặc trong cống",
  };
  const wiring = "IS 732:2019 (Code of Practice for Electrical Wiring Installations)";
  const xlpe = rec(india.current_ratings_xlpe_cu_3_5core);
  return {
    voltageLv: 415,
    voltagePhase: 240,
    designAmbientAir: 45,
    cableSizingStandard: "IS 3961:2011 / IS 7098 Part 1 (XLPE FRLS)",
    wiringStandard: wiring,
    protectionStandard: "IS 8828 (MCB) / IS 13947-2 (MCCB) / IS 2516 (ACB)",
    authority: "IS 3961:2011 / IS 732:2019 / IS 7098 (XLPE)",
    sizes: SIZES,
    cableTypes: () => ({
      XLPE_FRLS_CU: "Đồng XLPE/FRLS/SWA (3.5 ruột) — IS 7098 Phần 1 [BẮT BUỘC trong công trình]",
      PVC_FRLS_CU: "Đồng PVC/FRLS/SWA (3.5 ruột) — IS 1554 Phần 1",
      XLPE_AL: "Nhôm XLPE/FRLS/SWA — IS 7098 Phần 2",
    }),
    methods: () => methods,
    current(cableType, method, size) {
      const key = method.toUpperCase();
      const xlpeCable = cableType.toUpperCase().includes("XLPE");
      const table = xlpeCable ? numList(xlpe[INDIA_XLPE_KEY[key] ?? ""]) : INDIA_PVC[key];
      if (!table) {
        throw new RatingError(`Phương pháp '${key}' không khả dụng. Sử dụng: ${pyList(Object.keys(xlpeCable ? INDIA_XLPE_KEY : INDIA_PVC))}`);
      }
      const idx = indexOfSize(size);
      if (idx < 0) throw new RatingError(`Tiết diện ${size}mm² không phải tiêu chuẩn. Sử dụng: ${SIZES}`);
      return table[idx];
    },
    ambient(cableType, temp) {
      if (cableType.toUpperCase().includes("XLPE")) return interp(temp, INDIA_XLPE_CA_T, INDIA_XLPE_CA_F);
      return interp(temp, INDIA_PVC_CA_T, INDIA_PVC_CA_F);
    },
    grouping(numCircuits, touching) {
      return interp(numCircuits, INDIA_CG_N, touching ? INDIA_CG_T : INDIA_CG_TRAY);
    },
    voltageDropMv(_cableType, size, phases) {
      return interp(size, SIZES, phases === 1 ? INDIA_VD_1 : INDIA_VD_3);
    },
    voltageDropLimit: (circuitType) => (circuitType.toLowerCase() === "lighting" ? 2.5 : 5),
    earth: (phaseMm2) => interp(phaseMm2, INDIA_CPC_LINE, INDIA_CPC_MIN),
    protection: (minA) => nextOf([...IN_MCB, ...IN_MCCB], minA),
    compliance(checkName, passed, details) {
      const status = passed ? "✅ TUÂN THỦ" : "❌ KHÔNG TUÂN THỦ";
      return `${status} | ${checkName}\n  Tiêu chuẩn: ${wiring}\n  DISCOM: MSEDCL | Bang: ${pyTitle(state)}\n  Chi tiết: ${details}\n  Ghi chú: Cáp FRLS là bắt buộc theo NBC 2016 Phần 4 Điều 4.12.1`;
    },
  };
}

function australiaAdapter(state: string): Adapter {
  const methods: Record<string, string> = {
    col_6: "Trong ống trong tường/trần (Bảng 1, Cột 6)",
    col_9: "Chôn trực tiếp xuống đất (Bảng 3, Cột 9)",
    col_13: "Chôn trong ống (Bảng 3, Cột 13)",
    col_22: "Kẹp lên bề mặt phẳng, nằm ngang (Bảng 7, Cột 22)",
    col_23: "Trên khay có đục lỗ, một lớp (Bảng 7, Cột 23)",
    col_24: "Trong không khí tự do, cáp sát nhau (Bảng 7, Cột 24)",
  };
  const stateNames: Record<string, string> = { nsw: "NSW", vic: "VIC", qld: "QLD", sa: "SA", wa: "WA", tas: "TAS" };
  const code = state.toLowerCase();
  const x90 = rec(australia.current_ratings_x90_cu_multicore);
  const x90Ca = rec(australia.ambient_temp_correction_x90);
  const route = rec(australia.route_spacing_factors);
  const vd = rec(australia.voltage_drop_x90_cu_mv_per_am);
  const wiring = "AS/NZS 3000:2018 (Wiring Rules)";
  const cableStandard = "AS/NZS 3008.1.1:2017 (Electrical Installations — Selection of Cables)";
  return {
    voltageLv: 400,
    voltagePhase: 230,
    designAmbientAir: 40,
    cableSizingStandard: cableStandard,
    wiringStandard: wiring,
    protectionStandard: "AS/NZS 3111 (MCB) / AS 60947-2 (MCCB)",
    authority: "AS/NZS 3008.1.1:2017 / AS/NZS 3000:2018",
    sizes: SIZES,
    cableTypes: () => ({
      X90_CU: "Đồng nhiều ruột X-90 XLPE — AS/NZS 5000.1 (ưu tiên cho phân phối hạ áp)",
      V75_CU: "Đồng nhiều ruột V-75 PVC — AS/NZS 5000.1",
      X90_AL: "Nhôm X-90 XLPE — AS/NZS 5000.1",
    }),
    methods: () => methods,
    current(cableType, method, size) {
      const key = method.toLowerCase();
      const upper = cableType.toUpperCase();
      const x90Cable = upper.includes("X90") || upper.includes("XLPE");
      const table = x90Cable ? numList(x90[AU_X90_KEY[key] ?? ""]) : AU_V75[key];
      if (!table) {
        throw new RatingError(`Không tìm thấy phương pháp '${key}'. Các lựa chọn: ${pyList(Object.keys(x90Cable ? AU_X90_KEY : AU_V75))}`);
      }
      return tableAt(table, size, `Tiết diện ${size}mm² không phải tiêu chuẩn.`);
    },
    ambient(cableType, temp) {
      const upper = cableType.toUpperCase();
      if (upper.includes("X90") || upper.includes("XLPE")) {
        const temps = numList(x90Ca.temperatures_air) ?? [20, 25, 30, 35, 40, 45, 50, 55, 60, 65];
        const factors = numList(x90Ca.factors_air) ?? [1.15, 1.11, 1.07, 1.03, 1, 0.96, 0.91, 0.87, 0.82, 0.76];
        return interp(temp, temps, factors);
      }
      return interp(temp, AU_V75_CA_T, AU_V75_CA_F);
    },
    grouping(numCircuits) {
      const counts = numList(route.num_circuits) ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 16, 20];
      const factors = numList(route.factors_flat_touching) ?? [1, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5, 0.45, 0.41, 0.38];
      return interp(numCircuits, counts, factors);
    },
    voltageDropMv(cableType, size, phases) {
      const upper = cableType.toUpperCase();
      if (upper.includes("X90") || upper.includes("XLPE")) {
        const sizes = numList(vd.sizes_mm2) ?? SIZES;
        const table = phases === 3 ? numList(vd.mv_am_3phase) : numList(vd.mv_am_1phase);
        if (!table) throw new RatingError("Thiếu bảng sụt áp AS/NZS");
        return interp(size, sizes, table);
      }
      return interp(size, SIZES, AU_VD_V75);
    },
    voltageDropLimit: () => 5,
    earth: (phaseMm2) => interp(phaseMm2, AU_CPC_LINE, AU_CPC_MIN),
    protection: (minA) => nextOf([...AU_MCB, ...AU_MCCB], minA),
    compliance(checkName, passed, details) {
      const status = passed ? "✅ TUÂN THỦ" : "❌ KHÔNG TUÂN THỦ";
      return `${status} | ${checkName}\n  Tiêu chuẩn: ${wiring}\n  Lựa chọn cáp: ${cableStandard}\n  Bang: ${stateNames[code] ?? code.toUpperCase()}\n  Chi tiết: ${details}`;
    },
  };
}

function adapterFor(region: string, sub = ""): Adapter {
  const r = region.toLowerCase().trim();
  if (r === "vietnam") return {
    ...europeAdapter("vietnam"), voltageLv: 380, voltagePhase: 220,
    authority: "Việt Nam — tính sơ bộ theo BS 7671 / IEC",
    cableSizingStandard: "Việt Nam — bảng tham khảo BS 7671; dùng công cụ Điện Việt Nam để tính theo dữ liệu TCVN đã đối chiếu",
    wiringStandard: "Việt Nam — tham khảo BS 7671 / IEC 60364, chưa xác nhận toàn bộ TCVN",
    compliance: (name, passed, details) => `${passed ? "ĐẠT" : "KHÔNG ĐẠT"} kiểm tra sơ bộ | ${name} | Việt Nam — tham khảo BS 7671 / IEC 60364, chưa xác nhận toàn bộ TCVN | ${details}`,
  };
  if (r === "gcc") return gccAdapter(sub || "general");
  if (r === "europe") return europeAdapter(sub || "uk");
  if (r === "india") return indiaAdapter(sub || "maharashtra");
  if (r === "australia") return australiaAdapter(sub || "nsw");
  throw new CalcError(`Khu vực không hợp lệ '${region}'. Khu vực hỗ trợ: 'vietnam', 'gcc', 'europe', 'india', 'australia'`, 422);
}

/** Only offer methods with an actual rating column for the selected cable. */
export function electricalInstallationMethods(region: string, cableType: string): { value: string; label: string }[] {
  const adapter = adapterFor(region);
  const effectiveCable = normaliseAustralia(region, "C", cableType)[1];
  return Object.entries(adapter.methods()).filter(([method]) => {
    try { return adapter.current(effectiveCable, method, adapter.sizes[0]) > 0; }
    catch { return false; }
  }).map(([value, label]) => ({ value, label: `${value} — ${label}` }));
}

const AU_METHOD: Record<string, string> = {
  A1: "col_6", A2: "col_6", B1: "col_6", B2: "col_6",
  C: "col_22", D1: "col_13", D2: "col_9", E: "col_23", F: "col_24",
};
const AU_CABLE: Record<string, string> = { XLPE_CU: "X90_CU", PVC_CU: "V75_CU", XLPE_AL: "X90_AL" };

function normaliseAustralia(region: string, method: string, cable: string): [string, string] {
  if (region.toLowerCase() === "australia") {
    return [AU_METHOD[method.toUpperCase()] ?? method, AU_CABLE[cable.toUpperCase()] ?? cable];
  }
  return [method, cable];
}

function rethrow(error: unknown): never {
  if (error instanceof CalcError) throw error;
  if (error instanceof RatingError) throw new CalcError(error.message, 422);
  throw error;
}

function sizeText(size: number): string {
  return String(size);
}

function adiabaticK(cableType: string): number {
  const ct = cableType.toUpperCase();
  if (ct.includes("AL")) return ct.includes("XLPE") || ct.includes("X90") ? 94 : 76;
  if (ct.includes("PVC")) return 115;
  return 143;
}

export interface CableSizingResult {
  status: "success";
  region: string;
  standard: string;
  authority: string;
  project_name: string;
  circuit_from: string;
  circuit_to: string;
  load_kw: number;
  power_factor: number;
  phases: number;
  supply_voltage_v: number;
  design_current_ib_a: number;
  cable_type: string;
  cable_type_description: string;
  installation_method: string;
  installation_method_description: string;
  selected_size_mm2: number;
  tabulated_rating_it_a: number;
  ambient_temp_c: number;
  ca_factor: number;
  num_grouped_circuits: number;
  cg_factor: number;
  derated_rating_iz_a: number;
  cable_length_m: number;
  voltage_drop_mv: number;
  voltage_drop_pct: number;
  voltage_drop_limit_pct: number;
  voltage_drop_pass: boolean;
  protection_device_a: number;
  protection_standard: string;
  earth_conductor_mm2: number;
  earthing_standard: string;
  fault_level_ka: number | null;
  min_cpc_adiabatic_mm2: number | null;
  fault_protection_pass: boolean | null;
  current_check_pass: boolean;
  overall_compliant: boolean;
  compliance_statements: string[];
  warnings: string[];
  calculation_summary: string;
}

function buildCableSummary(res: CableSizingResult): string {
  const lines = [
    "═══════════════════════════════════════════════════════════",
    "  TRANG TÍNH CHỌN TIẾT DIỆN CÁP",
    `  Tiêu chuẩn: ${res.standard}`,
    `  Cơ quan quản lý: ${res.authority}`,
  ];
  if (res.project_name) lines.push(`  Dự án: ${res.project_name}`);
  if (res.circuit_from || res.circuit_to) lines.push(`  Mạch: ${res.circuit_from} → ${res.circuit_to}`);
  lines.push(
    "───────────────────────────────────────────────────────────",
    `  Tải: ${pyFloat(res.load_kw)} kW  |  PF: ${pyFloat(res.power_factor)}  |  Điện áp: ${res.supply_voltage_v}V ${res.phases === 3 ? "3 pha" : "1 pha"}`,
    `  Dòng thiết kế (Ib): ${pyFloat(res.design_current_ib_a)} A`,
    "───────────────────────────────────────────────────────────",
    `  Cáp: ${sizeText(res.selected_size_mm2)}mm² — ${res.cable_type_description}`,
    `  Phương pháp lắp đặt: ${res.installation_method_description}`,
    `  Nhiệt độ môi trường: ${pyFloat(res.ambient_temp_c)}°C  |  Ca = ${pyFloat(res.ca_factor)}`,
    `  Số mạch ghép nhóm: ${res.num_grouped_circuits}  |  Cg = ${pyFloat(res.cg_factor)}`,
    `  Định mức tra bảng (It): ${pyFloat(res.tabulated_rating_it_a)} A`,
    `  Định mức sau hiệu chỉnh (Iz): ${pyFloat(res.derated_rating_iz_a)} A  ${res.current_check_pass ? "✅" : "❌"} ${res.current_check_pass ? "≥" : "<"} Ib`,
    "───────────────────────────────────────────────────────────",
    `  Chiều dài cáp: ${pyFloat(res.cable_length_m)} m`,
    `  Sụt áp: ${pyFloat(res.voltage_drop_pct)}% (${formatFixed(res.voltage_drop_mv, 0)} mV)  ${res.voltage_drop_pass ? "✅" : "❌"} ${res.voltage_drop_pass ? "≤" : ">"} giới hạn ${pyFloat(res.voltage_drop_limit_pct)}%`,
    "───────────────────────────────────────────────────────────",
    `  Thiết bị bảo vệ: ${formatFixed(res.protection_device_a, 0)}A  (${res.protection_standard})`,
    `  Dây tiếp đất: ${pyFloat(res.earth_conductor_mm2)}mm²  (${res.earthing_standard})`,
  );
  if (res.fault_level_ka) {
    lines.push(`  Mức dòng ngắn mạch: ${pyFloat(res.fault_level_ka)}kA  |  CPC nhỏ nhất: ${pyFloat(res.min_cpc_adiabatic_mm2 ?? 0)}mm²  ${res.fault_protection_pass ? "✅" : "❌"}`);
  }
  lines.push(
    "═══════════════════════════════════════════════════════════",
    `  TỔNG THỂ: ${res.overall_compliant ? "✅ TUÂN THỦ" : "❌ KHÔNG TUÂN THỦ"} với ${res.standard}`,
    "═══════════════════════════════════════════════════════════",
  );
  if (res.warnings.length) {
    lines.push("\n  CẢNH BÁO:");
    for (const warning of res.warnings) lines.push(`  ${warning}`);
  }
  return lines.join("\n");
}

export function cableSizing(body: Body): CableSizingResult {
  try {
    const region = readRegionEnum(body, "vietnam");
    const subRegion = readString(body, "sub_region", "");
    const loadKw = readFloat(body, "load_kw", { gt: 0, le: 10000 });
    const powerFactor = readFloat(body, "power_factor", { ge: 0.1, le: 1 }, 0.85);
    const phases = readLiteral(body, "phases", [1, 3] as const, 3);
    const voltageOverride = readOptionalFloat(body, "voltage_v", {});
    let cableType = readString(body, "cable_type", "XLPE_CU");
    let methodIn = readString(body, "installation_method", "C");
    const lengthM = readFloat(body, "cable_length_m", { gt: 0, le: 10000 });
    const runs = readInt(body, "number_of_runs", { ge: 1, le: 10 }, 1);
    const ambientIn = readOptionalFloat(body, "ambient_temp_c", {});
    const grouped = readInt(body, "num_grouped_circuits", { ge: 1, le: 50 }, 1);
    const touching = readBool(body, "cables_touching", true);
    const circuitType = readLiteral(body, "circuit_type", ["power", "lighting"] as const, "power");
    const demand = readFloat(body, "demand_factor", { ge: 0.1, le: 1 }, 1);
    const projectName = readString(body, "project_name", "");
    const circuitFrom = readString(body, "circuit_from", "");
    const circuitTo = readString(body, "circuit_to", "");
    const faultKa = readOptionalFloat(body, "fault_level_ka", { ge: 0, le: 100 });
    const protectionTime = readFloat(body, "protection_time_s", { ge: 0.001, le: 5 }, 0.4);
    [methodIn, cableType] = normaliseAustralia(region, methodIn, cableType);

    const adapter = adapterFor(region, subRegion);
    const method = resolveMethod(adapter, cableType, methodIn);
    const voltage = voltageOverride ?? (phases === 3 ? adapter.voltageLv : adapter.voltagePhase);
    const ib = phases === 3
      ? (loadKw * 1000 * demand) / (Math.sqrt(3) * voltage * powerFactor)
      : (loadKw * 1000 * demand) / (voltage * powerFactor);
    const ibPerRun = ib / Math.max(runs, 1);
    const ambient = ambientIn ?? adapter.designAmbientAir;
    const ca = adapter.ambient(cableType, ambient);
    const cg = adapter.grouping(grouped, touching);
    const warnings: string[] = [];

    const ratingOf = (size: number): number | null => {
      try {
        return adapter.current(cableType, method, size);
      } catch (error) {
        if (error instanceof RatingError) return null;
        throw error;
      }
    };

    let selectedSize: number | null = null;
    let selectedIt: number | null = null;
    let selectedIz: number | null = null;
    for (const size of adapter.sizes) {
      const it = ratingOf(size);
      if (it === null) continue;
      const iz = it * ca * cg;
      if (iz >= ibPerRun) {
        selectedSize = size;
        selectedIt = it;
        selectedIz = iz;
        break;
      }
    }
    if (selectedSize === null) {
      for (let i = adapter.sizes.length - 1; i >= 0; i -= 1) {
        const size = adapter.sizes[i];
        const it = ratingOf(size);
        if (it !== null) {
          selectedSize = size;
          selectedIt = it;
          selectedIz = it * ca * cg;
          break;
        }
      }
      warnings.push(
        `⚠️ Dòng thiết kế ${formatFixed(ibPerRun, 1)}A vượt định mức tối đa của cáp. Cân nhắc dùng nhiều đường cáp chạy song song hoặc hệ cáp có định mức cao hơn.`,
      );
    }
    if (selectedSize === null || selectedIt === null || selectedIz === null) {
      throw new CalcError("Lỗi tính toán: không tìm được tiết diện cáp nào đạt định mức", 500);
    }

    const vdLimit = adapter.voltageDropLimit(circuitType);
    const vdPercent = (size: number): number => {
      const mv = adapter.voltageDropMv(cableType, size, phases);
      const volts = (ibPerRun * lengthM * mv) / 1000;
      return (volts / voltage) * 100;
    };
    let vdPct = vdPercent(selectedSize);
    if (vdPct > vdLimit) {
      let upsized = false;
      for (const size of adapter.sizes) {
        if (!(size > selectedSize)) continue;
        const itNew = ratingOf(size);
        if (itNew === null) continue;
        const vdNew = vdPercent(size);
        if (vdNew <= vdLimit) {
          warnings.push(
            `⚠️ Cáp được nâng lên ${sizeText(size)}mm² để đạt giới hạn sụt áp ${pyFloat(vdLimit)}% (${sizeText(selectedSize)}mm² cho ${formatFixed(vdPct, 2)}%, ${sizeText(size)}mm² cho ${formatFixed(vdNew, 2)}%).`,
          );
          selectedSize = size;
          selectedIt = itNew;
          selectedIz = itNew * ca * cg;
          vdPct = vdNew;
          upsized = true;
          break;
        }
      }
      if (!upsized) {
        warnings.push(
          `⚠️ Sụt áp ${formatFixed(vdPct, 2)}% vượt giới hạn ${pyFloat(vdLimit)}% ngay cả với cáp lớn nhất. Cân nhắc tăng số đường cáp chạy song song.`,
        );
      }
    }

    const currentPass = selectedIz >= ibPerRun;
    const vdMv = (vdPct / 100) * voltage;
    const vdPass = vdPct <= vdLimit;
    const protectionA = adapter.protection(ib);
    const earth = adapter.earth(selectedSize);
    let faultLevel: number | null = null;
    let minCpc: number | null = null;
    let faultPass: boolean | null = null;
    if (faultKa) {
      faultLevel = faultKa;
      const k = adiabaticK(cableType);
      const iFault = faultKa * 1000;
      const sMin = Math.sqrt(iFault ** 2 * protectionTime) / k;
      minCpc = pythonRound(sMin, 1);
      faultPass = earth >= sMin;
    }
    let overall = currentPass && vdPass;
    if (faultPass !== null) overall = overall && faultPass;
    const derated = pythonRound(selectedIz, 1);
    const ibRounded = pythonRound(ib, 2);
    const vdPctRounded = pythonRound(vdPct, 2);
    const vdMvRounded = pythonRound(vdMv * 1000, 1);
    const statements = [
      adapter.compliance(
        "Khả năng dẫn dòng",
        currentPass,
        `Iz = ${pyFloat(derated)}A ≥ Ib = ${pyFloat(ibRounded)}A (Ca=${formatFixed(ca, 3)} × Cg=${formatFixed(cg, 3)} × It=${formatFixed(selectedIt, 1)}A)`,
      ),
      adapter.compliance(
        "Sụt áp",
        vdPass,
        `VD = ${pyFloat(vdPctRounded)}% ${vdPass ? "≤" : ">"} ${pyFloat(vdLimit)}% (${formatFixed(vdMvRounded, 0)}mV trên ${pyFloat(lengthM)}m)`,
      ),
    ];
    const result: CableSizingResult = {
      status: "success",
      region,
      standard: adapter.cableSizingStandard,
      authority: adapter.authority,
      project_name: projectName,
      circuit_from: circuitFrom,
      circuit_to: circuitTo,
      load_kw: loadKw,
      power_factor: powerFactor,
      phases,
      supply_voltage_v: voltage,
      design_current_ib_a: ibRounded,
      cable_type: cableType,
      cable_type_description: adapter.cableTypes()[cableType] ?? cableType,
      installation_method: method,
      installation_method_description: adapter.methods()[method] ?? method,
      selected_size_mm2: selectedSize,
      tabulated_rating_it_a: pythonRound(selectedIt, 1),
      ambient_temp_c: ambient,
      ca_factor: pythonRound(ca, 3),
      num_grouped_circuits: grouped,
      cg_factor: pythonRound(cg, 3),
      derated_rating_iz_a: derated,
      cable_length_m: lengthM,
      voltage_drop_mv: vdMvRounded,
      voltage_drop_pct: vdPctRounded,
      voltage_drop_limit_pct: vdLimit,
      voltage_drop_pass: vdPass,
      protection_device_a: protectionA,
      protection_standard: adapter.protectionStandard,
      earth_conductor_mm2: earth,
      earthing_standard: adapter.wiringStandard,
      fault_level_ka: faultLevel,
      min_cpc_adiabatic_mm2: minCpc,
      fault_protection_pass: faultPass,
      current_check_pass: currentPass,
      overall_compliant: overall,
      compliance_statements: statements,
      warnings,
      calculation_summary: "",
    };
    result.calculation_summary = buildCableSummary(result);
    return result;
  } catch (error) {
    rethrow(error);
  }
}

export interface VoltageDropResult {
  status: "success";
  conductor_size_mm2: number;
  cable_length_m: number;
  design_current_a: number;
  supply_voltage_v: number;
  vd_mv_am: number;
  vd_total_mv: number;
  vd_total_v: number;
  vd_percent: number;
  vd_limit_percent: number;
  receiving_end_voltage_v: number;
  compliant: boolean;
  recommended_size_mm2: number | null;
  recommended_vd_pct: number | null;
  standard: string;
}

export function voltageDrop(body: Body): VoltageDropResult {
  try {
    const region = readRegionEnum(body, "vietnam");
    const sub = readString(body, "sub_region", "");
    let cable = readString(body, "cable_type", "XLPE_CU");
    [, cable] = normaliseAustralia(region, "C", cable);
    const size = readFloat(body, "conductor_size_mm2", { gt: 0 });
    const lengthM = readFloat(body, "cable_length_m", { gt: 0 });
    const current = readFloat(body, "design_current_a", { gt: 0 });
    const phases = readLiteral(body, "phases", [1, 3] as const, 3);
    const circuit = readLiteral(body, "circuit_type", ["power", "lighting"] as const, "power");
    const adapter = adapterFor(region, sub);
    const voltage = phases === 3 ? adapter.voltageLv : adapter.voltagePhase;
    const mvAm = adapter.voltageDropMv(cable, size, phases);
    const totalMv = current * lengthM * mvAm;
    const totalV = totalMv / 1000;
    const pct = (totalV / voltage) * 100;
    const limit = adapter.voltageDropLimit(circuit);
    const compliant = pct <= limit;
    const result: VoltageDropResult = {
      status: "success",
      conductor_size_mm2: size,
      cable_length_m: lengthM,
      design_current_a: current,
      supply_voltage_v: voltage,
      vd_mv_am: pythonRound(mvAm, 3),
      vd_total_mv: pythonRound(totalMv, 1),
      vd_total_v: pythonRound(totalV, 3),
      vd_percent: pythonRound(pct, 2),
      vd_limit_percent: limit,
      receiving_end_voltage_v: pythonRound(voltage - totalV, 1),
      compliant,
      recommended_size_mm2: null,
      recommended_vd_pct: null,
      standard: adapter.cableSizingStandard,
    };
    if (!compliant) {
      for (const candidate of adapter.sizes) {
        if (!(candidate > size)) continue;
        const mv = current * lengthM * adapter.voltageDropMv(cable, candidate, phases);
        const nextPct = (mv / 1000 / voltage) * 100;
        if (nextPct <= limit) {
          result.recommended_size_mm2 = candidate;
          result.recommended_vd_pct = pythonRound(nextPct, 2);
          break;
        }
      }
    }
    return result;
  } catch (error) {
    rethrow(error);
  }
}

const STARTING_METHODS: Record<string, { name: string; factor: number; pf: number }> = {
  dol: { name: "Khởi động trực tiếp (DOL)", factor: 6.0, pf: 0.35 },
  star_delta: { name: "Khởi động Sao - Tam giác (Y-Δ)", factor: 2.2, pf: 0.35 },
  soft_starter: { name: "Khởi động mềm (Soft Starter)", factor: 3.0, pf: 0.45 },
  vfd: { name: "Biến tần (VFD / Inverter)", factor: 1.1, pf: 0.85 },
};

export interface MotorStartingResult {
  status: "success";
  motor_kw: number;
  rated_current_a: number;
  starting_current_a: number;
  starting_method_name: string;
  starting_power_factor: number;
  cable_size_mm2: number;
  cable_length_m: number;
  running_vd_v: number;
  running_vd_pct: number;
  starting_vd_v: number;
  starting_vd_pct: number;
  starting_compliant: boolean;
  running_compliant: boolean;
  recommended_size_mm2: number | null;
  recommended_starting_vd_pct: number | null;
  standard_reference: string;
}

export function motorStarting(body: Body): MotorStartingResult {
  try {
    const region = readRegionEnum(body, "vietnam");
    const sub = readString(body, "sub_region", "");
    const motorKw = readFloat(body, "motor_kw", { gt: 0 });
    const voltageV = readFloat(body, "voltage_v", { gt: 0 }, 380);
    const phases = readLiteral(body, "phases", [1, 3] as const, 3);
    const powerFactor = readFloat(body, "power_factor", { ge: 0.1, le: 1.0 }, 0.85);
    const efficiency = readFloat(body, "efficiency", { ge: 0.5, le: 1.0 }, 0.90);
    const methodKey = readString(body, "starting_method", "dol").toLowerCase();
    const methodInfo = STARTING_METHODS[methodKey] ?? STARTING_METHODS.dol;

    let cable = readString(body, "cable_type", "XLPE_CU");
    [, cable] = normaliseAustralia(region, "C", cable);
    const size = readFloat(body, "conductor_size_mm2", { gt: 0 });
    const lengthM = readFloat(body, "cable_length_m", { gt: 0 });
    const maxStartVd = readFloat(body, "max_starting_vd_pct", { gt: 0, le: 30 }, 10.0);
    const maxRunVd = readFloat(body, "max_running_vd_pct", { gt: 0, le: 10 }, 5.0);

    const adapter = adapterFor(region, sub);
    const iRated = phases === 3
      ? (motorKw * 1000.0) / (Math.sqrt(3) * voltageV * powerFactor * efficiency)
      : (motorKw * 1000.0) / (voltageV * powerFactor * efficiency);

    const iStart = iRated * methodInfo.factor;
    const mvAm = adapter.voltageDropMv(cable, size, phases);

    const vdRunV = (iRated * lengthM * mvAm) / 1000.0;
    const vdRunPct = (vdRunV / voltageV) * 100.0;
    const vdStartV = (iStart * lengthM * mvAm) / 1000.0;
    const vdStartPct = (vdStartV / voltageV) * 100.0;

    const startCompliant = vdStartPct <= maxStartVd;
    const runCompliant = vdRunPct <= maxRunVd;

    const res: MotorStartingResult = {
      status: "success",
      motor_kw: motorKw,
      rated_current_a: pythonRound(iRated, 2),
      starting_current_a: pythonRound(iStart, 2),
      starting_method_name: methodInfo.name,
      starting_power_factor: methodInfo.pf,
      cable_size_mm2: size,
      cable_length_m: lengthM,
      running_vd_v: pythonRound(vdRunV, 2),
      running_vd_pct: pythonRound(vdRunPct, 2),
      starting_vd_v: pythonRound(vdStartV, 2),
      starting_vd_pct: pythonRound(vdStartPct, 2),
      starting_compliant: startCompliant,
      running_compliant: runCompliant,
      recommended_size_mm2: null,
      recommended_starting_vd_pct: null,
      standard_reference: "TCVN 7447 / IEC 60364 & TCVN 6627 (Động cơ điện quay)",
    };

    if (!startCompliant || !runCompliant) {
      for (const candidate of adapter.sizes) {
        if (!(candidate > size)) continue;
        const mvCandidate = adapter.voltageDropMv(cable, candidate, phases);
        const nextRunPct = ((iRated * lengthM * mvCandidate) / 1000.0 / voltageV) * 100.0;
        const nextStartPct = ((iStart * lengthM * mvCandidate) / 1000.0 / voltageV) * 100.0;
        if (nextRunPct <= maxRunVd && nextStartPct <= maxStartVd) {
          res.recommended_size_mm2 = candidate;
          res.recommended_starting_vd_pct = pythonRound(nextStartPct, 2);
          break;
        }
      }
    }

    return res;
  } catch (error) {
    rethrow(error);
  }
}

const TRANSFORMER_SIZES = [50, 100, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150];

export interface MaximumDemandResult {
  status: "success";
  total_connected_kw: number;
  total_connected_kva: number;
  total_demand_kw: number;
  total_demand_kva: number;
  overall_power_factor: number;
  total_demand_current_a: number;
  main_protection_a: number;
  transformer_kva_min: number;
  transformer_kva_recommended: number;
  breakdown_by_type: Record<string, number>;
  calculation_summary: string;
}

function pyCapitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function maximumDemand(body: Body): MaximumDemandResult {
  const region = readRegionEnum(body, "vietnam");
  const supply = readFloat(body, "supply_voltage_lv", { gt: 0 }, 400);
  const diversity = readFloat(body, "diversity_factor", { ge: 0.1, le: 1 }, 1);
  const expansion = readFloat(body, "future_expansion_pct", { ge: 0, le: 100 }, 20);
  const loads = readList(body, "loads");
  let connected = 0;
  let demandKw = 0;
  let kvar = 0;
  const byType: Record<string, number> = {};
  loads.forEach((item, index) => {
    const description = nestedString(item, "loads", index, "description");
    if (!description && !present(item, "description")) fail(`loads.${index}.description`, "Trường bắt buộc");
    const quantity = nestedInt(item, "loads", index, "quantity", { ge: 1 }, 1);
    if (!present(item, "quantity")) fail(`loads.${index}.quantity`, "Trường bắt buộc");
    const unit = nestedFloat(item, "loads", index, "unit_kw", { gt: 0 });
    const pf = Math.min(Math.max(nestedFloat(item, "loads", index, "power_factor", { ge: 0.1, le: 1 }, 0.85), 0.01), 1);
    const df = nestedFloat(item, "loads", index, "demand_factor", { ge: 0, le: 1 }, 1);
    nestedInt(item, "loads", index, "phases", { ge: 1, le: 3 }, 3);
    const loadType = nestedString(item, "loads", index, "load_type", "power");
    const connectedKw = quantity * unit;
    const itemDemand = connectedKw * df;
    connected += connectedKw;
    demandKw += itemDemand;
    const sinPhi = Math.sqrt(1 - pf ** 2);
    kvar += itemDemand * (sinPhi / pf);
    byType[loadType] = (byType[loadType] ?? 0) + itemDemand;
  });
  demandKw *= diversity;
  const designKw = demandKw * (1 + expansion / 100);
  const designKvar = kvar * diversity * (1 + expansion / 100);
  const designKva = Math.sqrt(designKw ** 2 + designKvar ** 2);
  const pf = designKva > 0 ? designKw / designKva : 0.85;
  const current = (designKva * 1000) / (Math.sqrt(3) * supply);
  const adapter = adapterFor(region);
  const protection = adapter.protection(current * 1.25);
  let txMin = TRANSFORMER_SIZES[TRANSFORMER_SIZES.length - 1];
  for (const size of TRANSFORMER_SIZES) {
    if (size >= designKva) {
      txMin = size;
      break;
    }
  }
  let txRec = TRANSFORMER_SIZES[TRANSFORMER_SIZES.length - 1];
  for (const size of TRANSFORMER_SIZES) {
    if (size >= designKva * 1.15) {
      txRec = size;
      break;
    }
  }
  const breakdown: Record<string, number> = {};
  for (const [key, value] of Object.entries(byType)) breakdown[key] = pythonRound(value, 2);
  const result: MaximumDemandResult = {
    status: "success",
    total_connected_kw: pythonRound(connected, 2),
    total_connected_kva: pythonRound(connected / 0.85, 2),
    total_demand_kw: pythonRound(designKw, 2),
    total_demand_kva: pythonRound(designKva, 2),
    overall_power_factor: pythonRound(pf, 3),
    total_demand_current_a: pythonRound(current, 1),
    main_protection_a: protection,
    transformer_kva_min: txMin,
    transformer_kva_recommended: txRec,
    breakdown_by_type: breakdown,
    calculation_summary: "",
  };
  const summary = [
    "═══════════════════════════════════════════════════════════",
    "  TÍNH NHU CẦU ĐIỆN TỐI ĐA",
    `  Khu vực: ${region.toUpperCase()}  |  Nguồn: ${supply}V 3 pha`,
    "───────────────────────────────────────────────────────────",
    `  Tổng tải kết nối: ${result.total_connected_kw} kW`,
    `  Hệ số đồng thời:      ${diversity}`,
    `  Dự phòng mở rộng:     ${expansion}%`,
    `  Nhu cầu thiết kế:     ${result.total_demand_kw} kW / ${result.total_demand_kva} kVA`,
    `  PF tổng thể:          ${result.overall_power_factor}`,
    `  Dòng nhu cầu tối đa: ${result.total_demand_current_a} A`,
    "───────────────────────────────────────────────────────────",
    "  Phân bổ tải theo loại:",
  ];
  for (const [loadType, kw] of Object.entries(result.breakdown_by_type)) {
    summary.push(`    ${pyCapitalize(loadType).padEnd(15, " ")}: ${formatFixed(kw, 2)} kW`);
  }
  summary.push(
    "───────────────────────────────────────────────────────────",
    `  Thiết bị bảo vệ chính: ${formatFixed(result.main_protection_a, 0)} A`,
    `  Cỡ máy biến áp tối thiểu:  ${result.transformer_kva_min} kVA`,
    `  Máy biến áp đề xuất: ${result.transformer_kva_recommended} kVA`,
    "═══════════════════════════════════════════════════════════",
  );
  result.calculation_summary = summary.join("\n");
  return result;
}

export interface ShortCircuitResult {
  status: "success";
  transformer_kva: number;
  isc_tx_3ph_ka: number;
  isc_tx_1ph_ka: number;
  isc_end_3ph_ka: number;
  isc_end_1ph_ka: number;
  ief_min_ka: number;
  max_fault_duration_s: number;
  min_cpc_adiabatic_mm2: number;
  summary: string;
}

export function shortCircuit(body: Body): ShortCircuitResult {
  const region = readRegionEnum(body, "vietnam");
  const transformerKva = readFloat(body, "transformer_kva", { gt: 0 });
  const impedance = readFloat(body, "transformer_impedance_pct", { ge: 1, le: 20 }, 5.5);
  const lv = readFloat(body, "lv_voltage", { gt: 0 }, 400);
  const cableType = readString(body, "cable_type", "XLPE_CU");
  const cableSize = readFloat(body, "cable_size_mm2", { gt: 0 });
  const lengthM = readFloat(body, "cable_length_m", { gt: 0 });
  const upstream = readOptionalFloat(body, "upstream_fault_level_ka", {});
  const rho = 0.0193;
  const sTx = transformerKva * 1000;
  const zBase = lv ** 2 / sTx;
  const zTx = (impedance / 100) * zBase;
  let zSource = 0;
  if (upstream) zSource = lv / (Math.sqrt(3) * upstream * 1000);
  const zTotal = zTx + zSource;
  const isc3Tx = lv / (Math.sqrt(3) * zTotal);
  const rPerM = rho / cableSize;
  const rPhase = rPerM * lengthM;
  const zEnd3 = Math.sqrt(zTotal ** 2 + rPhase ** 2);
  const isc3End = lv / (Math.sqrt(3) * zEnd3);
  const rLoopLn = 2 * rPhase;
  const zEnd1 = Math.sqrt(zTotal ** 2 + rLoopLn ** 2);
  const isc1End = (lv / Math.sqrt(3)) / zEnd1;
  const rCpc = (rho * 2) / cableSize;
  const rLoop = rPerM * lengthM + rCpc * lengthM;
  const zFault = Math.sqrt(zTotal ** 2 + rLoop ** 2);
  const ief = (lv / Math.sqrt(3)) / zFault;
  const adapter = adapterFor(region);
  const earth = adapter.earth(cableSize);
  const k = cableType.toUpperCase().startsWith("PVC") ? 115 : 143;
  const tMax = isc3End > 0 ? ((k * earth) / isc3End) ** 2 : 999;
  const sMin = Math.sqrt(isc3End ** 2 * 0.4) / k;
  const result: ShortCircuitResult = {
    status: "success",
    transformer_kva: transformerKva,
    isc_tx_3ph_ka: pythonRound(isc3Tx / 1000, 2),
    isc_tx_1ph_ka: pythonRound((isc3Tx * 0.87) / 1000, 2),
    isc_end_3ph_ka: pythonRound(isc3End / 1000, 2),
    isc_end_1ph_ka: pythonRound(isc1End / 1000, 2),
    ief_min_ka: pythonRound(ief / 1000, 3),
    max_fault_duration_s: pythonRound(Math.min(tMax, 5), 3),
    min_cpc_adiabatic_mm2: pythonRound(sMin, 1),
    summary: "",
  };
  result.summary = [
    "═══════════════════════════════════════════════════════════",
    "  PHÂN TÍCH NGẮN MẠCH  (Phương pháp trở kháng IEC 60909)",
    "───────────────────────────────────────────────────────────",
    `  Máy biến áp: ${transformerKva} kVA, Z = ${impedance}%`,
    `  Điện áp hạ áp:  ${lv} V`,
    `  Cáp: ${cableSize}mm² × ${lengthM}m  (ρ = ${rho} Ω·mm²/m)`,
    "───────────────────────────────────────────────────────────",
    "  TẠI CỔNG HẠ ÁP:",
    `    Isc (3 pha): ${result.isc_tx_3ph_ka} kA`,
    `    Isc (1 pha): ${result.isc_tx_1ph_ka} kA`,
    "  TẠI CUỐI CÁP:",
    `    Isc (3 pha): ${result.isc_end_3ph_ka} kA`,
    `    Isc (1 pha): ${result.isc_end_1ph_ka} kA`,
    `    Dòng sự cố tiếp đất tối thiểu: ${result.ief_min_ka} kA`,
    "───────────────────────────────────────────────────────────",
    `  Kiểm tra nhiệt CPC: Thời gian ngắn mạch tối đa = ${result.max_fault_duration_s} s`,
    `  CPC nhỏ nhất (đẳng nhiệt, t=0.4s): ${result.min_cpc_adiabatic_mm2} mm²`,
    "═══════════════════════════════════════════════════════════",
  ].join("\n");
  return result;
}

const ILLUMINANCE: Record<string, number> = {
  office: 500, open_plan_office: 500, meeting_room: 300, reception: 300, corridor: 100,
  staircase: 150, toilet_wc: 200, lobby: 200, loading_bay: 150, warehouse: 200, workshop: 300,
  classroom: 300, library: 500, hospital_ward: 100, hospital_icu: 500, hospital_theatre: 1000,
  retail: 500, supermarket: 750, car_park_indoor: 75, car_park_ramp: 300, kitchen_commercial: 500,
};
const LPD: Record<string, Record<string, number>> = {
  gcc: { office: 10.7, classroom: 10.7, corridor: 7.6, warehouse: 8, default: 11 },
  vietnam: { office: 9, classroom: 9, corridor: 6, warehouse: 7, default: 10 },
  europe: { office: 9, classroom: 9, corridor: 6, warehouse: 7, default: 10 },
  india: { office: 10.7, classroom: 10.7, corridor: 7.6, warehouse: 8, default: 11 },
  australia: { office: 9, classroom: 9, corridor: 6, warehouse: 7, default: 10 },
};
const UF_K = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
const UF_V = [0.33, 0.4, 0.46, 0.52, 0.57, 0.64, 0.69, 0.73, 0.79, 0.82];
const LIGHTING_STANDARDS: Record<string, string> = {
  vietnam: "Việt Nam — TCVN 7114:2008 (ISO 8995) / QCVN 09:2017/BXD (Chiếu sáng nơi làm việc)",
  gcc: "EN 12464-1:2021 / DEWA Circular / CIBSE LG Series",
  europe: "EN 12464-1:2021 (CEN) / CIBSE Lighting Guide",
  india: "NBC 2016 Part 8 / SP:72 (S&T):2010 / IS 3646",
  australia: "AS/NZS 1680 Interior Lighting / NCC Section J6",
};

export interface LightingResult {
  status: "success";
  room_name: string;
  room_area_m2: number;
  room_index_k: number;
  uf_coefficient: number;
  llf: number;
  target_lux_em: number;
  num_luminaires: number;
  luminaires_per_row: number;
  num_rows: number;
  achieved_lux: number;
  uniformity_achieved: number;
  total_watts: number;
  lux_per_watt: number;
  lpd_w_per_m2: number;
  lpd_limit_w_per_m2: number;
  lpd_compliant: boolean;
  standard_reference: string;
  recommendations: string[];
  summary: string;
}

export function lighting(body: Body): LightingResult {
  const region = readRegionEnum(body, "vietnam");
  const roomName = readString(body, "room_name", "Office");
  const roomType = readString(body, "room_type", "office");
  const lengthM = readFloat(body, "length_m", { gt: 0 });
  const widthM = readFloat(body, "width_m", { gt: 0 });
  const heightM = readFloat(body, "height_m", { gt: 0 });
  const workPlane = readFloat(body, "work_plane_height_m", { ge: 0 }, 0.85);
  const targetIn = readOptionalFloat(body, "target_lux", { ge: 1 });
  const luminaireType = readString(body, "luminaire_type", "LED Panel");
  const lumens = readFloat(body, "luminaire_lumens", { gt: 0 }, 4000);
  const watts = readFloat(body, "luminaire_watts", { gt: 0 }, 40);
  const efficiency = readFloat(body, "luminaire_efficiency", { ge: 0.1, le: 1 }, 1);
  const ceiling = readFloat(body, "ceiling_reflectance", { ge: 0, le: 1 }, 0.7);
  const wall = readFloat(body, "wall_reflectance", { ge: 0, le: 1 }, 0.5);
  const floor = readFloat(body, "floor_reflectance", { ge: 0, le: 1 }, 0.2);
  readFloat(body, "llf", { ge: 0.1, le: 1 }, 0.8);
  const area = lengthM * widthM;
  const hm = Math.max(heightM - workPlane, 0.01);
  const kIndex = (lengthM * widthM) / (hm * (lengthM + widthM));
  let uf = interp(kIndex, UF_K, UF_V);
  const refAdj = (ceiling - 0.7) * 0.1 + (wall - 0.5) * 0.05 + (floor - 0.2) * 0.02;
  uf = Math.max(0.2, Math.min(0.95, uf + refAdj));
  const llfRaw = 0.9 * 0.97 * 0.95 * 0.97;
  const target = targetIn ?? ILLUMINANCE[roomType] ?? 500;
  const phi = Math.max(lumens * efficiency, 1e-6);
  const nExact = (target * area) / (phi * uf * llfRaw);
  let n = Math.ceil(nExact);
  if (n < 1) n = 1;
  const aspect = lengthM / widthM;
  const cols = Math.max(1, pythonRound(Math.sqrt(n * aspect)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const nActual = rows * cols;
  const achieved = (nActual * phi * uf * llfRaw) / area;
  const uniformity = roomType === "corridor" || roomType === "staircase"
    ? pythonRound(Math.min(0.7, 0.4 * kIndex), 2)
    : pythonRound(Math.min(0.8, 0.6 + 0.02 * kIndex), 2);
  const totalW = nActual * watts;
  const lpd = totalW / area;
  const limits = LPD[region] ?? LPD.gcc;
  const lpdLimit = limits[roomType] ?? limits.default;
  const recommendations: string[] = [];
  if (achieved < target) {
    recommendations.push(`Độ rọi đạt được ${formatFixed(achieved, 0)} < Mục tiêu ${formatFixed(target, 0)} lux. Cân nhắc dùng đèn có quang thông cao hơn hoặc giảm khoảng cách lắp đặt.`);
  }
  if (!(lpd <= lpdLimit)) {
    recommendations.push(`LPD ${formatFixed(lpd, 2)} W/m² vượt giới hạn ${lpdLimit} W/m². Chuyển sang đèn có hiệu suất cao hơn (lm/W lớn hơn).`);
  }
  const standard = LIGHTING_STANDARDS[region] ?? "EN 12464-1";
  const result: LightingResult = {
    status: "success",
    room_name: roomName,
    room_area_m2: pythonRound(area, 2),
    room_index_k: pythonRound(kIndex, 2),
    uf_coefficient: pythonRound(uf, 3),
    llf: pythonRound(llfRaw, 3),
    target_lux_em: target,
    num_luminaires: nActual,
    luminaires_per_row: cols,
    num_rows: rows,
    achieved_lux: pythonRound(achieved, 0),
    uniformity_achieved: uniformity,
    total_watts: pythonRound(totalW, 1),
    lux_per_watt: totalW > 0 ? pythonRound(achieved / totalW, 2) : 0,
    lpd_w_per_m2: pythonRound(lpd, 2),
    lpd_limit_w_per_m2: lpdLimit,
    lpd_compliant: lpd <= lpdLimit,
    standard_reference: standard,
    recommendations,
    summary: "",
  };
  const lines = [
    "═══════════════════════════════════════════════════════════",
    `  TÍNH CHIẾU SÁNG — ${roomName}`,
    `  Tiêu chuẩn: ${standard}`,
    "───────────────────────────────────────────────────────────",
    `  Phòng: ${lengthM}m × ${widthM}m × ${heightM}m H`,
    `  Diện tích: ${formatFixed(area, 1)} m²   |   Chiều cao mặt làm việc: ${workPlane}m`,
    `  Chỉ số phòng (K):  ${result.room_index_k}`,
    `  Hệ số sử dụng (UF): ${result.uf_coefficient}`,
    `  Hệ số tổn hao ánh sáng (LLF): ${result.llf}`,
    `  Hệ số phản xạ: ρc=${ceiling} / ρw=${wall} / ρf=${floor}`,
    "───────────────────────────────────────────────────────────",
    `  Đèn: ${luminaireType}  (${watts}W / ${lumens} lm)`,
    `  Độ rọi mục tiêu (Em): ${target} lux`,
    `  Số lượng đèn: ${nActual}  (${rows} hàng × ${cols} đèn/hàng)`,
    `  Độ rọi đạt được: ${formatFixed(achieved, 0)} lux  ${achieved >= target ? "✅" : "❌"}`,
    `  Độ đồng đều (U0): ${uniformity}  ${uniformity >= 0.6 ? "✅" : "⚠️"}`,
    "───────────────────────────────────────────────────────────",
    `  Tổng công suất: ${formatFixed(totalW, 1)} W`,
    `  Hiệu suất phát sáng (hệ thống): ${formatFixed(result.lux_per_watt, 1)} lux/W`,
    `  LPD: ${formatFixed(lpd, 2)} W/m²  ${result.lpd_compliant ? "✅" : "❌"} (giới hạn ${lpdLimit} W/m²)`,
    "═══════════════════════════════════════════════════════════",
  ];
  if (recommendations.length) {
    lines.push("\n  ĐỀ XUẤT:");
    for (const note of recommendations) lines.push(`  • ${note}`);
  }
  result.summary = lines.join("\n");
  return result;
}

const PF_THRESHOLDS: Record<string, { min_pf: number; tariff_note: string }> = {
  gcc: { min_pf: 0.9, tariff_note: "DEWA/ADDC/KAHRAMAA: PF tối thiểu 0.90, bị phạt nếu thấp hơn" },
  vietnam: { min_pf: 0.9, tariff_note: "Việt Nam: ngưỡng PF 0,90 theo quy định Thông tư 39/2015/TT-BCT & Thông tư 30/2019/TT-BCT của Bộ Công Thương (cosφ ≥ 0.90)" },
  europe: { min_pf: 0.95, tariff_note: "UK/EU: PF tối thiểu 0.95 cho biểu giá công nghiệp" },
  india: { min_pf: 0.9, tariff_note: "CEA: PF tối thiểu 0.90; MSEDCL/BESCOM có ưu đãi trên 0.95" },
  australia: { min_pf: 0.9, tariff_note: "AS/NZS 3000: điện lực yêu cầu PF ≥ 0.90" },
};
const STANDARD_KVAR = [2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1000];
const APFC_STEPS = [10, 12.5, 15, 20, 25, 30, 40, 50, 75, 100];

function nextKvar(kvar: number): number {
  for (const size of STANDARD_KVAR) if (size >= kvar) return size;
  return pythonRound((kvar * 1.1) / 50) * 50;
}

export interface PfCorrectionResult {
  status: "success";
  region: string;
  standard: string;
  active_power_kw: number;
  existing_pf: number;
  target_pf: number;
  supply_voltage_v: number;
  existing_reactive_kvar: number;
  existing_apparent_kva: number;
  existing_current_a: number;
  required_correction_kvar: number;
  standard_bank_kvar: number;
  capacitor_current_a: number;
  corrected_pf: number;
  corrected_apparent_kva: number;
  corrected_current_a: number;
  current_reduction_a: number;
  current_reduction_pct: number;
  apfc_steps: number;
  apfc_step_kvar: number;
  apfc_panel_kvar: number;
  utility_min_pf: number;
  compliant: boolean;
  tariff_note: string;
  loss_reduction_kw: number;
  annual_saving_kwh: number;
  summary: string;
}

export function pfCorrection(body: Body): PfCorrectionResult {
  try {
    const region = readRegionFree(body);
    const sub = readString(body, "sub_region", "");
    const active = readFloat(body, "active_power_kw", { gt: 0 });
    const existingIn = readFloat(body, "existing_pf", { ge: 0.1, le: 1 }, 0.8);
    const targetIn = readFloat(body, "target_pf", { ge: 0.1, le: 1 }, 0.95);
    const voltageIn = readOptionalFloat(body, "supply_voltage_v", {});
    const phases = readInt(body, "phases", {}, 3);
    const transformers = readInt(body, "num_transformers", {}, 1);
    const transformerKva = readFloat(body, "transformer_kva", {}, 1000);
    const harmonics = readBool(body, "apply_harmonic_derating", false);
    readString(body, "project_name", "");
    void transformers;
    const adapter = adapterFor(region, sub);
    const supply = voltageIn ?? (phases === 3 ? adapter.voltageLv : adapter.voltagePhase);
    const existingPf = Math.min(Math.max(existingIn, 0.01), 1);
    const targetPf = Math.min(Math.max(targetIn, 0.01), 1);
    const phi1 = Math.acos(existingPf);
    const phi2 = Math.acos(targetPf);
    const existingQ = active * Math.tan(phi1);
    const existingS = active / existingPf;
    const sqrt3 = Math.sqrt(3);
    const existingI = phases === 3 ? (existingS * 1000) / (sqrt3 * supply) : (existingS * 1000) / supply;
    let qc = active * (Math.tan(phi1) - Math.tan(phi2));
    const required = pythonRound(qc, 2);
    if (harmonics) qc *= 1.15;
    const bank = nextKvar(qc);
    const capI = phases === 3 ? (bank * 1000) / (sqrt3 * supply) : (bank * 1000) / supply;
    const correctedQ = Math.max(0, existingQ - bank);
    const correctedS = Math.sqrt(active ** 2 + correctedQ ** 2);
    let correctedPf = correctedS > 0 ? active / correctedS : 1;
    correctedPf = Math.min(1, correctedPf);
    const correctedI = phases === 3 ? (correctedS * 1000) / (sqrt3 * supply) : (correctedS * 1000) / supply;
    let numSteps = 1;
    let stepKvar = bank;
    for (const step of APFC_STEPS) {
      if (bank / step >= 6) {
        stepKvar = step;
        numSteps = Math.trunc(bank / step);
        break;
      }
    }
    if (numSteps < 4) {
      stepKvar = nextKvar(Math.max(10, bank / 6));
      numSteps = Math.max(4, Math.trunc(bank / stepKvar));
    }
    const regional = PF_THRESHOLDS[region.toLowerCase().trim()] ?? PF_THRESHOLDS.gcc;
    const loss = transformerKva > 0 ? (existingS - correctedS) * 0.01 : 0;
    const result: PfCorrectionResult = {
      status: "success",
      region,
      standard: adapter.cableSizingStandard,
      active_power_kw: active,
      existing_pf: existingIn,
      target_pf: targetIn,
      supply_voltage_v: supply,
      existing_reactive_kvar: pythonRound(existingQ, 2),
      existing_apparent_kva: pythonRound(existingS, 2),
      existing_current_a: pythonRound(existingI, 2),
      required_correction_kvar: required,
      standard_bank_kvar: bank,
      capacitor_current_a: pythonRound(capI, 2),
      corrected_pf: pythonRound(correctedPf, 4),
      corrected_apparent_kva: pythonRound(correctedS, 2),
      corrected_current_a: pythonRound(correctedI, 2),
      current_reduction_a: pythonRound(existingI - correctedI, 2),
      current_reduction_pct: existingI > 0 ? pythonRound(((existingI - correctedI) / existingI) * 100, 1) : 0,
      apfc_steps: numSteps,
      apfc_step_kvar: stepKvar,
      apfc_panel_kvar: pythonRound(numSteps * stepKvar, 1),
      utility_min_pf: regional.min_pf,
      compliant: correctedPf >= regional.min_pf,
      tariff_note: regional.tariff_note,
      loss_reduction_kw: pythonRound(loss, 2),
      annual_saving_kwh: pythonRound(loss * 6000, 0),
      summary: "",
    };
    result.current_reduction_pct = existingI > 0 ? pythonRound(((existingI - correctedI) / existingI) * 100, 1) : 0;
    result.summary = [
      "=== TÍNH BÙ CÔNG SUẤT PHẢN ===",
      `Tiêu chuẩn: ${result.standard}`,
      `Công suất tác dụng (P): ${formatFixed(result.active_power_kw, 1)} kW`,
      `PF hiện tại: ${formatFixed(result.existing_pf, 3)} | PF mục tiêu: ${formatFixed(result.target_pf, 3)}`,
      "",
      "--- TRẠNG THÁI HIỆN TẠI ---",
      `Công suất phản kháng (Q1): ${formatFixed(result.existing_reactive_kvar, 1)} kVAr`,
      `Công suất biểu kiến (S1): ${formatFixed(result.existing_apparent_kva, 1)} kVA`,
      `Dòng điện (I1): ${formatFixed(result.existing_current_a, 1)} A`,
      "",
      "--- BỘ BÙ CẦN THIẾT ---",
      `Q_c yêu cầu: ${formatFixed(result.required_correction_kvar, 1)} kVAr  [P × (tan φ₁ − tan φ₂)]`,
      `Bộ tụ tiêu chuẩn: ${formatFixed(result.standard_bank_kvar, 1)} kVAr  (IEC 60831)`,
      `Tủ tụ bù tự động (APFC): ${result.apfc_steps} × ${formatFixed(result.apfc_step_kvar, 0)} kVAr mỗi bậc = tổng ${formatFixed(result.apfc_panel_kvar, 0)} kVAr`,
      "",
      "--- SAU KHI BÙ ---",
      `PF sau bù: ${formatFixed(result.corrected_pf, 4)}`,
      `S sau bù: ${formatFixed(result.corrected_apparent_kva, 1)} kVA`,
      `Dòng sau bù: ${formatFixed(result.corrected_current_a, 1)} A`,
      `Mức giảm dòng: ${formatFixed(result.current_reduction_a, 1)} A (${formatFixed(result.current_reduction_pct, 1)}%)`,
      "",
      "--- TUÂN THỦ YÊU CẦU ĐIỆN LỰC ---",
      `PF tối thiểu yêu cầu: ${formatFixed(result.utility_min_pf, 2)}  |  Đạt yêu cầu: ${result.compliant ? "CÓ" : "KHÔNG"}`,
      result.tariff_note,
      "",
      `Giảm tổn thất: ~${formatFixed(result.loss_reduction_kw, 2)} kW  |  Tiết kiệm hàng năm: ~${formatFixed(result.annual_saving_kwh, 0)} kWh`,
    ].join("\n");
    return result;
  } catch (error) {
    rethrow(error);
  }
}

const MOTOR_START: Record<string, number> = { DOL: 6, STAR_DELTA: 2.5, VFD: 1.5, SOFT_STARTER: 2, CAPACITOR: 2.5 };
const STANDARD_GEN = [20, 25, 30, 38, 45, 60, 75, 100, 125, 150, 175, 200, 250, 275, 300, 350, 400, 450, 500, 600, 650, 750, 850, 1000, 1100, 1250, 1500, 1750, 2000, 2250, 2500, 2750, 3000, 3500, 4000];
const GEN_NOTES: Record<string, { standard: string; note: string; oversizing: number }> = {
  gcc: { standard: "ISO 8528 / BS 7671 / IEC 60034", note: "GCC: Giảm định mức cho nhiệt độ môi trường hiện trường 50°C. Nhiên liệu: diesel, LFO. Định mức tối thiểu 110% cho chế độ sự cố.", oversizing: 1.25 },
  vietnam: { standard: "Việt Nam — TCVN 9729 (ISO 8528) / IEC 60034", note: "Hệ số dự phòng 1,20 là giả thiết thiết kế; kiểm tra điều kiện hiện trường và catalogue hãng.", oversizing: 1.2 },
  europe: { standard: "ISO 8528 / BS 7671 / EN 12601", note: "UK/EU: Định mức IEC 60034. Phần M của Quy chuẩn xây dựng để tuân thủ phòng cháy.", oversizing: 1.2 },
  india: { standard: "IS 4722 / IS 3043 / CPWD Spec 2019", note: "Ấn Độ: IS 4722 cho máy phát. CPWD khuyến nghị công suất dự phòng 1.25× tải cho bộ máy phát dự phòng.", oversizing: 1.25 },
  australia: { standard: "ISO 8528 / AS 3010 / AS/NZS 4509", note: "Úc: Dây dẫn máy phát theo AS 3010. Yêu cầu năng lượng Mục J của NCC.", oversizing: 1.2 },
};

function nextGen(kva: number): number {
  for (const size of STANDARD_GEN) if (size >= kva) return size;
  return pythonRound((kva * 1.1) / 250) * 250;
}

export interface GeneratorSizingResult {
  status: "success";
  region: string;
  standard: string;
  supply_system: string;
  total_demand_kw: number;
  total_demand_kva: number;
  weighted_pf: number;
  site_altitude_m: number;
  site_ambient_c: number;
  altitude_derating_pct: number;
  temp_derating_pct: number;
  total_derating_pct: number;
  derated_demand_kva: number;
  required_kva_running: number;
  required_kva_starting: number;
  design_kva: number;
  standard_kva: number;
  standard_kw: number;
  largest_motor_kw: number;
  largest_motor_start_kva: number;
  motor_start_method: string;
  step_load_voltage_dip_pct: number;
  step_load_ok: boolean;
  fuel_consumption_l_hr: number;
  tank_capacity_24h_l: number;
  subtransient_fault_ka: number;
  note: string;
  summary: string;
}

export function generatorSizing(body: Body): GeneratorSizingResult {
  try {
    const region = readRegionFree(body);
    const sub = readString(body, "sub_region", "");
    const loads = readList(body, "loads");
    const altitude = readFloat(body, "site_altitude_m", {}, 0);
    const ambientIn = readOptionalFloat(body, "ambient_temp_c", {});
    const genVoltage = readInt(body, "gen_voltage", {}, 400);
    readInt(body, "phases", {}, 3);
    const ratedPf = readFloat(body, "rated_pf", {}, 0.8);
    const supplySystem = readString(body, "supply_system", "standby");
    const maxDip = readFloat(body, "max_voltage_dip_pct", {}, 15);
    if (present(body, "future_expansion_pct")) readFloat(body, "future_expansion_pct", {});
    const project = readString(body, "project_name", "");
    const regional = GEN_NOTES[region.toLowerCase().trim()] ?? GEN_NOTES.gcc;
    const adapter = adapterFor(region, sub);
    const ambient = ambientIn ?? adapter.designAmbientAir;
    let totalKw = 0;
    let totalKvar = 0;
    let largestKw = 0;
    let largestMethod = "VFD";
    loads.forEach((item, index) => {
      nestedString(item, "loads", index, "description", "");
      const kw = nestedFloat(item, "loads", index, "kw", { gt: 0 });
      const pf = Math.max(0.1, Math.min(1, nestedFloat(item, "loads", index, "power_factor", { ge: 0.1, le: 1 }, 0.85)));
      const df = nestedFloat(item, "loads", index, "demand_factor", { ge: 0.1, le: 1 }, 1);
      const loadType = nestedString(item, "loads", index, "load_type", "general");
      const starting = nestedString(item, "loads", index, "starting_method", "VFD");
      const demandKw = kw * df;
      totalKw += demandKw;
      totalKvar += demandKw * Math.tan(Math.acos(pf));
      if (loadType === "motor" && demandKw > largestKw) {
        largestKw = demandKw;
        largestMethod = starting;
      }
    });
    const totalKva = totalKw ** 2 + totalKvar ** 2 > 0 ? Math.sqrt(totalKw ** 2 + totalKvar ** 2) : 1;
    const weighted = totalKva > 0 ? totalKw / totalKva : 0.85;
    const running = totalKw / ratedPf;
    const altAbove = Math.max(0, altitude - 1000);
    const altDerate = (altAbove / 100) * 0.01;
    const tempDerate = (Math.max(0, ambient - 25) / 5) * 0.01;
    const totalDerate = altDerate + tempDerate;
    const derated = totalDerate < 1 ? running / (1 - totalDerate) : running * 1.5;
    const startFactor = MOTOR_START[largestMethod] ?? 2;
    const startKva = (largestKw / 0.85) * startFactor;
    const requiredStart = totalKva - largestKw / 0.85 + startKva;
    const design = Math.max(derated, requiredStart) * regional.oversizing;
    const standardKva = nextGen(design);
    const stepDip = standardKva > 0 ? (startKva / standardKva) * 100 * 0.12 : 0;
    const standardKw = pythonRound(standardKva * ratedPf, 2);
    const fuel = pythonRound(standardKw * 0.75 * 0.21, 2);
    const zBase = genVoltage ** 2 / (standardKva * 1000);
    const faultKa = genVoltage / (Math.sqrt(3) * (0.12 * zBase)) / 1000;
    const result: GeneratorSizingResult = {
      status: "success",
      region,
      standard: regional.standard,
      supply_system: supplySystem,
      total_demand_kw: pythonRound(totalKw, 2),
      total_demand_kva: pythonRound(totalKva, 2),
      weighted_pf: pythonRound(weighted, 4),
      site_altitude_m: altitude,
      site_ambient_c: ambient,
      altitude_derating_pct: pythonRound(altDerate * 100, 2),
      temp_derating_pct: pythonRound(tempDerate * 100, 2),
      total_derating_pct: pythonRound(totalDerate * 100, 2),
      derated_demand_kva: pythonRound(derated, 2),
      required_kva_running: pythonRound(derated, 2),
      required_kva_starting: pythonRound(requiredStart, 2),
      design_kva: pythonRound(design, 2),
      standard_kva: standardKva,
      standard_kw: standardKw,
      largest_motor_kw: pythonRound(largestKw, 2),
      largest_motor_start_kva: pythonRound(startKva, 2),
      motor_start_method: largestMethod,
      step_load_voltage_dip_pct: standardKva > 0 ? pythonRound(stepDip, 1) : 0,
      step_load_ok: standardKva > 0 ? stepDip <= maxDip : true,
      fuel_consumption_l_hr: fuel,
      tank_capacity_24h_l: pythonRound(fuel * 24 * 1.1, 0),
      subtransient_fault_ka: pythonRound(faultKa, 2),
      note: regional.note,
      summary: "",
    };
    result.summary = [
      `=== TÍNH CHỌN MÁY PHÁT ĐIỆN (${result.supply_system.toUpperCase()}) ===`,
      `Tiêu chuẩn: ${result.standard}`,
      `Dự án: ${project}`,
      "",
      "--- ĐIỀU KIỆN HIỆN TRƯỜNG ---",
      `Độ cao hiện trường: ${formatFixed(result.site_altitude_m, 0)} m so với mực nước biển`,
      `Nhiệt độ hiện trường: ${formatFixed(result.site_ambient_c, 0)}°C`,
      `Giảm định mức theo độ cao: ${formatFixed(result.altitude_derating_pct, 1)}%`,
      `Giảm định mức theo nhiệt độ: ${formatFixed(result.temp_derating_pct, 1)}%`,
      `Tổng giảm định mức: ${formatFixed(result.total_derating_pct, 1)}%`,
      "",
      "--- TỔNG HỢP TẢI ---",
      `Tổng nhu cầu (kW): ${formatFixed(result.total_demand_kw, 1)} kW`,
      `Tổng nhu cầu (kVA): ${formatFixed(result.total_demand_kva, 1)} kVA`,
      `PF bình quân: ${formatFixed(result.weighted_pf, 3)}`,
      `kVA chạy sau giảm định mức: ${formatFixed(result.derated_demand_kva, 1)} kVA`,
      "",
      "--- KHỞI ĐỘNG ĐỘNG CƠ ---",
      `Động cơ lớn nhất: ${formatFixed(result.largest_motor_kw, 1)} kW (${result.motor_start_method})`,
      `kVA khởi động: ${formatFixed(result.largest_motor_start_kva, 1)} kVA`,
      `Dọt áp khi mang tải bậc thang: ${formatFixed(result.step_load_voltage_dip_pct, 1)}% (${result.step_load_ok ? "ĐẠT" : "VƯỚT GIỚI HẠN"})`,
      "",
      "--- LỰA CHỌN MÁY PHÁT ---",
      `kVA thiết kế: ${formatFixed(result.design_kva, 1)} kVA`,
      `Máy phát được chọn: ${formatFixed(result.standard_kva, 0)} kVA / ${formatFixed(result.standard_kw, 0)} kW @ PF 0.8`,
      `Dòng ngắn mạch quá độ: ${formatFixed(result.subtransient_fault_ka, 2)} kA`,
      "",
      "--- NHIÊN LIỆU ---",
      `Mức tiêu hao nhiên liệu @ 75%: ${formatFixed(result.fuel_consumption_l_hr, 1)} L/h`,
      `Dung tích bình nhiên liệu 24 giờ: ${formatFixed(result.tank_capacity_24h_l, 0)} L (gồm dự trữ 10%)`,
      "",
      result.note,
    ].join("\n");
    return result;
  } catch (error) {
    rethrow(error);
  }
}

const STANDARD_UPS = [1, 2, 3, 5, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 120, 160, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000, 2500, 3000];
const BATTERY: Record<string, { cell: number; efficiency: number; dod: number; description: string }> = {
  VRLA_AGM: { cell: 2, efficiency: 0.92, dod: 0.8, description: "Chì - axit điều tiết van — AGM (UPS tiêu chuẩn)" },
  VRLA_GEL: { cell: 2, efficiency: 0.9, dod: 0.8, description: "Chì - axit điều tiết van — Gel" },
  LI_ION: { cell: 3.6, efficiency: 0.96, dod: 0.9, description: "Lithium Ion — LFP hoặc NMC" },
};
const UPS_NOTES: Record<string, { standard: string; note: string; autonomy: number }> = {
  gcc: { standard: "IEC 62040-1 / IEC 62040-3 / BS 6290", note: "GCC: Trung tâm dữ liệu thường yêu cầu dự phòng N+1. DEWA: 50Hz. Thông gió phòng ắc quy theo BS 6290.", autonomy: 10 },
  vietnam: { standard: "Việt Nam — TCVN 11324 (IEC 62040) / IEC 62040-3", note: "Thời gian 10 phút là giả thiết sơ bộ, xác nhận theo yêu cầu tải.", autonomy: 10 },
  europe: { standard: "IEC 62040-1 / IEC 62040-3 / EN 50171", note: "EU: EN 50171 cho hệ ắc quy trung tâm. BS 6290 cho phòng ắc quy chì - axit. Bắt buộc gắn nhãn CE.", autonomy: 10 },
  india: { standard: "IS 1885 / IEC 62040-1 / IS 16282", note: "Ấn Độ: IS 16282 cho hệ thống UPS. NBC 2016 khuyến nghị thời gian cấp điện tối thiểu 30 phút cho tải y tế quan trọng.", autonomy: 30 },
  australia: { standard: "AS/NZS 62040.1 / AS 3011", note: "Úc: AS 3011 cho ắc quy thứ cấp. Tối thiểu 10 phút cho văn phòng, khuyến nghị 60 phút cho trung tâm dữ liệu.", autonomy: 10 },
};

function nextUps(kva: number): number {
  for (const size of STANDARD_UPS) if (size >= kva) return size;
  return pythonRound((kva * 1.1) / 100) * 100;
}

export interface UpsSizingResult {
  status: "success";
  region: string;
  standard: string;
  total_load_kva: number;
  total_load_kw: number;
  weighted_pf: number;
  design_kva: number;
  selected_kva: number;
  selected_kw: number;
  num_ups_units: number;
  redundancy: string;
  loading_pct: number;
  battery_technology: string;
  battery_voltage_dc: number;
  battery_capacity_ah: number;
  num_battery_strings: number;
  num_cells_per_string: number;
  battery_room_note: string;
  charger_current_a: number;
  recharge_time_h: number;
  required_autonomy_min: number;
  achievable_autonomy_min: number;
  autonomy_ok: boolean;
  regional_min_autonomy_min: number;
  compliant: boolean;
  note: string;
  summary: string;
}

export function upsSizing(body: Body): UpsSizingResult {
  try {
    const region = readRegionFree(body);
    const sub = readString(body, "sub_region", "");
    const loads = readList(body, "loads");
    const autonomyMin = readInt(body, "required_autonomy_min", { ge: 1 }, 15);
    readInt(body, "input_voltage_v", {}, 400);
    readInt(body, "output_voltage_v", {}, 400);
    readInt(body, "phases", {}, 3);
    const technology = readString(body, "battery_technology", "VRLA_AGM");
    const batteryV = readFloat(body, "battery_voltage_dc", {}, 240);
    const redundancy = readString(body, "redundancy", "N");
    const expansion = readFloat(body, "future_expansion_pct", {}, 20);
    const efficiency = readFloat(body, "efficiency_assumption", {}, 0.92);
    const upsPf = 0.9;
    const project = readString(body, "project_name", "");
    const location = readString(body, "location", "");
    adapterFor(region, sub);
    const regional = UPS_NOTES[region.toLowerCase().trim()] ?? UPS_NOTES.gcc;
    let totalKva = 0;
    let totalKw = 0;
    loads.forEach((item, index) => {
      nestedString(item, "loads", index, "description", "");
      const kva = nestedFloat(item, "loads", index, "kva", { gt: 0 });
      const pf = nestedFloat(item, "loads", index, "power_factor", { ge: 0.1, le: 1 }, 0.9);
      const quantity = nestedInt(item, "loads", index, "quantity", {}, 1);
      nestedBool(item, "is_critical", true);
      const block = kva * quantity;
      totalKva += block;
      totalKw += block * pf;
    });
    const weighted = totalKva > 0 ? totalKw / totalKva : 0.9;
    const design = totalKva * (1 + expansion / 100);
    const numUnits = redundancy === "2N" || redundancy === "N+1" ? 2 : 1;
    const selected = nextUps(design);
    const totalSelected = selected * numUnits;
    const tech = BATTERY[technology] ?? BATTERY.VRLA_AGM;
    const batteryKw = totalKw / efficiency;
    const batteryW = batteryKw * 1000;
    const rawAh = (batteryW * (autonomyMin / 60)) / (batteryV * tech.dod);
    const designAh = rawAh * 1.15;
    const ah = pythonRound(designAh, 0);
    let cells = 0;
    let roomNote = "Module Li-ion — tham khảo nhà sản xuất về cấu hình chuỗi";
    if (technology === "VRLA_AGM" || technology === "VRLA_GEL") {
      cells = Math.ceil(batteryV / tech.cell);
      roomNote = `${cells} × bình 2V mắc nối tiếp (chuỗi ${formatFixed(batteryV, 0)}V)`;
    }
    const achievable = batteryW > 0 ? ((designAh * batteryV * tech.dod) / batteryW) * 60 : 0;
    const charger = designAh / 10;
    const result: UpsSizingResult = {
      status: "success",
      region,
      standard: regional.standard,
      total_load_kva: pythonRound(totalKva, 3),
      total_load_kw: pythonRound(totalKw, 3),
      weighted_pf: pythonRound(weighted, 4),
      design_kva: pythonRound(design, 2),
      selected_kva: selected,
      selected_kw: pythonRound(selected * upsPf, 2),
      num_ups_units: numUnits,
      redundancy,
      loading_pct: pythonRound((totalKva / totalSelected) * 100, 1),
      battery_technology: tech.description,
      battery_voltage_dc: batteryV,
      battery_capacity_ah: ah,
      num_battery_strings: technology === "LI_ION" ? 1 : 1,
      num_cells_per_string: cells,
      battery_room_note: roomNote,
      charger_current_a: pythonRound(charger, 2),
      recharge_time_h: pythonRound(designAh / charger, 1),
      required_autonomy_min: autonomyMin,
      achievable_autonomy_min: pythonRound(achievable, 1),
      autonomy_ok: achievable >= autonomyMin,
      regional_min_autonomy_min: regional.autonomy,
      compliant: achievable >= regional.autonomy,
      note: regional.note,
      summary: "",
    };
    result.summary = [
      "=== TÍNH CHỌN UPS ===",
      `Tiêu chuẩn: ${result.standard}`,
      `Dự án: ${project}  |  Vị trí: ${location}`,
      "",
      "--- TẢI ---",
      `Tổng tải: ${formatFixed(result.total_load_kva, 2)} kVA / ${formatFixed(result.total_load_kw, 2)} kW`,
      `PF bình quân: ${formatFixed(result.weighted_pf, 3)}`,
      `kVA thiết kế (gồm ${formatFixed(expansion, 0)}% dự phòng phát triển): ${formatFixed(result.design_kva, 2)} kVA`,
      "",
      "--- LỰA CHỌN UPS ---",
      `Mức dự phòng: ${result.redundancy}`,
      `Đã chọn: ${result.num_ups_units} × ${formatFixed(result.selected_kva, 0)} kVA UPS`,
      `Định mức đơn vị: ${formatFixed(result.selected_kva, 0)} kVA / ${formatFixed(result.selected_kw, 0)} kW @ PF ${upsPf}`,
      `Mức tải: ${formatFixed(result.loading_pct, 1)}%`,
      "",
      "--- ẮC QUY ---",
      `Công nghệ: ${result.battery_technology}`,
      `Điện áp ắc quy: ${formatFixed(result.battery_voltage_dc, 0)} V DC`,
      `Dung lượng yêu cầu: ${formatFixed(result.battery_capacity_ah, 0)} Ah`,
      `Cấu hình chuỗi: ${result.battery_room_note}`,
      `Thời gian cấp điện yêu cầu: ${result.required_autonomy_min} phút`,
      `Thời gian cấp điện có thể đạt: ${formatFixed(result.achievable_autonomy_min, 1)} phút  (${result.autonomy_ok ? "ĐẠT" : "KHÔNG ĐỦ"})`,
      "",
      "--- BỘ SẠC ---",
      `Dòng sạc: ${formatFixed(result.charger_current_a, 1)} A (tốc độ C10)`,
      `Thời gian sạc lại: ${formatFixed(result.recharge_time_h, 1)} giờ (0→100%)`,
      "",
      "--- TUÂN THỦ ---",
      `Thời gian cấp điện tối thiểu theo khu vực: ${result.regional_min_autonomy_min} phút`,
      `Đạt yêu cầu: ${result.compliant ? "CÓ" : "KHÔNG"}`,
      result.note,
    ].join("\n");
    return result;
  } catch (error) {
    rethrow(error);
  }
}

const PANEL_MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63];
const PANEL_MCCB = [63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600];
const PANEL_ACB = [800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];

function nextProtection(ib: number): number {
  const all = [...PANEL_MCB, ...PANEL_MCCB, ...PANEL_ACB].sort((a, b) => a - b);
  for (const rating of all) if (rating >= ib) return rating;
  return pythonRound((ib * 1.25) / 100) * 100;
}

export interface PanelCircuitResult {
  circuit_no: string;
  description: string;
  load_kw: number;
  demand_kw: number;
  demand_kva: number;
  current_a: number;
  protection_a: number;
  cable_size_mm2: number;
  vd_percent: number;
  phases: number;
  space_reserved: boolean;
  compliant: boolean;
  notes: string;
}

export interface PanelScheduleResult {
  status: "success";
  region: string;
  standard: string;
  panel_name: string;
  panel_reference: string;
  num_circuits: number;
  num_ways: number;
  total_connected_kw: number;
  total_demand_kw: number;
  total_demand_kva: number;
  overall_pf: number;
  incomer_current_a: number;
  incomer_protection_a: number;
  phase_a_kw: number;
  phase_b_kw: number;
  phase_c_kw: number;
  phase_imbalance_pct: number;
  phase_balanced: boolean;
  spare_pct: number;
  compliant: boolean;
  circuits: PanelCircuitResult[];
  summary: string;
}

export function panelSchedule(body: Body): PanelScheduleResult {
  try {
    const region = readRegionFree(body);
    const sub = readString(body, "sub_region", "");
    const panelName = readString(body, "panel_name", "Distribution Board DB-01");
    const panelRef = readString(body, "panel_reference", "DB-01");
    readString(body, "location", "");
    const fedFrom = readString(body, "fed_from", "MLVDB");
    const supply = readFloat(body, "supply_voltage_lv", {}, 400);
    readFloat(body, "incoming_cable_size_mm2", {}, 150);
    const circuitsIn = readList(body, "circuits");
    const spare = readFloat(body, "future_spare_pct", {}, 20);
    const kvaLimit = readOptionalFloat(body, "panel_kva_limit", {});
    const project = readString(body, "project_name", "");
    const engineer = readString(body, "engineer", "");
    const drawing = readString(body, "drawing_ref", "");
    const adapter = adapterFor(region, sub);
    const sqrt3 = Math.sqrt(3);
    const v1 = supply / sqrt3;
    let totalKw = 0;
    let totalKvar = 0;
    let connected = 0;
    const phaseKw = [0, 0, 0];
    let phaseIdx = 0;
    const circuits: PanelCircuitResult[] = [];
    circuitsIn.forEach((item, index) => {
      let cable = nestedString(item, "circuits", index, "cable_type", "XLPE_CU");
      let methodIn = nestedString(item, "circuits", index, "installation_method", "C");
      [methodIn, cable] = normaliseAustralia(region, methodIn, cable);
      const circuitNo = nestedString(item, "circuits", index, "circuit_no", "");
      const description = nestedString(item, "circuits", index, "description", "");
      const loadKw = nestedFloat(item, "circuits", index, "load_kw", { ge: 0 }, 0);
      const pfIn = nestedFloat(item, "circuits", index, "power_factor", { ge: 0.1, le: 1 }, 0.85);
      const df = nestedFloat(item, "circuits", index, "demand_factor", { ge: 0.1, le: 1 }, 1);
      const phases = nestedInt(item, "circuits", index, "phases", {}, 1);
      const circuitType = nestedString(item, "circuits", index, "circuit_type", "power");
      const lengthM = nestedFloat(item, "circuits", index, "cable_length_m", { gt: 0 }, 30);
      const reserved = nestedBool(item, "space_reserved", false);
      const row: PanelCircuitResult = {
        circuit_no: circuitNo,
        description,
        load_kw: loadKw,
        demand_kw: 0,
        demand_kva: 0,
        current_a: 0,
        protection_a: 0,
        cable_size_mm2: 0,
        vd_percent: 0,
        phases,
        space_reserved: reserved,
        compliant: true,
        notes: "",
      };
      if (reserved || loadKw <= 0) {
        row.notes = "Dành trống";
        circuits.push(row);
        return;
      }
      const demandKw = loadKw * df;
      const pf = Math.max(0.1, Math.min(1, pfIn));
      const demandKva = demandKw / pf;
      const demandKvar = demandKw * Math.tan(Math.acos(pf));
      const ib = phases === 3 ? (demandKva * 1000) / (sqrt3 * supply) : (demandKva * 1000) / v1;
      const voltage = phases === 3 ? supply : v1;
      const method = resolveMethod(adapter, cable, methodIn);
      const ratingOf = (size: number): number | null => {
        try {
          return adapter.current(cable, method, size);
        } catch (error) {
          if (error instanceof RatingError) return null;
          throw error;
        }
      };
      let selected: number | null = null;
      for (const size of adapter.sizes) {
        const it = ratingOf(size);
        if (it !== null && it >= ib) {
          selected = size;
          break;
        }
      }
      if (selected === null) {
        for (let i = adapter.sizes.length - 1; i >= 0; i -= 1) {
          if (ratingOf(adapter.sizes[i]) !== null) {
            selected = adapter.sizes[i];
            break;
          }
        }
        selected = selected ?? adapter.sizes[adapter.sizes.length - 1];
        row.notes = `${row.notes ? `${row.notes} ` : ""}⚠️ Dòng tải ${formatFixed(ib, 0)}A vượt cáp có định mức lớn nhất trong bảng; kiểm tra với các đường chạy song song.`;
      }
      let mv = adapter.voltageDropMv(cable, selected, phases);
      let vdPct = ((mv * ib * lengthM) / 1000 / voltage) * 100;
      const limit = adapter.voltageDropLimit(circuitType);
      if (vdPct > limit && adapter.sizes.length > 1) {
        for (const size of adapter.sizes) {
          if (size <= selected) continue;
          mv = adapter.voltageDropMv(cable, size, phases);
          const nextPct = ((mv * ib * lengthM) / 1000 / voltage) * 100;
          if (nextPct <= limit) {
            selected = size;
            vdPct = nextPct;
            break;
          }
        }
      }
      row.demand_kw = pythonRound(demandKw, 3);
      row.demand_kva = pythonRound(demandKva, 3);
      row.current_a = pythonRound(ib, 2);
      row.protection_a = nextProtection(ib);
      row.cable_size_mm2 = selected;
      row.vd_percent = pythonRound(vdPct, 2);
      row.compliant = vdPct <= limit;
      if (phases === 1) {
        phaseKw[phaseIdx % 3] += demandKw;
        phaseIdx += 1;
      } else {
        phaseKw[0] += demandKw / 3;
        phaseKw[1] += demandKw / 3;
        phaseKw[2] += demandKw / 3;
      }
      totalKw += demandKw;
      totalKvar += demandKvar;
      connected += loadKw;
      circuits.push(row);
    });
    const totalKva = totalKw ** 2 + totalKvar ** 2 > 0 ? Math.sqrt(totalKw ** 2 + totalKvar ** 2) : 0;
    const incomer = totalKva > 0 ? (totalKva * 1000) / (sqrt3 * supply) : 0;
    let imbalance = 0;
    if (Math.max(...phaseKw) > 0) {
      const avg = (phaseKw[0] + phaseKw[1] + phaseKw[2]) / 3;
      const maxDev = Math.max(...phaseKw.map((value) => Math.abs(value - avg)));
      imbalance = avg > 0 ? (maxDev / avg) * 100 : 0;
    }
    const active = circuits.filter((circuit) => !circuit.space_reserved);
    const result: PanelScheduleResult = {
      status: "success",
      region,
      standard: adapter.wiringStandard,
      panel_name: panelName,
      panel_reference: panelRef,
      num_circuits: active.length,
      num_ways: circuits.length,
      total_connected_kw: pythonRound(connected, 2),
      total_demand_kw: pythonRound(totalKw, 2),
      total_demand_kva: pythonRound(totalKva, 2),
      overall_pf: totalKva > 0 ? pythonRound(totalKw / totalKva, 4) : 1,
      incomer_current_a: pythonRound(incomer, 2),
      incomer_protection_a: nextProtection(incomer),
      phase_a_kw: pythonRound(phaseKw[0], 2),
      phase_b_kw: pythonRound(phaseKw[1], 2),
      phase_c_kw: pythonRound(phaseKw[2], 2),
      phase_imbalance_pct: pythonRound(imbalance, 1),
      phase_balanced: imbalance <= 10,
      spare_pct: kvaLimit ? pythonRound((1 - totalKva / kvaLimit) * 100, 1) : pythonRound(spare, 1),
      compliant: active.every((circuit) => circuit.compliant),
      circuits,
      summary: "",
    };
    result.summary = [
      `=== BẢNG LỊCH TỦ PHÂN ĐIỆN: ${result.panel_name} ===`,
      `Tiêu chuẩn: ${result.standard}`,
      `Dự án: ${project}  |  Kỹ sư: ${engineer}  |  Số hiệu: ${drawing}`,
      "",
      "--- ĐƯỜNG CẤP NGUỒN ---",
      `Cấp từ: ${fedFrom}`,
      `Tổng nhu cầu: ${formatFixed(result.total_demand_kw, 1)} kW / ${formatFixed(result.total_demand_kva, 1)} kVA`,
      `PF tổng thể: ${formatFixed(result.overall_pf, 3)}`,
      `Dòng đường cấp nguồn: ${formatFixed(result.incomer_current_a, 1)} A`,
      `Bảo vệ đường cấp nguồn: ${formatFixed(result.incomer_protection_a, 0)} A`,
      "",
      "--- CÂN BẰNG PHA ---",
      `Pha A: ${formatFixed(result.phase_a_kw, 1)} kW`,
      `Pha B: ${formatFixed(result.phase_b_kw, 1)} kW`,
      `Pha C: ${formatFixed(result.phase_c_kw, 1)} kW`,
      `Mất cân bằng: ${formatFixed(result.phase_imbalance_pct, 1)}%  (${result.phase_balanced ? "ĐẠT" : "CẦN TÁI CÂN BẰNG PHA"})`,
      "",
      `Mạch: ${result.num_circuits} đang hoạt động + ${result.num_ways - result.num_circuits} dự phòng = ${result.num_ways} ngáng`,
      `Tuân thủ: ${result.compliant ? "ĐẠT" : "KHÔNG ĐẠT — kiểm tra sụt áp các mạch được đánh dấu"}`,
    ].join("\n");
    return result;
  } catch (error) {
    rethrow(error);
  }
}
