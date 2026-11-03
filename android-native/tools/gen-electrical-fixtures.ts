/**
 * Records outputs of the TypeScript electrical engines so the Kotlin port can be checked against them.
 * Run from frontend/:  npx vite-node ../android-native/tools/gen-electrical-fixtures.ts
 */
import { writeFileSync } from "node:fs";
import {
  cableSizing, generatorSizing, lighting, maximumDemand, panelSchedule, pfCorrection, shortCircuit, upsSizing, voltageDrop,
} from "../../frontend/src/engines/electrical.ts";

type Body = Record<string, unknown>;
const regions = ["vietnam", "gcc", "europe", "india", "australia"];
const cases: { tool: string; payload: Body; expected?: unknown; error?: string }[] = [];

const tools: Record<string, (b: Body) => unknown> = {
  cableSizing, voltageDrop, maximumDemand, shortCircuit, lighting, pfCorrection, generatorSizing, upsSizing, panelSchedule,
};

function add(tool: string, payload: Body) {
  try {
    cases.push({ tool, payload, expected: JSON.parse(JSON.stringify(tools[tool](payload))) });
  } catch (e) {
    cases.push({ tool, payload, error: (e as Error).message });
  }
}

for (const region of regions) {
  const cable = region === "india" ? "XLPE_FRLS_CU" : "XLPE_CU";
  const methods = region === "india" ? ["A", "B", "C", "D"] : region === "australia" ? ["col_6", "col_9", "col_22", "col_23"] : ["A1", "C", "D2", "E", "F"];
  for (const m of methods) {
    add("cableSizing", { region, load_kw: 45, power_factor: 0.85, phases: 3, cable_type: cable, installation_method: m, cable_length_m: 80, ambient_temp_c: 35, num_grouped_circuits: 3 });
  }
  add("cableSizing", { region, load_kw: 7.5, phases: 1, cable_type: "PVC_CU", installation_method: "C", cable_length_m: 120, circuit_type: "lighting", fault_level_ka: 10, protection_time_s: 0.2, cables_touching: false });
  add("cableSizing", { region, load_kw: 900, phases: 3, cable_type: cable, installation_method: "C", cable_length_m: 300, number_of_runs: 2, demand_factor: 0.8, project_name: "P", circuit_from: "A", circuit_to: "B" });
  add("cableSizing", { region, load_kw: 400, phases: 3, cable_type: cable, installation_method: "E", cable_length_m: 900 });
  add("voltageDrop", { region, conductor_size_mm2: 16, design_current_a: 80, cable_length_m: 100, phases: 3, cable_type: cable, circuit_type: "power" });
  add("voltageDrop", { region, conductor_size_mm2: 4, design_current_a: 60, cable_length_m: 150, phases: 1, cable_type: "PVC_CU", circuit_type: "lighting" });
  add("maximumDemand", {
    region, supply_voltage_lv: 380, diversity_factor: 0.9, future_expansion_pct: 20,
    loads: [
      { description: "Chiếu sáng", quantity: 1, unit_kw: 12, power_factor: 0.95, demand_factor: 0.9 },
      { description: "Động lực", quantity: 3, unit_kw: 20, power_factor: 0.85, demand_factor: 0.7 },
      { description: "HVAC", quantity: 2, unit_kw: 30, power_factor: 0.85, demand_factor: 0.85 },
    ],
  });
  add("shortCircuit", { region, transformer_kva: 1000, transformer_impedance_pct: 5.5, lv_voltage: 380, cable_size_mm2: 150, cable_length_m: 100, cable_type: "XLPE_CU" });
  add("shortCircuit", { region, transformer_kva: 630, lv_voltage: 400, cable_size_mm2: 35, cable_length_m: 60, upstream_fault_level_ka: 20 });
  for (const room of ["office", "corridor", "warehouse", "retail"]) {
    add("lighting", { region, room_type: room, length_m: 10, width_m: 8, height_m: 3, target_lux: 500, luminaire_lumens: 4000, luminaire_watts: 40 });
  }
  add("lighting", { region, room_type: "classroom", length_m: 7.3, width_m: 6.1, height_m: 3.2, luminaire_lumens: 3200, luminaire_watts: 36, ceiling_reflectance: 0.8, wall_reflectance: 0.6, floor_reflectance: 0.3 });
  add("pfCorrection", { region, active_power_kw: 500, existing_pf: 0.8, target_pf: 0.95, phases: 3 });
  add("pfCorrection", { region, active_power_kw: 37, existing_pf: 0.72, target_pf: 0.98, phases: 1, apply_harmonic_derating: true });
  add("generatorSizing", {
    region, site_altitude_m: 1500, ambient_temp_c: 45, rated_pf: 0.8, future_expansion_pct: 20,
    loads: [
      { description: "Động lực chung", kw: 120, power_factor: 0.85, load_type: "general", starting_method: "VFD" },
      { description: "Chiller", kw: 90, power_factor: 0.85, load_type: "motor", starting_method: "STAR_DELTA" },
    ],
  });
  add("generatorSizing", { region, loads: [{ description: "Bơm", kw: 30, power_factor: 0.8, load_type: "motor", starting_method: "DOL" }] });
  for (const tech of ["VRLA_AGM", "VRLA_GEL", "LI_ION"]) {
    add("upsSizing", {
      region, required_autonomy_min: 15, battery_technology: tech, battery_voltage_dc: 240, redundancy: tech === "LI_ION" ? "N+1" : "N",
      loads: [{ description: "Máy chủ", kva: 40, power_factor: 0.9, quantity: 1 }, { description: "Mạng", kva: 15, power_factor: 0.9, quantity: 2 }],
    });
  }
  const methodByRegion: Record<string, string> = { vietnam: "C", gcc: "C", europe: "E", india: "B", australia: "col_23" };
  add("panelSchedule", {
    region, panel_name: "DB-01", supply_voltage_lv: 380, incoming_cable_size_mm2: 150,
    circuits: [
      { circuit_no: "1", description: "Chiếu sáng L1", load_kw: 3, phases: 1, cable_length_m: 25, cable_type: cable, installation_method: methodByRegion[region] },
      { circuit_no: "2", description: "Ổ cắm L1", load_kw: 5, phases: 1, cable_length_m: 30, cable_type: cable, installation_method: methodByRegion[region] },
      { circuit_no: "3", description: "AHU", load_kw: 15, phases: 3, cable_length_m: 40, cable_type: cable, installation_method: methodByRegion[region] },
      { circuit_no: "4", description: "Dự phòng", load_kw: 0, phases: 1, space_reserved: true },
      { circuit_no: "5", description: "Bơm xa", load_kw: 22, phases: 3, cable_length_m: 400 },
    ],
  });
}

// Validation behaviour.
add("cableSizing", { load_kw: 0, cable_length_m: 10 });
add("cableSizing", { load_kw: 10 });
add("cableSizing", { load_kw: 10, cable_length_m: 10, installation_method: "ZZ" });
add("voltageDrop", { conductor_size_mm2: -1, design_current_a: 10, cable_length_m: 10 });
add("voltageDrop", { design_current_a: 10, cable_length_m: 10 });
add("voltageDrop", { conductor_size_mm2: 16, design_current_a: 10, cable_length_m: 10, phases: 2 });
add("voltageDrop", { region: "mars", conductor_size_mm2: 16, design_current_a: 10, cable_length_m: 10 });
add("shortCircuit", { transformer_kva: 1000, transformer_impedance_pct: 50, cable_size_mm2: 150, cable_length_m: 10 });
add("lighting", { length_m: 10, width_m: 8 });
add("maximumDemand", { loads: [{ description: "x", quantity: 0, unit_kw: 1 }] });
add("upsSizing", { loads: [] , required_autonomy_min: 0 });

writeFileSync(
  new URL("../app/src/test/resources/electrical_fixtures.json", import.meta.url),
  JSON.stringify(cases, null, 1),
);
console.log(`wrote ${cases.length} cases, ${cases.filter((c) => c.error).length} errors`);
