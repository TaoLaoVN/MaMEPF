import { describe, expect, it } from "vitest";

import { cableSizing, voltageDrop } from "./electrical.ts";
import { coolingLoad, heatingLoad } from "./mechanical.ts";
import { vietnamCableSizing } from "./vietnam.ts";

describe("vietnam cable sizing", () => {
  const base = {
    load_kw: 4.4, phases: 1, voltage_v: 220, power_factor: 1, cable_type: "PVC_CU",
    installation_method: "B2", cable_length_m: 10, breaker_i2_factor: 1.45,
  };

  it("matches the single-phase hand example", () => {
    const result = vietnamCableSizing(base);
    expect(result.design_current_a).toBe(20);
    expect(result.breaker_rating_a).toBe(20);
    expect(result.selected_cable?.size_mm2).toBe(2.5);
    expect(result.selected_cable?.iz_a).toBe(23);
    expect(result.selected_cable?.voltage_drop_v).toBeCloseTo(3.6, 6);
    expect(result.checks.find((c) => c.id === "overload")?.status).toBe("pass");
  });

  it("matches the three-phase hand example", () => {
    const result = vietnamCableSizing({
      ...base, load_kw: 12, phases: 3, voltage_v: 400, power_factor: 0.8, cable_type: "XLPE_CU", installation_method: "C",
    });
    expect(result.design_current_a).toBeCloseTo(21.6506350946, 6);
    expect(result.selected_cable?.size_mm2).toBe(2.5);
    expect(result.selected_cable?.voltage_drop_v).toBeCloseTo(2.862, 3);
  });

  it("upsizes when the breaker does not fit the load-only cable", () => {
    const result = vietnamCableSizing({ ...base, load_kw: 4.84 });
    expect(result.breaker_rating_a).toBe(25);
    expect(result.selected_cable?.size_mm2).toBe(4);
  });
});

describe("electrical and hvac", () => {
  it("sizes a GCC cable", () => {
    const result = cableSizing({ region: "gcc", load_kw: 20, phases: 3, cable_length_m: 30, installation_method: "C" });
    expect(result.selected_size_mm2).toBeGreaterThan(0);
    expect(result.design_current_ib_a).toBeGreaterThan(0);
    expect(result.overall_compliant).toBe(true);
  });

  it("reports voltage drop percent", () => {
    const result = voltageDrop({ region: "europe", conductor_size_mm2: 16, design_current_a: 32, cable_length_m: 40 });
    expect(result.vd_percent).toBeGreaterThan(0);
    expect(result.supply_voltage_v).toBe(400);
  });

  it("returns a finite cooling load", () => {
    const result = coolingLoad({ region: "gcc", floor_area_m2: 200, occupancy: 20 });
    expect(result.total_cooling_kw).toBeGreaterThan(10);
    expect(result.outdoor_db_c).toBe(46);
  });

  it("returns a heating load", () => {
    const result = heatingLoad({ floor_area_m2: 100 });
    expect(result.total_heat_loss_kw).toBeGreaterThan(0);
    expect(result.delta_t_k).toBe(26);
  });
});
