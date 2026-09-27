"""Preliminary TCVN cable/CB coordination. Checks are explicit, never certification."""

import math

from backend.adapters.vietnam.electrical_adapter import (
    MULTICORE_METHODS,
    SINGLE_CORE_METHODS,
    VietnamElectricalAdapter,
)
from backend.models.vietnam import VietnamSizingRequest

DEFAULT_RHO = {
    "PVC_CU": 0.0225, "XLPE_CU": 0.0237,
    "PVC_AL": 0.0369, "XLPE_AL": 0.0389,
}


def calculate_vietnam_sizing(inp: VietnamSizingRequest) -> dict:
    adapter = VietnamElectricalAdapter()
    data = adapter.data
    loaded = 2 if inp.phases == 1 else 3
    table = adapter.rating_table(inp.cable_type, loaded, inp.installation_method)
    ca, tabulated_temp = adapter.ambient_factor(inp.cable_type, inp.ambient_temp_c, inp.installation_method)
    cg = adapter.grouping_factor(inp.num_grouped_circuits, inp.installation_method)
    method = inp.installation_method
    ground = method in ("D1", "D2")
    free_air = method in data["free_air_columns"]
    single_core = method in SINGLE_CORE_METHODS
    source = data["free_air_sources"][inp.cable_type] if free_air else table
    column = data["free_air_columns"][method][str(loaded)] if free_air else data["method_columns"][method]
    grouping_source = data["ground_grouping"].get(method, {"reference": "B.52.17 hàng 1", "pdf_page": 59})
    runs = inp.parallel_runs

    phase_factor = 1 if inp.phases == 1 else math.sqrt(3)
    ib = inp.load_kw * 1000 * inp.demand_factor / (phase_factor * inp.voltage_v * inp.power_factor)

    # Harmonic reduction, Bảng E.52.1 (Phụ lục E — qui định): cáp bốn/năm lõi với trung tính cùng tiết diện pha.
    hf = 1.0
    harmonic_basis = None
    neutral_current = None
    if inp.third_harmonic_pct is not None and inp.third_harmonic_pct > 0:
        if method not in MULTICORE_METHODS:
            raise ValueError("Bảng E.52.1 chỉ áp dụng cho cáp bốn lõi/năm lõi; cáp một lõi (F/G) cần chọn riêng theo dòng trung tính.")
        band = adapter.harmonic_reduction(inp.third_harmonic_pct)
        hf = float(band["factor"])
        harmonic_basis = band["basis"]
        if harmonic_basis == "neutral":
            neutral_current = ib * 3 * inp.third_harmonic_pct / 100
    basis_current = neutral_current if harmonic_basis == "neutral" else ib
    required_current = basis_current

    nominal = inp.breaker_rating_a
    if nominal is None:
        nominal = next((float(x) for x in data["breaker_ratings_a"] if x >= ib), None)
    i2 = None if nominal is None or inp.breaker_i2_factor is None else nominal * inp.breaker_i2_factor
    reference_limit = 3.0 if inp.circuit_type == "lighting" else 5.0
    limit = inp.max_voltage_drop_pct if inp.max_voltage_drop_pct is not None else reference_limit
    if limit > reference_limit:
        raise ValueError(f"Giới hạn dự án không được lớn hơn {reference_limit}% trong phạm vi nguồn hạ áp công cộng.")
    rho = inp.resistivity_ohm_mm2_m if inp.resistivity_ohm_mm2_m is not None else DEFAULT_RHO[inp.cable_type]
    sin_phi = math.sqrt(max(0, 1 - inp.power_factor**2))
    vd_multiplier = 2 if inp.phases == 1 else math.sqrt(3)
    min_size = adapter.min_phase_size(inp.cable_type)

    candidates = []
    for size, rating in zip(data["sizes_mm2"], table[inp.installation_method], strict=True):
        if rating is None or size < min_size:
            continue
        iz = rating * ca * cg * hf  # khả năng mang dòng mỗi tuyến, sau hiệu chỉnh
        per_run = ib / runs
        vd_v = vd_multiplier * per_run * inp.cable_length_m * (
            rho / size * inp.power_factor + inp.reactance_ohm_km / 1000 * sin_phi
        )
        vd_pct = 100 * vd_v / inp.voltage_v
        iz_total = iz * runs
        current_ok = nominal is not None and ib <= nominal <= iz_total and iz_total >= required_current
        i2_ok = None if i2 is None else i2 <= 1.45 * iz_total
        drop_ok = vd_pct + inp.upstream_voltage_drop_pct <= limit
        candidates.append({
            "size_mm2": size, "tabulated_rating_a": rating, "iz_a": iz,
            "voltage_drop_v": vd_v, "voltage_drop_pct": vd_pct,
            "total_voltage_drop_pct": vd_pct + inp.upstream_voltage_drop_pct,
            "current_pass": current_ok, "i2_pass": i2_ok, "voltage_drop_pass": drop_ok,
        })
    selected = next((c for c in candidates if c["current_pass"] and c["i2_pass"] is not False and c["voltage_drop_pass"]), None)
    # Expose the largest tested candidate only as a diagnostic when no solution exists.
    evaluated = selected or candidates[-1]

    def check(key, title, passed, reference, detail):
        return {"id": key, "title": title, "status": "not_checked" if passed is None else ("pass" if passed else "fail"), "reference": reference, "detail": detail}

    breaking_ok = None
    if inp.fault_current_ka is not None and inp.breaking_capacity_ka is not None:
        breaking_ok = inp.breaking_capacity_ka >= inp.fault_current_ka

    # Kiểm tra đoạn nhiệt I²t theo TCVN 7447-4-43:2010, 434.5.2 và Bảng 43A.
    k_data = adapter.support("tcvn_7447_4_43.json")
    thermal_ok = None
    thermal_min_size = None
    if inp.fault_current_ka is not None and inp.protection_trip_time_s is not None:
        k_value = k_data["fault_k_values"]["values"][inp.cable_type]
        thermal_min_size = inp.fault_current_ka * 1000 * math.sqrt(inp.protection_trip_time_s) / k_value
        if selected is not None:
            thermal_ok = selected["size_mm2"] >= thermal_min_size

    # Bảo vệ chống điện giật theo TCVN 7447-4-41:2010 (Bảng 41.1, 411.4.4, 411.5.3).
    shock_data = adapter.support("tcvn_7447_4_41.json")
    u0 = inp.voltage_v if inp.phases == 1 else inp.voltage_v / math.sqrt(3)
    required_time = None
    shock_ok = None
    if inp.earthing_system is not None:
        system = inp.earthing_system
        times = shock_data["disconnection_times"]
        nominal_is_final = inp.circuit_role == "final" and (nominal is None or nominal <= times["final_circuit_max_a"])
        if nominal_is_final:
            band = next(b for b in times["ac_by_u0"][system] if u0 > b["u0_min_v"] and (b["u0_max_v"] is None or u0 <= b["u0_max_v"]))
            required_time = float(band["seconds"])
        else:
            required_time = float(times["distribution_seconds"][system])
        if system == "TN":
            ia = inp.rcd_idn_ma / 1000 if inp.rcd_idn_ma is not None else inp.protection_ia_a
            if ia is not None and inp.fault_loop_zs_ohm is not None:
                shock_ok = inp.fault_loop_zs_ohm * ia <= u0
        else:
            if inp.earth_resistance_ra_ohm is not None and inp.rcd_idn_ma is not None:
                shock_ok = inp.earth_resistance_ra_ohm * (inp.rcd_idn_ma / 1000) <= 50

    # Tiết diện PE theo TCVN 7447-5-54:2015 (Bảng 54.2; 543.1.2; Bảng A.54.4).
    pe_data = adapter.support("tcvn_7447_5_54.json")
    pe_ok = None
    pe_required = None
    if inp.pe_size_mm2 is not None and selected is not None:
        phase_size = selected["size_mm2"]
        if phase_size <= 16:
            pe_required = phase_size
        elif phase_size <= 35:
            pe_required = 16.0
        else:
            pe_required = phase_size / 2
        if inp.fault_current_ka is not None and inp.protection_trip_time_s is not None:
            k_pe = pe_data["pe_k_values_same_insulation"]["values"][inp.cable_type]
            pe_required = max(pe_required, inp.fault_current_ka * 1000 * math.sqrt(inp.protection_trip_time_s) / k_pe)
        pe_ok = inp.pe_size_mm2 >= pe_required

    checks = [
        check("current", "Phối hợp dòng tải, CB và dây", evaluated["current_pass"], "TCVN 7447-4-43:2010, 433.1", "Ib ≤ In ≤ Iz"),
        check("overload", "Tác động bảo vệ quá tải", evaluated["i2_pass"], "TCVN 7447-4-43:2010, 433.1", "I2 ≤ 1,45 × Iz; cần hệ số I2/In từ dữ liệu thiết bị."),
        check("voltage_drop", "Sụt áp toàn tuyến", evaluated["voltage_drop_pass"], "TCVN 7447-5-52:2010, Phụ lục G (tham khảo)", "Sụt áp đoạn đang tính + sụt áp phía trước ≤ giới hạn dự án."),
        check("breaking", "Khả năng cắt tại điểm đặt CB", breaking_ok, "TCVN 7447-4-43:2010, 434.5.1", "Khả năng cắt khai báo ≥ dòng ngắn mạch dự kiến tại CB; đúng điện áp sử dụng, chưa xét bảo vệ dự phòng."),
        check(
            "thermal_fault", "Chịu nhiệt ngắn mạch của dây", thermal_ok, "TCVN 7447-4-43:2010, 434.5.2; Bảng 43A",
            None if thermal_min_size is None
            else f"S ≥ I·√t / k = {thermal_min_size:.1f} mm² (k = {k_data['fault_k_values']['values'][inp.cable_type]}). Dưới 0,1 s phải đối chiếu I²t cho qua của thiết bị."
        ),
        check(
            "pe_size", "Tiết diện dây bảo vệ PE", pe_ok, "TCVN 7447-5-54:2015, Bảng 54.2; 543.1.2; Bảng A.54.4",
            None if pe_required is None
            else f"PE tối thiểu {pe_required:.1f} mm² (cùng vật liệu với dây pha, theo Bảng 54.2" + (", kèm công thức 543.1.2" if inp.fault_current_ka is not None and inp.protection_trip_time_s is not None else "") + ")."
        ),
        check(
            "shock", "Thời gian cắt khi chạm chập", shock_ok, "TCVN 7447-4-41:2010, Bảng 41.1; 411.4.4; 411.5.3",
            None if required_time is None
            else f"Hệ {inp.earthing_system}, U0 = {u0:.0f} V, thời gian ngắt yêu cầu ≤ {required_time:g} s. "
            + ("TN: kiểm tra Zs × Ia ≤ U0." if inp.earthing_system == "TN" else "TT: kiểm tra RA × IΔn ≤ 50 V.")
            + " Ổ cắm ≤ 20 A dùng chung cần RCD ≤ 30 mA theo 415.1."
        ),
    ]
    warnings = []
    if selected is None:
        warnings.append("Không tìm được dây thỏa các điều kiện trong dải hỗ trợ. Kiểm tra tải, CB, cách lắp và chiều dài.")
    if breaking_ok is False:
        warnings.append("Khả năng cắt đã nhập nhỏ hơn dòng ngắn mạch dự kiến. Cần chọn lại CB.")
    if tabulated_temp != inp.ambient_temp_c:
        warnings.append(f"Nhiệt độ {inp.ambient_temp_c:g} °C dùng hệ số tại mốc cao hơn {tabulated_temp:g} °C để bảo thủ.")
    if inp.cable_type.endswith("_AL"):
        warnings.append("Nhôm: tiết diện tối thiểu 10 mm² cho mạch động lực/chiếu sáng theo Bảng 52.2 (524.1).")
    if runs > 1:
        warnings.append("Tuyến song song: các tuyến phải cùng vật liệu, tiết diện, chiều dài xấp xỉ và không có nhánh dọc tuyến (523.7); nhóm cách lắp cần tính cả các tuyến này khi nhóm mạch.")
        if single_core and selected is not None:
            limit_single = 50 if inp.cable_type.endswith("_CU") else 70
            if selected["size_mm2"] > limit_single:
                warnings.append(f"Cáp một lõi song song trên {limit_single} mm² ({'đồng' if limit_single == 50 else 'nhôm'}) cần cấu hình cụ thể theo Phụ lục H và xem xét đặc biệt để chia dòng đều (523.7).")
    if harmonic_basis == "neutral":
        warnings.append("Hài bậc ba trên 33%: dây được chọn theo dòng trung tính; thiết bị bảo vệ cần phát hiện quá tải trên dây trung tính theo 431.2.3 của TCVN 7447-4-43:2010.")
    if harmonic_basis == "phase" and inp.third_harmonic_pct is not None and inp.third_harmonic_pct >= 15:
        warnings.append("Hài bậc ba 15–33%: hệ số suy giảm 0,86 theo Bảng E.52.1; dây trung tính cần cùng tiết diện với dây pha theo 524.2.1.")
    if inp.earthing_system == "TT" and inp.pe_size_mm2 is not None:
        pe_cap = pe_data["tt_pe_maximum"]["copper_mm2"] if inp.cable_type.endswith("_CU") else pe_data["tt_pe_maximum"]["aluminium_mm2"]
        if inp.pe_size_mm2 > pe_cap:
            warnings.append(f"Hệ TT với điện cực đất độc lập: PE không vượt quá {pe_cap} mm² ({'đồng' if pe_cap == 25 else 'nhôm'}) theo 543.1.1 của TCVN 7447-5-54:2015.")
    if inp.circuit_role == "final" and nominal is not None and nominal > 32:
        warnings.append("Mạch cuối trên 32 A dùng thời gian ngắt của mạch phân phối (411.3.2.3/411.3.2.4).")
    assumptions = [
        f"Nguồn hạ áp công cộng, {inp.voltage_v:g} V; điện áp là pha–trung tính cho 1 pha, dây–dây cho 3 pha.",
        f"{loaded} dây mang tải, tải xoay chiều hình sin có cosφ trễ; ba pha cân bằng, chưa xét sóng hài."
        if inp.third_harmonic_pct is None else
        f"Hài bậc ba {inp.third_harmonic_pct:g}% theo Bảng E.52.1: hệ số suy giảm {hf:g}, chọn trên dòng {'trung tính' if harmonic_basis == 'neutral' else 'pha'}.",
        "Chiều dài nhập là một chiều. " + data["method_notes"][method],
        f"Điện trở suất dùng tính sụt áp: {rho:g} Ω·mm²/m; điện kháng: {inp.reactance_ohm_km:g} Ω/km, là giả thiết có thể thay bằng dữ liệu cáp.",
        "Mặc định rho PVC theo Phụ lục G; rho XLPE và điện kháng theo Schneider EIG; nhôm lấy theo tỉ lệ 1,64 lần đồng của cùng nguồn. Không tự thay hệ số đang khác nhau giữa các nguồn.",
        "Dòng CB là In hoặc giá trị chỉnh định tương ứng. Dãy tự chọn là dãy ứng viên, chưa chọn mã thiết bị/hãng.",
        "Giới hạn sụt áp 3% chiếu sáng / 5% tải khác cho toàn tuyến nguồn công cộng; không áp dụng phần tăng thêm cho đường dài.",
        "Kết quả chưa kiểm tra đầy đủ TCVN; cần xử lý các mục chưa kiểm tra trước khi chốt thiết kế.",
    ]
    known_pass = selected is not None and not any(c["status"] == "fail" for c in checks)
    sources = [
        {"title": f"{data['standard']} — {source['table']}, cột {column}", "url": data["source_url"], "pdf_page": source["pdf_page"]},
        {"title": "TCVN 7447-5-52:2010 — " + ("B.52.15 (nhiệt độ đất); B.52.16 (đất 2,5 K·m/W)" if ground else "B.52.14 (nhiệt độ)"), "url": data["source_url"], "pdf_page": 58 if ground else 57},
        {"title": "TCVN 7447-5-52:2010 — " + (f"B.52.17 hàng 1 (nhóm {inp.num_grouped_circuits} mạch)" if free_air and inp.num_grouped_circuits > 1 and not method.startswith("G") else grouping_source["reference"] if not free_air else "B.52.1; một mạch độc lập"), "url": data["source_url"], "pdf_page": 59 if free_air and inp.num_grouped_circuits > 1 and not method.startswith("G") else (44 if free_air else grouping_source["pdf_page"])},
        {"title": "TCVN 7447-5-52:2010 — Phụ lục G (sụt áp)", "url": data["source_url"], "pdf_page": 79},
        {"title": "TCVN 7447-4-43:2010 — 433.1, 434.5", "url": k_data["source_url"], "pdf_page": 11},
        {"title": "Schneider Electric EIG — giả thiết R/X cho sụt áp", "url": "https://www.electrical-installation.org/enwiki/Calculation_of_voltage_drop_in_steady_load_conditions", "pdf_page": None},
    ]
    if inp.cable_type.endswith("_AL"):
        sources.append({"title": "TCVN 7447-5-52:2010 — Bảng 52.2 (tiết diện nhỏ nhất, 524.1)", "url": data["source_url"], "pdf_page": data["min_phase_size_mm2"]["pdf_page"]})
    if runs > 1:
        sources.append({"title": "TCVN 7447-5-52:2010 — 523.7 (ruột dẫn song song); Phụ lục H (cấu hình)", "url": data["source_url"], "pdf_page": 19})
    if harmonic_basis is not None:
        sources.append({"title": "TCVN 7447-5-52:2010 — Bảng E.52.1 (hệ số suy giảm dòng hài)", "url": data["source_url"], "pdf_page": data["harmonic_reduction"]["pdf_page"]})
    if thermal_min_size is not None:
        sources.append({"title": "TCVN 7447-4-43:2010 — Bảng 43A (giá trị k dùng cho dây dẫn)", "url": k_data["source_url"], "pdf_page": k_data["fault_k_values"]["pdf_page"]})
    if required_time is not None:
        sources.append({"title": "TCVN 7447-4-41:2010 — Bảng 41.1; 411.3.2; 411.4.4; 411.5.3", "url": shock_data["source_url"], "pdf_page": shock_data["disconnection_times"]["pdf_page"]})
    if inp.pe_size_mm2 is not None:
        sources.append({"title": "TCVN 7447-5-54:2015 — Bảng 54.2; 543.1.2; Bảng A.54.4", "url": pe_data["source_url"], "pdf_page": pe_data["pe_size_rule"]["pdf_page"]})
    return {
        "status": "preliminary" if known_pass else "failed",
        "data_version": data["version"], "region": "vietnam", "inputs": inp.model_dump(),
        "design_current_a": ib, "loaded_conductors": loaded,
        "parallel_runs": runs, "per_run_current_a": ib / runs,
        "harmonic_factor": hf, "harmonic_basis": harmonic_basis, "neutral_current_a": neutral_current,
        "breaker_rating_a": nominal, "breaker_i2_a": i2,
        "ca_factor": ca, "cg_factor": cg, "ambient_lookup_c": tabulated_temp,
        "resistivity_ohm_mm2_m": rho, "voltage_drop_limit_pct": limit,
        "thermal_min_size_mm2": thermal_min_size, "pe_required_mm2": pe_required,
        "required_disconnection_s": required_time, "u0_v": u0,
        "selected_cable": selected, "largest_candidate": candidates[-1] if selected is None else None,
        "checks": checks, "warnings": warnings, "assumptions": assumptions,
        "sources": sources,
    }
