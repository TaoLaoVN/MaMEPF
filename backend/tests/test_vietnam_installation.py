import json
from pathlib import Path

import pytest

from backend.adapters.vietnam.electrical_adapter import VietnamElectricalAdapter
from backend.engines.electrical.vietnam_sizing import calculate_vietnam_sizing
from backend.models.vietnam import VietnamSizingRequest

CASES = json.loads(Path(__file__).with_name("vietnam_installation_fixtures.json").read_text(encoding="utf-8"))

@pytest.mark.parametrize("case", CASES, ids=lambda c: f"{c['payload']['installation_method']}-{c['payload']['cable_type']}-{c['payload']['phases']}")
def test_installation_api(client, case):
    r = client.post("/api/vietnam/cable-sizing", json=case["payload"])
    assert r.status_code == 200, r.text
    for key, expected in case["expected"].items():
        assert r.json()[key] == expected

@pytest.mark.parametrize("method,rating", [("A1",95),("A2",89),("D1",96),("D2",107),("E",127),("F_TREFOIL",135),("F_FLAT",141),("G_HORIZONTAL",182),("G_VERTICAL",161)])
def test_scan_25mm_xlpe_three_loaded(method, rating):
    a=VietnamElectricalAdapter()
    assert a.rating_table("XLPE_CU", 3, method)[method][6] == rating


def test_ground_corrections_do_not_use_air_factors():
    a=VietnamElectricalAdapter()
    assert a.ambient_factor("PVC_CU",30,"D1")[0] == .89
    assert a.ambient_factor("PVC_CU",30,"C")[0] == 1
    assert a.grouping_factor(3,"D1") == .75
    assert a.grouping_factor(3,"D2") == .65
    assert a.grouping_factor(3,"C") == .70

@pytest.mark.parametrize("method",["E","F_FLAT","F_TREFOIL"])
def test_free_air_grouping_uses_b5217_row1(method):
    result = calculate_vietnam_sizing(VietnamSizingRequest(load_kw=15, installation_method=method, num_grouped_circuits=2))
    assert result["cg_factor"] == .8  # B.52.17 hàng 1

@pytest.mark.parametrize("method",["G_HORIZONTAL","G_VERTICAL"])
def test_free_air_rejects_grouping_for_g(method):
    with pytest.raises(ValueError, match="một mạch"):
        calculate_vietnam_sizing(VietnamSizingRequest(load_kw=15,installation_method=method,num_grouped_circuits=2))

@pytest.mark.parametrize("method",["F_TREFOIL","G_HORIZONTAL","G_VERTICAL"])
def test_three_phase_only(method):
    with pytest.raises(ValueError, match="ba pha"):
        calculate_vietnam_sizing(VietnamSizingRequest(load_kw=15,installation_method=method,phases=1))

@pytest.mark.parametrize("method",["F_FLAT","F_TREFOIL","G_HORIZONTAL","G_VERTICAL"])
def test_blank_cells_are_not_interpolated(method):
    result=calculate_vietnam_sizing(VietnamSizingRequest(load_kw=1,installation_method=method))
    assert result["selected_cable"]["size_mm2"] == 25


def test_every_supported_column_has_valid_monotone_data():
    a=VietnamElectricalAdapter()
    for by_loaded in a.data["ampacity"].values():
        for table in by_loaded.values():
            for method in a.data["methods"]:
                if method not in table:
                    continue
                row=table[method]
                assert len(row)==len(a.data["sizes_mm2"])
                numbers=[v for v in row if v is not None]
                assert all(x<y for x,y in zip(numbers,numbers[1:]))
