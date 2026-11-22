// Đối chiếu độc lập với số liệu công bố công khai (không phải tự so engine với chính nó).
// Nguồn: Schneider Electric, Electrical Installation Guide,
// "Worked example of cable calculation" (electrical-installation.org):
// máy biến áp 630 kVA, uk = 4 %, Ik3 hạ áp = 21,5 kA.
import { describe, expect, it } from "vitest";

import { shortCircuit } from "./electrical.ts";

describe("ngắn mạch — đối chiếu Electrical Installation Guide", () => {
  const base = { transformer_kva: 630, transformer_impedance_pct: 4, cable_size_mm2: 240, cable_length_m: 1 };

  it("công thức đóng Isc = S / (√3·U·uk) khớp engine", () => {
    for (const u of [400, 415, 420]) {
      const expected = 630e3 / (Math.sqrt(3) * u * 0.04) / 1000;
      const r = shortCircuit({ ...base, lv_voltage: u });
      expect(r.isc_tx_3ph_ka).toBeCloseTo(expected, 1);
    }
  });

  it("630 kVA, 4 %, 420 V sai lệch < 1 % so với 21,5 kA công bố", () => {
    const r = shortCircuit({ ...base, lv_voltage: 420 });
    expect(Math.abs(r.isc_tx_3ph_ka - 21.5) / 21.5).toBeLessThan(0.01);
  });

  it("dùng 400 V làm điện áp định mức cho kết quả cao hơn ~5 % (thiên về an toàn)", () => {
    const r = shortCircuit({ ...base, lv_voltage: 400 });
    expect(r.isc_tx_3ph_ka / 21.5).toBeGreaterThan(1.04);
    expect(r.isc_tx_3ph_ka / 21.5).toBeLessThan(1.07);
  });
});

describe("ngắn mạch — hệ số k theo vật liệu cách điện (TCVN 7447-4-43 Bảng 43A, đồng)", () => {
  const base = { transformer_kva: 630, transformer_impedance_pct: 4, lv_voltage: 420, cable_size_mm2: 16, cable_length_m: 60 };
  it("PVC dùng k = 115, XLPE dùng k = 143", () => {
    const xlpe = shortCircuit({ ...base, cable_type: "XLPE_CU" });
    const pvc = shortCircuit({ ...base, cable_type: "PVC_CU" });
    expect(pvc.min_cpc_adiabatic_mm2 / xlpe.min_cpc_adiabatic_mm2).toBeCloseTo(143 / 115, 1);
    expect(xlpe.max_fault_duration_s).toBeGreaterThan(pvc.max_fault_duration_s);
    expect(pvc.max_fault_duration_s / xlpe.max_fault_duration_s).toBeCloseTo((115 / 143) ** 2, 1);
  });
});
