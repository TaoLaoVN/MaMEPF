// Cấu hình các máy tính hệ điện mặt trời. Giá trị mặc định khớp bản Android (CalculatorsSolar.kt).

import type { CalculatorConfig, Field, ResultView } from "./calculators.tsx";

const n = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);
const notes = (d: Record<string, unknown>): string[] => (d.warnings as string[]) ?? [];

const num = (name: string, label: string, value: number, hint?: string): Field => ({
  name,
  label,
  type: "number",
  default: value,
  hint,
});

function solar(
  slug: string,
  name: string,
  standard: string,
  blurb: string,
  endpoint: string,
  fields: Field[],
  view: (d: Record<string, unknown>) => ResultView,
): CalculatorConfig {
  return {
    slug,
    name,
    discipline: "Solar",
    icon: "☀️",
    standard,
    blurb,
    endpoint: `/api/solar/${endpoint}`,
    fields,
    result: (d) => ({ ...view(d), warnings: notes(d), note: String(d.standard ?? "") }),
  };
}

const pvSizing = solar(
  "solar-pv-sizing",
  "Công suất hệ pin mặt trời",
  "Ước tính theo giờ nắng đỉnh",
  "Công suất kWp, số tấm pin, công suất inverter, diện tích mái và sản lượng dự kiến từ điện tiêu thụ.",
  "pv-sizing",
  [
    num("monthly_consumption_kwh", "Điện năng tiêu thụ E (kWh/tháng)", 600),
    num("offset_pct", "Tỷ lệ muốn bù (%)", 80),
    num("peak_sun_hours", "Giờ nắng đỉnh (h/ngày)", 4.2, "Lấy theo vị trí công trình (PVGIS, Global Solar Atlas)"),
    num("performance_ratio", "Hiệu suất hệ thống PR (0–1)", 0.78, "Gồm tổn thất nhiệt, bụi, cáp, inverter"),
    num("panel_wp", "Công suất tấm pin Pmax (Wp)", 580),
    num("panel_area_m2", "Diện tích một tấm S (m²)", 2.58),
    num("spacing_factor", "Hệ số chiếm mái", 1.3, "Tính cả lối đi và khoảng cách hàng"),
    num("available_area_m2", "Diện tích mái khả dụng S (m²)", 60, "Nhập 0 để bỏ qua"),
    num("dc_ac_ratio", "Tỷ lệ DC/AC", 1.2),
  ],
  (d) => ({
    headline: { label: "Công suất lắp đặt P", value: n(d.installed_kwp), unit: "kWp" },
    badge: d.area_checked ? { ok: Boolean(d.area_ok), text: d.area_ok ? "Mái đủ diện tích" : "Mái không đủ diện tích" } : undefined,
    stats: [
      { label: "Số tấm pin", value: n(d.num_panels), unit: "tấm" },
      { label: "Công suất cần P", value: n(d.required_kwp), unit: "kWp" },
      { label: "Inverter gợi ý", value: n(d.inverter_kw_ac), unit: "kW AC" },
      { label: "Diện tích mái cần S", value: n(d.roof_area_needed_m2), unit: "m²" },
      ...(d.max_panels_on_roof != null ? [{ label: "Mái chứa tối đa", value: n(d.max_panels_on_roof), unit: "tấm" }] : []),
      { label: "Sản lượng ngày E", value: n(d.daily_yield_kwh), unit: "kWh" },
      { label: "Sản lượng tháng E", value: n(d.monthly_yield_kwh), unit: "kWh" },
      { label: "Sản lượng năm E", value: n(d.annual_yield_kwh), unit: "kWh" },
      { label: "Tỷ lệ đáp ứng tiêu thụ", value: n(d.coverage_pct), unit: "%" },
    ],
  }),
);

function fuseText(d: Record<string, unknown>): string {
  if (!d.fuse_required) return "Thường không cần (≤ 2 chuỗi)";
  if (n(d.fuse_min_a) > n(d.fuse_max_a)) return "Không có cỡ phù hợp";
  return `${n(d.fuse_min_a)}–${n(d.fuse_max_a)} A`;
}

const stringSizing = solar(
  "solar-string",
  "Ghép chuỗi pin – inverter",
  "Tham khảo IEC 62548",
  "Kiểm tra số tấm mỗi chuỗi và số chuỗi mỗi MPPT theo điện áp, dòng ở nhiệt độ cực trị; gợi ý cầu chì chuỗi.",
  "string-sizing",
  [
    num("module_voc_v", "Tấm pin: Voc (V)", 51.6),
    num("module_vmp_v", "Tấm pin: Vmp (V)", 43.2),
    num("module_isc_a", "Tấm pin: Isc (A)", 14.3),
    num("module_imp_a", "Tấm pin: Imp (A)", 13.45),
    num("voc_temp_coeff_pct", "Hệ số nhiệt Voc (%/°C)", -0.25),
    num("vmp_temp_coeff_pct", "Hệ số nhiệt Vmp (%/°C)", -0.3, "Datasheet không ghi thì dùng hệ số Pmax"),
    num("isc_temp_coeff_pct", "Hệ số nhiệt Isc (%/°C)", 0.045),
    num("module_max_fuse_a", "Cầu chì tối đa của tấm (A)", 30),
    num("cell_temp_min_c", "Nhiệt độ pin thấp nhất Tmin (°C)", 10, "Vùng núi lạnh cần nhập thấp hơn"),
    num("cell_temp_max_c", "Nhiệt độ pin cao nhất Tmax (°C)", 70),
    num("inverter_max_dc_v", "Inverter: điện áp DC tối đa Udc,max (V)", 1100),
    num("mppt_min_v", "MPPT: điện áp nhỏ nhất Umin (V)", 200),
    num("mppt_max_v", "MPPT: điện áp lớn nhất Umax (V)", 1000),
    num("mppt_max_current_a", "MPPT: dòng làm việc tối đa Imax (A)", 32),
    num("mppt_max_isc_a", "MPPT: dòng ngắn mạch tối đa Isc,max (A)", 40),
    num("modules_per_string", "Số tấm mỗi chuỗi", 16),
    num("strings_per_mppt", "Số chuỗi song song mỗi MPPT", 2),
  ],
  (d) => {
    const possible = n(d.min_modules_per_string) <= n(d.max_modules_per_string);
    return {
      headline: {
        label: "Số tấm mỗi chuỗi phù hợp",
        value: possible ? `${n(d.min_modules_per_string)}–${n(d.max_modules_per_string)}` : "Không có",
        unit: possible ? "tấm" : undefined,
      },
      badge: { ok: Boolean(d.compliant), text: d.compliant ? "Cấu hình đạt" : "Cấu hình không đạt" },
      stats: [
        { label: "Voc khi pin lạnh", value: n(d.voc_cold_v), unit: "V" },
        { label: "Vmp khi pin nóng", value: n(d.vmp_hot_v), unit: "V" },
        { label: "Vmp khi pin lạnh", value: n(d.vmp_cold_v), unit: "V" },
        { label: "Dòng làm việc I mỗi MPPT", value: n(d.operating_current_a), unit: "A" },
        { label: "Dòng ngắn mạch Isc mỗi MPPT", value: n(d.short_circuit_current_a), unit: "A" },
        { label: "Số chuỗi tối đa mỗi MPPT", value: n(d.max_strings_per_mppt) },
        { label: "Cầu chì chuỗi", value: fuseText(d) },
      ],
    };
  },
);

const dcCable = solar(
  "solar-dc-cable",
  "Cáp DC hệ pin mặt trời",
  "Sụt áp DC",
  "Sụt áp, tổn hao và tiết diện tối thiểu của cáp đồng phía DC.",
  "dc-cable",
  [
    num("current_a", "Dòng làm việc I (A)", 13.45),
    num("voltage_v", "Điện áp làm việc của chuỗi U (V)", 691),
    num("length_m", "Chiều dài một chiều L (m)", 30, "Công cụ tự tính cả dây dương và âm"),
    {
      name: "cable_size_mm2",
      label: "Tiết diện cáp S (mm²)",
      type: "select",
      default: 4,
      options: [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95].map((v) => ({ value: v, label: `${v} mm²` })),
    },
    num("max_drop_pct", "Sụt áp cho phép ΔUmax (%)", 1),
  ],
  (d) => ({
    headline: { label: "Sụt áp DC", value: `${n(d.voltage_drop_pct)}%`, unit: `/ ${n(d.voltage_drop_limit_pct)}%` },
    badge: { ok: Boolean(d.compliant), text: d.compliant ? "Trong giới hạn" : "Vượt giới hạn" },
    stats: [
      { label: "Sụt áp ΔU", value: n(d.voltage_drop_v), unit: "V" },
      { label: "Tổn hao công suất ΔP", value: n(d.power_loss_w), unit: "W" },
      { label: "Tiết diện tính toán tối thiểu S", value: n(d.min_size_calc_mm2), unit: "mm²" },
      d.recommended_size_mm2 != null
        ? { label: "Tiết diện chuẩn S đạt sụt áp", value: n(d.recommended_size_mm2), unit: "mm²" }
        : { label: "Tiết diện chuẩn S đạt sụt áp", value: "Ngoài dải" },
    ],
  }),
);

const battery = solar(
  "solar-battery",
  "Pin lưu trữ",
  "Cân bằng năng lượng",
  "Dung lượng và số bộ pin lưu trữ theo điện năng dự phòng và công suất đỉnh.",
  "battery",
  [
    num("daily_backup_kwh", "Điện năng dự phòng mỗi ngày E (kWh)", 10),
    num("autonomy_days", "Số ngày tự chủ", 1),
    num("depth_of_discharge", "Độ xả sâu DoD (0–1)", 0.9, "Theo datasheet bộ pin"),
    num("efficiency", "Hiệu suất xả và biến đổi η (0–1)", 0.92),
    num("battery_voltage_v", "Điện áp hệ pin U (V)", 51.2),
    num("module_kwh", "Dung lượng một bộ pin E (kWh)", 5.12),
    num("module_max_kw", "Công suất xả liên tục một bộ P (kW)", 2.5),
    num("peak_load_kw", "Công suất tải đỉnh Pmax (kW)", 5),
  ],
  (d) => ({
    headline: { label: "Số bộ pin", value: n(d.num_modules), unit: "bộ" },
    stats: [
      { label: "Dung lượng lắp đặt E", value: n(d.installed_capacity_kwh), unit: "kWh" },
      { label: "Dung lượng cần E", value: n(d.required_capacity_kwh), unit: "kWh" },
      { label: "Điện năng dùng được E", value: n(d.usable_energy_kwh), unit: "kWh" },
      { label: "Dung lượng quy đổi C", value: n(d.capacity_ah), unit: "Ah" },
      { label: "Dòng xả I ở tải đỉnh", value: n(d.peak_discharge_current_a), unit: "A" },
      { label: "Số bộ theo dung lượng", value: n(d.modules_by_energy) },
      { label: "Số bộ theo công suất", value: n(d.modules_by_power) },
    ],
  }),
);

const payback = solar(
  "solar-payback",
  "Hoàn vốn điện mặt trời",
  "Hoàn vốn giản đơn",
  "Thời gian hoàn vốn và lợi nhuận cộng dồn từ sản lượng, giá điện và vốn đầu tư bạn nhập.",
  "payback",
  [
    num("system_kwp", "Công suất hệ P (kWp)", 10),
    num("specific_yield_kwh_kwp", "Sản lượng riêng (kWh/kWp/năm)", 1300, "Lấy theo vị trí công trình"),
    num("investment_million_vnd", "Vốn đầu tư (triệu đồng)", 110),
    num("self_consumption_pct", "Tỷ lệ tự dùng (%)", 80),
    num("tariff_vnd_kwh", "Giá điện mua lưới (đồng/kWh)", 2500, "Số ví dụ: nhập đúng giá bạn đang trả"),
    num("export_price_vnd_kwh", "Giá bán điện dư (đồng/kWh)", 0, "Để 0 nếu không bán"),
    num("om_pct_per_year", "Vận hành, bảo trì (% vốn/năm)", 1),
    num("degradation_pct_per_year", "Suy giảm sản lượng (%/năm)", 0.5),
    num("tariff_escalation_pct", "Giá điện tăng (%/năm)", 3),
    num("analysis_years", "Số năm phân tích", 25),
  ],
  (d) => {
    const reached = Boolean(d.payback_reached);
    return {
      headline: {
        label: "Thời gian hoàn vốn T",
        value: reached ? n(d.payback_years) : "Chưa hoàn vốn",
        unit: reached ? "năm" : undefined,
      },
      badge: { ok: reached, text: `${reached ? "Hoàn vốn" : "Chưa hoàn vốn"} trong ${n(d.analysis_years)} năm` },
      stats: [
        { label: "Sản lượng năm đầu E", value: n(d.first_year_yield_kwh), unit: "kWh" },
        { label: "Lợi ích ròng năm đầu", value: n(d.first_year_net_million_vnd), unit: "triệu đồng" },
        { label: "Tổng sản lượng E", value: n(d.total_yield_kwh), unit: "kWh" },
        { label: "Lãi cộng dồn sau khi trừ vốn", value: n(d.total_net_profit_million_vnd), unit: "triệu đồng" },
      ],
    };
  },
);

export const SOLAR_CALCS: CalculatorConfig[] = [pvSizing, stringSizing, dcCable, battery, payback];
