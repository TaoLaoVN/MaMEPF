import { describe, expect, it } from "vitest";
import {
  cableSizing,
  generatorSizing,
  lighting,
  maximumDemand,
  motorStarting,
  panelSchedule,
  pfCorrection,
  shortCircuit,
  upsSizing,
  voltageDrop,
} from "./electrical.ts";
import { vietnamCableSizing, vietnamStandards } from "./vietnam.ts";
import { CalcError } from "./errors.ts";
import tcvn from "@standards/vietnam/electrical/tcvn_7447.json";

function within(actual: number, expected: number, tolerance: number): void {
  expect(Math.abs(actual - expected)).toBeLessThan(tolerance);
}

const tables = tcvn as {
  sizes_mm2: number[];
  ampacity: Record<string, Record<string, Record<string, number[]>>>;
};

describe("cable sizing", () => {
  it("sizes a GCC 45 kW DEWA feeder the way BS 7671 does", () => {
    const r = cableSizing({
      region: "gcc",
      sub_region: "dewa",
      load_kw: 45,
      power_factor: 0.85,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 100,
      ambient_temp_c: 50,
      num_grouped_circuits: 1,
      circuit_type: "power",
    });
    within(r.design_current_ib_a, 76.41, 0.5);
    within(r.ca_factor, 0.82, 0.01);
    expect(r.cg_factor).toBe(1);
    expect(r.voltage_drop_pct).toBeLessThan(4);
    expect(r.selected_size_mm2).toBeGreaterThanOrEqual(25);
    expect(r.derated_rating_iz_a).toBeGreaterThanOrEqual(r.design_current_ib_a);
    expect(r.supply_voltage_v).toBe(400);
    expect(r.voltage_drop_limit_pct).toBe(4);
    expect(r.selected_size_mm2).toBe(25);
    expect(r.design_current_ib_a).toBeCloseTo(76.41, 2);
    expect(r.tabulated_rating_it_a).toBe(133);
    expect(r.derated_rating_iz_a).toBeCloseTo(109.1, 1);
    expect(r.voltage_drop_pct).toBeCloseTo(3.34, 2);
    expect(r.protection_device_a).toBe(80);
    expect(r.earth_conductor_mm2).toBe(10);
    expect(r.warnings[0]).toContain("25mm²");
    expect(r.warnings[0]).toContain("4.0%");
  });

  it("sizes a grouped GCC 15 kW method E circuit", () => {
    const r = cableSizing({
      region: "gcc",
      load_kw: 15,
      power_factor: 0.9,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "E",
      cable_length_m: 50,
      ambient_temp_c: 45,
      num_grouped_circuits: 3,
      circuit_type: "power",
    });
    within(r.design_current_ib_a, 24.06, 0.5);
    within(r.ca_factor, 0.87, 0.01);
    within(r.cg_factor, 0.7, 0.01);
    expect([4, 6]).toContain(r.selected_size_mm2);
    expect(r.voltage_drop_pct).toBeLessThan(4);
    expect(r.voltage_drop_limit_pct).toBe(5);
    expect(r.authority).toBe("Cơ quan GCC");
  });

  it("uses a 3% lighting limit on a DEWA final circuit", () => {
    const r = cableSizing({
      region: "gcc",
      sub_region: "dewa",
      load_kw: 2,
      power_factor: 1,
      phases: 1,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 10,
      ambient_temp_c: 35,
      num_grouped_circuits: 1,
      circuit_type: "lighting",
    });
    expect(r.voltage_drop_limit_pct).toBe(3);
    expect(r.supply_voltage_v).toBe(230);
    expect(r.selected_size_mm2).toBe(1.5);
  });

  it("sizes a small European office circuit", () => {
    const r = cableSizing({
      region: "europe",
      load_kw: 5,
      power_factor: 0.95,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 30,
      ambient_temp_c: 30,
      num_grouped_circuits: 1,
    });
    within(r.design_current_ib_a, 7.6, 0.3);
    expect(r.ca_factor).toBe(1);
    expect([1.5, 2.5, 4]).toContain(r.selected_size_mm2);
    expect(r.voltage_drop_pct).toBeLessThan(4);
    expect(r.selected_size_mm2).toBe(1.5);
    expect(r.voltage_drop_pct).toBeCloseTo(1.65, 2);
    expect(r.voltage_drop_limit_pct).toBe(5);
  });

  it("upsizes a European 60 kW feeder for voltage drop", () => {
    const r = cableSizing({
      region: "europe",
      load_kw: 60,
      power_factor: 0.92,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 80,
      ambient_temp_c: 30,
      num_grouped_circuits: 1,
    });
    within(r.design_current_ib_a, 94.3, 1);
    expect(r.selected_size_mm2).toBe(25);
    expect(r.voltage_drop_pct).toBeLessThan(4);
    expect(r.voltage_drop_pct).toBeCloseTo(3.29, 2);
    expect(r.warnings[0]).toContain("5.27%");
    expect(r.warnings[0]).toContain("3.29%");
  });

  it("sizes an Indian 20 kW method C circuit", () => {
    const r = cableSizing({
      region: "india",
      load_kw: 20,
      power_factor: 0.85,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 60,
      ambient_temp_c: 40,
      num_grouped_circuits: 1,
    });
    within(r.design_current_ib_a, 32.68, 0.5);
    expect(r.ca_factor).toBeGreaterThanOrEqual(0.95);
    expect(r.ca_factor).toBeLessThanOrEqual(1.05);
    expect([4, 6]).toContain(r.selected_size_mm2);
    expect(r.voltage_drop_pct).toBeLessThan(5);
    expect(r.supply_voltage_v).toBe(415);
    expect(r.selected_size_mm2).toBe(6);
    expect(r.derated_rating_iz_a).toBeCloseTo(38.8, 1);
    expect(r.voltage_drop_pct).toBeCloseTo(3.55, 2);
  });

  it("normalises an Australian method C feeder before sizing", () => {
    const r = cableSizing({
      region: "australia",
      load_kw: 25,
      power_factor: 0.88,
      phases: 3,
      cable_type: "XLPE_CU",
      installation_method: "C",
      cable_length_m: 70,
      ambient_temp_c: 40,
      num_grouped_circuits: 1,
    });
    within(r.design_current_ib_a, 41, 0.5);
    expect(r.ca_factor).toBeLessThanOrEqual(1);
    expect([6, 10]).toContain(r.selected_size_mm2);
    expect(r.voltage_drop_pct).toBeLessThan(5);
    expect(r.voltage_drop_limit_pct).toBeLessThanOrEqual(5);
    expect(r.supply_voltage_v).toBe(400);
    expect(r.cable_type).toBe("X90_CU");
    expect(r.installation_method).toBe("col_22");
    expect(r.selected_size_mm2).toBe(10);
    expect(r.voltage_drop_pct).toBeCloseTo(3.05, 2);
    expect(r.warnings[0]).toContain("5.13%");
  });
});

describe("voltage drop", () => {
  const payload = {
    region: "gcc",
    cable_type: "XLPE_CU",
    conductor_size_mm2: 10,
    cable_length_m: 50,
    design_current_a: 40,
    phases: 3,
    circuit_type: "power",
  };

  it("reports the GCC drop for 10 mm² at 40 A", () => {
    const d = voltageDrop(payload);
    expect(d.status).toBe("success");
    expect(d.vd_percent).toBeGreaterThan(0);
    expect(d.supply_voltage_v).toBe(400);
    expect(d.vd_mv_am).toBeCloseTo(4.4, 3);
    expect(d.vd_total_mv).toBeCloseTo(8800, 1);
    expect(d.vd_total_v).toBeCloseTo(8.8, 3);
    expect(d.vd_percent).toBeCloseTo(2.2, 2);
    expect(d.vd_limit_percent).toBe(5);
    expect(d.receiving_end_voltage_v).toBeCloseTo(391.2, 1);
    expect(d.compliant).toBe(true);
    expect(d.recommended_size_mm2).toBeNull();
  });

  it("increases with cable length", () => {
    const short = voltageDrop({ ...payload, cable_length_m: 20 });
    const long = voltageDrop({ ...payload, cable_length_m: 100 });
    expect(long.vd_percent).toBeGreaterThan(short.vd_percent);
    expect(short.vd_percent).toBeCloseTo(0.88, 2);
    expect(short.vd_total_mv).toBeCloseTo(3520, 1);
    expect(short.receiving_end_voltage_v).toBeCloseTo(396.5, 1);
  });

  it("uses the Australian mV/A/m table after cable-type normalisation", () => {
    const d = voltageDrop({ ...payload, region: "australia" });
    expect(d.vd_mv_am).toBeCloseTo(4.25, 3);
    expect(d.vd_total_mv).toBeCloseTo(8500, 1);
    expect(d.vd_percent).toBeCloseTo(2.12, 2);
    expect(d.receiving_end_voltage_v).toBeCloseTo(391.5, 1);
  });
});

describe("maximum demand", () => {
  const loads = [
    { description: "Lighting", quantity: 1, unit_kw: 20, power_factor: 1, demand_factor: 1, load_type: "lighting", phases: 3 },
    { description: "HVAC Units", quantity: 2, unit_kw: 30, power_factor: 0.85, demand_factor: 0.75, load_type: "motor", phases: 3 },
    { description: "Power sockets", quantity: 5, unit_kw: 2, power_factor: 0.85, demand_factor: 0.4, load_type: "general", phases: 1 },
  ];

  it("diversifies a GCC load schedule", () => {
    const d = maximumDemand({
      region: "gcc",
      supply_voltage_lv: 415,
      diversity_factor: 0.85,
      future_expansion_pct: 10,
      loads,
    });
    expect(d.status).toBe("success");
    expect(d.total_connected_kw).toBeGreaterThan(0);
    expect(d.total_demand_kw).toBeGreaterThan(0);
    expect(d.total_demand_kw).toBeLessThanOrEqual(d.total_connected_kw);
    expect(d.total_demand_current_a).toBeGreaterThan(0);
    expect(d.total_connected_kw).toBeCloseTo(90, 2);
    expect(d.total_connected_kva).toBeCloseTo(105.88, 2);
    expect(d.total_demand_kw).toBeCloseTo(64.52, 2);
    expect(d.total_demand_kva).toBeCloseTo(70.49, 2);
    expect(d.overall_power_factor).toBeCloseTo(0.915, 3);
    expect(d.total_demand_current_a).toBeCloseTo(98.1, 1);
    expect(d.main_protection_a).toBe(125);
    expect(d.transformer_kva_min).toBe(100);
    expect(d.transformer_kva_recommended).toBe(100);
    expect(d.breakdown_by_type.lighting).toBeCloseTo(20, 2);
    expect(d.breakdown_by_type.motor).toBeCloseTo(45, 2);
    expect(d.breakdown_by_type.general).toBeCloseTo(4, 2);
  });

  it("reduces demand when a load's demand factor falls", () => {
    const high = maximumDemand({ region: "gcc", supply_voltage_lv: 415, diversity_factor: 0.85, future_expansion_pct: 10, loads });
    const reduced = loads.map((item, index) => (index === 1 ? { ...item, demand_factor: 0.2 } : item));
    const low = maximumDemand({ region: "gcc", supply_voltage_lv: 415, diversity_factor: 0.85, future_expansion_pct: 10, loads: reduced });
    expect(high.total_demand_kw).toBeGreaterThan(low.total_demand_kw);
  });
});

describe("short circuit", () => {
  it("calculates a 1000 kVA GCC fault", () => {
    const d = shortCircuit({
      region: "gcc",
      transformer_kva: 1000,
      transformer_impedance_pct: 5,
      lv_voltage: 415,
      cable_type: "XLPE_CU",
      cable_size_mm2: 10,
      cable_length_m: 30,
      upstream_fault_level_ka: 25,
    });
    expect(d.status).toBe("success");
    expect(d.isc_tx_3ph_ka).toBeGreaterThan(0);
    expect(d.isc_end_3ph_ka).toBeLessThan(d.isc_tx_3ph_ka);
    expect(d.isc_tx_3ph_ka).toBeCloseTo(13.17, 2);
    expect(d.isc_tx_1ph_ka).toBeCloseTo(11.46, 2);
    expect(d.isc_end_3ph_ka).toBeCloseTo(3.95, 2);
    expect(d.isc_end_1ph_ka).toBeCloseTo(2.04, 2);
    expect(d.ief_min_ka).toBeCloseTo(1.372, 3);
    expect(d.max_fault_duration_s).toBeCloseTo(0.021, 3);
    expect(d.min_cpc_adiabatic_mm2).toBeCloseTo(17.5, 1);
  });

  it("lowers transformer fault current when impedance rises", () => {
    const base = {
      region: "gcc",
      transformer_kva: 1000,
      lv_voltage: 415,
      cable_type: "XLPE_CU",
      cable_size_mm2: 10,
      cable_length_m: 30,
      upstream_fault_level_ka: 25,
    };
    const lowZ = shortCircuit({ ...base, transformer_impedance_pct: 4 });
    const highZ = shortCircuit({ ...base, transformer_impedance_pct: 8 });
    expect(lowZ.isc_tx_3ph_ka).toBeGreaterThan(highZ.isc_tx_3ph_ka);
  });
});

describe("lighting", () => {
  it("ignores extra lumen-package fields and uses the engine LLF", () => {
    const d = lighting({
      region: "gcc",
      room_name: "Open Plan Office",
      room_type: "office",
      length_m: 20,
      width_m: 15,
      height_m: 3,
      target_lux: 500,
      luminaire_lumens: 4000,
      luminaire_wattage: 40,
      maintenance_factor: 0.8,
    });
    expect(d.status).toBe("success");
    expect(d.num_luminaires).toBeGreaterThan(0);
    expect(d.lpd_compliant).toBeDefined();
    expect(d.standard_reference).toBeTruthy();
    expect(d.room_area_m2).toBe(300);
    expect(d.room_index_k).toBeCloseTo(3.99, 2);
    expect(d.uf_coefficient).toBeCloseTo(0.789, 3);
    expect(d.llf).toBeCloseTo(0.804, 3);
    expect(d.num_luminaires).toBe(63);
    expect(d.luminaires_per_row).toBe(9);
    expect(d.num_rows).toBe(7);
    expect(d.achieved_lux).toBe(533);
    expect(d.uniformity_achieved).toBeCloseTo(0.68, 2);
    expect(d.total_watts).toBe(2520);
    expect(d.lux_per_watt).toBeCloseTo(0.21, 2);
    expect(d.lpd_w_per_m2).toBeCloseTo(8.4, 2);
    expect(d.lpd_limit_w_per_m2).toBeCloseTo(10.7, 1);
    expect(d.lpd_compliant).toBe(true);
  });

  it("needs more luminaires when each one emits fewer lumens", () => {
    const base = {
      region: "gcc",
      room_name: "Open Plan Office",
      room_type: "office",
      length_m: 20,
      width_m: 15,
      height_m: 3,
      target_lux: 500,
    };
    const hi = lighting({ ...base, luminaire_lumens: 6000 });
    const lo = lighting({ ...base, luminaire_lumens: 2000 });
    expect(lo.num_luminaires).toBeGreaterThan(hi.num_luminaires);
  });
});

describe("power factor correction", () => {
  it("sizes a GCC bank and ignores a stray voltage_v field", () => {
    const d = pfCorrection({
      region: "gcc",
      active_power_kw: 200,
      existing_pf: 0.72,
      target_pf: 0.95,
      voltage_v: 415,
      phases: 3,
    });
    expect(d.status).toBe("success");
    expect(d.required_correction_kvar).toBeGreaterThan(0);
    expect(d.compliant).toBeDefined();
    expect(d.supply_voltage_v).toBe(400);
    expect(d.existing_reactive_kvar).toBeCloseTo(192.77, 2);
    expect(d.existing_apparent_kva).toBeCloseTo(277.78, 2);
    expect(d.existing_current_a).toBeCloseTo(400.94, 2);
    expect(d.required_correction_kvar).toBeCloseTo(127.03, 2);
    expect(d.standard_bank_kvar).toBe(150);
    expect(d.capacitor_current_a).toBeCloseTo(216.51, 2);
    expect(d.corrected_pf).toBeCloseTo(0.9779, 4);
    expect(d.corrected_apparent_kva).toBeCloseTo(204.52, 2);
    expect(d.corrected_current_a).toBeCloseTo(295.2, 2);
    expect(d.current_reduction_a).toBeCloseTo(105.74, 2);
    expect(d.current_reduction_pct).toBeCloseTo(26.4, 1);
    expect(d.apfc_steps).toBe(15);
    expect(d.apfc_step_kvar).toBe(10);
    expect(d.loss_reduction_kw).toBeCloseTo(0.73, 2);
    expect(d.annual_saving_kwh).toBe(4395);
  });

  it("needs more kVAr when the existing power factor is worse", () => {
    const base = { region: "gcc", active_power_kw: 200, target_pf: 0.95, phases: 3 };
    const bad = pfCorrection({ ...base, existing_pf: 0.6 });
    const ok = pfCorrection({ ...base, existing_pf: 0.85 });
    expect(bad.required_correction_kvar).toBeGreaterThan(ok.required_correction_kvar);
  });
});

describe("generator sizing", () => {
  const loads = [
    { description: "Essential Lighting", kw: 30, power_factor: 0.95, demand_factor: 1, load_type: "lighting", starting_method: "VFD" },
    { description: "Emergency HVAC", kw: 80, power_factor: 0.85, demand_factor: 0.75, load_type: "motor", starting_method: "VFD" },
    { description: "UPS", kw: 20, power_factor: 0.9, demand_factor: 1, load_type: "general", starting_method: "VFD" },
  ];

  it("sizes a GCC standby set and does not apply future expansion", () => {
    const d = generatorSizing({
      region: "gcc",
      loads,
      site_altitude_m: 0,
      rated_pf: 0.8,
      supply_system: "standby",
      future_expansion_pct: 20,
    });
    expect(d.status).toBe("success");
    expect(d.total_demand_kw).toBeGreaterThan(0);
    expect(d.standard).toBeTruthy();
    expect(d.total_demand_kw).toBeCloseTo(110, 2);
    expect(d.total_demand_kva).toBeCloseTo(123.77, 2);
    expect(d.weighted_pf).toBeCloseTo(0.8888, 4);
    expect(d.altitude_derating_pct).toBe(0);
    expect(d.temp_derating_pct).toBeCloseTo(5, 2);
    expect(d.derated_demand_kva).toBeCloseTo(144.74, 2);
    expect(d.required_kva_starting).toBeCloseTo(159.06, 2);
    expect(d.design_kva).toBeCloseTo(198.83, 2);
    expect(d.standard_kva).toBe(200);
    expect(d.standard_kw).toBeCloseTo(160, 2);
    expect(d.largest_motor_kw).toBeCloseTo(60, 2);
    expect(d.largest_motor_start_kva).toBeCloseTo(105.88, 2);
    expect(d.step_load_voltage_dip_pct).toBeCloseTo(6.4, 1);
    expect(d.fuel_consumption_l_hr).toBeCloseTo(25.2, 2);
    expect(d.tank_capacity_24h_l).toBe(665);
    expect(d.subtransient_fault_ka).toBeCloseTo(2.41, 2);
    const grown = generatorSizing({
      region: "gcc",
      loads,
      site_altitude_m: 0,
      rated_pf: 0.8,
      supply_system: "standby",
      future_expansion_pct: 50,
    });
    expect(grown.total_demand_kva).toBeGreaterThanOrEqual(d.total_demand_kva);
    expect(grown.total_demand_kva).toBe(d.total_demand_kva);
  });
});

describe("UPS sizing", () => {
  const loads = [
    { description: "Servers", kva: 20, power_factor: 0.9, quantity: 2, is_critical: true },
    { description: "Networking", kva: 5, power_factor: 0.9, quantity: 1, is_critical: true },
  ];

  it("sizes an N+1 VRLA string", () => {
    const d = upsSizing({
      region: "gcc",
      loads,
      required_autonomy_min: 15,
      battery_technology: "VRLA_AGM",
      redundancy: "N+1",
      future_expansion_pct: 20,
      efficiency_assumption: 0.92,
    });
    expect(d.status).toBe("success");
    expect(d.selected_kva).toBeGreaterThan(0);
    expect(d.achievable_autonomy_min).toBeGreaterThan(0);
    expect(d.total_load_kva).toBeCloseTo(45, 3);
    expect(d.total_load_kw).toBeCloseTo(40.5, 3);
    expect(d.weighted_pf).toBeCloseTo(0.9, 4);
    expect(d.design_kva).toBeCloseTo(54, 2);
    expect(d.selected_kva).toBe(60);
    expect(d.selected_kw).toBeCloseTo(54, 2);
    expect(d.num_ups_units).toBe(2);
    expect(d.loading_pct).toBeCloseTo(37.5, 1);
    expect(d.battery_capacity_ah).toBe(66);
    expect(d.num_battery_strings).toBe(1);
    expect(d.num_cells_per_string).toBe(120);
    expect(d.battery_room_note).toBe("120 × bình 2V mắc nối tiếp (chuỗi 240V)");
    expect(d.charger_current_a).toBeCloseTo(6.59, 2);
    expect(d.recharge_time_h).toBeCloseTo(10, 1);
    expect(d.achievable_autonomy_min).toBeCloseTo(17.2, 1);
    expect(d.autonomy_ok).toBe(true);
  });

  it("does not select a smaller UPS for N than for N+1", () => {
    const base = {
      region: "gcc",
      loads,
      required_autonomy_min: 15,
      battery_technology: "VRLA_AGM",
      future_expansion_pct: 20,
      efficiency_assumption: 0.92,
    };
    const n = upsSizing({ ...base, redundancy: "N" });
    const nPlus = upsSizing({ ...base, redundancy: "N+1" });
    expect(nPlus.selected_kva).toBeGreaterThanOrEqual(n.selected_kva);
  });
});

describe("panel schedule", () => {
  it("schedules a GCC lighting board and ignores supply_voltage_v", () => {
    const d = panelSchedule({
      region: "gcc",
      panel_name: "DB-L3-01",
      supply_voltage_v: 415,
      phases: 3,
      circuits: [
        { circuit_id: "C1", description: "Lighting L3-A", load_kw: 3, power_factor: 1, phases: 1 },
        { circuit_id: "C2", description: "Power sockets", load_kw: 5, power_factor: 0.85, phases: 1 },
        { circuit_id: "C3", description: "FCU motor", load_kw: 2.5, power_factor: 0.8, phases: 1 },
      ],
      diversity_factor: 1,
    });
    expect(d.status).toBe("success");
    expect(d.total_connected_kw).toBeGreaterThan(0);
    expect(d.incomer_current_a).toBeGreaterThan(0);
    expect(d.total_connected_kw).toBeCloseTo(10.5, 2);
    expect(d.total_demand_kw).toBeCloseTo(10.5, 2);
    expect(d.total_demand_kva).toBeCloseTo(11.62, 2);
    expect(d.overall_pf).toBeCloseTo(0.9037, 4);
    expect(d.incomer_current_a).toBeCloseTo(16.77, 2);
    expect(d.incomer_protection_a).toBe(20);
    expect(d.phase_a_kw).toBeCloseTo(3, 2);
    expect(d.phase_b_kw).toBeCloseTo(5, 2);
    expect(d.phase_c_kw).toBeCloseTo(2.5, 2);
    expect(d.phase_imbalance_pct).toBeCloseTo(42.9, 1);
    expect(d.phase_balanced).toBe(false);
    expect(d.spare_pct).toBeCloseTo(20, 1);
    expect(d.circuits[0].current_a).toBeCloseTo(12.99, 2);
    expect(d.circuits[0].protection_a).toBe(13);
    expect(d.circuits[0].cable_size_mm2).toBe(2.5);
    expect(d.circuits[0].vd_percent).toBeCloseTo(3.51, 2);
    expect(d.circuits[1].current_a).toBeCloseTo(25.47, 2);
    expect(d.circuits[1].protection_a).toBe(32);
    expect(d.circuits[1].cable_size_mm2).toBe(4);
    expect(d.circuits[1].vd_percent).toBeCloseTo(4.2, 2);
    expect(d.circuits[2].current_a).toBeCloseTo(13.53, 2);
    expect(d.circuits[2].protection_a).toBe(16);
    expect(d.circuits[2].cable_size_mm2).toBe(2.5);
    expect(d.circuits[2].vd_percent).toBeCloseTo(3.65, 2);
  });
});

describe("Vietnam TCVN cable sizing", () => {
  function calculate(overrides: Record<string, unknown> = {}) {
    return vietnamCableSizing({
      load_kw: 4.4,
      phases: 1,
      voltage_v: 220,
      power_factor: 1,
      cable_type: "PVC_CU",
      installation_method: "B2",
      cable_length_m: 10,
      breaker_i2_factor: 1.45,
      ...overrides,
    });
  }

  function check(result: ReturnType<typeof calculate>, key: string): string {
    const item = result.checks.find((row) => row.id === key);
    if (!item) throw new Error(`missing check ${key}`);
    return item.status;
  }

  it("matches the single-phase hand calculation", () => {
    const r = calculate();
    expect(r.design_current_a).toBe(20);
    expect(r.breaker_rating_a).toBe(20);
    expect(r.selected_cable?.size_mm2).toBe(2.5);
    expect(r.selected_cable?.iz_a).toBe(23);
    expect(r.selected_cable?.voltage_drop_v).toBeCloseTo(3.6, 6);
    expect(r.selected_cable?.voltage_drop_pct).toBeCloseTo(1.6363636364, 6);
    expect(check(r, "overload")).toBe("pass");
    expect(r.status).toBe("preliminary");
    expect(r.ca_factor).toBe(1);
    expect(r.cg_factor).toBe(1);
    expect(r.resistivity_ohm_mm2_m).toBeCloseTo(0.0225, 6);
    expect(r.voltage_drop_limit_pct).toBe(5);
    expect(r.breaker_i2_a).toBeCloseTo(29, 6);
    expect(r.loaded_conductors).toBe(2);
    expect(r.warnings).toEqual([]);
  });

  it("includes power factor and reactance on a three-phase XLPE circuit", () => {
    const r = calculate({
      load_kw: 12,
      phases: 3,
      voltage_v: 400,
      power_factor: 0.8,
      cable_type: "XLPE_CU",
      installation_method: "C",
    });
    expect(r.design_current_a).toBeCloseTo(21.6506350946, 6);
    expect(r.loaded_conductors).toBe(3);
    expect(r.selected_cable?.size_mm2).toBe(2.5);
    expect(r.selected_cable?.voltage_drop_v).toBeCloseTo(2.862, 3);
  });

  it("lets the breaker and I2 drive the cable size", () => {
    const larger = calculate({ load_kw: 4.84 });
    expect(larger.breaker_rating_a).toBe(25);
    expect(larger.selected_cable?.size_mm2).toBe(4);
    const i2 = calculate({ load_kw: 4.84, breaker_i2_factor: 2 });
    expect(i2.breaker_i2_a).toBe(50);
    expect(i2.selected_cable?.size_mm2).toBe(6);
    expect(calculate().breaker_rating_a).toBe(20);
    expect(calculate({ load_kw: 4.40001 }).breaker_rating_a).toBe(25);
  });

  it("derates ambient and grouping without interpolating temperature", () => {
    const derated = calculate({ ambient_temp_c: 40, num_grouped_circuits: 2 });
    expect(derated.selected_cable?.size_mm2).toBe(4);
    expect(derated.selected_cable?.iz_a).toBeCloseTo(20.88, 6);
    const warm = calculate({ ambient_temp_c: 31 });
    expect(warm.ca_factor).toBeCloseTo(0.94, 6);
    expect(warm.ambient_lookup_c).toBe(35);
    expect(warm.warnings[0]).toBe("Nhiệt độ 31 °C dùng hệ số tại mốc cao hơn 35 °C để bảo thủ.");
  });

  it("adds upstream drop and honours the lighting limit", () => {
    const drop = calculate({ cable_length_m: 50, upstream_voltage_drop_pct: 2 });
    expect(drop.selected_cable?.size_mm2).toBe(10);
    expect(drop.selected_cable?.total_voltage_drop_pct).toBeCloseTo(4.045454545, 6);
    expect(calculate({ circuit_type: "lighting" }).voltage_drop_limit_pct).toBe(3);
    expect(calculate({ max_voltage_drop_pct: 1 }).selected_cable?.size_mm2).toBe(6);
    expect(() => calculate({ circuit_type: "lighting", max_voltage_drop_pct: 4 })).toThrow(CalcError);
    try {
      calculate({ circuit_type: "lighting", max_voltage_drop_pct: 4 });
    } catch (error) {
      expect((error as CalcError).status).toBe(422);
      expect((error as CalcError).message).toBe("Giới hạn dự án không được lớn hơn 3.0% trong phạm vi nguồn hạ áp công cộng.");
    }
  });

  it("returns no cable when the breaker cannot be coordinated", () => {
    const r = calculate({ breaker_rating_a: 16 });
    expect(r.selected_cable).toBeNull();
    expect(r.status).toBe("failed");
    expect(r.largest_candidate?.size_mm2).toBe(240);
    expect(r.warnings[0]?.startsWith("Không tìm được dây")).toBe(true);
  });

  it("leaves shock and thermal fault unchecked", () => {
    const missing = calculate({ breaker_i2_factor: null });
    expect(check(missing, "overload")).toBe("not_checked");
    expect(check(missing, "breaking")).toBe("not_checked");
    const low = calculate({ fault_current_ka: 10, breaking_capacity_ka: 6 });
    expect(check(low, "breaking")).toBe("fail");
    expect(low.status).toBe("failed");
    const ok = calculate({ fault_current_ka: 6, breaking_capacity_ka: 6 });
    expect(check(ok, "breaking")).toBe("pass");
    expect(check(ok, "thermal_fault")).toBe("not_checked");
    expect(check(ok, "shock")).toBe("not_checked");
    expect(ok.status).toBe("preliminary");
  });

  it("spots the published ampacity cells", () => {
    const spots: [string, string, string, number, number][] = [
      ["PVC_CU", "2", "B1", 150, 300],
      ["PVC_CU", "2", "B2", 1.5, 16.5],
      ["PVC_CU", "3", "C", 2.5, 24],
      ["PVC_CU", "3", "B2", 240, 297],
      ["XLPE_CU", "2", "C", 16, 107],
      ["XLPE_CU", "2", "B1", 240, 528],
      ["XLPE_CU", "3", "C", 1.5, 22],
      ["XLPE_CU", "3", "B2", 35, 128],
    ];
    for (const [cable, loaded, method, size, expected] of spots) {
      const column = tables.ampacity[cable][loaded][method];
      expect(column[tables.sizes_mm2.indexOf(size)]).toBe(expected);
    }
  });

  it("matches POST /api/vietnam/cable-sizing and the standards catalog", () => {
    const catalog = vietnamStandards();
    expect(catalog.standards).toHaveLength(6);
    expect(catalog.region).toBe("vietnam");
    expect(catalog.data_version).toBe("2026.09.27.3");
    expect(catalog.ambient_ranges.PVC_CU).toEqual([10, 45]);
    expect(catalog.ambient_ranges.XLPE_CU).toEqual([10, 80]);
    const response = vietnamCableSizing({ load_kw: 15 });
    expect(response.selected_cable?.size_mm2).toBe(4);
    expect(response.data_version).toBe(catalog.data_version);
    expect(response.sources.every((source) => source.url.startsWith("https://"))).toBe(true);
    expect(response.design_current_a).toBeCloseTo(26.811932005710176, 6);
    expect(response.breaker_rating_a).toBe(32);
    expect(response.status).toBe("preliminary");
    expect(response.inputs.phases).toBe(3);
    expect(response.inputs.voltage_v).toBe(380);
    expect(response.inputs.power_factor).toBe(0.85);
    expect(response.inputs.cable_type).toBe("XLPE_CU");
    expect(response.inputs.installation_method).toBe("C");
    expect(response.inputs.cable_length_m).toBe(30);
    expect(response.inputs.breaker_rating_a).toBeNull();
    expect(() => vietnamCableSizing({ load_kw: 15, voltage_v: 0 })).toThrow(CalcError);
    expect(() => vietnamCableSizing({ load_kw: 15, cable_type: "PVC_CU", ambient_temp_c: 50 })).toThrow(/45/);
    expect(() => vietnamCableSizing({ load_kw: 15, installation_method: "D" })).toThrow(CalcError);
    expect(() => vietnamCableSizing({ load_kw: 15, unrecognised: 1 })).toThrow(/Không chấp nhận trường nhập thừa/);
  });
});

describe("motor starting analysis", () => {
  it("calculates DOL motor starting current and voltage drop", () => {
    const res = motorStarting({
      region: "vietnam",
      motor_kw: 30,
      voltage_v: 380,
      phases: 3,
      starting_method: "dol",
      conductor_size_mm2: 25,
      cable_length_m: 50,
    });
    expect(res.status).toBe("success");
    expect(res.rated_current_a).toBeGreaterThan(0);
    expect(res.starting_current_a).toBeCloseTo(res.rated_current_a * 6.0, 1);
    expect(res.starting_vd_pct).toBeGreaterThan(res.running_vd_pct);
    expect(res.standard_reference).toContain("TCVN");
  });

  it("calculates Star-Delta starting with reduced starting current", () => {
    const dol = motorStarting({
      region: "vietnam", motor_kw: 45, starting_method: "dol", conductor_size_mm2: 35, cable_length_m: 60,
    });
    const starDelta = motorStarting({
      region: "vietnam", motor_kw: 45, starting_method: "star_delta", conductor_size_mm2: 35, cable_length_m: 60,
    });
    expect(starDelta.starting_current_a).toBeLessThan(dol.starting_current_a);
    expect(starDelta.starting_vd_pct).toBeLessThan(dol.starting_vd_pct);
  });
});
