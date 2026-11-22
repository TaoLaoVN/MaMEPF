import { describe, expect, it } from "vitest";

import { CalcError } from "./errors.ts";
import { coolingLoad, ductSizing, heatingLoad, ventilation } from "./mechanical.ts";

/** pytest.approx default tolerance: rel 1e-6, abs 1e-12. */
function approx(actual: number, expected: number, rel = 1e-6, abs = 1e-12): void {
  const tol = abs + rel * Math.abs(expected);
  expect(Math.abs(actual - expected), `${actual} ≉ ${expected}`).toBeLessThanOrEqual(tol);
}

function expect422(run: () => unknown, message: string): void {
  expect(run).toThrow(CalcError);
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(CalcError);
    const err = error as CalcError;
    expect(err.status).toBe(422);
    expect(err.message).toBe(message);
  }
}

const GCC_OFFICE = {
  region: "gcc",
  zone_name: "GCC Office",
  zone_type: "office",
  floor_area_m2: 200,
  height_m: 3,
  glass_area_m2: 40,
  glass_u_value: 2.8,
  glass_shgc: 0.4,
  glass_orientation: "W",
  wall_area_m2: 120,
  wall_u_value: 0.45,
  occupancy: 20,
  metabolic_rate_w: 90,
  equipment_w_m2: 20,
  lighting_w_m2: 10,
  fresh_air_l_s_person: 10,
  cop: 3,
};

describe("cooling load", () => {
  it("sizes a 200 m2 GCC office inside the published W/m2 band", () => {
    const d = coolingLoad(GCC_OFFICE);
    expect(d.status).toBe("success");
    expect(d.standard_reference).toBe("ASHRAE 55 / CIBSE A / DEWA");
    expect(d.outdoor_db_c).toBe(46);
    expect(d.indoor_db_c).toBe(24);
    approx(d.total_cooling_kw, 33.6);
    approx(d.total_cooling_tr, 9.55);
    approx(d.cooling_w_per_m2, 168);
    approx(d.chiller_power_kw, 11.2);
    approx(d.supply_airflow_l_s, 2490);
    approx(d.room_air_changes_per_hour, 14.9);
    approx(d.load_breakdown_w.solar_gain, 7680);
    approx(d.load_breakdown_w.conduction_glass, 2464);
    approx(d.load_breakdown_w.conduction_wall, 792);
    approx(d.load_breakdown_w.occupants, 1800);
    approx(d.load_breakdown_w.lighting, 2000);
    approx(d.load_breakdown_w.equipment, 4000);
    approx(d.load_breakdown_w.ventilation, 10713.8);
    const wPerM2 = (d.total_cooling_kw * 1000) / 200;
    expect(wPerM2).toBeGreaterThanOrEqual(100);
    expect(wPerM2).toBeLessThanOrEqual(600);
  });

  it("calculates Vietnam cooling load with QCVN 02:2022 climate data", () => {
    const d = coolingLoad({
      ...GCC_OFFICE,
      region: "vietnam",
      location: "hanoi",
    });
    expect(d.status).toBe("success");
    expect(d.outdoor_db_c).toBe(36.4);
    expect(d.outdoor_wb_c).toBe(28.5);
    expect(d.standard_reference).toContain("QCVN 02:2022/BXD");
    expect(d.standard_reference).toContain("Hà Nội");
    expect(d.total_cooling_kw).toBeGreaterThan(15);
  });

  it("keeps occupied internal gains at or above 7 kW when fabric and fresh air are zero", () => {
    const d = coolingLoad({
      region: "gcc",
      zone_name: "Internal Test",
      zone_type: "office",
      floor_area_m2: 200,
      height_m: 3,
      glass_area_m2: 0,
      wall_area_m2: 0,
      roof_area_m2: 0,
      occupancy: 20,
      metabolic_rate_w: 90,
      equipment_w_m2: 20,
      lighting_w_m2: 10,
      fresh_air_l_s_person: 0,
      cop: 3,
    });
    approx(d.load_breakdown_w.occupants, 1800);
    approx(d.load_breakdown_w.equipment, 4000);
    approx(d.load_breakdown_w.lighting, 2000);
    approx(d.load_breakdown_w.ventilation, 0);
    expect(d.total_cooling_kw).toBeGreaterThanOrEqual(7);
    approx(d.total_cooling_kw, 9.79);
  });

  it("reduces chiller power when COP rises and the cooling load stays the same", () => {
    const base = {
      region: "gcc",
      zone_type: "office",
      floor_area_m2: 100,
      height_m: 3,
      glass_area_m2: 20,
      wall_area_m2: 60,
      occupancy: 10,
      equipment_w_m2: 20,
      lighting_w_m2: 10,
    };
    const cop2 = coolingLoad({ ...base, cop: 2 });
    const cop4 = coolingLoad({ ...base, cop: 4 });
    expect(cop4.chiller_power_kw).toBeLessThan(cop2.chiller_power_kw);
    expect(cop2.total_cooling_kw).toBeGreaterThan(0);
    expect(cop4.total_cooling_kw).toBeGreaterThan(0);
    approx(cop2.total_cooling_kw, cop4.total_cooling_kw);
    approx(cop2.chiller_power_kw, 8.4);
    approx(cop4.chiller_power_kw, 4.2);
  });

  it("returns a positive Europe office load and a higher GCC load for the same geometry", () => {
    const europe = coolingLoad({
      region: "europe",
      zone_type: "office",
      floor_area_m2: 100,
      height_m: 3,
      glass_area_m2: 15,
      glass_u_value: 1.8,
      glass_shgc: 0.3,
      wall_area_m2: 80,
      wall_u_value: 0.3,
      occupancy: 10,
      metabolic_rate_w: 90,
      equipment_w_m2: 15,
      lighting_w_m2: 8,
      cop: 3.5,
    });
    expect(europe.status).toBe("success");
    expect(europe.standard_reference).toBe("EN 15251 / CIBSE Guide A");
    expect(europe.total_cooling_kw).toBeGreaterThan(0);
    approx(europe.total_cooling_kw, 10.3);

    const geometry = {
      zone_type: "office",
      floor_area_m2: 150,
      height_m: 3,
      glass_area_m2: 30,
      glass_u_value: 2,
      glass_shgc: 0.35,
      wall_area_m2: 100,
      wall_u_value: 0.4,
      occupancy: 15,
      metabolic_rate_w: 90,
      equipment_w_m2: 20,
      lighting_w_m2: 10,
      cop: 3,
    };
    const gcc = coolingLoad({ ...geometry, region: "gcc" });
    const eu = coolingLoad({ ...geometry, region: "europe" });
    expect(gcc.total_cooling_kw).toBeGreaterThan(eu.total_cooling_kw);
  });

  it("keeps an India office above 5 kW and a hotel room under 15 kW", () => {
    const office = coolingLoad({
      region: "india",
      zone_type: "office",
      floor_area_m2: 150,
      height_m: 3.2,
      glass_area_m2: 25,
      glass_u_value: 2.5,
      glass_shgc: 0.4,
      glass_orientation: "S",
      wall_area_m2: 90,
      wall_u_value: 0.4,
      occupancy: 15,
      metabolic_rate_w: 90,
      equipment_w_m2: 18,
      lighting_w_m2: 9,
      cop: 3,
    });
    expect(office.status).toBe("success");
    expect(office.standard_reference).toBe("NBC 2016 Part 8 / ASHRAE 55");
    expect(office.indoor_rh_pct).toBe(55);
    expect(office.total_cooling_kw).toBeGreaterThan(5);
    approx(office.total_cooling_kw, 19.39);

    const hotel = coolingLoad({
      region: "india",
      zone_type: "hotel_room",
      floor_area_m2: 30,
      height_m: 2.8,
      glass_area_m2: 4,
      wall_area_m2: 30,
      occupancy: 2,
      metabolic_rate_w: 90,
      equipment_w_m2: 10,
      lighting_w_m2: 8,
      cop: 3,
    });
    expect(hotel.total_cooling_kw).toBeGreaterThan(0);
    expect(hotel.total_cooling_kw).toBeLessThan(15);
    approx(hotel.total_cooling_kw, 3.23);
  });

  it("returns a positive Australia office load", () => {
    const d = coolingLoad({
      region: "australia",
      zone_type: "office",
      floor_area_m2: 120,
      height_m: 3,
      glass_area_m2: 20,
      glass_u_value: 2,
      glass_shgc: 0.35,
      wall_area_m2: 80,
      wall_u_value: 0.35,
      occupancy: 12,
      metabolic_rate_w: 90,
      equipment_w_m2: 18,
      lighting_w_m2: 9,
      cop: 3.5,
    });
    expect(d.status).toBe("success");
    expect(d.standard_reference).toBe("AS 1668.2 / ASHRAE 55 / NCC");
    expect(d.total_cooling_kw).toBeGreaterThan(0);
    approx(d.total_cooling_kw, 15.68);
  });

  it.each(["gcc", "europe", "india", "australia"])("returns a positive load for %s", (region) => {
    const d = coolingLoad({
      region,
      zone_type: "office",
      floor_area_m2: 100,
      height_m: 3,
      glass_area_m2: 15,
      glass_u_value: 2,
      glass_shgc: 0.35,
      wall_area_m2: 80,
      wall_u_value: 0.4,
      occupancy: 10,
      metabolic_rate_w: 90,
      equipment_w_m2: 15,
      lighting_w_m2: 10,
      cop: 3,
    });
    expect(d.status).toBe("success");
    expect(d.total_cooling_kw).toBeGreaterThan(0);
  });

  it.each(["gcc", "europe", "india", "australia"])("increases load when floor area grows in %s", (region) => {
    const base = {
      region,
      zone_type: "office",
      height_m: 3,
      glass_area_m2: 10,
      wall_area_m2: 60,
      occupancy: 5,
      equipment_w_m2: 15,
      lighting_w_m2: 10,
      cop: 3,
    };
    const small = coolingLoad({ ...base, floor_area_m2: 50 });
    const large = coolingLoad({ ...base, floor_area_m2: 200 });
    expect(large.total_cooling_kw).toBeGreaterThan(small.total_cooling_kw);
  });

  it("fills CoolingLoad page defaults the API would fill", () => {
    const d = coolingLoad({
      region: "gcc",
      zone_name: "Open Plan Office",
      floor_area_m2: 200,
      glass_area_m2: 40,
      glass_orientation: "W",
      occupancy: 20,
      equipment_w_m2: 20,
      lighting_w_m2: 10,
      cop: 3,
    });
    approx(d.total_cooling_kw, 32.95);
    approx(d.total_cooling_tr, 9.37);
    approx(d.cooling_w_per_m2, 164.8);
    approx(d.load_breakdown_w.conduction_wall, 198);
    expect(d.standard_reference).toBe("ASHRAE 55 / CIBSE A / DEWA");
    expect(d.summary).toContain("Hệ số an toàn (1.1):   đã áp dụng");
    expect(d.summary).toContain("ASHRAE 55 / CIBSE A / DEWA");
  });

  it("rejects invalid cooling input with FastAPI's 422 detail", () => {
    expect422(
      () => coolingLoad({ region: "gcc" }),
      JSON.stringify([
        { type: "missing", loc: ["body", "floor_area_m2"], msg: "Trường 'floor_area_m2' bắt buộc", input: { region: "gcc" } },
      ]),
    );
    expect422(
      () => coolingLoad({ floor_area_m2: 0 }),
      JSON.stringify([
        {
          type: "greater_than",
          loc: ["body", "floor_area_m2"],
          msg: "Giá trị phải lớn hơn 0",
          input: 0,
          ctx: { gt: 0 },
        },
      ]),
    );
    expect422(
      () => coolingLoad({ floor_area_m2: 10, region: "mars" }),
      JSON.stringify([
        {
          type: "enum",
          loc: ["body", "region"],
          msg: "Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'",
          input: "mars",
          ctx: { expected: "'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'" },
        },
      ]),
    );
  });
});

describe("duct sizing", () => {
  it("sizes a 500 L/s rectangular duct by equal friction", () => {
    const d = ductSizing({
      airflow_l_s: 500,
      duct_type: "rectangular",
      max_velocity_m_s: 8,
      friction_rate_pa_m: 0.8,
    });
    expect(d.status).toBe("success");
    expect(d.segment_id).toBe("S1");
    expect(d.duct_type).toBe("rectangular");
    approx(d.airflow_l_s, 500);
    approx(d.velocity_m_s, 4);
    expect(d.diameter_mm).toBeNull();
    approx(d.width_mm ?? NaN, 500);
    approx(d.height_mm ?? NaN, 250);
    approx(d.hydraulic_diameter_mm, 333.3);
    approx(d.pressure_drop_pa_m, 0.576);
    approx(d.duct_area_m2, 0.125);
    expect(d.summary).toBe("Đoạn S1: 500.0 L/s | 500.0\u00d7250.0mm | v = 4.0 m/s | \u0394P = 0.576 Pa/m");
  });

  it("enlarges a circular duct when velocity exceeds the limit", () => {
    const d = ductSizing({
      segment_id: "S2",
      airflow_l_s: 2000,
      duct_type: "circular",
      max_velocity_m_s: 6,
      friction_rate_pa_m: 1,
    });
    expect(d.duct_type).toBe("circular");
    approx(d.diameter_mm ?? NaN, 651);
    expect(d.width_mm).toBeNull();
    expect(d.height_mm).toBeNull();
    approx(d.velocity_m_s, 6);
    approx(d.hydraulic_diameter_mm, 651);
    approx(d.pressure_drop_pa_m, 0.663);
    approx(d.duct_area_m2, 0.3333);
    expect(d.summary).toContain("Giới hạn vận tốc ở 6.0 m/s");
    expect(d.summary).toContain("\u00d8651.0mm");
  });

  it("treats the UI round option the way FastAPI does", () => {
    const d = ductSizing({ airflow_l_s: 500, duct_type: "round" });
    expect(d.duct_type).toBe("round");
    expect(d.diameter_mm).toBeNull();
    approx(d.width_mm ?? NaN, 500);
    approx(d.height_mm ?? NaN, 250);
  });

  it("rejects a non-positive airflow", () => {
    expect422(
      () => ductSizing({}),
      JSON.stringify([{ type: "missing", loc: ["body", "airflow_l_s"], msg: "Trường 'airflow_l_s' bắt buộc", input: {} }]),
    );
    expect422(
      () => ductSizing({ airflow_l_s: 0 }),
      JSON.stringify([
        {
          type: "greater_than",
          loc: ["body", "airflow_l_s"],
          msg: "Giá trị phải lớn hơn 0",
          input: 0,
          ctx: { gt: 0 },
        },
      ]),
    );
  });
});

describe("heating load", () => {
  it("calculates EN 12831 fabric and infiltration loss", () => {
    const d = heatingLoad({
      region: "europe",
      floor_area_m2: 100,
      wall_area_m2: 80,
      wall_u_value: 0.3,
      roof_area_m2: 100,
      roof_u_value: 0.2,
      window_area_m2: 20,
      window_u_value: 1.4,
      infiltration_ach: 0.5,
      outdoor_design_temp_c: -5,
      indoor_design_temp_c: 21,
    });
    expect(d.status).toBe("success");
    expect(d.zone_name).toBe("Zone 1");
    expect(d.standard).toBe("EN 12831:2017 / CIBSE Guide A");
    approx(d.delta_t_k, 26);
    approx(d.fabric_heat_loss_w, 1872);
    approx(d.infiltration_heat_loss_w, 1287);
    approx(d.total_heat_loss_w, 3633);
    approx(d.total_heat_loss_kw, 3.63);
    approx(d.heat_load_w_per_m2, 36.3);
    approx(d.safety_factor, 1.15);
    expect(d.summary).toBe(
      "Tải sưởi: 3.63 kW (36 W/m\u00b2) | Kết cấu: 1872 W | Thông gió tự nhiên: 1287 W | \u0394T = 26.0 K | EN 12831:2017 / CIBSE Guide A",
    );
  });

  it("cites the regional heating standard and the short fallback", () => {
    expect(heatingLoad({ region: "gcc" }).standard).toBe("ASHRAE 90.1 / ADM Guidelines");
    expect(heatingLoad({ region: "india" }).standard).toBe("NBC 2016 Part 8 / IS SP7");
    expect(heatingLoad({ region: "australia" }).standard).toBe("NCC 2022 Section J / AS/NZS 4600");
    const unknown = heatingLoad({ region: "mars" });
    expect(unknown.standard).toBe("EN 12831:2017");
    expect(unknown.summary).toContain("EN 12831");
    expect(unknown.summary).not.toContain("EN 12831:2017");
  });
});

describe("ventilation", () => {
  it("sizes fresh air by occupancy and supply air from the cooling load", () => {
    const d = ventilation({
      region: "europe",
      floor_area_m2: 200,
      height_m: 3,
      occupancy: 20,
      fresh_air_method: "occupancy",
      fresh_air_l_s_person: 10,
      cooling_load_kw: 10,
    });
    expect(d.status).toBe("success");
    expect(d.standard).toBe("CIBSE Guide B2 / BS EN 15251 / BS EN 16798");
    expect(d.method_description).toBe("20 người \u00d7 10.0 L/s\u00b7người");
    approx(d.fresh_air_l_s, 200);
    approx(d.fresh_air_m3_h, 720);
    approx(d.ach_achieved, 1.2);
    approx(d.supply_air_delta_t_k, 4);
    approx(d.supply_air_from_cooling_m3_h, 7463);
    approx(d.total_supply_air_m3_h, 7463);
    approx(d.fresh_air_l_s_person, 10);
    approx(d.fresh_air_l_s_m2, 1);
    expect(d.summary).toBe(
      "Không khí tươi: 720 m\u00b3/h (200 L/s) theo số người | ACH: 1.2 | Gió cấp: 7463 m\u00b3/h | CIBSE Guide B2 / BS EN 15251 / BS EN 16798",
    );
  });

  it("sizes fresh air by air changes and by floor area", () => {
    const ach = ventilation({
      region: "india",
      zone_name: "Z",
      floor_area_m2: 200,
      height_m: 3,
      occupancy: 20,
      fresh_air_method: "ach",
      fresh_air_ach: 6,
      cooling_load_kw: 10,
    });
    expect(ach.standard).toBe("NBC 2016 / IS 3103 / ECBC 2017");
    expect(ach.method_description).toBe("6.0 ACH \u00d7 600 m\u00b3");
    approx(ach.fresh_air_l_s, 1000);
    approx(ach.ach_achieved, 6);
    approx(ach.fresh_air_l_s_person, 50);

    const area = ventilation({
      region: "australia",
      floor_area_m2: 200,
      height_m: 3,
      occupancy: 20,
      fresh_air_method: "area",
      fresh_air_l_s_m2: 1.5,
      cooling_load_kw: 10,
    });
    expect(area.standard).toBe("AS 1668.2 / NCC 2022 / AIRAH DA19");
    expect(area.method_description).toBe("1.5 L/s\u00b7m\u00b2 \u00d7 200 m\u00b2");
    approx(area.fresh_air_l_s, 300);
    approx(area.fresh_air_m3_h, 1080);
    approx(area.ach_achieved, 1.8);
  });

  it("does not let the supply-air temperature difference fall below 2 K", () => {
    const d = ventilation({
      fresh_air_method: "occupancy",
      room_temp_c: 18,
      supply_air_temp_c: 17,
      cooling_load_kw: 10,
      occupancy: 20,
      floor_area_m2: 200,
    });
    approx(d.supply_air_delta_t_k, 2);
    approx(d.supply_air_from_cooling_m3_h, 14925);
    approx(d.total_supply_air_m3_h, 14925);
  });
});
