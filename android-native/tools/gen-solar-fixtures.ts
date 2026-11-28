/**
 * Ghi kết quả của bộ máy Solar TypeScript để pytest và test Kotlin đối chiếu.
 * Chạy trong frontend/:  npx vite-node ../android-native/tools/gen-solar-fixtures.ts
 */
import { writeFileSync } from "node:fs";
import { battery, dcCable, payback, pvSizing, stringSizing } from "../../frontend/src/engines/solar.ts";

type Body = Record<string, unknown>;

const tools: Record<string, (b: Body) => unknown> = {
  pv_sizing: pvSizing,
  string_sizing: stringSizing,
  dc_cable: dcCable,
  battery,
  payback,
};
const cases: { tool: string; payload: Body; expected?: unknown; error?: boolean }[] = [];

function add(tool: string, payload: Body) {
  try {
    cases.push({ tool, payload, expected: JSON.parse(JSON.stringify(tools[tool](payload))) });
  } catch {
    cases.push({ tool, payload, error: true });
  }
}

const PV: Body = {
  monthly_consumption_kwh: 600, offset_pct: 80, peak_sun_hours: 4.2, performance_ratio: 0.78,
  panel_wp: 580, panel_area_m2: 2.58, spacing_factor: 1.3, available_area_m2: 60, dc_ac_ratio: 1.2,
};
add("pv_sizing", PV);
add("pv_sizing", { ...PV, available_area_m2: 0 });
add("pv_sizing", { ...PV, available_area_m2: 10 });
add("pv_sizing", { ...PV, monthly_consumption_kwh: 12500, offset_pct: 150, peak_sun_hours: 3.2, panel_wp: 450 });
add("pv_sizing", { ...PV, monthly_consumption_kwh: 1, spacing_factor: 1 });

const STRING: Body = {
  module_voc_v: 51.6, module_vmp_v: 43.2, module_isc_a: 14.3, module_imp_a: 13.45,
  voc_temp_coeff_pct: -0.25, vmp_temp_coeff_pct: -0.3, isc_temp_coeff_pct: 0.045, module_max_fuse_a: 30,
  cell_temp_min_c: 10, cell_temp_max_c: 70, inverter_max_dc_v: 1100, mppt_min_v: 200, mppt_max_v: 1000,
  mppt_max_current_a: 32, mppt_max_isc_a: 40, modules_per_string: 16, strings_per_mppt: 2,
};
add("string_sizing", STRING);
add("string_sizing", { ...STRING, modules_per_string: 22 });
add("string_sizing", { ...STRING, modules_per_string: 4 });
add("string_sizing", { ...STRING, strings_per_mppt: 4 });
add("string_sizing", { ...STRING, module_max_fuse_a: 20, strings_per_mppt: 3 });
add("string_sizing", { ...STRING, inverter_max_dc_v: 250, mppt_min_v: 240, mppt_max_v: 245 });

const CABLE: Body = { current_a: 13.45, voltage_v: 691, length_m: 30, cable_size_mm2: 4, max_drop_pct: 1 };
add("dc_cable", CABLE);
add("dc_cable", { ...CABLE, length_m: 250, cable_size_mm2: 2.5 });
add("dc_cable", { ...CABLE, current_a: 300, voltage_v: 48, length_m: 50 });

const BATTERY: Body = {
  daily_backup_kwh: 10, autonomy_days: 1, depth_of_discharge: 0.9, efficiency: 0.92,
  battery_voltage_v: 51.2, module_kwh: 5.12, module_max_kw: 2.5, peak_load_kw: 5,
};
add("battery", BATTERY);
add("battery", { ...BATTERY, peak_load_kw: 20 });
add("battery", { ...BATTERY, daily_backup_kwh: 85, autonomy_days: 2.5, battery_voltage_v: 400 });

const PAYBACK: Body = {
  system_kwp: 10, specific_yield_kwh_kwp: 1300, investment_million_vnd: 110, self_consumption_pct: 80,
  tariff_vnd_kwh: 2500, export_price_vnd_kwh: 0, om_pct_per_year: 1, degradation_pct_per_year: 0.5,
  tariff_escalation_pct: 3, analysis_years: 25,
};
add("payback", PAYBACK);
add("payback", { ...PAYBACK, self_consumption_pct: 30, export_price_vnd_kwh: 671 });
add("payback", { ...PAYBACK, tariff_vnd_kwh: 100 });
add("payback", { ...PAYBACK, analysis_years: 1 });

// Kiểm tra đầu vào: chỉ cần cả ba bản cùng từ chối.
add("pv_sizing", { ...PV, monthly_consumption_kwh: 0 });
add("pv_sizing", { ...PV, performance_ratio: 1.2 });
add("string_sizing", { ...STRING, modules_per_string: 16.5 });
add("string_sizing", { ...STRING, cell_temp_min_c: 50, cell_temp_max_c: 40 });
add("string_sizing", { ...STRING, mppt_min_v: 1000, mppt_max_v: 200 });
add("string_sizing", { ...STRING, module_vmp_v: 60 });
add("string_sizing", { ...STRING, module_imp_a: 20 });
add("dc_cable", { ...CABLE, voltage_v: -1 });
add("battery", { ...BATTERY, depth_of_discharge: 0 });
add("payback", { ...PAYBACK, analysis_years: 0 });
add("payback", {});

writeFileSync(
  new URL("../../backend/tests/solar_fixtures.json", import.meta.url),
  JSON.stringify(cases, null, 1) + "\n",
);
console.log(`wrote ${cases.length} cases, ${cases.filter((c) => c.error).length} errors`);
