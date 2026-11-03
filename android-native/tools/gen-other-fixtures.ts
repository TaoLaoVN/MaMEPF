/**
 * Records outputs of the TypeScript HVAC / plumbing / fire engines for the Kotlin parity tests.
 * Run from frontend/:  npx vite-node ../android-native/tools/gen-other-fixtures.ts
 */
import { writeFileSync } from "node:fs";
import { drainageSizing, hotWaterSystem, pipeSizing, plumbingTankSizing, pumpSizing, rainwaterHarvesting } from "../../frontend/src/engines/plumbing.ts";
import { firePump, fireTank, sprinkler, standpipe } from "../../frontend/src/engines/fire.ts";
import { coolingLoad, ductSizing, heatingLoad, ventilation } from "../../frontend/src/engines/mechanical.ts";

type Body = Record<string, unknown>;
const regions = ["vietnam", "gcc", "europe", "india", "australia"];
const cases: { tool: string; payload: Body; expected?: unknown; error?: boolean }[] = [];

const tools: Record<string, (b: Body) => unknown> = {
  coolingLoad, ductSizing, heatingLoad, ventilation,
  pipeSizing, drainageSizing, pumpSizing, hotWaterSystem, rainwaterHarvesting, plumbingTankSizing,
  sprinkler, firePump, fireTank, standpipe,
};

function add(tool: string, payload: Body) {
  try {
    cases.push({ tool, payload, expected: JSON.parse(JSON.stringify(tools[tool](payload))) });
  } catch {
    cases.push({ tool, payload, error: true });
  }
}

for (const region of regions) {
  for (const o of ["N", "E", "S", "W", "H"]) {
    add("coolingLoad", { region, floor_area_m2: 120, glass_area_m2: 18, glass_orientation: o, occupancy: 14, cop: 3.2 });
  }
  add("coolingLoad", { region, floor_area_m2: 45.5, height_m: 2.7, roof_area_m2: 45.5, wall_area_m2: 30, safety_factor: 1.2, glass_shgc: 0.25 });
  add("ductSizing", { region, airflow_l_s: 500, duct_type: "rectangular", max_velocity_m_s: 8, friction_rate_pa_m: 0.8 });
  add("ductSizing", { region, airflow_l_s: 1500, duct_type: "circular", max_velocity_m_s: 6, friction_rate_pa_m: 1.2 });
  add("ductSizing", { region, airflow_l_s: 75, duct_type: "rectangular", max_velocity_m_s: 3, friction_rate_pa_m: 2 });
  add("heatingLoad", { region, floor_area_m2: 100, wall_area_m2: 80, roof_area_m2: 100, window_area_m2: 20, infiltration_ach: 0.5, outdoor_design_temp_c: -5, indoor_design_temp_c: 21 });
  add("heatingLoad", { region, floor_area_m2: 33.3, wall_u_value: 0.45, floor_area_m2_uninsulated: 33.3, outdoor_design_temp_c: 10 });
  for (const m of ["occupancy", "ach", "area"]) {
    add("ventilation", { region, floor_area_m2: 200, height_m: 3, occupancy: 20, fresh_air_method: m, fresh_air_l_s_person: 10, cooling_load_kw: 10 });
  }
  for (const material of ["copper", "pvc", "ppr", "gi", "hdpe"]) {
    add("pipeSizing", { region, flow_units: 40, system: "CWDS", pipe_material: material, max_velocity_m_s: 2 });
  }
  add("pipeSizing", { region, flow_units: 0.5 });
  add("pipeSizing", { region, flow_units: 5000, max_velocity_m_s: 0.5 });
  add("drainageSizing", { region, system_type: "sanitary", discharge_units: 50, gradient_percent: 1 });
  add("drainageSizing", { region, system_type: "rainwater", roof_area_m2: 800, rainfall_intensity_mm_hr: 120, gradient_percent: 1.5 });
  add("drainageSizing", { region, system_type: "sanitary", discharge_units: 4000, gradient_percent: 0.05 });
  add("pumpSizing", { region, system_type: "cold_water", flow_rate_l_s: 5, static_head_m: 20, pipe_friction_loss_m: 10, pump_efficiency: 0.75 });
  add("pumpSizing", { region, flow_rate_l_s: 80, static_head_m: 60, pipe_friction_loss_m: 25, duty_standby: false });
  add("hotWaterSystem", { region, num_occupants: 50, hot_water_l_person_day: 60, inlet_water_temp_c: 15, storage_temp_c: 60, recovery_time_hr: 4 });
  add("hotWaterSystem", { region, num_occupants: 800, storage_temp_c: 50, legionella_pasteurisation: false });
  add("rainwaterHarvesting", { region, roof_area_m2: 1000, annual_rainfall_mm: 120, runoff_coefficient: 0.85, num_occupants: 200, non_potable_l_person_day: 40, storage_days: 7 });
  add("rainwaterHarvesting", { region, roof_area_m2: 90, annual_rainfall_mm: 2000, num_occupants: 5, storage_days: 30 });
  add("plumbingTankSizing", { region, num_occupants: 500, daily_demand_l_person: 200, storage_hours: 24, fire_reserve_l: 0, tank_material: "GRP" });
  add("plumbingTankSizing", { region, num_occupants: 30, dwelling_units: 40, daily_demand_l_person: 100, storage_hours: 8, fire_reserve_l: 20000, tank_material: "Steel" });
  for (const h of ["LH", "OH1", "OH2", "EH1", "EH2"]) {
    add("sprinkler", { region, occupancy_hazard: h, area_protected_m2: 2500, ceiling_height_m: 4, hose_allowance_l_min: 500 });
  }
  add("sprinkler", { region, occupancy_hazard: "OH1", area_protected_m2: 1000, design_area_m2: 150, design_density_mm_min: 6.2, sprinkler_coverage_m2: 12, sprinkler_k_factor: 115 });
  add("firePump", { region, system_type: "wet_riser", sprinkler_demand_l_min: 2000, hose_reel_demand_l_min: 600, static_pressure_required_bar: 6.5, pump_efficiency: 0.72 });
  add("firePump", { region, sprinkler_demand_l_min: 9000, hydrant_demand_l_min: 3000, static_pressure_required_bar: 9, duty_standby_jockey: false });
  add("firePump", { region, sprinkler_demand_l_min: 50, hose_reel_demand_l_min: 0, static_pressure_required_bar: 1 });
  add("fireTank", { region, system_type: "sprinkler", total_flow_l_min: 2000, supply_duration_min: 60, number_of_compartments: 2, refill_time_hr: 4 });
  add("fireTank", { region, total_flow_l_min: 15000, supply_duration_min: 120, number_of_compartments: 1, refill_time_hr: 8, hose_allowance_l: 0 });
  add("standpipe", { region, system_class: "III", building_height_m: 30, num_floors: 10, num_operating_standpipes: 2, flow_per_standpipe_l_min: 950 });
  add("standpipe", { region, building_height_m: 120, num_floors: 40, num_operating_standpipes: 4, flow_per_standpipe_l_min: 1900, hose_connection_spacing_m: 25 });
}

// Validation behaviour: only that it fails.
add("coolingLoad", { floor_area_m2: -4 });
add("coolingLoad", {});
add("coolingLoad", { floor_area_m2: 10, region: "mars" });
add("ductSizing", { airflow_l_s: 0 });
add("pipeSizing", { flow_units: -1 });
add("sprinkler", { area_protected_m2: 0 });
add("fireTank", { total_flow_l_min: "abc" });

writeFileSync(
  new URL("../app/src/test/resources/other_fixtures.json", import.meta.url),
  JSON.stringify(cases, null, 1),
);
console.log(`wrote ${cases.length} cases, ${cases.filter((c) => c.error).length} errors`);
