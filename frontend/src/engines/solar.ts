/**
 * Hệ điện mặt trời (Solar PV). Bản song sinh của `backend/engines/solar/pv.py` và
 * `android-native/.../engine/SolarEngine.kt`; ba bản được đối chiếu bằng
 * `backend/tests/solar_fixtures.json`.
 *
 * Đây là công cụ tính sơ bộ: ngưỡng và hệ số mặc định là giả thiết của công cụ,
 * chưa đối chiếu điều khoản tiêu chuẩn.
 */
import { CalcError } from "./errors.ts";

type Body = Record<string, unknown>;

const DC_CABLE_SIZES = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];
/** Điện trở suất đồng ở nhiệt độ làm việc, Ω·mm²/m (IEC 60364-5-52, Phụ lục G). */
const RHO_CU = 0.0225;

export const SOLAR_BASIS = {
  pv: "Ước tính theo giờ nắng đỉnh (PSH) và hiệu suất hệ thống",
  string: "Tham khảo IEC 62548",
  dcCable: "Sụt áp DC, ρ đồng = 0,0225 Ω·mm²/m",
  battery: "Cân bằng năng lượng và công suất",
  payback: "Hoàn vốn giản đơn, không chiết khấu",
} as const;

interface Bounds {
  gt?: number;
  ge?: number;
  le?: number;
  lt?: number;
}

function num(body: Body, field: string, b: Bounds = {}): number {
  const raw = body[field];
  const v = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
  if (!Number.isFinite(v)) throw new CalcError(`${field}: Giá trị phải là số hợp lệ`);
  if (b.gt !== undefined && !(v > b.gt)) throw new CalcError(`${field}: Giá trị phải lớn hơn ${b.gt}`);
  if (b.ge !== undefined && !(v >= b.ge)) throw new CalcError(`${field}: Giá trị phải lớn hơn hoặc bằng ${b.ge}`);
  if (b.lt !== undefined && !(v < b.lt)) throw new CalcError(`${field}: Giá trị phải nhỏ hơn ${b.lt}`);
  if (b.le !== undefined && !(v <= b.le)) throw new CalcError(`${field}: Giá trị phải nhỏ hơn hoặc bằng ${b.le}`);
  return v;
}

function int(body: Body, field: string, b: Bounds = {}): number {
  const v = num(body, field, b);
  if (!Number.isInteger(v)) throw new CalcError(`${field}: Giá trị phải là số nguyên`);
  return v;
}

/** Làm tròn nửa lên; cả ba bộ máy dùng cùng công thức để kết quả trùng khớp. */
function round(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.floor(value * f + 0.5) / f;
}

// Bù sai số dấu phẩy động để 20,000000001 không bị làm tròn lên 21.
const ceilSafe = (v: number) => Math.ceil(v - 1e-9);
const floorSafe = (v: number) => Math.floor(v + 1e-9);

export function pvSizing(body: Body) {
  const monthly = num(body, "monthly_consumption_kwh", { gt: 0 });
  const offset = num(body, "offset_pct", { gt: 0, le: 200 });
  const psh = num(body, "peak_sun_hours", { gt: 0, le: 8 });
  const pr = num(body, "performance_ratio", { gt: 0, le: 1 });
  const panelWp = num(body, "panel_wp", { gt: 0 });
  const panelArea = num(body, "panel_area_m2", { gt: 0 });
  const spacing = num(body, "spacing_factor", { ge: 1, le: 4 });
  const roof = num(body, "available_area_m2", { ge: 0 });
  const dcAc = num(body, "dc_ac_ratio", { gt: 0, le: 2 });

  const dailyTarget = (((monthly * 12) / 365) * offset) / 100;
  const requiredKwp = dailyTarget / (psh * pr);
  const panels = Math.max(1, ceilSafe((requiredKwp * 1000) / panelWp));
  const kwp = (panels * panelWp) / 1000;
  const areaNeeded = panels * panelArea * spacing;
  const annual = kwp * psh * pr * 365;
  const areaChecked = roof > 0;
  const areaOk = !areaChecked || areaNeeded <= roof + 1e-9;
  const maxPanels = areaChecked ? floorSafe(roof / (panelArea * spacing)) : null;

  const warnings: string[] = [];
  if (!areaChecked) warnings.push("Chưa kiểm tra diện tích mái (đang để 0).");
  if (!areaOk) warnings.push(`Diện tích mái không đủ: chỉ lắp được khoảng ${maxPanels} tấm.`);
  warnings.push("Giờ nắng đỉnh và hiệu suất hệ thống phải lấy theo vị trí, hướng và độ nghiêng thực tế.");

  return {
    status: "success",
    standard: SOLAR_BASIS.pv,
    required_kwp: round(requiredKwp, 2),
    num_panels: panels,
    installed_kwp: round(kwp, 2),
    inverter_kw_ac: round(kwp / dcAc, 2),
    roof_area_needed_m2: round(areaNeeded, 1),
    area_checked: areaChecked,
    area_ok: areaOk,
    max_panels_on_roof: maxPanels,
    daily_yield_kwh: round(annual / 365, 1),
    monthly_yield_kwh: round(annual / 12, 0),
    annual_yield_kwh: round(annual, 0),
    coverage_pct: round((annual / (monthly * 12)) * 100, 1),
    warnings,
  };
}

export function stringSizing(body: Body) {
  const voc = num(body, "module_voc_v", { gt: 0 });
  const vmp = num(body, "module_vmp_v", { gt: 0 });
  const isc = num(body, "module_isc_a", { gt: 0 });
  const imp = num(body, "module_imp_a", { gt: 0 });
  const kVoc = num(body, "voc_temp_coeff_pct", { ge: -1, le: 0 });
  const kVmp = num(body, "vmp_temp_coeff_pct", { ge: -1, le: 0 });
  const kIsc = num(body, "isc_temp_coeff_pct", { ge: 0, le: 1 });
  const maxFuse = num(body, "module_max_fuse_a", { gt: 0 });
  const tMin = num(body, "cell_temp_min_c", { ge: -50, le: 60 });
  const tMax = num(body, "cell_temp_max_c", { ge: 0, le: 100 });
  const maxDc = num(body, "inverter_max_dc_v", { gt: 0 });
  const mpptMin = num(body, "mppt_min_v", { gt: 0 });
  const mpptMax = num(body, "mppt_max_v", { gt: 0 });
  const mpptCurrent = num(body, "mppt_max_current_a", { gt: 0 });
  const mpptIsc = num(body, "mppt_max_isc_a", { gt: 0 });
  const modules = int(body, "modules_per_string", { ge: 1, le: 100 });
  const strings = int(body, "strings_per_mppt", { ge: 1, le: 50 });

  if (!(tMin < tMax)) throw new CalcError("cell_temp_min_c: Nhiệt độ thấp nhất phải nhỏ hơn nhiệt độ cao nhất");
  if (!(mpptMin < mpptMax)) throw new CalcError("mppt_min_v: Điện áp MPPT nhỏ nhất phải nhỏ hơn điện áp lớn nhất");
  if (!(vmp < voc)) throw new CalcError("module_vmp_v: Vmp phải nhỏ hơn Voc");
  if (!(imp <= isc)) throw new CalcError("module_imp_a: Imp không được lớn hơn Isc");

  const vocColdModule = voc * (1 + (kVoc / 100) * (tMin - 25));
  const vmpHotModule = vmp * (1 + (kVmp / 100) * (tMax - 25));
  const vmpColdModule = vmp * (1 + (kVmp / 100) * (tMin - 25));
  const iscHot = isc * (1 + (kIsc / 100) * (tMax - 25));
  if (!(vocColdModule > 0 && vmpHotModule > 0 && vmpColdModule > 0)) {
    throw new CalcError("vmp_temp_coeff_pct: Hệ số nhiệt cho điện áp không hợp lệ ở dải nhiệt độ này");
  }

  const vocCold = vocColdModule * modules;
  const vmpHot = vmpHotModule * modules;
  const vmpCold = vmpColdModule * modules;
  const operatingCurrent = imp * strings;
  const shortCircuitCurrent = iscHot * strings;

  const vocOk = vocCold <= maxDc + 1e-9;
  const mpptLowOk = vmpHot >= mpptMin - 1e-9;
  const mpptHighOk = vmpCold <= mpptMax + 1e-9;
  const currentOk = operatingCurrent <= mpptCurrent + 1e-9;
  const iscOk = shortCircuitCurrent <= mpptIsc + 1e-9;

  const minModules = Math.max(1, ceilSafe(mpptMin / vmpHotModule));
  const maxModules = floorSafe(Math.min(maxDc / vocColdModule, mpptMax / vmpColdModule));
  const maxStrings = floorSafe(Math.min(mpptCurrent / imp, mpptIsc / iscHot));

  const fuseRequired = strings >= 3;
  const fuseMin = 1.5 * isc;
  const fuseMax = Math.min(2.4 * isc, maxFuse);

  const warnings: string[] = [];
  if (!vocOk) warnings.push("Voc ở nhiệt độ thấp nhất vượt điện áp DC tối đa: có thể làm hỏng inverter. Giảm số tấm trong chuỗi.");
  if (!mpptLowOk) warnings.push("Vmp lúc pin nóng thấp hơn dải MPPT. Tăng số tấm trong chuỗi.");
  if (!mpptHighOk) warnings.push("Vmp lúc pin lạnh cao hơn dải MPPT. Giảm số tấm trong chuỗi.");
  if (!currentOk) warnings.push("Dòng làm việc vượt dòng tối đa của MPPT: inverter sẽ cắt giảm công suất. Giảm số chuỗi.");
  if (!iscOk) warnings.push("Dòng ngắn mạch vượt giới hạn của MPPT. Giảm số chuỗi.");
  if (minModules > maxModules) warnings.push("Không có số tấm mỗi chuỗi nào phù hợp với inverter này.");
  if (fuseRequired && fuseMin > fuseMax) warnings.push("Không có cỡ cầu chì chuỗi thỏa đồng thời 1,5·Isc và giới hạn cầu chì của tấm pin.");
  warnings.push("Đối chiếu thông số với datasheet tấm pin và inverter; chưa xét tấm hai mặt (bifacial).");

  return {
    status: "success",
    standard: SOLAR_BASIS.string,
    voc_cold_v: round(vocCold, 1),
    vmp_hot_v: round(vmpHot, 1),
    vmp_cold_v: round(vmpCold, 1),
    operating_current_a: round(operatingCurrent, 2),
    short_circuit_current_a: round(shortCircuitCurrent, 2),
    voc_ok: vocOk,
    mppt_low_ok: mpptLowOk,
    mppt_high_ok: mpptHighOk,
    current_ok: currentOk,
    isc_ok: iscOk,
    compliant: vocOk && mpptLowOk && mpptHighOk && currentOk && iscOk,
    min_modules_per_string: minModules,
    max_modules_per_string: maxModules,
    max_strings_per_mppt: maxStrings,
    fuse_required: fuseRequired,
    fuse_min_a: round(fuseMin, 1),
    fuse_max_a: round(fuseMax, 1),
    warnings,
  };
}

export function dcCable(body: Body) {
  const current = num(body, "current_a", { gt: 0 });
  const voltage = num(body, "voltage_v", { gt: 0 });
  const length = num(body, "length_m", { gt: 0 });
  const size = num(body, "cable_size_mm2", { gt: 0 });
  const limit = num(body, "max_drop_pct", { gt: 0, le: 10 });

  const drop = (2 * length * current * RHO_CU) / size;
  const dropPct = (drop / voltage) * 100;
  const minSize = (2 * length * current * RHO_CU) / ((voltage * limit) / 100);
  const recommended = DC_CABLE_SIZES.find((s) => s >= minSize - 1e-9) ?? null;
  const compliant = dropPct <= limit + 1e-9;

  const warnings: string[] = [];
  if (recommended === null) warnings.push("Vượt dải tiết diện của công cụ: chia nhỏ mạch hoặc nâng điện áp chuỗi.");
  warnings.push("Chỉ kiểm tra sụt áp. Chưa kiểm tra khả năng tải dòng của cáp PV theo nhiệt độ và cách lắp đặt.");

  return {
    status: "success",
    standard: SOLAR_BASIS.dcCable,
    voltage_drop_v: round(drop, 2),
    voltage_drop_pct: round(dropPct, 2),
    voltage_drop_limit_pct: limit,
    compliant,
    power_loss_w: round(drop * current, 1),
    min_size_calc_mm2: round(minSize, 2),
    recommended_size_mm2: recommended,
    warnings,
  };
}

export function battery(body: Body) {
  const daily = num(body, "daily_backup_kwh", { gt: 0 });
  const days = num(body, "autonomy_days", { gt: 0, le: 30 });
  const dod = num(body, "depth_of_discharge", { gt: 0, le: 1 });
  const eff = num(body, "efficiency", { gt: 0, le: 1 });
  const voltage = num(body, "battery_voltage_v", { gt: 0 });
  const moduleKwh = num(body, "module_kwh", { gt: 0 });
  const moduleKw = num(body, "module_max_kw", { gt: 0 });
  const peak = num(body, "peak_load_kw", { gt: 0 });

  const required = (daily * days) / (dod * eff);
  const byEnergy = Math.max(1, ceilSafe(required / moduleKwh));
  const byPower = Math.max(1, ceilSafe(peak / moduleKw));
  const modules = Math.max(byEnergy, byPower);
  const installed = modules * moduleKwh;

  const warnings: string[] = [];
  if (byPower > byEnergy) warnings.push("Số bộ pin do công suất đỉnh quyết định, không phải do dung lượng.");
  warnings.push("Kiểm tra dòng sạc/xả, số bộ ghép song song tối đa và khả năng tương thích inverter theo nhà sản xuất.");

  return {
    status: "success",
    standard: SOLAR_BASIS.battery,
    required_capacity_kwh: round(required, 2),
    modules_by_energy: byEnergy,
    modules_by_power: byPower,
    num_modules: modules,
    installed_capacity_kwh: round(installed, 2),
    usable_energy_kwh: round(installed * dod * eff, 2),
    capacity_ah: round((installed * 1000) / voltage, 0),
    peak_discharge_current_a: round((peak * 1000) / (voltage * eff), 1),
    warnings,
  };
}

export function payback(body: Body) {
  const kwp = num(body, "system_kwp", { gt: 0 });
  const specificYield = num(body, "specific_yield_kwh_kwp", { gt: 0, le: 2500 });
  const investment = num(body, "investment_million_vnd", { gt: 0 });
  const selfUse = num(body, "self_consumption_pct", { ge: 0, le: 100 });
  const tariff = num(body, "tariff_vnd_kwh", { ge: 0 });
  const exportPrice = num(body, "export_price_vnd_kwh", { ge: 0 });
  const om = num(body, "om_pct_per_year", { ge: 0, le: 20 });
  const degradation = num(body, "degradation_pct_per_year", { ge: 0, le: 10 });
  const escalation = num(body, "tariff_escalation_pct", { ge: 0, le: 30 });
  const years = int(body, "analysis_years", { ge: 1, le: 40 });

  const omCost = (investment * om) / 100;
  const share = selfUse / 100;
  let output = kwp * specificYield;
  let price = tariff;
  let cumulative = -investment;
  let paybackYears: number | null = null;
  let totalYield = 0;
  let firstSaving = 0;
  for (let year = 1; year <= years; year += 1) {
    // Triệu đồng mỗi năm.
    const income = (output * (share * price + (1 - share) * exportPrice)) / 1e6;
    const net = income - omCost;
    if (year === 1) firstSaving = net;
    if (paybackYears === null && net > 0 && cumulative + net >= 0) paybackYears = year - 1 - cumulative / net;
    cumulative += net;
    totalYield += output;
    output *= 1 - degradation / 100;
    price *= 1 + escalation / 100;
  }

  const warnings: string[] = [];
  if (paybackYears === null) warnings.push("Chưa hoàn vốn trong thời gian phân tích.");
  warnings.push("Giá điện, giá bán điện dư và suất đầu tư do bạn nhập; kiểm tra quy định hiện hành.");
  warnings.push("Chưa tính chiết khấu dòng tiền, lãi vay, thuế và chi phí thay inverter hoặc pin.");

  return {
    status: "success",
    standard: SOLAR_BASIS.payback,
    first_year_yield_kwh: round(kwp * specificYield, 0),
    total_yield_kwh: round(totalYield, 0),
    first_year_net_million_vnd: round(firstSaving, 2),
    total_net_profit_million_vnd: round(cumulative, 2),
    payback_reached: paybackYears !== null,
    payback_years: paybackYears === null ? null : round(paybackYears, 1),
    analysis_years: years,
    warnings,
  };
}
