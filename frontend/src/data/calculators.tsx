// Config-driven calculator registry.
//
// Every calculator is a plain config object: input fields, the API endpoint,
// an optional payload transform, and a function that maps the API response to a
// display view. The generic <CalculatorPage> renders any of them, so adding a
// calculator means adding a config here — no new page component.
// Nhãn hiển thị bằng tiếng Việt; khóa dữ liệu (name), slug, endpoint và giá trị
// gửi API giữ nguyên so với máy chủ.

import { REGIONS } from "../lib/regions.ts";
import { SOLAR_CALCS } from "./solarCalculators.ts";

export type FieldType = "number" | "text" | "select";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  default: string | number;
  options?: { value: string | number; label: string }[];
  step?: number;
  hint?: string;
}

export interface RowsField {
  name: string;
  label: string;
  addLabel: string;
  itemFields: Field[];
  default: Record<string, string | number>[];
}

export interface ResultView {
  headline?: { label: string; value: React.ReactNode; unit?: string };
  badge?: { ok: boolean; text: string };
  stats?: { label: string; value: React.ReactNode; unit?: string }[];
  breakdown?: { title: string; items: { label: string; value: number }[] };
  warnings?: string[];
  note?: string;
}

export type Discipline = "Electrical" | "Mechanical" | "Plumbing" | "Fire" | "Solar" | "Reports";

export interface CalculatorConfig {
  slug: string;
  name: string;
  discipline: Discipline;
  icon: string;
  standard: string;
  blurb: string;
  endpoint: string;
  fields: Field[];
  rows?: RowsField;
  buildPayload?: (v: Record<string, unknown>) => unknown;
  result: (data: Record<string, unknown>) => ResultView;
}

// Helpers -------------------------------------------------------------------
const regionField: Field = {
  name: "region",
  label: "Khu vực",
  type: "select",
  default: "vietnam",
  options: REGIONS.map((r) => ({ value: r.code, label: `${r.shortVi} — ${r.standard}` })),
};
const n = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);

// ── Electrical ───────────────────────────────────────────────────────────────

const voltageDrop: CalculatorConfig = {
  slug: "voltage-drop",
  name: "Sụt áp",
  discipline: "Electrical",
  icon: "⚡",
  standard: "IEC 60364-5-52",
  blurb: "Sụt áp cho tiết diện cáp đã biết, kèm khuyến nghị nâng cỡ nếu vượt giới hạn theo khu vực.",
  endpoint: "/api/electrical/voltage-drop",
  fields: [
    regionField,
    { name: "conductor_size_mm2", label: "Tiết diện ruột dẫn S (mm²)", type: "number", default: 16 },
    { name: "design_current_a", label: "Dòng thiết kế Ib (A)", type: "number", default: 80 },
    { name: "cable_length_m", label: "Chiều dài L (m)", type: "number", default: 100 },
    { name: "phases", label: "Số pha", type: "select", default: 3, options: [{ value: 3, label: "3 pha" }, { value: 1, label: "1 pha" }] },
    { name: "cable_type", label: "Loại cáp", type: "select", default: "XLPE_CU", options: [{ value: "XLPE_CU", label: "Cáp đồng XLPE" }, { value: "PVC_CU", label: "Cáp đồng PVC" }] },
    { name: "circuit_type", label: "Loại mạch", type: "select", default: "power", options: [{ value: "power", label: "Động lực" }, { value: "lighting", label: "Chiếu sáng" }] },
  ],
  result: (d) => ({
    headline: { label: "Sụt áp ΔU", value: <span className={d.compliant ? "text-success" : "text-danger"}>{n(d.vd_percent)}%</span>, unit: `/ ${n(d.vd_limit_percent)}%` },
    badge: { ok: Boolean(d.compliant), text: d.compliant ? "Trong giới hạn" : "Vượt giới hạn" },
    stats: [
      { label: "Tổng sụt áp ΔU", value: n(d.vd_total_v), unit: "V" },
      { label: "Điện áp cuối tuyến U", value: n(d.receiving_end_voltage_v), unit: "V" },
      { label: "mV/A/m", value: n(d.vd_mv_am) },
      ...(d.recommended_size_mm2 ? [{ label: "Nâng cỡ lên S", value: n(d.recommended_size_mm2), unit: "mm²" }] : []),
    ],
    note: String(d.standard ?? ""),
  }),
};

const maximumDemand: CalculatorConfig = {
  slug: "maximum-demand",
  name: "Nhu cầu điện tối đa",
  discipline: "Electrical",
  icon: "⚡",
  standard: "IEE / DEWA / IS 18-1",
  blurb: "Nhu cầu điện tối đa và công suất máy phát/máy biến áp khuyến nghị từ bảng tải có tính hệ số đồng thời.",
  endpoint: "/api/electrical/maximum-demand",
  fields: [
    regionField,
    { name: "supply_voltage_lv", label: "Điện áp nguồn U (V)", type: "number", default: 380 },
    { name: "diversity_factor", label: "Hệ số đồng thời Kđt", type: "number", default: 1.0, step: 0.05 },
    { name: "future_expansion_pct", label: "Dự phòng mở rộng (%)", type: "number", default: 20 },
  ],
  rows: {
    name: "loads",
    label: "Bảng tải",
    addLabel: "Thêm tải",
    itemFields: [
      { name: "description", label: "Mô tả", type: "text", default: "Chiếu sáng" },
      { name: "quantity", label: "Số lượng", type: "number", default: 1 },
      { name: "unit_kw", label: "P mỗi cái (kW)", type: "number", default: 10 },
      { name: "power_factor", label: "cosφ", type: "number", default: 0.9, step: 0.01 },
      { name: "demand_factor", label: "Knc", type: "number", default: 0.8, step: 0.05 },
    ],
    default: [
      { description: "Chiếu sáng", quantity: 1, unit_kw: 12, power_factor: 0.95, demand_factor: 0.9 },
      { description: "Động lực / ổ cắm", quantity: 3, unit_kw: 20, power_factor: 0.85, demand_factor: 0.7 },
      { description: "HVAC", quantity: 2, unit_kw: 30, power_factor: 0.85, demand_factor: 0.85 },
    ],
  },
  result: (d) => ({
    headline: { label: "Nhu cầu tối đa S", value: n(d.total_demand_kva), unit: "kVA" },
    stats: [
      { label: "Nhu cầu P", value: n(d.total_demand_kw), unit: "kW" },
      { label: "Dòng nhu cầu I", value: n(d.total_demand_current_a), unit: "A" },
      { label: "Bảo vệ chính In", value: n(d.main_protection_a), unit: "A" },
      { label: "Máy biến áp Sđm", value: n(d.transformer_kva_recommended), unit: "kVA" },
      { label: "cosφ tổng", value: n(d.overall_power_factor) },
      { label: "Tải lắp đặt P", value: n(d.total_connected_kw), unit: "kW" },
    ],
  }),
};

const shortCircuit: CalculatorConfig = {
  slug: "short-circuit",
  name: "Ngắn mạch",
  discipline: "Electrical",
  icon: "⚡",
  standard: "IEC 60909",
  blurb: "Dòng ngắn mạch dự kiến theo phương pháp tổng trở, kèm kiểm tra nhiệt CPC (adiabatic).",
  endpoint: "/api/electrical/short-circuit",
  fields: [
    regionField,
    { name: "transformer_kva", label: "Máy biến áp Sđm (kVA)", type: "number", default: 1000 },
    { name: "transformer_impedance_pct", label: "Điện áp ngắn mạch MBA Uk (%)", type: "number", default: 5.5, step: 0.1 },
    { name: "lv_voltage", label: "Điện áp hạ thế U (V)", type: "number", default: 380 },
    { name: "cable_size_mm2", label: "Tiết diện cáp S (mm²)", type: "number", default: 150 },
    { name: "cable_length_m", label: "Chiều dài cáp L (m)", type: "number", default: 100 },
    { name: "cable_type", label: "Loại cáp", type: "select", default: "XLPE_CU", options: [{ value: "XLPE_CU", label: "Cáp đồng XLPE" }, { value: "PVC_CU", label: "Cáp đồng PVC" }] },
  ],
  result: (d) => ({
    headline: { label: "Ngắn mạch Ik tại cực MBA (3 pha)", value: n(d.isc_tx_3ph_ka), unit: "kA" },
    stats: [
      { label: "Ik cuối tuyến cáp (3 pha)", value: n(d.isc_end_3ph_ka), unit: "kA" },
      { label: "Ik cuối tuyến cáp (1 pha)", value: n(d.isc_end_1ph_ka), unit: "kA" },
      { label: "Dòng sự cố đất tối thiểu Ief", value: n(d.ief_min_ka), unit: "kA" },
      { label: "Tiết diện CPC tối thiểu S (adiabatic)", value: n(d.min_cpc_adiabatic_mm2), unit: "mm²" },
      { label: "Thời gian sự cố tối đa t", value: n(d.max_fault_duration_s), unit: "s" },
    ],
  }),
};

const lighting: CalculatorConfig = {
  slug: "lighting",
  name: "Thiết kế chiếu sáng",
  discipline: "Electrical",
  icon: "⚡",
  standard: "EN 12464-1",
  blurb: "Số lượng đèn theo phương pháp thông lượng và mật độ công suất chiếu sáng đối chiếu giới hạn LPD theo khu vực.",
  endpoint: "/api/electrical/lighting",
  fields: [
    regionField,
    { name: "room_type", label: "Loại phòng", type: "select", default: "office", options: ["office", "classroom", "corridor", "warehouse", "retail", "workshop"].map((v) => ({ value: v, label: ({ office: "Văn phòng", classroom: "Lớp học", corridor: "Hành lang", warehouse: "Kho", retail: "Cửa hàng", workshop: "Xưởng" } as Record<string, string>)[v] ?? v })) },
    { name: "length_m", label: "Chiều dài L (m)", type: "number", default: 10 },
    { name: "width_m", label: "Chiều rộng W (m)", type: "number", default: 8 },
    { name: "height_m", label: "Chiều cao H (m)", type: "number", default: 3 },
    { name: "target_lux", label: "Độ rọi mục tiêu E (lx)", type: "number", default: 500 },
    { name: "luminaire_lumens", label: "Quang thông Φ / đèn (lm)", type: "number", default: 4000 },
    { name: "luminaire_watts", label: "Công suất P / đèn (W)", type: "number", default: 40 },
  ],
  result: (d) => ({
    headline: { label: "Số đèn cần dùng N", value: n(d.num_luminaires), unit: `(${n(d.luminaires_per_row)}×${n(d.num_rows)})` },
    badge: { ok: Boolean(d.lpd_compliant), text: d.lpd_compliant ? "LPD đạt yêu cầu" : "LPD vượt giới hạn" },
    stats: [
      { label: "Độ rọi đạt được E", value: n(d.achieved_lux), unit: "lx" },
      { label: "Công suất lắp đặt P", value: n(d.total_watts), unit: "W" },
      { label: "LPD", value: n(d.lpd_w_per_m2), unit: `/ ${n(d.lpd_limit_w_per_m2)} W/m²` },
      { label: "Chỉ số phòng K", value: n(d.room_index_k) },
      { label: "Hệ số sử dụng UF", value: n(d.uf_coefficient) },
    ],
    warnings: (d.recommendations as string[]) ?? [],
  }),
};

const pfCorrection: CalculatorConfig = {
  slug: "pf-correction",
  name: "Bù công suất phản kháng",
  discipline: "Electrical",
  icon: "⚡",
  standard: "IEC 60831",
  blurb: "Công suất tụ bù kVAr để đạt hệ số công suất mục tiêu, kèm mức giảm dòng và tiết kiệm.",
  endpoint: "/api/electrical/pf-correction",
  fields: [
    regionField,
    { name: "active_power_kw", label: "Công suất tác dụng P (kW)", type: "number", default: 500 },
    { name: "existing_pf", label: "cosφ₁ hiện tại", type: "number", default: 0.8, step: 0.01 },
    { name: "target_pf", label: "cosφ₂ mục tiêu", type: "number", default: 0.95, step: 0.01 },
    { name: "phases", label: "Số pha", type: "select", default: 3, options: [{ value: 3, label: "3 pha" }, { value: 1, label: "1 pha" }] },
  ],
  result: (d) => ({
    headline: { label: "Tụ bù Qc", value: n(d.standard_bank_kvar), unit: "kVAr" },
    badge: { ok: Boolean(d.compliant), text: d.compliant ? "Đạt PF yêu cầu của đơn vị điện" : "Thấp hơn PF yêu cầu" },
    stats: [
      { label: "Công suất bù cần thiết Qc", value: n(d.required_correction_kvar), unit: "kVAr" },
      { label: "cosφ sau bù", value: n(d.corrected_pf) },
      { label: "Mức giảm dòng", value: n(d.current_reduction_pct), unit: "%" },
      { label: "Số bậc APFC", value: n(d.apfc_steps) },
      { label: "Điện năng tiết kiệm năm E", value: Math.round(n(d.annual_saving_kwh)), unit: "kWh" },
    ],
    note: String(d.tariff_note ?? ""),
  }),
};

const generator: CalculatorConfig = {
  slug: "generator-sizing",
  name: "Chọn công suất máy phát",
  discipline: "Electrical",
  icon: "⚡",
  standard: "ISO 8528",
  blurb: "Công suất máy phát dự phòng/liên tục từ bảng tải, có tính hệ số giảm định mức theo độ cao và nhiệt độ.",
  endpoint: "/api/electrical/generator-sizing",
  fields: [
    regionField,
    { name: "site_altitude_m", label: "Độ cao công trình H (m)", type: "number", default: 0 },
    { name: "ambient_temp_c", label: "Nhiệt độ môi trường θa (°C)", type: "number", default: 45 },
    { name: "rated_pf", label: "cosφ định mức", type: "number", default: 0.8, step: 0.05 },
    { name: "future_expansion_pct", label: "Dự phòng mở rộng (%)", type: "number", default: 20 },
  ],
  rows: {
    name: "loads",
    label: "Bảng tải",
    addLabel: "Thêm tải",
    itemFields: [
      { name: "description", label: "Mô tả", type: "text", default: "Tải" },
      { name: "kw", label: "P (kW)", type: "number", default: 50 },
      { name: "power_factor", label: "cosφ", type: "number", default: 0.85, step: 0.01 },
      { name: "load_type", label: "Loại", type: "select", default: "general", options: ["general", "motor", "lighting", "hvac"].map((v) => ({ value: v, label: ({ general: "Chung", motor: "Động cơ", lighting: "Chiếu sáng", hvac: "HVAC" } as Record<string, string>)[v] ?? v })) },
      { name: "starting_method", label: "Khởi động", type: "select", default: "VFD", options: ["DOL", "STAR_DELTA", "VFD", "SOFT_STARTER"].map((v) => ({ value: v, label: ({ DOL: "Khởi động trực tiếp (DOL)", STAR_DELTA: "Sao – tam giác", VFD: "Biến tần (VFD)", SOFT_STARTER: "Khởi động mềm" } as Record<string, string>)[v] ?? v })) },
    ],
    default: [
      { description: "Động lực chung", kw: 120, power_factor: 0.85, load_type: "general", starting_method: "VFD" },
      { description: "Động cơ chiller", kw: 90, power_factor: 0.85, load_type: "motor", starting_method: "STAR_DELTA" },
    ],
  },
  result: (d) => ({
    headline: { label: "Máy phát chọn S", value: n(d.standard_kva), unit: "kVA" },
    badge: { ok: Boolean(d.step_load_ok), text: d.step_load_ok ? "Bậc tải đạt" : "Bậc tải vượt giới hạn sụt áp" },
    stats: [
      { label: "Công suất định mức P", value: n(d.standard_kw), unit: "kW" },
      { label: "Công suất thiết kế S", value: n(d.design_kva), unit: "kVA" },
      { label: "Tổng nhu cầu S", value: n(d.total_demand_kva), unit: "kVA" },
      { label: "Sụt áp bậc tải ΔU", value: n(d.step_load_voltage_dip_pct), unit: "%" },
      { label: "Nhiên liệu @ 75%", value: n(d.fuel_consumption_l_hr), unit: "L/h" },
      { label: "Dòng ngắn mạch Ik", value: n(d.subtransient_fault_ka), unit: "kA" },
    ],
  }),
};

const ups: CalculatorConfig = {
  slug: "ups-sizing",
  name: "Chọn công suất UPS",
  discipline: "Electrical",
  icon: "⚡",
  standard: "IEC 62040",
  blurb: "Công suất UPS, phương án dự phòng và thời gian tự vận hành của pin từ bảng tải quan trọng.",
  endpoint: "/api/electrical/ups-sizing",
  fields: [
    regionField,
    { name: "required_autonomy_min", label: "Thời gian cấp điện t (phút)", type: "number", default: 15 },
    { name: "battery_technology", label: "Ắc quy", type: "select", default: "VRLA_AGM", options: [{ value: "VRLA_AGM", label: "VRLA AGM" }, { value: "VRLA_GEL", label: "VRLA Gel" }, { value: "LI_ION", label: "Li-Ion" }] },
    { name: "battery_voltage_dc", label: "Điện áp dãy ắc quy U (V DC)", type: "number", default: 240 },
    { name: "redundancy", label: "Dự phòng", type: "select", default: "N", options: [{ value: "N", label: "N (không dự phòng)" }, { value: "N+1", label: "N+1" }, { value: "2N", label: "2N" }] },
  ],
  rows: {
    name: "loads",
    label: "Tải quan trọng",
    addLabel: "Thêm tải",
    itemFields: [
      { name: "description", label: "Mô tả", type: "text", default: "Tủ máy chủ" },
      { name: "kva", label: "S (kVA)", type: "number", default: 20 },
      { name: "power_factor", label: "cosφ", type: "number", default: 0.9, step: 0.01 },
      { name: "quantity", label: "Số lượng", type: "number", default: 1 },
    ],
    default: [
      { description: "Tủ máy chủ", kva: 40, power_factor: 0.9, quantity: 1 },
      { description: "Mạng / viễn thông", kva: 15, power_factor: 0.9, quantity: 1 },
    ],
  },
  result: (d) => ({
    headline: { label: "Số bộ UPS", value: `${n(d.num_ups_units)} × ${n(d.selected_kva)}`, unit: "kVA" },
    badge: { ok: Boolean(d.autonomy_ok), text: d.autonomy_ok ? "Đủ thời gian cấp điện" : "Thời gian cấp điện không đủ" },
    stats: [
      { label: "Định mức P mỗi bộ", value: n(d.selected_kw), unit: "kW" },
      { label: "Mức tải", value: n(d.loading_pct), unit: "%" },
      { label: "Dung lượng ắc quy C", value: n(d.battery_capacity_ah), unit: "Ah" },
      { label: "Thời gian cấp đạt được t", value: n(d.achievable_autonomy_min), unit: "phút" },
      { label: "Dòng sạc I", value: n(d.charger_current_a), unit: "A" },
    ],
  }),
};

const panelSchedule: CalculatorConfig = {
  slug: "panel-schedule",
  name: "Bảng tủ phân phối",
  discipline: "Electrical",
  icon: "⚡",
  standard: "BS 7671 / AS 3000",
  blurb: "Bảng tinh tổng với tính chọn tiết diện cáp từng mạch và cân bằng pha.",
  endpoint: "/api/electrical/panel-schedule",
  fields: [
    regionField,
    { name: "panel_name", label: "Tên tủ", type: "text", default: "DB-01" },
    { name: "supply_voltage_lv", label: "Điện áp nguồn U (V)", type: "number", default: 380 },
    { name: "incoming_cable_size_mm2", label: "Tiết diện cáp nguồn vào S (mm²)", type: "number", default: 150 },
  ],
  rows: {
    name: "circuits",
    label: "Các mạch",
    addLabel: "Thêm mạch",
    itemFields: [
      { name: "circuit_no", label: "Số", type: "text", default: "1" },
      { name: "description", label: "Mô tả", type: "text", default: "Chiếu sáng" },
      { name: "load_kw", label: "P (kW)", type: "number", default: 3 },
      { name: "phases", label: "Pha", type: "select", default: 1, options: [{ value: 1, label: "1" }, { value: 3, label: "3" }] },
      { name: "cable_length_m", label: "Chiều dài L (m)", type: "number", default: 30 },
    ],
    default: [
      { circuit_no: "1", description: "Chiếu sáng L1", load_kw: 3, phases: 1, cable_length_m: 25 },
      { circuit_no: "2", description: "Ổ cắm L1", load_kw: 5, phases: 1, cable_length_m: 30 },
      { circuit_no: "3", description: "AHU", load_kw: 15, phases: 3, cable_length_m: 40 },
    ],
  },
  result: (d) => ({
    headline: { label: "Nhu cầu S của tủ", value: n(d.total_demand_kva), unit: "kVA" },
    badge: { ok: Boolean(d.phase_balanced), text: d.phase_balanced ? "Các pha cân bằng" : "Mất cân bằng pha cao" },
    stats: [
      { label: "Dòng nguồn vào I", value: n(d.incomer_current_a), unit: "A" },
      { label: "Bảo vệ nguồn vào In", value: n(d.incomer_protection_a), unit: "A" },
      { label: "Số mạch", value: n(d.num_circuits) },
      { label: "Mất cân bằng pha", value: n(d.phase_imbalance_pct), unit: "%" },
      { label: "cosφ tổng", value: n(d.overall_pf) },
      { label: "Ngõ dự phòng", value: n(d.spare_pct), unit: "%" },
    ],
  }),
};

// ── Mechanical ───────────────────────────────────────────────────────────────

const ductSizing: CalculatorConfig = {
  slug: "duct-sizing",
  name: "Chọn tiết diện ống gió",
  discipline: "Mechanical",
  icon: "❄️",
  standard: "ASHRAE",
  blurb: "Chọn tiết diện ống gió theo phương pháp ma sát đơn vị, có giới hạn vận tốc và gradient áp suất tương ứng.",
  endpoint: "/api/mechanical/duct-sizing",
  fields: [
    regionField,
    { name: "airflow_l_s", label: "Lưu lượng gió Q (L/s)", type: "number", default: 500 },
    { name: "duct_type", label: "Loại ống gió", type: "select", default: "rectangular", options: [{ value: "rectangular", label: "Chữ nhật" }, { value: "round", label: "Tròn" }] },
    { name: "max_velocity_m_s", label: "Vận tốc tối đa v (m/s)", type: "number", default: 8, step: 0.5 },
    { name: "friction_rate_pa_m", label: "Ma sát đơn vị R (Pa/m)", type: "number", default: 0.8, step: 0.1 },
  ],
  result: (d) => ({
    headline: { label: "Kích thước ống gió", value: d.duct_type === "round" ? `Ø${n(d.diameter_mm)}` : `${n(d.width_mm)}×${n(d.height_mm)}`, unit: "mm" },
    stats: [
      { label: "Vận tốc v", value: n(d.velocity_m_s), unit: "m/s" },
      { label: "Đường kính tương đương", value: n(d.diameter_mm), unit: "mm" },
      { label: "Đường kính thủy lực Dh", value: n(d.hydraulic_diameter_mm), unit: "mm" },
      { label: "Sụt áp suất Δp", value: n(d.pressure_drop_pa_m), unit: "Pa/m" },
      { label: "Diện tích bề mặt ống S", value: n(d.duct_area_m2), unit: "m²" },
    ],
  }),
};

const heatingLoad: CalculatorConfig = {
  slug: "heating-load",
  name: "Tải sưởi",
  discipline: "Mechanical",
  icon: "❄️",
  standard: "EN 12831",
  blurb: "Tải sưởi không gian từ tổn thất nhiệt vỏ công trình và thông gió tự nhiên chênh lệch nhiệt độ thiết kế.",
  endpoint: "/api/mechanical/heating-load",
  fields: [
    regionField,
    { name: "floor_area_m2", label: "Diện tích sàn S (m²)", type: "number", default: 100 },
    { name: "wall_area_m2", label: "Diện tích tường S (m²)", type: "number", default: 80 },
    { name: "wall_u_value", label: "U tường (W/m²K)", type: "number", default: 0.3, step: 0.05 },
    { name: "roof_area_m2", label: "Diện tích mái S (m²)", type: "number", default: 100 },
    { name: "roof_u_value", label: "U mái (W/m²K)", type: "number", default: 0.2, step: 0.05 },
    { name: "window_area_m2", label: "Diện tích cửa sổ S (m²)", type: "number", default: 20 },
    { name: "window_u_value", label: "U cửa sổ (W/m²K)", type: "number", default: 1.4, step: 0.1 },
    { name: "infiltration_ach", label: "Thâm nhập n (ACH)", type: "number", default: 0.5, step: 0.1 },
    { name: "outdoor_design_temp_c", label: "Nhiệt độ thiết kế ngoài tN (°C)", type: "number", default: -5 },
    { name: "indoor_design_temp_c", label: "Nhiệt độ thiết kế trong tT (°C)", type: "number", default: 21 },
  ],
  result: (d) => ({
    headline: { label: "Tải sưởi Q", value: n(d.total_heat_loss_kw), unit: "kW" },
    stats: [
      { label: "Tổng tổn thất Q", value: n(d.total_heat_loss_w), unit: "W" },
      { label: "Tải mỗi m² q", value: n(d.heat_load_w_per_m2), unit: "W/m²" },
      { label: "Tổn thất qua vỏ Q", value: n(d.fabric_heat_loss_w), unit: "W" },
      { label: "Tổn thất thông gió tự nhiên Q", value: n(d.infiltration_heat_loss_w), unit: "W" },
      { label: "ΔT", value: n(d.delta_t_k), unit: "K" },
    ],
    note: String(d.standard ?? ""),
  }),
};

const ventilation: CalculatorConfig = {
  slug: "ventilation",
  name: "Thông gió",
  discipline: "Mechanical",
  icon: "❄️",
  standard: "ASHRAE 62.1",
  blurb: "Nhu cầu gió tươi và gió cấp theo số người, số lần trao đổi gió hoặc diện tích sàn.",
  endpoint: "/api/mechanical/ventilation",
  fields: [
    regionField,
    { name: "floor_area_m2", label: "Diện tích sàn S (m²)", type: "number", default: 200 },
    { name: "height_m", label: "Chiều cao H (m)", type: "number", default: 3 },
    { name: "occupancy", label: "Số người N", type: "number", default: 20 },
    { name: "fresh_air_method", label: "Phương pháp", type: "select", default: "occupancy", options: [{ value: "occupancy", label: "Theo người" }, { value: "ach", label: "Số lần trao đổi gió" }, { value: "area", label: "Theo m²" }] },
    { name: "fresh_air_l_s_person", label: "Gió tươi q (L/s·người)", type: "number", default: 10 },
    { name: "cooling_load_kw", label: "Tải lạnh Q (kW)", type: "number", default: 10 },
  ],
  result: (d) => ({
    headline: { label: "Gió tươi Q", value: n(d.fresh_air_l_s), unit: "L/s" },
    stats: [
      { label: "Gió tươi Q", value: n(d.fresh_air_m3_h), unit: "m³/h" },
      { label: "Số lần trao đổi gió n", value: n(d.ach_achieved), unit: "ACH" },
      { label: "Tổng gió cấp Q", value: n(d.total_supply_air_m3_h), unit: "m³/h" },
      { label: "Theo người q", value: n(d.fresh_air_l_s_person), unit: "L/s" },
    ],
    note: String(d.method_description ?? ""),
  }),
};

// ── Plumbing ─────────────────────────────────────────────────────────────────

const pipeSizing: CalculatorConfig = {
  slug: "pipe-sizing",
  name: "Chọn tiết diện ống nước",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "BS EN 806",
  blurb: "Chọn cỡ ống nước theo đơn vị phụ tải (fixture units), có giới hạn vận tốc.",
  endpoint: "/api/plumbing/pipe-sizing",
  fields: [
    regionField,
    { name: "flow_units", label: "Đơn vị phụ tải", type: "number", default: 40 },
    { name: "system", label: "Hệ thống", type: "select", default: "CWDS", options: [{ value: "CWDS", label: "Nước lạnh" }, { value: "DHWS", label: "Nước nóng" }] },
    { name: "pipe_material", label: "Vật liệu", type: "select", default: "copper", options: ["copper", "pvc", "ppr", "gi", "hdpe"].map((v) => ({ value: v, label: ({ copper: "Đồng", pvc: "PVC", ppr: "PPR", gi: "Thép mạ kẽm (GI)", hdpe: "HDPE" } as Record<string, string>)[v] ?? v.toUpperCase() })) },
    { name: "max_velocity_m_s", label: "Vận tốc tối đa v (m/s)", type: "number", default: 2, step: 0.1 },
  ],
  result: (d) => ({
    headline: { label: "Cỡ ống", value: `DN${n(d.pipe_nominal_dn)}`, unit: `(${n(d.pipe_diameter_mm)} mm)` },
    stats: [
      { label: "Lưu lượng Q", value: n(d.flow_rate_l_s), unit: "L/s" },
      { label: "Vận tốc v", value: n(d.velocity_m_s), unit: "m/s" },
      { label: "Sụt áp suất Δp", value: n(d.pressure_drop_kpa_m), unit: "kPa/m" },
    ],
    note: String(d.standard ?? ""),
  }),
};

const drainageSizing: CalculatorConfig = {
  slug: "drainage-sizing",
  name: "Chọn tiết diện ống thoát nước",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "BS EN 12056",
  blurb: "Cỡ ống thoát nước thải hoặc nước mưa theo đơn vị xả hoặc diện tích mái, đảm bảo vận tốc tự rửa.",
  endpoint: "/api/plumbing/drainage-sizing",
  fields: [
    regionField,
    { name: "system_type", label: "Hệ thống", type: "select", default: "sanitary", options: [{ value: "sanitary", label: "Nước thải sinh hoạt" }, { value: "rainwater", label: "Nước mưa" }, { value: "combined", label: "Hỗn hợp" }] },
    { name: "discharge_units", label: "Đơn vị xả DU", type: "number", default: 50 },
    { name: "roof_area_m2", label: "Diện tích mái S (m²)", type: "number", default: 0 },
    { name: "rainfall_intensity_mm_hr", label: "Cường độ mưa i (mm/h)", type: "number", default: 100 },
    { name: "gradient_percent", label: "Độ dốc i (%)", type: "number", default: 1.0, step: 0.5 },
  ],
  result: (d) => ({
    headline: { label: "Cỡ ống thoát", value: `DN${n(d.selected_dn)}` },
    badge: { ok: Boolean(d.compliant), text: d.compliant ? "Tuân thủ" : "Cần xem lại vận tốc" },
    stats: [
      { label: "Lưu lượng thiết kế Q", value: n(d.design_flow_l_s), unit: "L/s" },
      { label: "Khả năng thoát Q của ống", value: n(d.pipe_capacity_l_s), unit: "L/s" },
      { label: "Vận tốc v", value: n(d.pipe_velocity_m_s), unit: "m/s" },
      { label: "Tự rửa", value: d.self_cleaning_velocity ? "Đạt" : "Không" },
    ],
  }),
};

const pumpSizing: CalculatorConfig = {
  slug: "pump-sizing",
  name: "Chọn công suất bơm",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "Darcy-Weisbach",
  blurb: "Cột áp làm việc và công suất động cơ bơm từ lưu lượng, cột áp tĩnh và tổn thất ma sát.",
  endpoint: "/api/plumbing/pump-sizing",
  fields: [
    regionField,
    { name: "system_type", label: "Hệ thống", type: "select", default: "cold_water", options: ["cold_water", "hot_water", "chilled_water", "condenser_water"].map((v) => ({ value: v, label: ({ cold_water: "Nước lạnh", hot_water: "Nước nóng", chilled_water: "Nước lạnh điều hòa", condenser_water: "Nước ngưng tụ" } as Record<string, string>)[v] ?? v.replace(/_/g, " ") })) },
    { name: "flow_rate_l_s", label: "Lưu lượng Q (L/s)", type: "number", default: 5, step: 0.5 },
    { name: "static_head_m", label: "Cột áp tĩnh Hs (m)", type: "number", default: 20 },
    { name: "pipe_friction_loss_m", label: "Tổn thất ma sát Hf (m)", type: "number", default: 10 },
    { name: "pump_efficiency", label: "Hiệu suất bơm η", type: "number", default: 0.75, step: 0.05 },
  ],
  result: (d) => ({
    headline: { label: "Động cơ chọn P", value: n(d.selected_motor_kw), unit: "kW" },
    stats: [
      { label: "Cột áp toàn phần H", value: n(d.total_dynamic_head_m), unit: "m" },
      { label: "Lưu lượng Q", value: n(d.flow_rate_m3_h), unit: "m³/h" },
      { label: "Công suất trục P", value: n(d.shaft_power_kw), unit: "kW" },
      { label: "Công suất động cơ P", value: n(d.motor_power_kw), unit: "kW" },
      { label: "Số bơm", value: n(d.num_pumps) },
    ],
  }),
};

const hotWater: CalculatorConfig = {
  slug: "hot-water-system",
  name: "Hệ thống nước nóng",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "BS EN 806-3",
  blurb: "Thể tích bể chứa và công suất máy gia nhiệt cho nước nóng sinh hoạt, có kiểm tra vi khuẩn Legionella.",
  endpoint: "/api/plumbing/hot-water-system",
  fields: [
    regionField,
    { name: "system_type", label: "Hệ thống", type: "select", default: "domestic", options: ["domestic", "solar_assisted", "heat_pump", "centralized"].map((v) => ({ value: v, label: ({ domestic: "Sinh hoạt", solar_assisted: "Hỗ trợ năng lượng mặt trời", heat_pump: "Máy bơm nhiệt", centralized: "Trung tâm" } as Record<string, string>)[v] ?? v.replace(/_/g, " ") })) },
    { name: "num_occupants", label: "Số người N", type: "number", default: 50 },
    { name: "hot_water_l_person_day", label: "Nước nóng (L/người·ngày)", type: "number", default: 60 },
    { name: "inlet_water_temp_c", label: "Nhiệt độ nước vào t₁ (°C)", type: "number", default: 15 },
    { name: "storage_temp_c", label: "Nhiệt độ chứa t₂ (°C)", type: "number", default: 60 },
    { name: "recovery_time_hr", label: "Thời gian bù nhiệt t (h)", type: "number", default: 4, step: 0.5 },
  ],
  result: (d) => ({
    headline: { label: "Bể chứa V", value: n(d.selected_tank_l), unit: "L" },
    badge: { ok: String(d.legionella_risk) === "LOW", text: `Nguy cơ Legionella: ${({ LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao" } as Record<string, string>)[String(d.legionella_risk)] ?? "—"}` },
    stats: [
      { label: "Nhu cầu ngày", value: n(d.daily_demand_l), unit: "L" },
      { label: "Công suất gia nhiệt P", value: n(d.heater_output_kw), unit: "kW" },
      { label: "Năng lượng E / ngày", value: n(d.energy_required_kwh_day), unit: "kWh" },
      { label: "Nhu cầu giờ cao điểm", value: n(d.peak_hourly_demand_l), unit: "L" },
    ],
  }),
};

const rainwater: CalculatorConfig = {
  slug: "rainwater-harvesting",
  name: "Thu gom nước mưa",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "BS 8515",
  blurb: "Khối lượng thu được, mức bù nhu cầu và bể chứa từ diện tích mái và lượng mưa.",
  endpoint: "/api/plumbing/rainwater-harvesting",
  fields: [
    regionField,
    { name: "roof_area_m2", label: "Diện tích mái S (m²)", type: "number", default: 1000 },
    { name: "annual_rainfall_mm", label: "Lượng mưa năm X (mm)", type: "number", default: 120 },
    { name: "runoff_coefficient", label: "Hệ số dòng chảy C", type: "number", default: 0.85, step: 0.05 },
    { name: "num_occupants", label: "Số người N", type: "number", default: 200 },
    { name: "non_potable_l_person_day", label: "Nước phi sinh hoạt (L/người·ngày)", type: "number", default: 40 },
    { name: "storage_days", label: "Thời gian chứa t (ngày)", type: "number", default: 7 },
  ],
  result: (d) => ({
    headline: { label: "Bể chứa V", value: n(d.selected_tank_m3), unit: "m³" },
    stats: [
      { label: "Lượng thu năm V", value: n(d.annual_harvestable_m3), unit: "m³" },
      { label: "Mức bù nhu cầu", value: n(d.demand_offset_pct), unit: "%" },
      { label: "Dung tích cần V", value: n(d.storage_volume_required_m3), unit: "m³" },
      { label: "Thể tích xả nước đầu V", value: n(d.first_flush_volume_l), unit: "L" },
      { label: "Lưu lượng đỉnh Q", value: n(d.peak_flow_l_s), unit: "L/s" },
    ],
    warnings: complianceNotes(d.compliance_checks),
  }),
};

const tankSizing: CalculatorConfig = {
  slug: "tank-sizing",
  name: "Chọn dung tích bể",
  discipline: "Plumbing",
  icon: "🚰",
  standard: "BS EN 806",
  blurb: "Dung tích chứa nước lạnh và thể tích bể tổng, kèm tính cỡ ống tràn và lưu lượng đỉnh.",
  endpoint: "/api/plumbing/plumbing-tank-sizing",
  fields: [
    regionField,
    { name: "tank_type", label: "Loại bể", type: "select", default: "cold_water", options: [{ value: "cold_water", label: "Nước lạnh" }, { value: "domestic", label: "Sinh hoạt" }] },
    { name: "num_occupants", label: "Số người N", type: "number", default: 500 },
    { name: "daily_demand_l_person", label: "Nhu cầu (L/người)", type: "number", default: 200 },
    { name: "storage_hours", label: "Thời gian chứa t (giờ)", type: "number", default: 24 },
    { name: "fire_reserve_l", label: "Trữ nước PCCC V (L)", type: "number", default: 0 },
    { name: "tank_material", label: "Vật liệu", type: "select", default: "GRP", options: ["GRP", "MDPE", "Stainless Steel", "Concrete"].map((v) => ({ value: v, label: ({ GRP: "GRP (sợi thủy tinh)", MDPE: "MDPE", "Stainless Steel": "Inox", Concrete: "Bê tông" } as Record<string, string>)[v] ?? v })) },
  ],
  result: (d) => ({
    headline: { label: "Bể chọn V", value: n(d.selected_tank_l), unit: `L (${n(d.selected_tank_m3)} m³)` },
    stats: [
      { label: "Nhu cầu ngày", value: n(d.total_daily_demand_l), unit: "L" },
      { label: "Chứa nước lạnh V", value: n(d.cold_storage_l), unit: "L" },
      { label: "Thể tích tổng V", value: n(d.gross_tank_volume_l), unit: "L" },
      { label: "Lưu lượng đỉnh Q", value: n(d.peak_flow_l_min), unit: "L/phút" },
      { label: "Ống tràn", value: `DN${n(d.overflow_pipe_dn_mm)}` },
    ],
    warnings: complianceNotes(d.compliance_checks),
  }),
};

// Turn a compliance_checks array into human notes for any non-PASS item.
function complianceNotes(checks: unknown): string[] {
  if (!Array.isArray(checks)) return [];
  return checks
    .filter((c) => c && typeof c === "object" && String((c as Record<string, unknown>).status).toUpperCase() !== "PASS")
    .map((c) => {
      const o = c as Record<string, unknown>;
      return `${o.check}: ${o.actual} (yêu cầu ${o.required}) — ${o.status}`;
    });
}

// ── Fire ─────────────────────────────────────────────────────────────────────

const sprinkler: CalculatorConfig = {
  slug: "sprinkler",
  name: "Thiết kế hệ thống Sprinkler",
  discipline: "Fire",
  icon: "🔥",
  standard: "NFPA 13",
  blurb: "Lưu lượng thiết kế, lưu lượng hệ thống và cột áp bơm/bể từ cấp nguy hiểm và diện tích bảo vệ.",
  endpoint: "/api/fire/sprinkler",
  fields: [
    regionField,
    { name: "occupancy_hazard", label: "Cấp nguy hiểm", type: "select", default: "OH1", options: ["LH", "OH1", "OH2", "OH3", "OH4", "EH1", "EH2"].map((v) => ({ value: v, label: v })) },
    { name: "area_protected_m2", label: "Diện tích bảo vệ S (m²)", type: "number", default: 2500 },
    { name: "ceiling_height_m", label: "Chiều cao trần H (m)", type: "number", default: 4, step: 0.5 },
    { name: "hose_allowance_l_min", label: "Phân bổ vòi Q (L/phút)", type: "number", default: 500 },
  ],
  result: (d) => ({
    headline: { label: "Tổng lưu lượng Q hệ thống", value: n(d.total_system_flow_l_min), unit: "L/phút" },
    stats: [
      { label: "Lưu lượng thiết kế Q", value: n(d.design_flow_l_min), unit: "L/phút" },
      { label: "Áp suất dư p", value: n(d.residual_pressure_bar), unit: "bar" },
      { label: "Công suất bơm P", value: n(d.pump_power_kw), unit: "kW" },
      { label: "Dung tích bể V", value: n(d.tank_capacity_m3), unit: "m³" },
      { label: "Đầu phun (vùng thiết kế)", value: n(d.num_sprinklers_design_area) },
    ],
    note: `${d.hazard_class ?? ""} · ${d.design_standard ?? ""}`,
  }),
};

const firePump: CalculatorConfig = {
  slug: "fire-pump",
  name: "Chọn công suất máy bơm PCCC",
  discipline: "Fire",
  icon: "🔥",
  standard: "NFPA 20",
  blurb: "Cột áp làm việc, động cơ và bơm tăng áp từ nhu cầu sprinkler, vòi chữa cháy và họng nước.",
  endpoint: "/api/fire/fire-pump",
  fields: [
    regionField,
    { name: "system_type", label: "Hệ thống", type: "select", default: "wet_riser", options: ["wet_riser", "combined", "deluge", "foam"].map((v) => ({ value: v, label: ({ wet_riser: "Ống đứng ướt", combined: "Kết hợp", deluge: "Deluge", foam: "Bọt (foam)" } as Record<string, string>)[v] ?? v.replace(/_/g, " ") })) },
    { name: "sprinkler_demand_l_min", label: "Nhu cầu sprinkler Q (L/phút)", type: "number", default: 2000 },
    { name: "hose_reel_demand_l_min", label: "Nhu cầu vòi cuộn Q (L/phút)", type: "number", default: 600 },
    { name: "static_pressure_required_bar", label: "Áp suất tĩnh p (bar)", type: "number", default: 6.5, step: 0.5 },
    { name: "pump_efficiency", label: "Hiệu suất bơm η", type: "number", default: 0.72, step: 0.01 },
  ],
  result: (d) => ({
    headline: { label: "Động cơ chọn P", value: n(d.selected_motor_kw), unit: "kW" },
    stats: [
      { label: "Tổng lưu lượng Q", value: n(d.total_flow_l_min), unit: "L/phút" },
      { label: "Cột áp toàn phần H", value: n(d.total_dynamic_head_m), unit: "m" },
      { label: "Bơm chính P", value: n(d.duty_pump_kw), unit: "kW" },
      { label: "Động cơ bơm tăng áp P", value: n(d.jockey_motor_kw), unit: "kW" },
    ],
    note: String(d.pump_set_description ?? ""),
  }),
};

const fireTank: CalculatorConfig = {
  slug: "fire-tank",
  name: "Bể chứa nước PCCC",
  discipline: "Fire",
  icon: "🔥",
  standard: "BS 9251",
  blurb: "Dung tích nước PCCC, phân khoang và lưu lượng cấp cho thời gian cấp nước yêu cầu.",
  endpoint: "/api/fire/fire-tank",
  fields: [
    regionField,
    { name: "system_type", label: "Hệ thống", type: "select", default: "sprinkler", options: ["sprinkler", "wet_riser", "combined", "foam"].map((v) => ({ value: v, label: ({ sprinkler: "Sprinkler", wet_riser: "Ống đứng ướt", combined: "Kết hợp", foam: "Bọt (foam)" } as Record<string, string>)[v] ?? v.replace(/_/g, " ") })) },
    { name: "total_flow_l_min", label: "Tổng lưu lượng Q (L/phút)", type: "number", default: 2000 },
    { name: "supply_duration_min", label: "Thời gian cấp t (phút)", type: "number", default: 60 },
    { name: "number_of_compartments", label: "Số khoang", type: "number", default: 2 },
    { name: "refill_time_hr", label: "Thời gian bơm đầy t (h)", type: "number", default: 4, step: 0.5 },
  ],
  result: (d) => ({
    headline: { label: "Tổng dung tích bể V", value: n(d.total_tank_capacity_m3), unit: "m³" },
    stats: [
      { label: "Thể tích yêu cầu V", value: n(d.total_volume_required_m3), unit: "m³" },
      { label: "Mỗi khoang V", value: n(d.selected_tank_per_compartment_m3), unit: "m³" },
      { label: "Số khoang", value: n(d.number_of_compartments) },
      { label: "Lưu lượng cấp Q", value: n(d.inlet_flow_l_min), unit: "L/phút" },
    ],
  }),
};

const standpipe: CalculatorConfig = {
  slug: "standpipe",
  name: "Hệ thống ống đứng PCCC",
  discipline: "Fire",
  icon: "🔥",
  standard: "NFPA 14",
  blurb: "Lưu lượng, áp suất và đường kính ống đứng ướt/khô theo hạng hệ thống và chiều cao công trình.",
  endpoint: "/api/fire/standpipe",
  fields: [
    regionField,
    { name: "system_class", label: "Hạng hệ thống", type: "select", default: "III", options: ["I", "II", "III"].map((v) => ({ value: v, label: `Hạng ${v}` })) },
    { name: "building_height_m", label: "Chiều cao công trình H (m)", type: "number", default: 30 },
    { name: "num_floors", label: "Số tầng", type: "number", default: 10 },
    { name: "num_operating_standpipes", label: "Số ống đứng đồng thời", type: "number", default: 2 },
    { name: "flow_per_standpipe_l_min", label: "Lưu lượng Q / ống đứng (L/phút)", type: "number", default: 950 },
  ],
  result: (d) => ({
    headline: { label: "Đường ống đứng chính", value: `DN${n(d.selected_dn)}`, unit: `(${n(d.riser_main_diameter_mm)} mm)` },
    stats: [
      { label: "Tổng lưu lượng Q", value: n(d.total_flow_l_min), unit: "L/phút" },
      { label: "Áp suất yêu cầu p", value: n(d.total_pressure_required_bar), unit: "bar" },
      { label: "Số trạm vòi", value: n(d.num_hose_stations) },
      { label: "Số ống đứng", value: n(d.num_operating_standpipes) },
    ],
  }),
};

const motorStarting: CalculatorConfig = {
  slug: "motor-starting",
  name: "Sụt áp khởi động động cơ",
  discipline: "Electrical",
  icon: "⚡",
  standard: "TCVN 7447 / IEC 60364 & TCVN 6627",
  blurb: "Tính dòng khởi động và sụt áp trên cáp khi khởi động động cơ (DOL, Sao-Tam giác, Khởi động mềm, Biến tần) kèm kiểm tra giới hạn.",
  endpoint: "/api/electrical/motor-starting",
  fields: [
    regionField,
    { name: "motor_kw", label: "Công suất động cơ P (kW)", type: "number", default: 30 },
    { name: "voltage_v", label: "Điện áp U (V)", type: "number", default: 380 },
    {
      name: "starting_method",
      label: "Phương pháp khởi động",
      type: "select",
      default: "dol",
      options: [
        { value: "dol", label: "Khởi động trực tiếp (DOL, ~6.0 In)" },
        { value: "star_delta", label: "Sao - Tam giác (Y-Δ, ~2.2 In)" },
        { value: "soft_starter", label: "Khởi động mềm (Soft Starter, ~3.0 In)" },
        { value: "vfd", label: "Biến tần (VFD, ~1.1 In)" },
      ],
    },
    { name: "conductor_size_mm2", label: "Tiết diện cáp S (mm²)", type: "number", default: 25 },
    { name: "cable_length_m", label: "Chiều dài cáp L (m)", type: "number", default: 50 },
    { name: "cable_type", label: "Loại cáp", type: "select", default: "XLPE_CU", options: [{ value: "XLPE_CU", label: "Cáp đồng XLPE" }, { value: "PVC_CU", label: "Cáp đồng PVC" }] },
    { name: "max_starting_vd_pct", label: "Giới hạn sụt áp khởi động ΔUmax (%)", type: "number", default: 10 },
  ],
  result: (d) => ({
    headline: {
      label: "Sụt áp ΔU lúc khởi động",
      value: <span className={d.starting_compliant ? "text-success" : "text-danger"}>{n(d.starting_vd_pct)}%</span>,
      unit: `/ ${n(d.starting_vd_v)} V`,
    },
    badge: { ok: Boolean(d.starting_compliant && d.running_compliant), text: d.starting_compliant ? "Đạt điều kiện khởi động" : "Sụt áp khởi động quá lớn" },
    stats: [
      { label: "Dòng khởi động Istart", value: n(d.starting_current_a), unit: "A" },
      { label: "Dòng định mức In", value: n(d.rated_current_a), unit: "A" },
      { label: "Sụt áp ΔU khi chạy", value: `${n(d.running_vd_pct)}%`, unit: `(${n(d.running_vd_v)} V)` },
      { label: "Phương pháp", value: String(d.starting_method_name ?? "") },
      ...(d.recommended_size_mm2 ? [{ label: "Đề xuất nâng cáp lên S", value: n(d.recommended_size_mm2), unit: "mm²" }] : []),
    ],
    note: String(d.standard_reference ?? ""),
  }),
};

export const ELECTRICAL_CALCS: CalculatorConfig[] = [
  voltageDrop, motorStarting, maximumDemand, shortCircuit, lighting, pfCorrection, generator, ups, panelSchedule,
];
const FIRE_CALCS: CalculatorConfig[] = [sprinkler, firePump, fireTank, standpipe];
const MECHANICAL_CALCS: CalculatorConfig[] = [ductSizing, heatingLoad, ventilation];
const PLUMBING_CALCS: CalculatorConfig[] = [pipeSizing, drainageSizing, pumpSizing, hotWater, rainwater, tankSizing];

export const CALCULATORS: CalculatorConfig[] = [
  ...ELECTRICAL_CALCS,
  ...MECHANICAL_CALCS,
  ...PLUMBING_CALCS,
  ...FIRE_CALCS,
  ...SOLAR_CALCS,
];

export function getCalculator(slug: string): CalculatorConfig | undefined {
  return CALCULATORS.find((c) => c.slug === slug);
}
