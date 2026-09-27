"""International reference profile for general tools; not the bounded TCVN engine."""
from backend.adapters.europe.electrical_adapter import EuropeElectricalAdapter


class VietnamReferenceAdapter(EuropeElectricalAdapter):
    region = "vietnam"
    standard_name = "Việt Nam — tính sơ bộ theo BS 7671 / IEC"

    def __init__(self):
        super().__init__(country="vietnam")

    @property
    def voltage_lv(self):
        return 380

    @property
    def voltage_phase(self):
        return 220

    @property
    def cable_sizing_standard(self):
        return "Việt Nam — bảng tham khảo BS 7671; dùng công cụ Điện Việt Nam để tính theo dữ liệu TCVN đã đối chiếu"

    @property
    def wiring_standard(self):
        return "Việt Nam — tham khảo BS 7671 / IEC 60364, chưa xác nhận toàn bộ TCVN"

    def format_compliance_statement(self, check_name, passed, details):
        return f"{'ĐẠT' if passed else 'KHÔNG ĐẠT'} kiểm tra sơ bộ | {check_name} | {self.wiring_standard} | {details}"
