"""Independent hand examples and failure cases for the bounded TCVN workflow."""

import math

import pytest
from pydantic import ValidationError

from backend.adapters.vietnam.electrical_adapter import VietnamElectricalAdapter
from backend.engines.electrical.vietnam_sizing import calculate_vietnam_sizing
from backend.models.vietnam import VietnamSizingRequest


def calculate(**kwargs):
    values = dict(load_kw=4.4, phases=1, voltage_v=220, power_factor=1, cable_type="PVC_CU",
                  installation_method="B2", cable_length_m=10, breaker_i2_factor=1.45)
    return calculate_vietnam_sizing(VietnamSizingRequest(**(values | kwargs)))


def check(result, key):
    return next(c["status"] for c in result["checks"] if c["id"] == key)


def test_hand_single_phase():
    # 4400/220 = 20 A; B.52.2 B2: 1.5 mm² is 16.5 A, 2.5 mm² is 23 A.
    # dU = 2 * 20 * 10 * .0225 / 2.5 = 3.6 V.
    r = calculate()
    assert r["design_current_a"] == 20
    assert r["breaker_rating_a"] == 20
    assert r["selected_cable"]["size_mm2"] == 2.5
    assert r["selected_cable"]["iz_a"] == 23
    assert r["selected_cable"]["voltage_drop_v"] == pytest.approx(3.6)
    assert r["selected_cable"]["voltage_drop_pct"] == pytest.approx(1.6363636364)
    assert check(r, "overload") == "pass"


def test_hand_three_phase_power_factor_and_reactance():
    # 12 kW / (sqrt(3) * 400 * .8) = 21.650635 A; In=25; XLPE C 2.5 mm²=30 A.
    r = calculate(load_kw=12, phases=3, voltage_v=400, power_factor=0.8,
                  cable_type="XLPE_CU", installation_method="C")
    assert r["design_current_a"] == pytest.approx(21.6506350946)
    assert r["loaded_conductors"] == 3
    assert r["selected_cable"]["size_mm2"] == 2.5
    # sqrt(3)*I = 37.5; Rcos + Xsin = .0237/2.5*.8 + .00008*.6
    assert r["selected_cable"]["voltage_drop_v"] == pytest.approx(2.862)


def test_cb_requires_larger_cable_than_load_alone():
    # 22 A would fit B2 2.5 mm² at 23 A, but In=25 A does not.
    r = calculate(load_kw=4.84)
    assert r["breaker_rating_a"] == 25
    assert r["selected_cable"]["size_mm2"] == 4


def test_i2_can_drive_cable_selection():
    r = calculate(load_kw=4.84, breaker_i2_factor=2)
    assert r["breaker_i2_a"] == 50
    assert r["selected_cable"]["size_mm2"] == 6  # 4 mm²: 1.45 * 30 < 50


def test_breaker_boundary_is_not_rounded_down():
    assert calculate()["breaker_rating_a"] == 20
    assert calculate(load_kw=4.40001)["breaker_rating_a"] == 25


def test_derating_hand_example():
    r = calculate(ambient_temp_c=40, num_grouped_circuits=2)
    # Cg=.8, Ca=.87; B2 4mm²: Iz=30*.87*.8=20.88 A.
    assert r["selected_cable"]["size_mm2"] == 4
    assert r["selected_cable"]["iz_a"] == pytest.approx(20.88)


def test_intermediate_temperature_uses_next_warmer_row():
    r = calculate(ambient_temp_c=31)
    assert r["ca_factor"] == .94
    assert r["ambient_lookup_c"] == 35
    assert r["warnings"]


def test_voltage_drop_upsizes_and_includes_upstream():
    r = calculate(cable_length_m=50, upstream_voltage_drop_pct=2)
    # 6 mm² has 3.409% branch + 2% upstream; 10 mm² has 2.045% + 2%.
    assert r["selected_cable"]["size_mm2"] == 10
    assert r["selected_cable"]["total_voltage_drop_pct"] == pytest.approx(4.045454545)


def test_lighting_limit_and_explicit_lower_limit():
    assert calculate(circuit_type="lighting")["voltage_drop_limit_pct"] == 3
    assert calculate(max_voltage_drop_pct=1)["selected_cable"]["size_mm2"] == 6
    with pytest.raises(ValueError):
        calculate(circuit_type="lighting", max_voltage_drop_pct=4)


@pytest.mark.parametrize("values", [
    {"breaker_rating_a": 16}, {"load_kw": 1000},
    {"upstream_voltage_drop_pct": 5}, {"cable_length_m": 10000},
])
def test_impossible_cases_return_no_recommendation(values):
    r = calculate(**values)
    assert r["selected_cable"] is None
    assert r["status"] == "failed"
    assert r["largest_candidate"]["size_mm2"] == 240
    assert r["warnings"]


def test_fault_capacity_and_missing_information():
    r = calculate(breaker_i2_factor=None)
    assert check(r, "overload") == "not_checked"
    assert check(r, "breaking") == "not_checked"
    r = calculate(fault_current_ka=10, breaking_capacity_ka=6)
    assert check(r, "breaking") == "fail"
    assert r["status"] == "failed"
    r = calculate(fault_current_ka=6, breaking_capacity_ka=6)
    assert check(r, "breaking") == "pass"
    assert check(r, "thermal_fault") == "not_checked"
    assert check(r, "shock") == "not_checked"
    assert r["status"] == "preliminary"  # never certifies the complete design


@pytest.mark.parametrize("cable,loaded,method,size,expected", [
    ("PVC_CU", 2, "B1", 150, 300), ("PVC_CU", 2, "B2", 1.5, 16.5),
    ("PVC_CU", 3, "C", 2.5, 24), ("PVC_CU", 3, "B2", 240, 297),
    ("XLPE_CU", 2, "C", 16, 107), ("XLPE_CU", 2, "B1", 240, 528),
    ("XLPE_CU", 3, "C", 1.5, 22), ("XLPE_CU", 3, "B2", 35, 128),
])
def test_source_table_spot_checks(cable, loaded, method, size, expected):
    adapter = VietnamElectricalAdapter()
    table = adapter.rating_table(cable, loaded, method)
    assert table[method][adapter.data["sizes_mm2"].index(size)] == expected


def test_data_shape_and_monotonicity():
    adapter = VietnamElectricalAdapter()
    for cable in adapter.data["ampacity"].values():
        for table in cable.values():
            for method in ("B1", "B2", "C"):
                assert len(table[method]) == len(adapter.data["sizes_mm2"])
                values = [v for v in table[method] if v is not None]
                assert all(a < b for a, b in zip(values, values[1:]))


@pytest.mark.parametrize("values", [
    {"load_kw": 0}, {"voltage_v": 0}, {"power_factor": 0}, {"power_factor": 1.1},
    {"phases": 2}, {"num_grouped_circuits": 1.5}, {"num_grouped_circuits": True},
    {"load_kw": math.nan}, {"load_kw": math.inf}, {"breaker_i2_factor": .5},
    {"cable_type": "AL_XLPE"}, {"installation_method": "UNKNOWN"}, {"number_of_runs": 2},
])
def test_rejects_invalid_or_unsupported_inputs(values):
    with pytest.raises(ValidationError):
        calculate(**values)


def test_refuses_unverified_pvc_temperature_and_method_fallback():
    with pytest.raises(ValueError, match="45"):
        calculate(ambient_temp_c=50)
    with pytest.raises(ValueError):
        VietnamElectricalAdapter().rating_table("PVC_CU", 2, "D")


def test_catalog_and_api(client):
    catalog = client.get("/api/vietnam/standards")
    assert catalog.status_code == 200
    assert len(catalog.json()["standards"]) == 6
    response = client.post("/api/vietnam/cable-sizing", json={"load_kw": 15})
    assert response.status_code == 200
    assert response.json()["selected_cable"]["size_mm2"] == 4
    assert response.json()["data_version"] == catalog.json()["data_version"]
    assert all(s["url"].startswith("https://") for s in response.json()["sources"])
    for values in ({"voltage_v": 0}, {"cable_type": "PVC_CU", "ambient_temp_c": 50}, {"installation_method": "D"}, {"unrecognised": 1}):
        assert client.post("/api/vietnam/cable-sizing", json={"load_kw": 15, **values}).status_code == 422
