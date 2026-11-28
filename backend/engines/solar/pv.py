"""Hệ điện mặt trời (Solar PV).

Bản song sinh của ``frontend/src/engines/solar.ts`` và ``SolarEngine.kt``; ba bản được
đối chiếu bằng ``backend/tests/solar_fixtures.json``. Đây là công cụ tính sơ bộ: hệ số
mặc định là giả thiết của công cụ, chưa đối chiếu điều khoản tiêu chuẩn.

Đầu vào đã được Pydantic kiểm tra miền giá trị (``backend/models/solar.py``); các ràng
buộc giữa nhiều trường được kiểm tra ở đây và báo bằng ``ValueError``.
"""

import math
from typing import Any

DC_CABLE_SIZES = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95]
# Điện trở suất đồng ở nhiệt độ làm việc, Ω·mm²/m (IEC 60364-5-52, Phụ lục G).
RHO_CU = 0.0225

SOLAR_BASIS = {
    "pv": "Ước tính theo giờ nắng đỉnh (PSH) và hiệu suất hệ thống",
    "string": "Tham khảo IEC 62548",
    "dc_cable": "Sụt áp DC, ρ đồng = 0,0225 Ω·mm²/m",
    "battery": "Cân bằng năng lượng và công suất",
    "payback": "Hoàn vốn giản đơn, không chiết khấu",
}


def _round(value: float, digits: int) -> float:
    """Làm tròn nửa lên; cùng công thức với bản TypeScript và Kotlin."""
    factor = 10**digits
    return math.floor(value * factor + 0.5) / factor


def _ceil(value: float) -> int:
    return math.ceil(value - 1e-9)


def _floor(value: float) -> int:
    return math.floor(value + 1e-9)


def pv_sizing(p: dict[str, Any]) -> dict[str, Any]:
    monthly = p["monthly_consumption_kwh"]
    psh = p["peak_sun_hours"]
    pr = p["performance_ratio"]
    panel_wp = p["panel_wp"]
    footprint = p["panel_area_m2"] * p["spacing_factor"]
    roof = p["available_area_m2"]

    daily_target = monthly * 12 / 365 * p["offset_pct"] / 100
    required_kwp = daily_target / (psh * pr)
    panels = max(1, _ceil(required_kwp * 1000 / panel_wp))
    kwp = panels * panel_wp / 1000
    area_needed = panels * p["panel_area_m2"] * p["spacing_factor"]
    annual = kwp * psh * pr * 365
    area_checked = roof > 0
    area_ok = not area_checked or area_needed <= roof + 1e-9
    max_panels = _floor(roof / footprint) if area_checked else None

    warnings = []
    if not area_checked:
        warnings.append("Chưa kiểm tra diện tích mái (đang để 0).")
    if not area_ok:
        warnings.append(f"Diện tích mái không đủ: chỉ lắp được khoảng {max_panels} tấm.")
    warnings.append("Giờ nắng đỉnh và hiệu suất hệ thống phải lấy theo vị trí, hướng và độ nghiêng thực tế.")

    return {
        "status": "success",
        "standard": SOLAR_BASIS["pv"],
        "required_kwp": _round(required_kwp, 2),
        "num_panels": panels,
        "installed_kwp": _round(kwp, 2),
        "inverter_kw_ac": _round(kwp / p["dc_ac_ratio"], 2),
        "roof_area_needed_m2": _round(area_needed, 1),
        "area_checked": area_checked,
        "area_ok": area_ok,
        "max_panels_on_roof": max_panels,
        "daily_yield_kwh": _round(annual / 365, 1),
        "monthly_yield_kwh": _round(annual / 12, 0),
        "annual_yield_kwh": _round(annual, 0),
        "coverage_pct": _round(annual / (monthly * 12) * 100, 1),
        "warnings": warnings,
    }


def string_sizing(p: dict[str, Any]) -> dict[str, Any]:
    voc, vmp = p["module_voc_v"], p["module_vmp_v"]
    isc, imp = p["module_isc_a"], p["module_imp_a"]
    t_min, t_max = p["cell_temp_min_c"], p["cell_temp_max_c"]
    mppt_min, mppt_max = p["mppt_min_v"], p["mppt_max_v"]
    max_dc = p["inverter_max_dc_v"]
    mppt_current, mppt_isc = p["mppt_max_current_a"], p["mppt_max_isc_a"]
    modules, strings = p["modules_per_string"], p["strings_per_mppt"]

    if not t_min < t_max:
        raise ValueError("cell_temp_min_c: Nhiệt độ thấp nhất phải nhỏ hơn nhiệt độ cao nhất")
    if not mppt_min < mppt_max:
        raise ValueError("mppt_min_v: Điện áp MPPT nhỏ nhất phải nhỏ hơn điện áp lớn nhất")
    if not vmp < voc:
        raise ValueError("module_vmp_v: Vmp phải nhỏ hơn Voc")
    if not imp <= isc:
        raise ValueError("module_imp_a: Imp không được lớn hơn Isc")

    voc_cold_module = voc * (1 + p["voc_temp_coeff_pct"] / 100 * (t_min - 25))
    vmp_hot_module = vmp * (1 + p["vmp_temp_coeff_pct"] / 100 * (t_max - 25))
    vmp_cold_module = vmp * (1 + p["vmp_temp_coeff_pct"] / 100 * (t_min - 25))
    isc_hot = isc * (1 + p["isc_temp_coeff_pct"] / 100 * (t_max - 25))
    if not (voc_cold_module > 0 and vmp_hot_module > 0 and vmp_cold_module > 0):
        raise ValueError("vmp_temp_coeff_pct: Hệ số nhiệt cho điện áp không hợp lệ ở dải nhiệt độ này")

    voc_cold = voc_cold_module * modules
    vmp_hot = vmp_hot_module * modules
    vmp_cold = vmp_cold_module * modules
    operating_current = imp * strings
    short_circuit_current = isc_hot * strings

    voc_ok = voc_cold <= max_dc + 1e-9
    mppt_low_ok = vmp_hot >= mppt_min - 1e-9
    mppt_high_ok = vmp_cold <= mppt_max + 1e-9
    current_ok = operating_current <= mppt_current + 1e-9
    isc_ok = short_circuit_current <= mppt_isc + 1e-9

    min_modules = max(1, _ceil(mppt_min / vmp_hot_module))
    max_modules = _floor(min(max_dc / voc_cold_module, mppt_max / vmp_cold_module))
    max_strings = _floor(min(mppt_current / imp, mppt_isc / isc_hot))

    fuse_required = strings >= 3
    fuse_min = 1.5 * isc
    fuse_max = min(2.4 * isc, p["module_max_fuse_a"])

    warnings = []
    if not voc_ok:
        warnings.append(
            "Voc ở nhiệt độ thấp nhất vượt điện áp DC tối đa: có thể làm hỏng inverter. Giảm số tấm trong chuỗi."
        )
    if not mppt_low_ok:
        warnings.append("Vmp lúc pin nóng thấp hơn dải MPPT. Tăng số tấm trong chuỗi.")
    if not mppt_high_ok:
        warnings.append("Vmp lúc pin lạnh cao hơn dải MPPT. Giảm số tấm trong chuỗi.")
    if not current_ok:
        warnings.append("Dòng làm việc vượt dòng tối đa của MPPT: inverter sẽ cắt giảm công suất. Giảm số chuỗi.")
    if not isc_ok:
        warnings.append("Dòng ngắn mạch vượt giới hạn của MPPT. Giảm số chuỗi.")
    if min_modules > max_modules:
        warnings.append("Không có số tấm mỗi chuỗi nào phù hợp với inverter này.")
    if fuse_required and fuse_min > fuse_max:
        warnings.append("Không có cỡ cầu chì chuỗi thỏa đồng thời 1,5·Isc và giới hạn cầu chì của tấm pin.")
    warnings.append("Đối chiếu thông số với datasheet tấm pin và inverter; chưa xét tấm hai mặt (bifacial).")

    return {
        "status": "success",
        "standard": SOLAR_BASIS["string"],
        "voc_cold_v": _round(voc_cold, 1),
        "vmp_hot_v": _round(vmp_hot, 1),
        "vmp_cold_v": _round(vmp_cold, 1),
        "operating_current_a": _round(operating_current, 2),
        "short_circuit_current_a": _round(short_circuit_current, 2),
        "voc_ok": voc_ok,
        "mppt_low_ok": mppt_low_ok,
        "mppt_high_ok": mppt_high_ok,
        "current_ok": current_ok,
        "isc_ok": isc_ok,
        "compliant": voc_ok and mppt_low_ok and mppt_high_ok and current_ok and isc_ok,
        "min_modules_per_string": min_modules,
        "max_modules_per_string": max_modules,
        "max_strings_per_mppt": max_strings,
        "fuse_required": fuse_required,
        "fuse_min_a": _round(fuse_min, 1),
        "fuse_max_a": _round(fuse_max, 1),
        "warnings": warnings,
    }


def dc_cable(p: dict[str, Any]) -> dict[str, Any]:
    current, voltage = p["current_a"], p["voltage_v"]
    length, size, limit = p["length_m"], p["cable_size_mm2"], p["max_drop_pct"]

    drop = 2 * length * current * RHO_CU / size
    drop_pct = drop / voltage * 100
    min_size = 2 * length * current * RHO_CU / (voltage * limit / 100)
    recommended = next((s for s in DC_CABLE_SIZES if s >= min_size - 1e-9), None)

    warnings = []
    if recommended is None:
        warnings.append("Vượt dải tiết diện của công cụ: chia nhỏ mạch hoặc nâng điện áp chuỗi.")
    warnings.append("Chỉ kiểm tra sụt áp. Chưa kiểm tra khả năng tải dòng của cáp PV theo nhiệt độ và cách lắp đặt.")

    return {
        "status": "success",
        "standard": SOLAR_BASIS["dc_cable"],
        "voltage_drop_v": _round(drop, 2),
        "voltage_drop_pct": _round(drop_pct, 2),
        "voltage_drop_limit_pct": limit,
        "compliant": drop_pct <= limit + 1e-9,
        "power_loss_w": _round(drop * current, 1),
        "min_size_calc_mm2": _round(min_size, 2),
        "recommended_size_mm2": recommended,
        "warnings": warnings,
    }


def battery(p: dict[str, Any]) -> dict[str, Any]:
    dod, eff = p["depth_of_discharge"], p["efficiency"]
    voltage, module_kwh = p["battery_voltage_v"], p["module_kwh"]
    peak = p["peak_load_kw"]

    required = p["daily_backup_kwh"] * p["autonomy_days"] / (dod * eff)
    by_energy = max(1, _ceil(required / module_kwh))
    by_power = max(1, _ceil(peak / p["module_max_kw"]))
    modules = max(by_energy, by_power)
    installed = modules * module_kwh

    warnings = []
    if by_power > by_energy:
        warnings.append("Số bộ pin do công suất đỉnh quyết định, không phải do dung lượng.")
    warnings.append(
        "Kiểm tra dòng sạc/xả, số bộ ghép song song tối đa và khả năng tương thích inverter theo nhà sản xuất."
    )

    return {
        "status": "success",
        "standard": SOLAR_BASIS["battery"],
        "required_capacity_kwh": _round(required, 2),
        "modules_by_energy": by_energy,
        "modules_by_power": by_power,
        "num_modules": modules,
        "installed_capacity_kwh": _round(installed, 2),
        "usable_energy_kwh": _round(installed * dod * eff, 2),
        "capacity_ah": _round(installed * 1000 / voltage, 0),
        "peak_discharge_current_a": _round(peak * 1000 / (voltage * eff), 1),
        "warnings": warnings,
    }


def payback(p: dict[str, Any]) -> dict[str, Any]:
    kwp, specific_yield = p["system_kwp"], p["specific_yield_kwh_kwp"]
    investment = p["investment_million_vnd"]
    export_price = p["export_price_vnd_kwh"]
    years = p["analysis_years"]

    om_cost = investment * p["om_pct_per_year"] / 100
    share = p["self_consumption_pct"] / 100
    output = kwp * specific_yield
    price = p["tariff_vnd_kwh"]
    cumulative = -investment
    payback_years = None
    total_yield = 0.0
    first_saving = 0.0
    for year in range(1, years + 1):
        # Triệu đồng mỗi năm.
        income = output * (share * price + (1 - share) * export_price) / 1e6
        net = income - om_cost
        if year == 1:
            first_saving = net
        if payback_years is None and net > 0 and cumulative + net >= 0:
            payback_years = year - 1 - cumulative / net
        cumulative += net
        total_yield += output
        output *= 1 - p["degradation_pct_per_year"] / 100
        price *= 1 + p["tariff_escalation_pct"] / 100

    warnings = []
    if payback_years is None:
        warnings.append("Chưa hoàn vốn trong thời gian phân tích.")
    warnings.append("Giá điện, giá bán điện dư và suất đầu tư do bạn nhập; kiểm tra quy định hiện hành.")
    warnings.append("Chưa tính chiết khấu dòng tiền, lãi vay, thuế và chi phí thay inverter hoặc pin.")

    return {
        "status": "success",
        "standard": SOLAR_BASIS["payback"],
        "first_year_yield_kwh": _round(kwp * specific_yield, 0),
        "total_yield_kwh": _round(total_yield, 0),
        "first_year_net_million_vnd": _round(first_saving, 2),
        "total_net_profit_million_vnd": _round(cumulative, 2),
        "payback_reached": payback_years is not None,
        "payback_years": None if payback_years is None else _round(payback_years, 1),
        "analysis_years": years,
        "warnings": warnings,
    }
