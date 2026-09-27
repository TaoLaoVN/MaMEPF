"""Versioned, bounded TCVN data access. No inherited BS tables or fallback methods."""

import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "standards_data/vietnam/electrical"
DATA_PATH = DATA_DIR / "tcvn_7447.json"
REGISTRY_PATH = DATA_DIR.parent / "registry.json"
SUPPORT_FILES = ("tcvn_7447_4_43.json", "tcvn_7447_4_41.json", "tcvn_7447_5_54.json")

FREE_AIR_METHODS = ("E", "F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL")
SINGLE_CORE_METHODS = ("F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL")
MULTICORE_METHODS = ("A1", "A2", "B1", "B2", "C", "D1", "D2", "E")


class VietnamElectricalAdapter:
    region = "vietnam"

    def __init__(self):
        self.data = json.loads(DATA_PATH.read_text(encoding="utf-8"))

    def support(self, name: str) -> dict:
        if name not in SUPPORT_FILES:
            raise ValueError(f"Không có dữ liệu phụ trợ {name}.")
        return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))

    def rating_table(self, cable_type: str, loaded_conductors: int, method: str) -> dict:
        if method not in self.data["methods"]:
            raise ValueError("Phương pháp lắp đặt không được hỗ trợ; không tự đổi phương pháp.")
        try:
            table = self.data["ampacity"][cable_type][str(loaded_conductors)]
            if method not in table:
                raise ValueError("Phương pháp này chỉ hỗ trợ ba pha; chọn cách lắp phù hợp cho một pha.")
            return table
        except KeyError as exc:
            raise ValueError("Chỉ hỗ trợ dây đồng hoặc nhôm PVC/XLPE với 2 hoặc 3 dây mang tải.") from exc

    def ambient_factor(self, cable_type: str, temperature: float, method: str = "C") -> tuple[float, float]:
        table = self.data["ground_ambient" if method in ("D1", "D2") else "ambient"][cable_type]
        temps = table["temperatures"]
        if not temps[0] <= temperature <= temps[-1]:
            raise ValueError(f"{cable_type}: nhiệt độ đã đối chiếu chỉ từ {temps[0]} đến {temps[-1]} °C.")
        # Take the next warmer tabulated temperature; never interpolate upward capacity.
        i = next(i for i, t in enumerate(temps) if t >= temperature)
        return table["factors"][i], temps[i]

    def grouping_factor(self, circuits: int, method: str = "C") -> float:
        if type(circuits) is not int or not 1 <= circuits <= 9:
            raise ValueError("Chỉ hỗ trợ từ 1 đến 9 mạch đồng nhất bó sát nhau.")
        if method in self.data["free_air_columns"]:
            if circuits == 1:
                return 1.0
            if method.startswith("G"):
                raise ValueError("G hiện chỉ hỗ trợ một mạch độc lập; B.52.1 không cho G hệ số nhóm.")
            return self.data["grouping"]["factors"][circuits - 1]
        table = self.data["ground_grouping"].get(method, self.data["grouping"])
        return table["factors"][circuits - 1]

    def harmonic_reduction(self, third_harmonic_pct: float) -> dict:
        if not 0 <= third_harmonic_pct <= 100:
            raise ValueError("Thành phần hài bậc ba phải trong khoảng 0–100%.")
        for band in self.data["harmonic_reduction"]["bands"]:
            cap = band["third_harmonic_max_pct"]
            if cap is None or third_harmonic_pct <= cap:
                return band
        raise ValueError("Không tìm được dải hệ số hài.")

    def min_phase_size(self, cable_type: str) -> float:
        return float(self.data["min_phase_size_mm2"]["values"][cable_type])

    def catalog(self) -> dict:
        return {
            "region": self.region,
            "data_version": self.data["version"],
            "methods": self.data["methods"],
            "cable_types": {
                "PVC_CU": "Đồng / PVC — 70 °C",
                "XLPE_CU": "Đồng / XLPE — 90 °C",
                "PVC_AL": "Nhôm / PVC — 70 °C",
                "XLPE_AL": "Nhôm / XLPE — 90 °C",
            },
            "sizes_mm2": self.data["sizes_mm2"],
            "breaker_ratings_a": self.data["breaker_ratings_a"],
            "ambient_ranges": {key: [v["temperatures"][0], v["temperatures"][-1]] for key, v in self.data["ambient"].items() if isinstance(v, dict)},
            "limitations": self.data["limitations"],
            "method_notes": self.data["method_notes"],
            "ground_ambient_ranges": {key: [v["temperatures"][0], v["temperatures"][-1]] for key, v in self.data["ground_ambient"].items()},
            "min_phase_size_mm2": self.data["min_phase_size_mm2"],
            "harmonic_reduction": self.data["harmonic_reduction"],
            "standards": json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))["standards"],
        }
