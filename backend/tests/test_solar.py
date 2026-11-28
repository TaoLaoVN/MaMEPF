"""Solar PV: API đối chiếu với kết quả ghi từ bộ máy TypeScript, và vài bài tính tay."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.engines.solar import pv
from backend.main import app

client = TestClient(app)
CASES = json.loads((Path(__file__).parent / "solar_fixtures.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("case", CASES, ids=[f"{i}-{c['tool']}" for i, c in enumerate(CASES)])
def test_matches_typescript_engine(case):
    # Gọi thẳng engine qua model để không bị giới hạn 60 yêu cầu/phút của API.
    from backend.models import solar as models

    model = {
        "pv_sizing": models.PvSizingRequest,
        "string_sizing": models.StringSizingRequest,
        "dc_cable": models.DcCableRequest,
        "battery": models.BatteryRequest,
        "payback": models.PaybackRequest,
    }[case["tool"]]
    engine = getattr(pv, case["tool"])
    if case.get("error"):
        with pytest.raises(ValueError):  # pydantic.ValidationError là lớp con của ValueError
            engine(model(**case["payload"]).model_dump())
        return
    assert engine(model(**case["payload"]).model_dump()) == case["expected"]


def test_pv_sizing_hand_calculation():
    # 600 kWh/tháng × 12 / 365 × 80% = 15,781 kWh/ngày; ÷ (4,2 × 0,78) = 4,817 kWp → 9 tấm 580 Wp = 5,22 kWp.
    out = pv.pv_sizing(CASES[0]["payload"])
    assert (out["required_kwp"], out["num_panels"], out["installed_kwp"]) == (4.82, 9, 5.22)


def test_dc_cable_hand_calculation():
    # ΔU = 2 × 30 × 13,45 × 0,0225 / 4 = 4,54 V = 0,66 % của 691 V.
    out = pv.dc_cable({"current_a": 13.45, "voltage_v": 691, "length_m": 30, "cable_size_mm2": 4, "max_drop_pct": 1})
    assert (out["voltage_drop_v"], out["voltage_drop_pct"], out["compliant"]) == (4.54, 0.66, True)


def test_api_route_and_cross_field_error():
    string_case = next(c for c in CASES if c["tool"] == "string_sizing")
    ok = client.post("/api/solar/string-sizing", json=string_case["payload"])
    assert ok.status_code == 200
    assert ok.json() == string_case["expected"]
    bad = client.post("/api/solar/string-sizing", json={**string_case["payload"], "module_vmp_v": 60})
    assert bad.status_code == 422
    assert "module_vmp_v" in bad.json()["detail"]
