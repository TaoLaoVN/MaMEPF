import { describe, expect, it } from "vitest";
import { vietnamCableSizing, vietnamStandards } from "./vietnam.ts";

describe("phase 3 parity with backend", () => {
  const base = { load_kw: 15, phases: 3, voltage_v: 380, power_factor: 0.85, cable_type: "XLPE_CU", installation_method: "C", cable_length_m: 30 };

  it("aluminium starts from 10 mm2 with B.52.2/B.52.11 values", () => {
    const result = vietnamCableSizing({ ...base, cable_type: "XLPE_AL" });
    expect(result.selected_cable?.size_mm2).toBe(10);
    expect(result.selected_cable?.iz_a).toBe(57);
    expect(result.warnings.some((w) => w.includes("10 mm²"))).toBe(true);
  });

  it("harmonics follow worked example E.52.2", () => {
    const loadKw = Number((39 * Math.sqrt(3) * 380 / 1000).toFixed(4));
    const plain = vietnamCableSizing({ ...base, load_kw: loadKw, power_factor: 1, cable_type: "PVC_CU", cable_length_m: 1 });
    expect(plain.selected_cable?.size_mm2).toBe(6);
    const mild = vietnamCableSizing({ ...base, load_kw: loadKw, power_factor: 1, cable_type: "PVC_CU", cable_length_m: 1, third_harmonic_pct: 20 });
    expect(mild.harmonic_factor).toBe(0.86);
    expect(mild.selected_cable?.size_mm2).toBe(10);
    const heavy = vietnamCableSizing({ ...base, load_kw: loadKw, power_factor: 1, cable_type: "PVC_CU", cable_length_m: 1, third_harmonic_pct: 40 });
    expect(heavy.harmonic_basis).toBe("neutral");
    expect(heavy.neutral_current_a).toBeCloseTo(39 * 1.2, 2);
    expect(heavy.selected_cable?.size_mm2).toBe(10);
    const full = vietnamCableSizing({ ...base, load_kw: loadKw, power_factor: 1, cable_type: "PVC_CU", cable_length_m: 1, third_harmonic_pct: 50 });
    expect(full.selected_cable?.size_mm2).toBe(16);
  });

  it("rejects harmonics for single-core arrangements", () => {
    expect(() => vietnamCableSizing({ ...base, third_harmonic_pct: 20, installation_method: "F_FLAT" })).toThrow(/E\.52\.1/);
  });

  it("parallel runs split current and double capacity", () => {
    const single = vietnamCableSizing({ ...base, load_kw: 60, cable_length_m: 10 });
    const dual = vietnamCableSizing({ ...base, load_kw: 60, cable_length_m: 10, parallel_runs: 2 });
    expect(single.selected_cable?.size_mm2).toBe(35);
    expect(dual.selected_cable?.size_mm2).toBe(10);
    expect(dual.per_run_current_a).toBeCloseTo(dual.design_current_a / 2, 6);
    expect(dual.selected_cable?.iz_a).toBe(71);
  });

  it("thermal I2t check uses Bảng 43A k values", () => {
    const failing = vietnamCableSizing({ ...base, load_kw: 4.4, phases: 1, voltage_v: 220, power_factor: 1, cable_type: "PVC_CU", installation_method: "B2", cable_length_m: 10, fault_current_ka: 6, protection_trip_time_s: 0.2 });
    expect(failing.selected_cable?.size_mm2).toBe(2.5);
    expect(failing.checks.find((c) => c.id === "thermal_fault")?.status).toBe("fail");
    expect(failing.thermal_min_size_mm2).toBeCloseTo(23.3, 1);
    const passing = vietnamCableSizing({ ...base, breaker_rating_a: 63, fault_current_ka: 3, protection_trip_time_s: 0.2 });
    expect(passing.checks.find((c) => c.id === "thermal_fault")?.status).toBe("pass");
  });

  it("shock check follows Bảng 41.1 and Zs×Ia / RA×IΔn rules", () => {
    const singlePhase = { ...base, phases: 1, voltage_v: 220, load_kw: 6.6, power_factor: 1, cable_type: "PVC_CU", installation_method: "B2", cable_length_m: 10 };
    const tn = vietnamCableSizing({ ...singlePhase, earthing_system: "TN", fault_loop_zs_ohm: 0.5, protection_ia_a: 440 });
    expect(tn.required_disconnection_s).toBe(0.4);
    expect(tn.checks.find((c) => c.id === "shock")?.status).toBe("pass");
    const tnFail = vietnamCableSizing({ ...singlePhase, earthing_system: "TN", fault_loop_zs_ohm: 0.6, protection_ia_a: 440 });
    expect(tnFail.checks.find((c) => c.id === "shock")?.status).toBe("fail");
    const threePhase = vietnamCableSizing({ ...base, voltage_v: 400, earthing_system: "TN", fault_loop_zs_ohm: 1, protection_ia_a: 1200 });
    expect(threePhase.required_disconnection_s).toBe(0.2);
    const tt = vietnamCableSizing({ ...singlePhase, earthing_system: "TT", earth_resistance_ra_ohm: 8, rcd_idn_ma: 30 });
    expect(tt.required_disconnection_s).toBe(0.2);
    expect(tt.checks.find((c) => c.id === "shock")?.status).toBe("pass");
  });

  it("PE sizing follows Bảng 54.2 and the 543.1.2 formula", () => {
    const rule = vietnamCableSizing({ ...base, cable_length_m: 120, max_voltage_drop_pct: 2, pe_size_mm2: 16 });
    expect(rule.selected_cable?.size_mm2).toBe(16);
    expect(rule.pe_required_mm2).toBe(16);
    expect(rule.checks.find((c) => c.id === "pe_size")?.status).toBe("pass");
    const formula = vietnamCableSizing({ ...base, fault_current_ka: 6, protection_trip_time_s: 0.2, pe_size_mm2: 25 });
    expect(formula.pe_required_mm2).toBeCloseTo(18.8, 1);
    expect(formula.checks.find((c) => c.id === "pe_size")?.status).toBe("pass");
    const shortPe = vietnamCableSizing({ ...base, fault_current_ka: 6, protection_trip_time_s: 0.2, pe_size_mm2: 16 });
    expect(shortPe.checks.find((c) => c.id === "pe_size")?.status).toBe("fail");
  });

  it("catalog includes aluminium and min sizes", () => {
    const catalog = vietnamStandards();
    expect(Object.keys(catalog.cable_types)).toEqual(["PVC_CU", "XLPE_CU", "PVC_AL", "XLPE_AL"]);
    expect(catalog.min_phase_size_mm2.values.PVC_AL).toBe(10);
    expect(catalog.harmonic_reduction.bands[1].factor).toBe(0.86);
  });
});
