import { describe, expect, it } from "vitest";

import { CalcError } from "./errors.ts";
import { firePump, fireTank, sprinkler, standpipe } from "./fire.ts";

/**
 * Numeric checks ported from backend/tests/test_fire.py.
 * Hazard figures are BS EN 12845:2015 Table 3:
 *   LH  2.25 L/min/m²,  84 m², 30 min
 *   OH3 5.0  L/min/m², 216 m², 60 min
 *   OH4 5.0  L/min/m², 360 m², 60 min
 *   EH1 7.5  L/min/m², 260 m², 90 min
 *   EH2 10.0 L/min/m², 260 m², 90 min
 */

describe("sprinkler hazard parameters (BS EN 12845 Table 3)", () => {
  it("LH density, area and duration", () => {
    const r = sprinkler({
      region: "europe",
      occupancy_hazard: "LH",
      area_protected_m2: 200,
      ceiling_height_m: 3,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBe(2.25 * 84);
    expect(r.num_sprinklers_design_area).toBe(Math.ceil(84 / 12));
    expect(r.supply_duration_min).toBe(30);
  });

  it("OH3 density, area and duration", () => {
    const r = sprinkler({
      region: "europe",
      occupancy_hazard: "OH3",
      area_protected_m2: 500,
      sprinkler_coverage_m2: 12,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBe(5 * 216);
    expect(r.num_sprinklers_design_area).toBe(Math.ceil(216 / 12));
    expect(r.supply_duration_min).toBe(60);
  });

  it("OH4 density, area and duration", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "OH4",
      area_protected_m2: 800,
      sprinkler_coverage_m2: 12,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBe(5 * 360);
    expect(r.num_sprinklers_design_area).toBe(Math.ceil(360 / 12));
    expect(r.supply_duration_min).toBe(60);
  });

  it("EH1 density, area and duration", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "EH1",
      area_protected_m2: 1000,
      sprinkler_coverage_m2: 9,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBe(7.5 * 260);
    expect(r.num_sprinklers_design_area).toBe(Math.ceil(260 / 9));
    expect(r.supply_duration_min).toBe(90);
  });

  it("EH2 density, area and duration", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "EH2",
      area_protected_m2: 1000,
      sprinkler_coverage_m2: 9,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBe(10 * 260);
    expect(r.num_sprinklers_design_area).toBe(Math.ceil(260 / 9));
    expect(r.supply_duration_min).toBe(90);
  });
});

describe("sprinkler flow", () => {
  it("OH3 design flow 1080 L/min and total 1680 L/min", () => {
    const r = sprinkler({
      region: "europe",
      occupancy_hazard: "OH3",
      area_protected_m2: 500,
      ceiling_height_m: 4,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(Math.abs(r.design_flow_l_min - 1080)).toBeLessThan(5);
    expect(Math.abs(r.total_system_flow_l_min - 1680)).toBeLessThan(5);
    expect(r.hose_allowance_l_min).toBe(600);
    expect(r.supply_duration_min).toBe(60);
    expect(r.design_flow_l_min).toBe(1080);
    expect(r.total_system_flow_l_min).toBe(1680);
  });

  it("OH4 design flow 1800 L/min, 30 heads", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "OH4",
      area_protected_m2: 800,
      ceiling_height_m: 5,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(Math.abs(r.design_flow_l_min - 1800)).toBeLessThan(5);
    expect(Math.abs(r.total_system_flow_l_min - 2400)).toBeLessThan(5);
    expect(r.num_sprinklers_design_area).toBe(30);
  });

  it("LH design flow 189 L/min", () => {
    const r = sprinkler({
      region: "europe",
      occupancy_hazard: "LH",
      area_protected_m2: 200,
      ceiling_height_m: 3,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(Math.abs(r.design_flow_l_min - 189)).toBeLessThan(5);
    expect(r.supply_duration_min).toBe(30);
  });

  it("EH1 design flow 1950 L/min", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "EH1",
      area_protected_m2: 1000,
      ceiling_height_m: 6,
      sprinkler_coverage_m2: 9,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(Math.abs(r.design_flow_l_min - 1950)).toBeLessThan(10);
    expect(r.supply_duration_min).toBe(90);
  });
});

describe("sprinkler K-factor pressure", () => {
  it("OH4 K80 residual pressure is (60/80)^2", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "OH4",
      area_protected_m2: 800,
      ceiling_height_m: 5,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(Math.abs(r.residual_pressure_bar - 0.5625)).toBeLessThan(0.05);
    expect(r.residual_pressure_bar).toBe(0.56);
  });

  it("OH3 K115 residual pressure is held at 0.5 bar", () => {
    const r = sprinkler({
      region: "australia",
      occupancy_hazard: "OH3",
      area_protected_m2: 400,
      ceiling_height_m: 3.5,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 115,
      hose_allowance_l_min: 600,
    });
    const expected = Math.max((60 / 115) ** 2, 0.5);
    expect(Math.abs(r.residual_pressure_bar - expected)).toBeLessThan(0.1);
    expect(r.residual_pressure_bar).toBe(0.5);
  });
});

describe("sprinkler tank capacity", () => {
  it("OH3 tank is about 110.9 m3", () => {
    const r = sprinkler({
      region: "europe",
      occupancy_hazard: "OH3",
      area_protected_m2: 500,
      ceiling_height_m: 4,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    const expected = ((1680 * 60) / 1000) * 1.1;
    expect(Math.abs(r.tank_capacity_m3 - expected)).toBeLessThan(5);
    expect(r.tank_capacity_m3).toBe(110.9);
  });

  it("OH4 tank is about 158.4 m3", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "OH4",
      area_protected_m2: 800,
      ceiling_height_m: 5,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    const expected = ((2400 * 60) / 1000) * 1.1;
    expect(Math.abs(r.tank_capacity_m3 - expected)).toBeLessThan(5);
    expect(r.tank_capacity_m3).toBe(158.4);
  });

  it("EH1 tank uses the 90 min duration", () => {
    const r = sprinkler({
      region: "gcc",
      occupancy_hazard: "EH1",
      area_protected_m2: 1000,
      ceiling_height_m: 6,
      sprinkler_coverage_m2: 9,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    const expected = ((2550 * 90) / 1000) * 1.1;
    expect(Math.abs(r.tank_capacity_m3 - expected)).toBeLessThan(10);
    expect(r.tank_capacity_m3).toBe(252.5);
  });
});

describe("sprinkler standard citations", () => {
  it.each([
    ["gcc", "BS EN 12845:2015 / NFPA 13 (2022 Ed.) / Civil Defence"],
    ["europe", "BS EN 12845:2015 / BS 9251"],
    ["india", "IS 15105:2002 / NBC 2016 Part 4 / TAC"],
    ["australia", "AS 2118.1:2017 / AS 2118.6"],
  ] as const)("cites the %s standard", (region, expected) => {
    const r = sprinkler({
      region,
      occupancy_hazard: "OH3",
      area_protected_m2: 300,
      ceiling_height_m: 4,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(r.design_standard).toBe(expected);
  });

  it.each(["gcc", "europe", "india", "australia"] as const)("%s returns a valid design", (region) => {
    const r = sprinkler({
      region,
      occupancy_hazard: "OH4",
      area_protected_m2: 600,
      ceiling_height_m: 4.5,
      sprinkler_coverage_m2: 12,
      sprinkler_k_factor: 80,
      hose_allowance_l_min: 600,
    });
    expect(r.design_flow_l_min).toBeGreaterThan(0);
    expect(r.total_system_flow_l_min).toBeGreaterThan(r.design_flow_l_min);
    expect(r.pump_power_kw).toBeGreaterThan(0);
    expect(r.tank_capacity_m3).toBeGreaterThan(0);
    expect(r.num_sprinklers_design_area).toBeGreaterThan(0);
    expect(r.residual_pressure_bar).toBeGreaterThanOrEqual(0.5);
  });
});

describe("validation", () => {
  function validationMessage(run: () => unknown): string {
    try {
      run();
    } catch (error) {
      expect(error).toBeInstanceOf(CalcError);
      expect((error as CalcError).status).toBe(422);
      return (error as CalcError).message;
    }
    throw new Error("expected CalcError");
  }

  it("requires a positive protected area", () => {
    expect(validationMessage(() => sprinkler({}))).toBe("Trường 'area_protected_m2' bắt buộc");
    expect(validationMessage(() => sprinkler({ area_protected_m2: 0 }))).toBe("Giá trị phải lớn hơn 0");
    expect(validationMessage(() => sprinkler({ area_protected_m2: 10, region: "usa" }))).toBe(
      "Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'",
    );
  });
});

describe("calculator defaults", () => {
  it("sizes the default fire pump set", () => {
    const r = firePump({
      region: "gcc",
      system_type: "wet_riser",
      sprinkler_demand_l_min: 2000,
      hose_reel_demand_l_min: 600,
      static_pressure_required_bar: 6.5,
      pump_efficiency: 0.72,
    });
    expect(r.total_flow_l_min).toBe(2600);
    expect(r.total_dynamic_head_m).toBe(102);
    expect(r.duty_pump_kw).toBe(66.91);
    expect(r.selected_motor_kw).toBe(75);
    expect(r.jockey_motor_kw).toBe(5.5);
    expect(r.pump_set_description).toBe("1 bơm chính + 1 bơm dự phòng 75 kW + 1 bơm tăng áp 5.5 kW");
  });

  it("sizes the default fire tank", () => {
    const r = fireTank({
      region: "gcc",
      system_type: "sprinkler",
      total_flow_l_min: 2000,
      supply_duration_min: 60,
      number_of_compartments: 2,
      refill_time_hr: 4,
    });
    expect(r.total_volume_required_m3).toBe(135.3);
    expect(r.volume_per_compartment_m3).toBe(67.7);
    expect(r.selected_tank_per_compartment_m3).toBe(75);
    expect(r.number_of_compartments).toBe(2);
    expect(r.total_tank_capacity_m3).toBe(150);
    expect(r.inlet_flow_l_min).toBe(625);
  });

  it("sizes the default standpipe", () => {
    const r = standpipe({
      region: "gcc",
      system_class: "III",
      building_height_m: 30,
      num_floors: 10,
      num_operating_standpipes: 2,
      flow_per_standpipe_l_min: 950,
    });
    expect(r.total_flow_l_min).toBe(1900);
    expect(r.total_pressure_required_bar).toBe(9.49);
    expect(r.num_hose_stations).toBe(2);
    expect(r.num_operating_standpipes).toBe(2);
    expect(r.riser_main_diameter_mm).toBe(127);
    expect(r.selected_dn).toBe(150);
  });
});

describe("sprinkler hazard OH1–OH4 theo BS EN 12845 Table 3 (mật độ 5 mm/phút)", () => {
  const cases: [string, number][] = [["OH1", 72], ["OH2", 144], ["OH3", 216], ["OH4", 360]];
  for (const [hz, area] of cases) {
    it(`${hz}: diện tích ${area} m², lưu lượng ${5 * area} L/phút`, () => {
      const r = sprinkler({ region: "gcc", occupancy_hazard: hz, area_protected_m2: 1000, sprinkler_coverage_m2: 12 });
      expect(r.design_flow_l_min).toBe(5 * area);
      expect(r.num_sprinklers_design_area).toBe(Math.ceil(area / 12));
      expect(r.supply_duration_min).toBe(60);
    });
  }
});
