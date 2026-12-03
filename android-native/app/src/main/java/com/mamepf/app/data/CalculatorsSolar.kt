package com.mamepf.app.data

import com.mamepf.app.engine.SolarEngine
import com.mamepf.app.engine.formatG

private fun hinted(name: String, label: String, default: String, hint: String) = number(name, label, default, hint)

@Suppress("UNCHECKED_CAST")
private fun notes(d: Map<String, Any?>): List<String> = (d["warnings"] as? List<String>).orEmpty()

/** Số lớn (kWh, triệu đồng) hiển thị đủ chữ số, không chuyển sang dạng mũ. */
private fun whole(d: Map<String, Any?>, key: String): String = Math.round(num(d, key)).toString()

fun solarSpecs(engine: SolarEngine): List<CalcSpec> = listOf(
    CalcSpec(
        id = "solar-pv-sizing", title = "Công suất hệ pin mặt trời", standard = "Ước tính theo giờ nắng đỉnh",
        blurb = "Công suất kWp, số tấm pin, công suất inverter, diện tích mái và sản lượng dự kiến từ điện tiêu thụ.",
        fields = listOf(
            number("monthly_consumption_kwh", "Điện năng tiêu thụ E (kWh/tháng)", "600"),
            number("offset_pct", "Tỷ lệ muốn bù (%)", "80"),
            hinted("peak_sun_hours", "Giờ nắng đỉnh (h/ngày)", "4.2", "Lấy theo vị trí công trình (PVGIS, Global Solar Atlas)"),
            hinted("performance_ratio", "Hiệu suất hệ thống PR (0–1)", "0.78", "Gồm tổn thất nhiệt, bụi, cáp, inverter"),
            number("panel_wp", "Công suất tấm pin Pmax (Wp)", "580"),
            number("panel_area_m2", "Diện tích một tấm S (m²)", "2.58"),
            hinted("spacing_factor", "Hệ số chiếm mái", "1.3", "Tính cả lối đi và khoảng cách hàng"),
            hinted("available_area_m2", "Diện tích mái khả dụng S (m²)", "60", "Nhập 0 để bỏ qua"),
            number("dc_ac_ratio", "Tỷ lệ DC/AC", "1.2"),
        ),
        run = engine::pvSizing,
        view = { d ->
            ResultView(
                headline = Stat("Công suất lắp đặt P", fmt(d, "installed_kwp"), "kWp"),
                badge = if (flag(d, "area_checked")) Badge(flag(d, "area_ok"), if (flag(d, "area_ok")) "Mái đủ diện tích" else "Mái không đủ diện tích") else null,
                stats = listOfNotNull(
                    Stat("Số tấm pin", fmt(d, "num_panels"), "tấm"),
                    Stat("Công suất cần P", fmt(d, "required_kwp"), "kWp"),
                    Stat("Inverter gợi ý", fmt(d, "inverter_kw_ac"), "kW AC"),
                    Stat("Diện tích mái cần S", fmt(d, "roof_area_needed_m2"), "m²"),
                    if (d["max_panels_on_roof"] != null) Stat("Mái chứa tối đa", fmt(d, "max_panels_on_roof"), "tấm") else null,
                    Stat("Sản lượng ngày E", fmt(d, "daily_yield_kwh"), "kWh"),
                    Stat("Sản lượng tháng E", whole(d, "monthly_yield_kwh"), "kWh"),
                    Stat("Sản lượng năm E", whole(d, "annual_yield_kwh"), "kWh"),
                    Stat("Tỷ lệ đáp ứng tiêu thụ", fmt(d, "coverage_pct"), "%"),
                ),
                warnings = notes(d),
                note = d["standard"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "solar-string", title = "Ghép chuỗi pin – inverter", standard = "Tham khảo IEC 62548",
        blurb = "Kiểm tra số tấm mỗi chuỗi và số chuỗi mỗi MPPT theo điện áp, dòng ở nhiệt độ cực trị; gợi ý cầu chì chuỗi.",
        fields = listOf(
            number("module_voc_v", "Tấm pin: Voc (V)", "51.6"),
            number("module_vmp_v", "Tấm pin: Vmp (V)", "43.2"),
            number("module_isc_a", "Tấm pin: Isc (A)", "14.3"),
            number("module_imp_a", "Tấm pin: Imp (A)", "13.45"),
            number("voc_temp_coeff_pct", "Hệ số nhiệt Voc (%/°C)", "-0.25"),
            hinted("vmp_temp_coeff_pct", "Hệ số nhiệt Vmp (%/°C)", "-0.3", "Datasheet không ghi thì dùng hệ số Pmax"),
            number("isc_temp_coeff_pct", "Hệ số nhiệt Isc (%/°C)", "0.045"),
            number("module_max_fuse_a", "Cầu chì tối đa của tấm (A)", "30"),
            hinted("cell_temp_min_c", "Nhiệt độ pin thấp nhất Tmin (°C)", "10", "Vùng núi lạnh cần nhập thấp hơn"),
            number("cell_temp_max_c", "Nhiệt độ pin cao nhất Tmax (°C)", "70"),
            number("inverter_max_dc_v", "Inverter: điện áp DC tối đa Udc,max (V)", "1100"),
            number("mppt_min_v", "MPPT: điện áp nhỏ nhất Umin (V)", "200"),
            number("mppt_max_v", "MPPT: điện áp lớn nhất Umax (V)", "1000"),
            number("mppt_max_current_a", "MPPT: dòng làm việc tối đa Imax (A)", "32"),
            number("mppt_max_isc_a", "MPPT: dòng ngắn mạch tối đa Isc,max (A)", "40"),
            number("modules_per_string", "Số tấm mỗi chuỗi", "16"),
            number("strings_per_mppt", "Số chuỗi song song mỗi MPPT", "2"),
        ),
        run = engine::stringSizing,
        view = { d ->
            val minN = fmt(d, "min_modules_per_string")
            val maxN = fmt(d, "max_modules_per_string")
            val possible = num(d, "min_modules_per_string") <= num(d, "max_modules_per_string")
            ResultView(
                headline = Stat("Số tấm mỗi chuỗi phù hợp", if (possible) "$minN–$maxN" else "Không có", if (possible) "tấm" else null),
                badge = Badge(flag(d, "compliant"), if (flag(d, "compliant")) "Cấu hình đạt" else "Cấu hình không đạt"),
                stats = listOf(
                    Stat("Voc khi pin lạnh", fmt(d, "voc_cold_v"), "V"),
                    Stat("Vmp khi pin nóng", fmt(d, "vmp_hot_v"), "V"),
                    Stat("Vmp khi pin lạnh", fmt(d, "vmp_cold_v"), "V"),
                    Stat("Dòng làm việc I mỗi MPPT", fmt(d, "operating_current_a"), "A"),
                    Stat("Dòng ngắn mạch Isc mỗi MPPT", fmt(d, "short_circuit_current_a"), "A"),
                    Stat("Số chuỗi tối đa mỗi MPPT", fmt(d, "max_strings_per_mppt")),
                    Stat(
                        "Cầu chì chuỗi",
                        when {
                            !flag(d, "fuse_required") -> "Thường không cần (≤ 2 chuỗi)"
                            num(d, "fuse_min_a") > num(d, "fuse_max_a") -> "Không có cỡ phù hợp"
                            else -> "${fmt(d, "fuse_min_a")}–${fmt(d, "fuse_max_a")} A"
                        },
                    ),
                ),
                warnings = notes(d),
                note = d["standard"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "solar-dc-cable", title = "Cáp DC hệ pin mặt trời", standard = "Sụt áp DC",
        blurb = "Sụt áp, tổn hao và tiết diện tối thiểu của cáp đồng phía DC.",
        fields = listOf(
            number("current_a", "Dòng làm việc I (A)", "13.45"),
            number("voltage_v", "Điện áp làm việc của chuỗi U (V)", "691"),
            hinted("length_m", "Chiều dài một chiều L (m)", "30", "Công cụ tự tính cả dây dương và âm"),
            select(
                "cable_size_mm2", "Tiết diện cáp S (mm²)", "4",
                *listOf("2.5", "4", "6", "10", "16", "25", "35", "50", "70", "95").map { it to "$it mm²" }.toTypedArray(),
            ),
            number("max_drop_pct", "Sụt áp cho phép ΔUmax (%)", "1"),
        ),
        run = engine::dcCable,
        view = { d ->
            ResultView(
                headline = Stat("Sụt áp DC", "${fmt(d, "voltage_drop_pct")}%", "/ ${fmt(d, "voltage_drop_limit_pct")}%"),
                badge = Badge(flag(d, "compliant"), if (flag(d, "compliant")) "Trong giới hạn" else "Vượt giới hạn"),
                stats = listOf(
                    Stat("Sụt áp ΔU", fmt(d, "voltage_drop_v"), "V"),
                    Stat("Tổn hao công suất ΔP", fmt(d, "power_loss_w"), "W"),
                    Stat("Tiết diện tính toán tối thiểu S", fmt(d, "min_size_calc_mm2"), "mm²"),
                    Stat(
                        "Tiết diện chuẩn S đạt sụt áp",
                        (d["recommended_size_mm2"] as? Number)?.let { formatG(it.toDouble()) } ?: "Ngoài dải",
                        if (d["recommended_size_mm2"] != null) "mm²" else null,
                    ),
                ),
                warnings = notes(d),
                note = d["standard"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "solar-battery", title = "Pin lưu trữ", standard = "Cân bằng năng lượng",
        blurb = "Dung lượng và số bộ pin lưu trữ theo điện năng dự phòng và công suất đỉnh.",
        fields = listOf(
            number("daily_backup_kwh", "Điện năng dự phòng mỗi ngày E (kWh)", "10"),
            number("autonomy_days", "Số ngày tự chủ", "1"),
            hinted("depth_of_discharge", "Độ xả sâu DoD (0–1)", "0.9", "Theo datasheet bộ pin"),
            number("efficiency", "Hiệu suất xả và biến đổi η (0–1)", "0.92"),
            number("battery_voltage_v", "Điện áp hệ pin U (V)", "51.2"),
            number("module_kwh", "Dung lượng một bộ pin E (kWh)", "5.12"),
            number("module_max_kw", "Công suất xả liên tục một bộ P (kW)", "2.5"),
            number("peak_load_kw", "Công suất tải đỉnh Pmax (kW)", "5"),
        ),
        run = engine::battery,
        view = { d ->
            ResultView(
                headline = Stat("Số bộ pin", fmt(d, "num_modules"), "bộ"),
                stats = listOf(
                    Stat("Dung lượng lắp đặt E", fmt(d, "installed_capacity_kwh"), "kWh"),
                    Stat("Dung lượng cần E", fmt(d, "required_capacity_kwh"), "kWh"),
                    Stat("Điện năng dùng được E", fmt(d, "usable_energy_kwh"), "kWh"),
                    Stat("Dung lượng quy đổi C", whole(d, "capacity_ah"), "Ah"),
                    Stat("Dòng xả I ở tải đỉnh", fmt(d, "peak_discharge_current_a"), "A"),
                    Stat("Số bộ theo dung lượng", fmt(d, "modules_by_energy")),
                    Stat("Số bộ theo công suất", fmt(d, "modules_by_power")),
                ),
                warnings = notes(d),
                note = d["standard"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "solar-payback", title = "Hoàn vốn điện mặt trời", standard = "Hoàn vốn giản đơn",
        blurb = "Thời gian hoàn vốn và lợi nhuận cộng dồn từ sản lượng, giá điện và vốn đầu tư bạn nhập.",
        fields = listOf(
            number("system_kwp", "Công suất hệ P (kWp)", "10"),
            hinted("specific_yield_kwh_kwp", "Sản lượng riêng (kWh/kWp/năm)", "1300", "Lấy theo vị trí công trình"),
            number("investment_million_vnd", "Vốn đầu tư (triệu đồng)", "110"),
            number("self_consumption_pct", "Tỷ lệ tự dùng (%)", "80"),
            hinted("tariff_vnd_kwh", "Giá điện mua lưới (đồng/kWh)", "2500", "Số ví dụ: nhập đúng giá bạn đang trả"),
            hinted("export_price_vnd_kwh", "Giá bán điện dư (đồng/kWh)", "0", "Để 0 nếu không bán"),
            number("om_pct_per_year", "Vận hành, bảo trì (% vốn/năm)", "1"),
            number("degradation_pct_per_year", "Suy giảm sản lượng (%/năm)", "0.5"),
            number("tariff_escalation_pct", "Giá điện tăng (%/năm)", "3"),
            number("analysis_years", "Số năm phân tích", "25"),
        ),
        run = engine::payback,
        view = { d ->
            val years = (d["payback_years"] as? Number)?.let { formatG(it.toDouble()) }
            ResultView(
                headline = Stat("Thời gian hoàn vốn T", years ?: "Chưa hoàn vốn", if (years != null) "năm" else null),
                badge = Badge(
                    flag(d, "payback_reached"),
                    if (flag(d, "payback_reached")) "Hoàn vốn trong ${fmt(d, "analysis_years")} năm" else "Chưa hoàn vốn trong ${fmt(d, "analysis_years")} năm",
                ),
                stats = listOf(
                    Stat("Sản lượng năm đầu E", whole(d, "first_year_yield_kwh"), "kWh"),
                    Stat("Lợi ích ròng năm đầu", fmt(d, "first_year_net_million_vnd"), "triệu đồng"),
                    Stat("Tổng sản lượng E", whole(d, "total_yield_kwh"), "kWh"),
                    Stat("Lãi cộng dồn sau khi trừ vốn", fmt(d, "total_net_profit_million_vnd"), "triệu đồng"),
                ),
                warnings = notes(d),
                note = d["standard"] as? String,
            )
        },
    ),
)
