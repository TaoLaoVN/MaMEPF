import { describe, expect, it } from "vitest";
import { CALCULATORS } from "../data/calculators.tsx";
import { dispatchLocal } from "./dispatch.ts";
import { cableSizing } from "./electrical.ts";
import { coolingLoad } from "./mechanical.ts";

export const cases = CALCULATORS.map((cfg) => {
  const values: Record<string, unknown> = Object.fromEntries(cfg.fields.map((f) => [f.name, f.default]));
  if (cfg.rows) values[cfg.rows.name] = cfg.rows.default;
  return { cfg, values, payload: cfg.buildPayload ? cfg.buildPayload(values) : values };
});

describe("Vietnam across tools", () => {
  it.each(cases)("$cfg.slug opens in Vietnam and calculates offline", ({ cfg, values, payload }) => {
    // Các công cụ Solar không phụ thuộc khu vực nên không có ô chọn khu vực.
    expect(values.region).toBe(cfg.discipline === "Solar" ? undefined : "vietnam");
    const result = dispatchLocal("POST", cfg.endpoint, payload);
    expect(result).toBeTruthy();
    expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity/);
  });
  it("uses Vietnam supply when voltage is not overridden", () => {
    const result = cableSizing({ load_kw: 20, phases: 3, cable_length_m: 30, installation_method: "C" });
    expect(result.supply_voltage_v).toBe(380);
    expect(result.authority).toContain("Việt Nam");
  });
  it("uses the explicit preliminary tropical cooling conditions", () => {
    const result = coolingLoad({ floor_area_m2: 200, occupancy: 20 });
    expect(JSON.stringify(result)).toContain("35 °C DB / 28 °C WB");
  });
});
