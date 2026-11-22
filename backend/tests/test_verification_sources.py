"""Đối chiếu độc lập với số liệu công bố công khai.

Nguồn: Schneider Electric, Electrical Installation Guide, "Worked example of cable
calculation" (electrical-installation.org): MBA 630 kVA, uk = 4 %, Ik3 hạ áp = 21,5 kA.
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

import pytest
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def _isc(lv: float) -> float:
    payload = {
        "region": "vietnam",
        "transformer_kva": 630.0,
        "transformer_impedance_pct": 4.0,
        "lv_voltage": lv,
        "cable_type": "XLPE_CU",
        "cable_size_mm2": 240.0,
        "cable_length_m": 1.0,
    }
    r = client.post("/api/electrical/short-circuit", json=payload)
    assert r.status_code == 200
    return r.json()["isc_tx_3ph_ka"]


@pytest.mark.parametrize("u", [400.0, 415.0, 420.0])
def test_closed_form_isc(u):
    expected = 630e3 / (math.sqrt(3) * u * 0.04) / 1000
    assert _isc(u) == pytest.approx(expected, abs=0.05)


def test_matches_published_21_5_ka_within_1_percent():
    assert abs(_isc(420.0) - 21.5) / 21.5 < 0.01


def test_k_factor_depends_on_insulation():
    def run(ct):
        return client.post("/api/electrical/short-circuit", json={
            "region": "vietnam", "transformer_kva": 630.0, "transformer_impedance_pct": 4.0,
            "lv_voltage": 420.0, "cable_type": ct, "cable_size_mm2": 16.0, "cable_length_m": 60.0,
        }).json()
    xlpe, pvc = run("XLPE_CU"), run("PVC_CU")
    assert pvc["min_cpc_adiabatic_mm2"] / xlpe["min_cpc_adiabatic_mm2"] == pytest.approx(143 / 115, abs=0.1)
    assert pvc["max_fault_duration_s"] / xlpe["max_fault_duration_s"] == pytest.approx((115 / 143) ** 2, abs=0.1)
