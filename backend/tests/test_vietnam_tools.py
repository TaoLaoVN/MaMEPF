"""Vietnam form defaults must run on the server and match offline numeric results."""
import json
from pathlib import Path

import pytest

CASES = json.loads(Path(__file__).with_name("vietnam_tools_fixtures.json").read_text(encoding="utf-8"))


def compare_numbers(actual, expected, path=""):
    if isinstance(expected, bool):
        assert actual == expected, path
    elif isinstance(expected, (int, float)):
        assert actual == pytest.approx(expected, rel=1e-4, abs=0.02), path
    elif isinstance(expected, dict):
        for key, value in expected.items():
            if key in actual:
                compare_numbers(actual[key], value, f"{path}.{key}")
    elif isinstance(expected, list):
        assert len(actual) == len(expected), path
        for i, value in enumerate(expected):
            compare_numbers(actual[i], value, f"{path}[{i}]")


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["endpoint"])
def test_vietnam_tools_online_offline(client, case):
    response = client.post(case["endpoint"], json=case["payload"])
    assert response.status_code == 200, response.text
    result = response.json()
    compare_numbers(result, case["offline"])
    implicit = {k: v for k, v in case["payload"].items() if k != "region"}
    response = client.post(case["endpoint"], json=implicit)
    assert response.status_code == 200, response.text
    compare_numbers(response.json(), result)


def test_compliance_inherits_report_region(client):
    row = {"circuit_reference": "VN1", "design_current_a": 20, "derated_rating_iz_a": 30,
           "voltage_drop_pct": 2, "cable_size_mm2": 4, "earth_size_mm2": 4}
    for region, marker in [("vietnam", "TCVN 7447"), ("europe", "BS 7671"), ("australia", "AS/NZS")]:
        response = client.post("/api/compliance/check", json={"region": region, "cable_checks": [row]})
        assert response.status_code == 200, response.text
        clause = response.json()["electrical"]["cable_circuits"][0]["checks"][0]["clause"]
        assert marker in clause


def test_batch_vietnam_default(client):
    response = client.post("/api/electrical/cable-schedule", json={
        "design_basis": {}, "circuits": [{"circuit_ref": "VN1", "load_kw": 10, "phases": 3, "cable_length_m": 30}]})
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["region"] == "vietnam"
    assert "Việt Nam" in result["circuits"][0]["standard"]
