"""Phase 3: nhôm, hài E.52.1, tuyến song song 523.7, I²t Bảng 43A, cắt theo hệ nối đất 4-41, PE 5-54."""

import math

import pytest

from backend.adapters.vietnam.electrical_adapter import VietnamElectricalAdapter
from backend.engines.electrical.vietnam_sizing import calculate_vietnam_sizing
from backend.models.vietnam import VietnamSizingRequest


def calculate(**kwargs):
    values = dict(load_kw=15, phases=3, voltage_v=380, power_factor=0.85, cable_type="XLPE_CU",
                  installation_method="C", cable_length_m=30, breaker_i2_factor=None)
    return calculate_vietnam_sizing(VietnamSizingRequest(**(values | kwargs)))


def check(result, key):
    return next(c["status"] for c in result["checks"] if c["id"] == key)


def detail(result, key):
    return next(c["detail"] for c in result["checks"] if c["id"] == key)


# --- Nhôm: ô tra đối chiếu trực tiếp với bản scan B.52.2–B.52.5, B.52.11, B.52.13 ---

@pytest.mark.parametrize("cable,loaded,method,size,expected", [
    ("PVC_AL", 2, "B2", 2.5, 17.5),   # B.52.2, cột nhôm
    ("PVC_AL", 2, "C", 150, 261),
    ("PVC_AL", 2, "D2", 25, 82),
    ("PVC_AL", 3, "C", 25, 73),       # B.52.4, cột nhôm
    ("PVC_AL", 3, "D2", 150, 189),
    ("XLPE_AL", 2, "C", 25, 101),     # B.52.3, cột nhôm
    ("XLPE_AL", 3, "B1", 120, 251),   # B.52.5, cột nhôm
    ("PVC_AL", 2, "E", 25, 89),       # B.52.11
    ("PVC_AL", 2, "F_FLAT", 35, 122),
    ("PVC_AL", 3, "G_HORIZONTAL", 25, 112),
    ("XLPE_AL", 2, "E", 25, 108),     # B.52.13
    ("XLPE_AL", 3, "F_TREFOIL", 25, 103),
    ("XLPE_AL", 3, "G_VERTICAL", 120, 351),
])
def test_aluminium_source_table_spot_checks(cable, loaded, method, size, expected):
    adapter = VietnamElectricalAdapter()
    table = adapter.rating_table(cable, loaded, method)
    assert table[method][adapter.data["sizes_mm2"].index(size)] == expected


def test_aluminium_engine_selects_from_10mm2():
    # 15 kW / (√3·380·0,85) = 26,8 A; XLPE nhôm C: 10 mm² = 57 A là ứng viên đầu tiên.
    r = calculate(cable_type="XLPE_AL")
    assert r["selected_cable"]["size_mm2"] == 10
    assert r["selected_cable"]["iz_a"] == pytest.approx(57)
    assert any("10 mm²" in w for w in r["warnings"])


def test_aluminium_single_phase_skips_below_10mm2():
    # 3 kW / 220 = 13,6 A; PVC nhôm B2: 2,5–6 mm² bị loại theo Bảng 52.2; 10 mm² = 41 A.
    r = calculate(load_kw=3, phases=1, voltage_v=220, power_factor=1, cable_type="PVC_AL", installation_method="B2")
    assert r["selected_cable"]["size_mm2"] == 10
    assert r["selected_cable"]["iz_a"] == pytest.approx(41)


def test_aluminium_ambient_and_grouping_mirror_copper_rows():
    a = VietnamElectricalAdapter()
    assert a.ambient_factor("PVC_AL", 35, "C") == a.ambient_factor("PVC_CU", 35, "C")
    assert a.ambient_factor("XLPE_AL", 60, "D1")[0] == 0.65
    assert a.grouping_factor(3, "E") == 0.7


# --- Hài bậc ba: bài tính mẫu E.52.2 của TCVN 7447-5-52:2010 ---

def _e522_load():
    # 39 A, 3 pha, 380 V, cosφ = 1 → P = 39·√3·380/1000 ≈ 25,67 kW.
    return dict(load_kw=round(39 * math.sqrt(3) * 380 / 1000, 4), power_factor=1,
                cable_type="PVC_CU", installation_method="C", cable_length_m=1)


def test_harmonic_example_e522_no_harmonics():
    r = calculate(**_e522_load())
    assert r["design_current_a"] == pytest.approx(39, rel=1e-4)
    assert r["selected_cable"]["size_mm2"] == 6  # Bảng B.52.4: 6 mm² = 41 A
    assert r["harmonic_factor"] == 1.0


def test_harmonic_example_e522_20pct():
    r = calculate(**(_e522_load() | {"third_harmonic_pct": 20}))
    assert r["harmonic_factor"] == 0.86
    assert r["harmonic_basis"] == "phase"
    assert r["selected_cable"]["size_mm2"] == 10  # 39/0.86 = 45,4 A → 10 mm² (57 A × 0,86 = 49)


def test_harmonic_example_e522_40pct_neutral_basis():
    r = calculate(**(_e522_load() | {"third_harmonic_pct": 40}))
    assert r["harmonic_factor"] == 0.86
    assert r["harmonic_basis"] == "neutral"
    assert r["neutral_current_a"] == pytest.approx(39 * 1.2, rel=1e-3)
    assert r["selected_cable"]["size_mm2"] == 10  # 46,8/0,86 = 54,4 A → 10 mm²


def test_harmonic_example_e522_50pct_neutral_full():
    r = calculate(**(_e522_load() | {"third_harmonic_pct": 50}))
    assert r["harmonic_factor"] == 1.0
    assert r["neutral_current_a"] == pytest.approx(39 * 1.5, rel=1e-3)
    assert r["selected_cable"]["size_mm2"] == 16  # 58,5 A → 16 mm² (76 A)


def test_harmonic_rejected_for_single_core_methods():
    with pytest.raises(ValueError, match="E.52.1"):
        calculate(**(_e522_load() | {"third_harmonic_pct": 20, "installation_method": "F_FLAT"}))


def test_harmonic_bounds():
    with pytest.raises(Exception):
        calculate(third_harmonic_pct=101)
    r = calculate(**(_e522_load() | {"third_harmonic_pct": 10}))
    assert r["harmonic_factor"] == 1.0


# --- Tuyến song song 523.7 ---

def test_parallel_runs_split_current_and_double_capacity():
    # 60 kW → Ib = 107,7 A; In = 125 A.
    # Một tuyến: 25 mm² = 119 A < 125 → phải chọn 35 mm² (146 A).
    # Hai tuyến 10 mm²: mỗi tuyến 53,8 A, tổng 2 × 71 = 142 A ≥ 125 A.
    single = calculate(load_kw=60, cable_length_m=10)
    dual = calculate(load_kw=60, cable_length_m=10, parallel_runs=2)
    assert single["selected_cable"]["size_mm2"] == 35
    assert dual["selected_cable"]["size_mm2"] == 10
    assert dual["per_run_current_a"] == pytest.approx(60000 / (math.sqrt(3) * 380 * 0.85) / 2, rel=1e-4)
    assert dual["selected_cable"]["iz_a"] == pytest.approx(71)
    assert dual["selected_cable"]["current_pass"]
    assert any("song song" in w for w in dual["warnings"])


def test_parallel_runs_halve_voltage_drop_per_run():
    dual = calculate(load_kw=60, cable_length_m=10, parallel_runs=2)
    sel = dual["selected_cable"]
    sin_phi = math.sqrt(1 - 0.85**2)
    expected_v = math.sqrt(3) * (dual["design_current_a"] / 2) * 10 * (
        dual["resistivity_ohm_mm2_m"] / sel["size_mm2"] * 0.85 + 0.08 / 1000 * sin_phi
    )
    assert sel["voltage_drop_v"] == pytest.approx(expected_v, rel=1e-4)


def test_parallel_single_core_over_limit_warns_phuluc_h():
    # 250 kW → Ib = 448 A, In = 500 A; 2 tuyến F_FLAT: 70 mm² mỗi tuyến (tổng 532 A).
    r = calculate(load_kw=250, parallel_runs=2, installation_method="F_FLAT")
    assert r["selected_cable"]["size_mm2"] == 70
    assert any("Phụ lục H" in w for w in r["warnings"])


def test_parallel_runs_bounds():
    with pytest.raises(Exception):
        calculate(parallel_runs=0)
    with pytest.raises(Exception):
        calculate(parallel_runs=1.5)


# --- I²t: TCVN 7447-4-43:2010, 434.5.2 + Bảng 43A ---

def test_thermal_fault_fails_small_cable():
    # 6 kA, t = 0,2 s, PVC đồng k = 115: S ≥ 6000·√0,2/115 = 23,3 mm² → 25 mm².
    r = calculate(load_kw=4.4, phases=1, voltage_v=220, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  fault_current_ka=6, protection_trip_time_s=0.2)
    assert r["selected_cable"]["size_mm2"] == 2.5
    assert check(r, "thermal_fault") == "fail"
    assert r["thermal_min_size_mm2"] == pytest.approx(23.3, abs=0.1)
    assert r["status"] == "failed"


def test_thermal_fault_passes_adequate_cable():
    # CB 63 A ép chọn 10 mm²; XLPE đồng k = 143: S ≥ 3000·√0,2/143 = 9,4 mm² → 10 mm² đạt.
    r = calculate(breaker_rating_a=63, fault_current_ka=3, protection_trip_time_s=0.2)
    assert r["selected_cable"]["size_mm2"] == 10
    assert check(r, "thermal_fault") == "pass"
    assert r["thermal_min_size_mm2"] == pytest.approx(9.38, abs=0.05)


def test_thermal_fault_needs_both_inputs():
    r = calculate(fault_current_ka=6)
    assert check(r, "thermal_fault") == "not_checked"
    r = calculate(protection_trip_time_s=0.2)
    assert check(r, "thermal_fault") == "not_checked"


def test_thermal_fault_trip_time_bounded():
    with pytest.raises(Exception):
        calculate(fault_current_ka=6, protection_trip_time_s=6)


# --- Thời gian cắt theo hệ nối đất: TCVN 7447-4-41:2010 ---

def test_tn_final_circuit_uses_table_411():
    # 220 V: U0 = 220 → dải 120–230 V → TN mạch cuối: 0,4 s; Zs·Ia ≤ U0.
    r = calculate(phases=1, voltage_v=220, load_kw=6.6, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  earthing_system="TN", fault_loop_zs_ohm=0.5, protection_ia_a=440)
    assert r["required_disconnection_s"] == 0.4
    assert r["u0_v"] == pytest.approx(220)
    assert check(r, "shock") == "pass"
    r = calculate(phases=1, voltage_v=220, load_kw=6.6, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  earthing_system="TN", fault_loop_zs_ohm=0.6, protection_ia_a=440)
    assert check(r, "shock") == "fail"


def test_three_phase_u0_is_phase_earth():
    r = calculate(earthing_system="TN", fault_loop_zs_ohm=0.5, protection_ia_a=500)
    assert r["u0_v"] == pytest.approx(380 / math.sqrt(3), rel=1e-6)
    assert r["required_disconnection_s"] == 0.4  # 219 V thuộc dải 120–230


def test_400v_three_phase_uses_next_band():
    r = calculate(voltage_v=400, earthing_system="TN", fault_loop_zs_ohm=1, protection_ia_a=1200)
    assert r["required_disconnection_s"] == 0.2  # U0 = 230,9 V thuộc dải 230–400


def test_tn_distribution_circuit_5s():
    r = calculate(earthing_system="TN", circuit_role="distribution", breaker_rating_a=63,
                  fault_loop_zs_ohm=0.4, protection_ia_a=500)
    assert r["required_disconnection_s"] == 5
    assert check(r, "shock") == "pass"  # 0,4 × 500 = 200 ≤ 219,4 V


def test_tn_final_over_32a_uses_distribution_time():
    r = calculate(earthing_system="TN", breaker_rating_a=63, fault_loop_zs_ohm=0.5, protection_ia_a=500)
    assert r["required_disconnection_s"] == 5
    assert any("32 A" in w for w in r["warnings"])


def test_tn_with_rcd_uses_idn_as_ia():
    r = calculate(phases=1, voltage_v=220, load_kw=6.6, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  earthing_system="TN", fault_loop_zs_ohm=3, rcd_idn_ma=30)
    assert r["u0_v"] == pytest.approx(220)
    assert check(r, "shock") == "pass"  # 3 Ω × 0,03 A... dùng IΔn = 0,03 A? 3×0,03 = 0,09 ≤ 220
    assert check(r, "shock") == "pass"


def test_tt_condition_ra_times_idn():
    r = calculate(phases=1, voltage_v=220, load_kw=6.6, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  earthing_system="TT", earth_resistance_ra_ohm=8, rcd_idn_ma=30)
    assert r["required_disconnection_s"] == 0.2
    assert check(r, "shock") == "pass"  # 8 × 0,03 = 0,24 ≤ 50
    r = calculate(phases=1, voltage_v=220, load_kw=6.6, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10,
                  earthing_system="TT", earth_resistance_ra_ohm=2000, rcd_idn_ma=30)
    assert check(r, "shock") == "fail"  # 60 > 50


def test_tt_missing_rcd_stays_not_checked():
    r = calculate(earthing_system="TT", earth_resistance_ra_ohm=8)
    assert check(r, "shock") == "not_checked"


def test_shock_without_earthing_system_not_checked():
    r = calculate()
    assert check(r, "shock") == "not_checked"
    assert check(r, "pe_size") == "not_checked"


# --- Tiết diện PE: TCVN 7447-5-54:2015 ---

def test_pe_rule_table_542_same_material():
    # 120 m, giới hạn sụt áp 2% ép chọn 16 mm² → PE tối thiểu 16 mm² (Bảng 54.2).
    r = calculate(cable_length_m=120, max_voltage_drop_pct=2, pe_size_mm2=16)
    assert r["selected_cable"]["size_mm2"] == 16
    assert r["pe_required_mm2"] == pytest.approx(16)
    assert check(r, "pe_size") == "pass"
    r = calculate(cable_length_m=120, max_voltage_drop_pct=2, pe_size_mm2=10)
    assert check(r, "pe_size") == "fail"


def test_pe_rule_half_above_35():
    # 60 kW, 400 m, giới hạn 3% → dây 185 mm² → PE tối thiểu 92,5 mm².
    r = calculate(load_kw=60, cable_length_m=400, max_voltage_drop_pct=3, pe_size_mm2=95)
    assert r["selected_cable"]["size_mm2"] == 185
    assert r["pe_required_mm2"] == pytest.approx(92.5)
    assert check(r, "pe_size") == "pass"
    r = calculate(load_kw=60, cable_length_m=400, max_voltage_drop_pct=3, pe_size_mm2=90)
    assert check(r, "pe_size") == "fail"


def test_pe_formula_5431_2_governs():
    # Dây mặc định 4 mm²; PE theo công thức: 6000·√0,2/143 = 18,8 mm².
    r = calculate(fault_current_ka=6, protection_trip_time_s=0.2, pe_size_mm2=25)
    assert r["pe_required_mm2"] == pytest.approx(18.8, abs=0.1)
    assert check(r, "pe_size") == "pass"
    r = calculate(fault_current_ka=6, protection_trip_time_s=0.2, pe_size_mm2=16)
    assert check(r, "pe_size") == "fail"


def test_pe_tt_aluminium_cap_warning():
    r = calculate(cable_type="XLPE_AL", pe_size_mm2=240, cable_length_m=150,
                  earthing_system="TT", earth_resistance_ra_ohm=8, rcd_idn_ma=30)
    assert any("35 mm²" in w for w in r["warnings"])


# --- Danh mục và kiểm tra biên ---

def test_catalog_includes_aluminium_and_new_standards(client):
    catalog = client.get("/api/vietnam/standards")
    assert catalog.status_code == 200
    body = catalog.json()
    assert set(body["cable_types"]) == {"PVC_CU", "XLPE_CU", "PVC_AL", "XLPE_AL"}
    assert body["min_phase_size_mm2"]["values"]["PVC_AL"] == 10
    assert body["harmonic_reduction"]["bands"][1]["factor"] == 0.86
    by_id = {s["id"]: s for s in body["standards"]}
    assert by_id["TCVN 7447-4-41:2010"]["implementation"] == "partial"
    assert by_id["TCVN 7447-5-54:2015"]["implementation"] == "partial"
    assert len(body["standards"]) == 6


def test_new_fields_reach_api_and_echo_back(client):
    payload = {"load_kw": 15, "parallel_runs": 2, "third_harmonic_pct": 20, "earthing_system": "TN",
               "fault_loop_zs_ohm": 0.5, "protection_ia_a": 440, "pe_size_mm2": 16,
               "fault_current_ka": 6, "protection_trip_time_s": 0.2}
    response = client.post("/api/vietnam/cable-sizing", json=payload)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["inputs"]["parallel_runs"] == 2
    assert body["inputs"]["third_harmonic_pct"] == 20
    assert body["inputs"]["earthing_system"] == "TN"
    assert any(s["title"].startswith("TCVN 7447-4-41") for s in body["sources"])
    assert any("E.52.1" in s["title"] for s in body["sources"])
    assert any("Bảng 43A" in s["title"] for s in body["sources"])
    assert any("7447-5-54" in s["title"] for s in body["sources"])


def test_api_rejects_unknown_fields(client):
    assert client.post("/api/vietnam/cable-sizing", json={"load_kw": 15, "third_harmonic_pct": "cao"}).status_code == 422
    assert client.post("/api/vietnam/cable-sizing", json={"load_kw": 15, "earthing_system": "IT"}).status_code == 422
    assert client.post("/api/vietnam/cable-sizing", json={"load_kw": 15, "parallel_runs": 9}).status_code == 422
