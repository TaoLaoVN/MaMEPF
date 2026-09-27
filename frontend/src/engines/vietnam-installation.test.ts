import { describe, expect, it } from "vitest";
import cases from "../../../backend/tests/vietnam_installation_fixtures.json";
import { vietnamCableSizing, vietnamStandards } from "./vietnam.ts";
import { electricalInstallationMethods } from "./electrical.ts";

describe("installation method support", () => {
  it.each(cases)("matches Python: $payload.installation_method / $payload.cable_type / $payload.phases", ({ payload, expected }) => {
    const actual = vietnamCableSizing(payload);
    expect(actual.selected_cable).toEqual(expected.selected_cable);
    expect(actual.ca_factor).toBe(expected.ca_factor);
    expect(actual.cg_factor).toBe(expected.cg_factor);
    expect(actual.sources).toEqual(expected.sources);
    expect(actual.status).toBe(expected.status);
  });
  it("lists all reference methods with distinct F/G arrangements", () => {
    expect(Object.keys(vietnamStandards().methods)).toEqual(["A1","A2","B1","B2","C","D1","D2","E","F_TREFOIL","F_FLAT","G_HORIZONTAL","G_VERTICAL"]);
  });
  it.each(["F_TREFOIL","G_HORIZONTAL","G_VERTICAL"])("rejects single-phase %s", method => {
    expect(() => vietnamCableSizing({load_kw:15, installation_method:method, phases:1})).toThrow(/ba pha/);
  });
  it.each(["E", "F_FLAT", "F_TREFOIL"])("applies B.52.17 row 1 grouping for %s", method => {
    expect(vietnamCableSizing({load_kw:15, installation_method:method, num_grouped_circuits:2}).cg_factor).toBe(0.8);
  });
  it.each(["G_HORIZONTAL","G_VERTICAL"])("rejects grouping for %s", method => {
    expect(() => vietnamCableSizing({load_kw:15, installation_method:method, num_grouped_circuits:2})).toThrow(/một mạch/);
  });
  it("offers region/cable specific methods for the general calculator", () => {
    expect(electricalInstallationMethods("vietnam", "XLPE_CU").map(m=>m.value)).toContain("A2");
    expect(electricalInstallationMethods("vietnam", "PVC_CU").map(m=>m.value)).not.toContain("A2");
    expect(electricalInstallationMethods("australia", "XLPE_CU").map(m=>m.value)).toContain("col_6");
  });
});
