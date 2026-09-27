import { describe, expect, it } from "vitest";

import { CalcError } from "./errors.ts";
import {
  HW_C,
  drainageSizing,
  duToFlowLs,
  hazenWilliamsPressureDrop,
  hotWaterSystem,
  pipeSizing,
  plumbingTankSizing,
  pumpSizing,
  rainwaterHarvesting,
} from "./plumbing.ts";

function expectCalcError(run: () => unknown, message: string, status = 422): void {
  let thrown: unknown;
  try {
    run();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(CalcError);
  const error = thrown as CalcError;
  expect(error.status).toBe(status);
  expect(error.message).toBe(message);
}

describe("DU to flow conversion (EN 806-3)", () => {
  it("returns zero flow for zero fixture units", () => {
    expect(duToFlowLs(0)).toBe(0);
  });

  it("returns 0.25 L/s at DU = 1", () => {
    expect(Math.abs(duToFlowLs(1) - 0.25)).toBeLessThan(0.001);
  });

  it.each([4, 9, 16, 25, 100])("matches Q = 0.682 × √DU for DU = %i", (du) => {
    const expected = 0.682 * Math.sqrt(du);
    expect(Math.abs(duToFlowLs(du) - expected)).toBeLessThan(0.001);
  });

  it("increases monotonically with fixture units", () => {
    const duVals = [1, 4, 9, 16, 25, 50, 100];
    const flows = duVals.map((du) => duToFlowLs(du));
    for (let i = 0; i < flows.length - 1; i += 1) {
      const current = flows[i] ?? 0;
      const next = flows[i + 1] ?? 0;
      expect(current).toBeLessThan(next);
    }
  });
});

describe("Hazen-Williams roughness coefficients", () => {
  it("uses published C factors", () => {
    expect(HW_C.copper).toBe(140);
    expect(HW_C.pvc).toBe(150);
    expect(HW_C.gi).toBe(100);
    expect(HW_C.hdpe).toBe(150);
  });

  it("gives copper a lower friction loss than galvanised iron", () => {
    const q = 0.5 / 1000;
    const d = 0.025;
    const copper = hazenWilliamsPressureDrop(q, d, 140);
    const gi = hazenWilliamsPressureDrop(q, d, 100);
    expect(copper).toBeLessThan(gi);
  });
});

describe("pipe sizing reference values", () => {
  it("sizes 20 DU copper within the 2 m/s limit", () => {
    const result = pipeSizing({
      region: "gcc",
      system: "DHWS",
      flow_units: 20,
      pipe_material: "copper",
      max_velocity_m_s: 2,
    });
    const expectedQ = 0.682 * Math.sqrt(20);
    expect(Math.abs(result.flow_rate_l_s - expectedQ)).toBeLessThan(0.05);
    expect(result.velocity_m_s).toBeLessThanOrEqual(2);
    expect(result.pipe_nominal_dn).toBeGreaterThanOrEqual(40);
  });

  it("sizes 4 DU copper as DN32 or DN40", () => {
    const result = pipeSizing({
      region: "gcc",
      system: "CWDS",
      flow_units: 4,
      pipe_material: "copper",
      max_velocity_m_s: 2,
    });
    expect(Math.abs(result.flow_rate_l_s - 0.682 * Math.sqrt(4))).toBeLessThan(0.05);
    expect(result.velocity_m_s).toBeLessThanOrEqual(2);
    expect([32, 40]).toContain(result.pipe_nominal_dn);
  });

  it("sizes a single fixture as DN15 or DN20", () => {
    const result = pipeSizing({
      region: "gcc",
      flow_units: 1,
      pipe_material: "copper",
      max_velocity_m_s: 2,
    });
    expect(Math.abs(result.flow_rate_l_s - 0.25)).toBeLessThan(0.01);
    expect([15, 20]).toContain(result.pipe_nominal_dn);
  });

  it("sizes 100 DU at DN80 or larger", () => {
    const result = pipeSizing({
      region: "gcc",
      system: "DHWS",
      flow_units: 100,
      pipe_material: "copper",
      max_velocity_m_s: 2,
    });
    expect(result.pipe_nominal_dn).toBeGreaterThanOrEqual(80);
  });

  it("selects a larger pipe when the velocity limit is tighter", () => {
    const tight = pipeSizing({ region: "gcc", flow_units: 20, pipe_material: "copper", max_velocity_m_s: 2 });
    const loose = pipeSizing({ region: "gcc", flow_units: 20, pipe_material: "copper", max_velocity_m_s: 1 });
    expect(loose.pipe_nominal_dn).toBeGreaterThanOrEqual(tight.pipe_nominal_dn);
  });

  it("keeps the same flow for PVC and copper at the same loading", () => {
    const copper = pipeSizing({ region: "gcc", flow_units: 16, pipe_material: "copper", max_velocity_m_s: 2 });
    const pvc = pipeSizing({ region: "gcc", flow_units: 16, pipe_material: "pvc", max_velocity_m_s: 2 });
    expect(Math.abs(copper.flow_rate_l_s - pvc.flow_rate_l_s)).toBeLessThan(0.01);
    expect(copper.velocity_m_s).toBeLessThanOrEqual(2);
    expect(pvc.velocity_m_s).toBeLessThanOrEqual(2);
  });
});

describe("plumbing standard citations", () => {
  it.each([
    ["gcc", "BS EN 806 / DEWA Plumbing Regulations"],
    ["europe", "BS EN 806 / BS 6700"],
    ["india", "IS 1172:2011 / NBC 2016 Part 9"],
    ["australia", "AS/NZS 3500.1:2021"],
  ] as const)("cites the %s standard", (region, expected) => {
    const result = pipeSizing({ region, flow_units: 10, pipe_material: "copper", max_velocity_m_s: 2 });
    expect(result.standard).toBe(expected);
  });

  it.each(["gcc", "europe", "india", "australia"])("returns a valid selection for %s", (region) => {
    const result = pipeSizing({ region, flow_units: 20, pipe_material: "copper", max_velocity_m_s: 2 });
    expect(result.flow_rate_l_s).toBeGreaterThan(0);
    expect(result.pipe_nominal_dn).toBeGreaterThan(0);
    expect(result.velocity_m_s).toBeGreaterThan(0);
    expect(result.velocity_m_s).toBeLessThanOrEqual(2);
    expect(result.pressure_drop_kpa_m).toBeGreaterThan(0);
    expect(result.status).toBe("success");
  });
});

describe("request validation", () => {
  it("rejects a non-positive fixture-unit load", () => {
    expectCalcError(() => pipeSizing({ flow_units: 0 }), "Giá trị phải lớn hơn 0");
    expectCalcError(() => pipeSizing({ flow_units: -1 }), "Giá trị phải lớn hơn 0");
  });

  it("rejects a non-positive velocity limit", () => {
    expectCalcError(() => pipeSizing({ flow_units: 10, max_velocity_m_s: 0 }), "Giá trị phải lớn hơn 0");
  });

  it("requires fixture units", () => {
    expectCalcError(() => pipeSizing({}), "Trường 'flow_units' bắt buộc");
  });

  it("rejects an unknown region", () => {
    expectCalcError(
      () => pipeSizing({ flow_units: 10, region: "us" }),
      "Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'",
    );
  });

  it("rejects a discharge-unit value that is not a number", () => {
    expectCalcError(
      () => drainageSizing({ discharge_units: "nope" }),
      "Không thể phân tích chuỗi thành một số hợp lệ",
    );
  });
});

describe("calculator defaults", () => {
  it("sizes a sanitary drain from the drainage calculator defaults", () => {
    const result = drainageSizing({
      region: "gcc",
      system_type: "sanitary",
      discharge_units: 50,
      roof_area_m2: 0,
      rainfall_intensity_mm_hr: 100,
      gradient_percent: 1,
    });
    expect(result.status).toBe("success");
    expect(result.standard).toBe("BS EN 12056 / UAE Civil Defence Regs");
    expect(result.selected_dn).toBe(100);
    expect(result.design_flow_l_s).toBe(4.95);
    expect(result.pipe_capacity_l_s).toBe(6.1);
    expect(result.pipe_velocity_m_s).toBe(0.78);
    expect(result.compliant).toBe(true);
    expect(Number.isFinite(result.design_flow_l_s)).toBe(true);
  });

  it("sizes a cold-water pump from the pump calculator defaults", () => {
    const result = pumpSizing({
      region: "gcc",
      system_type: "cold_water",
      flow_rate_l_s: 5,
      static_head_m: 20,
      pipe_friction_loss_m: 10,
      pump_efficiency: 0.75,
    });
    expect(result.status).toBe("success");
    expect(result.standard).toBe("CIBSE Guide C / ASHRAE Applications / BS EN 806");
    expect(result.total_dynamic_head_m).toBe(30.5);
    expect(result.flow_rate_m3_h).toBe(18);
    expect(result.shaft_power_kw).toBe(1.99);
    expect(result.motor_power_kw).toBe(2.49);
    expect(result.selected_motor_kw).toBe(3);
    expect(result.num_pumps).toBe(2);
    for (const value of [result.total_dynamic_head_m, result.shaft_power_kw, result.selected_motor_kw]) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  it("sizes domestic hot water from the hot-water calculator defaults", () => {
    const result = hotWaterSystem({
      region: "gcc",
      system_type: "domestic",
      num_occupants: 50,
      hot_water_l_person_day: 60,
      inlet_water_temp_c: 15,
      storage_temp_c: 60,
      recovery_time_hr: 4,
    });
    expect(result.status).toBe("success");
    expect(result.standard).toBe("CIBSE TM13 / Dubai Municipality / BS 6700");
    expect(result.daily_demand_l).toBe(3000);
    expect(result.selected_tank_l).toBe(2000);
    expect(result.heater_output_kw).toBe(39.2);
    expect(result.energy_required_kwh_day).toBe(164.8);
    expect(result.peak_hourly_demand_l).toBe(375);
    expect(result.legionella_risk).toBe("LOW");
    expect(Number.isFinite(result.heater_output_kw)).toBe(true);
  });

  it("sizes rainwater storage from the harvesting calculator defaults", () => {
    const result = rainwaterHarvesting({
      region: "gcc",
      roof_area_m2: 1000,
      annual_rainfall_mm: 120,
      runoff_coefficient: 0.85,
      num_occupants: 200,
      non_potable_l_person_day: 40,
      storage_days: 7,
    });
    expect(result.status).toBe("success");
    expect(result.standard.length).toBeGreaterThan(0);
    expect(result.annual_harvestable_m3).toBe(91.8);
    expect(result.demand_offset_pct).toBe(3.1);
    expect(result.storage_volume_required_m3).toBe(56);
    expect(result.selected_tank_m3).toBe(75);
    expect(result.first_flush_volume_l).toBe(2000);
    expect(result.peak_flow_l_s).toBe(0.417);
    expect(result.compliance_checks.length).toBeGreaterThan(0);
    for (const value of [result.annual_harvestable_m3, result.selected_tank_m3, result.peak_flow_l_s]) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  it("sizes a cold-water tank from the tank calculator defaults", () => {
    const result = plumbingTankSizing({
      region: "gcc",
      tank_type: "cold_water",
      num_occupants: 500,
      daily_demand_l_person: 200,
      storage_hours: 24,
      fire_reserve_l: 0,
      tank_material: "GRP",
    });
    expect(result.status).toBe("success");
    expect(result.standard.length).toBeGreaterThan(0);
    expect(result.total_daily_demand_l).toBe(100000);
    expect(result.cold_storage_l).toBe(100000);
    expect(result.gross_tank_volume_l).toBe(111111);
    expect(result.selected_tank_l).toBe(150000);
    expect(result.selected_tank_m3).toBe(150);
    expect(result.peak_flow_l_min).toBe(166.7);
    expect(result.overflow_pipe_dn_mm).toBe(100);
    expect(result.compliance_checks.length).toBeGreaterThan(0);
    for (const value of [result.gross_tank_volume_l, result.selected_tank_l, result.peak_flow_l_min]) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });
});
