package com.mamepf.app.data

import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine

private fun noteOf(d: Map<String, Any?>, key: String): String? = d[key] as? String

private val CABLE_TYPES = listOf(
    Opt("XLPE_CU", "Cáp đồng XLPE (90 °C)"), Opt("PVC_CU", "Cáp đồng PVC (70 °C)"), Opt("XLPE_AL", "Cáp nhôm XLPE"),
)

/** International cable sizing: installation methods depend on the region and cable type. */
fun cableSizingSpec(engine: ElectricalEngine): CalcSpec = CalcSpec(
    id = "cable-sizing", title = "Tiết diện cáp (quốc tế)", standard = "BS 7671 / IEC 60364 / IS 3961 / AS 3008",
    blurb = "Dòng tải lâu dài, hệ số giảm định mức, sụt áp và thiết bị bảo vệ theo BS 7671 / IEC 60364 / IS 3961 / AS 3008.",
    fields = listOf(
        REGION_FIELD,
        number("load_kw", "Tải (kW)", "45"),
        number("power_factor", "Hệ số công suất", "0.85"),
        PHASES_FIELD,
        number("cable_length_m", "Chiều dài (m)", "80"),
        FieldSpec("cable_type", "Loại cáp", FieldType.SELECT, "XLPE_CU", CABLE_TYPES),
        FieldSpec(
            "installation_method", "Cách lắp đặt", FieldType.SELECT, "C",
            optionsFor = { v -> engine.installationMethods(v["region"] ?: "vietnam", v["cable_type"] ?: "XLPE_CU").map { Opt(it.first, it.second) } },
        ),
        number("ambient_temp_c", "Môi trường (°C)", "40"),
        number("num_grouped_circuits", "Số mạch xếp chung", "1"),
        select("circuit_type", "Loại mạch", "power", "power" to "Động lực", "lighting" to "Chiếu sáng"),
    ),
    run = engine::cableSizing,
    view = { d ->
        @Suppress("UNCHECKED_CAST")
        val warnings = (d["warnings"] as? List<String>).orEmpty().map { it.replaceFirst(Regex("^⚠️\\s*"), "") }
        val ok = flag(d, "overall_compliant")
        ResultView(
            headline = Stat("Cáp khuyến nghị", fmt(d, "selected_size_mm2"), "mm²"),
            badge = Badge(ok, if (ok) "Tuân thủ" else "Không tuân thủ"),
            stats = listOf(
                Stat("Dòng thiết kế Ib", fmt(d, "design_current_ib_a"), "A"), Stat("Dòng định mức đã giảm Iz", fmt(d, "derated_rating_iz_a"), "A"),
                Stat("Điện áp nguồn", fmt(d, "supply_voltage_v"), "V"), Stat("Ca × Cg", "${fmt(d, "ca_factor")} × ${fmt(d, "cg_factor")}"),
                Stat("Sụt áp", "${fmt(d, "voltage_drop_pct")}%", "/ ${fmt(d, "voltage_drop_limit_pct")}%"),
                Stat("Thiết bị bảo vệ", fmt(d, "protection_device_a"), "A"),
            ),
            warnings = warnings,
            note = listOfNotNull(noteOf(d, "cable_type_description"), "${d["standard"]} · ${d["authority"]}").joinToString("\n"),
        )
    },
)

private val ORIENTATIONS = listOf(
    "N" to "Bắc (N)", "NE" to "Đông Bắc (NE)", "E" to "Đông (E)", "SE" to "Đông Nam (SE)",
    "S" to "Nam (S)", "SW" to "Tây Nam (SW)", "W" to "Tây (W)", "NW" to "Tây Bắc (NW)",
)

private val LOAD_LABELS = mapOf(
    "solar_gain" to "Bức xạ mặt trời", "conduction_glass" to "Truyền nhiệt qua kính", "conduction_wall" to "Truyền nhiệt qua tường",
    "conduction_roof" to "Truyền nhiệt qua mái", "occupants" to "Người", "lighting" to "Chiếu sáng", "equipment" to "Thiết bị", "ventilation" to "Thông gió",
)

fun mechanicalSpecs(engine: MechanicalEngine): List<CalcSpec> = listOf(
    CalcSpec(
        id = "cooling-load", title = "Tải lạnh", standard = "TCVN 5687:2024 / QCVN 02 / ASHRAE",
        blurb = "Tải lạnh theo phương pháp cân bằng nhiệt rút gọn, gồm bức xạ mặt trời, vỏ công trình, nguồn nhiệt trong nhà và thông gió (ASHRAE / CIBSE).",
        fields = listOf(
            REGION_FIELD, text("zone_name", "Tên khu vực", "Văn phòng mở"),
            number("floor_area_m2", "Diện tích sàn (m²)", "200"), number("glass_area_m2", "Diện tích kính (m²)", "40"),
            select("glass_orientation", "Hướng kính", "W", *ORIENTATIONS.toTypedArray()),
            number("occupancy", "Số người", "20"), number("cop", "COP chiller", "3"),
            number("equipment_w_m2", "Thiết bị (W/m²)", "20"), number("lighting_w_m2", "Chiếu sáng (W/m²)", "10"),
        ),
        run = engine::coolingLoad,
        view = { d ->
            @Suppress("UNCHECKED_CAST")
            val parts = (d["load_breakdown_w"] as? Map<String, Any?>).orEmpty()
            ResultView(
                headline = Stat("Tổng tải lạnh", fmt(d, "total_cooling_kw"), "kW"),
                stats = listOf(
                    Stat("Ngoài trời / Trong nhà", "${fmt(d, "outdoor_db_c")} / ${fmt(d, "indoor_db_c")}", "°C"),
                    Stat("Công suất chiller", fmt(d, "chiller_power_kw"), "kW"), Stat("Gió cấp", fmt(d, "supply_airflow_l_s"), "L/s"),
                    Stat("Số lần trao đổi gió", fmt(d, "room_air_changes_per_hour"), "ACH"), Stat("Tải lạnh (TR)", fmt(d, "total_cooling_tr"), "TR"),
                    Stat("Mật độ tải", fmt(d, "cooling_w_per_m2"), "W/m²"),
                ),
                breakdownTitle = "Phân tích tải",
                breakdown = parts.map { (k, v) -> (LOAD_LABELS[k] ?: k.replace('_', ' ')) to ((v as? Number)?.toDouble() ?: 0.0) },
                note = noteOf(d, "standard_reference"),
            )
        },
    ),
    CalcSpec(
        id = "duct-sizing", title = "Chọn tiết diện ống gió", standard = "TCVN 5687:2024 / ASHRAE",
        blurb = "Chọn tiết diện ống gió theo phương pháp ma sát đơn vị, có giới hạn vận tốc và gradient áp suất tương ứng.",
        fields = listOf(
            REGION_FIELD, number("airflow_l_s", "Lưu lượng gió (L/s)", "500"),
            select("duct_type", "Loại ống gió", "rectangular", "rectangular" to "Chữ nhật", "circular" to "Tròn"),
            number("max_velocity_m_s", "Vận tốc tối đa (m/s)", "8"), number("friction_rate_pa_m", "Ma sát đơn vị (Pa/m)", "0.8"),
        ),
        run = engine::ductSizing,
        view = { d ->
            ResultView(
                headline = Stat(
                    "Kích thước ống gió",
                    if (d["duct_type"] == "circular") "Ø${fmt(d, "diameter_mm")}" else "${fmt(d, "width_mm")}×${fmt(d, "height_mm")}", "mm",
                ),
                stats = listOf(
                    Stat("Vận tốc", fmt(d, "velocity_m_s"), "m/s"), Stat("Đường kính tương đương", fmt(d, "hydraulic_diameter_mm"), "mm"),
                    Stat("Sụt áp suất", fmt(d, "pressure_drop_pa_m"), "Pa/m"), Stat("Diện tích ống", fmt(d, "duct_area_m2"), "m²"),
                ),
                warnings = listOfNotNull(noteOf(d, "note")?.takeIf { it.isNotBlank() }),
                note = noteOf(d, "standard"),
            )
        },
    ),
    CalcSpec(
        id = "heating-load", title = "Tải sưởi", standard = "TCVN 5687:2024 / EN 12831",
        blurb = "Tải sưởi không gian từ tổn thất nhiệt vỏ công trình và thông gió tự nhiên chênh lệch nhiệt độ thiết kế.",
        fields = listOf(
            REGION_FIELD, number("floor_area_m2", "Diện tích sàn (m²)", "100"), number("wall_area_m2", "Diện tích tường (m²)", "80"),
            number("wall_u_value", "U tường (W/m²K)", "0.3"), number("roof_area_m2", "Diện tích mái (m²)", "100"),
            number("roof_u_value", "U mái (W/m²K)", "0.2"), number("window_area_m2", "Diện tích cửa sổ (m²)", "20"),
            number("window_u_value", "U cửa sổ (W/m²K)", "1.4"), number("infiltration_ach", "Thâm nhập (ACH)", "0.5"),
            number("outdoor_design_temp_c", "Nhiệt độ thiết kế ngoài (°C)", "-5"), number("indoor_design_temp_c", "Nhiệt độ thiết kế trong (°C)", "21"),
        ),
        run = engine::heatingLoad,
        view = { d ->
            ResultView(
                headline = Stat("Tải sưởi", fmt(d, "total_heat_loss_kw"), "kW"),
                stats = listOf(
                    Stat("Tổng tổn thất", fmt(d, "total_heat_loss_w"), "W"), Stat("Mỗi m²", fmt(d, "heat_load_w_per_m2"), "W/m²"),
                    Stat("Tổn thất qua vỏ", fmt(d, "fabric_heat_loss_w"), "W"), Stat("Tổn thất thông gió tự nhiên", fmt(d, "infiltration_heat_loss_w"), "W"),
                    Stat("ΔT", fmt(d, "delta_t_k"), "K"),
                ),
                note = noteOf(d, "standard"),
            )
        },
    ),
    CalcSpec(
        id = "ventilation", title = "Thông gió", standard = "TCVN 5687:2024 / ASHRAE 62.1",
        blurb = "Nhu cầu gió tươi và gió cấp theo số người, số lần trao đổi gió hoặc diện tích sàn.",
        fields = listOf(
            REGION_FIELD, number("floor_area_m2", "Diện tích sàn (m²)", "200"), number("height_m", "Chiều cao (m)", "3"),
            number("occupancy", "Số người", "20"),
            select("fresh_air_method", "Phương pháp", "occupancy", "occupancy" to "Theo người", "ach" to "Số lần trao đổi gió", "area" to "Theo m²"),
            number("fresh_air_l_s_person", "Gió tươi (L/s·người)", "10"), number("cooling_load_kw", "Tải lạnh (kW)", "10"),
        ),
        run = engine::ventilation,
        view = { d ->
            ResultView(
                headline = Stat("Gió tươi", fmt(d, "fresh_air_l_s"), "L/s"),
                stats = listOf(
                    Stat("Gió tươi", fmt(d, "fresh_air_m3_h"), "m³/h"), Stat("Số lần trao đổi gió", fmt(d, "ach_achieved"), "ACH"),
                    Stat("Tổng gió cấp", fmt(d, "total_supply_air_m3_h"), "m³/h"), Stat("Theo người", fmt(d, "fresh_air_l_s_person"), "L/s"),
                ),
                note = noteOf(d, "method_description"),
            )
        },
    ),
)

private fun complianceNotes(d: Map<String, Any?>): List<String> =
    (d["compliance_checks"] as? List<*>).orEmpty().mapNotNull { c ->
        val o = c as? Map<*, *> ?: return@mapNotNull null
        if (o["status"].toString().uppercase() == "PASS") null else "${o["check"]}: ${o["actual"]} (yêu cầu ${o["required"]}) — ${o["status"]}"
    }

fun plumbingSpecs(engine: PlumbingEngine): List<CalcSpec> = listOf(
    CalcSpec(
        id = "pipe-sizing", title = "Chọn tiết diện ống nước", standard = "TCVN 4513:1988 / BS EN 806",
        blurb = "Chọn cỡ ống nước theo đơn vị phụ tải (fixture units), có giới hạn vận tốc.",
        fields = listOf(
            REGION_FIELD, number("flow_units", "Đơn vị phụ tải", "40"),
            select("system", "Hệ thống", "CWDS", "CWDS" to "Nước lạnh", "DHWS" to "Nước nóng"),
            select("pipe_material", "Vật liệu", "copper", "copper" to "Đồng", "pvc" to "PVC", "ppr" to "PPR", "gi" to "Thép mạ kẽm (GI)", "hdpe" to "HDPE"),
            number("max_velocity_m_s", "Vận tốc tối đa (m/s)", "2"),
        ),
        run = engine::pipeSizing,
        view = { d ->
            ResultView(
                headline = Stat("Cỡ ống", "DN${fmt(d, "pipe_nominal_dn")}", "(${fmt(d, "pipe_diameter_mm")} mm)"),
                stats = listOf(
                    Stat("Lưu lượng", fmt(d, "flow_rate_l_s"), "L/s"), Stat("Vận tốc", fmt(d, "velocity_m_s"), "m/s"),
                    Stat("Sụt áp suất", fmt(d, "pressure_drop_kpa_m"), "kPa/m"),
                ),
                note = noteOf(d, "standard"),
            )
        },
    ),
    CalcSpec(
        id = "drainage-sizing", title = "Chọn tiết diện ống thoát nước", standard = "TCVN 4474:1987 / BS EN 12056",
        blurb = "Cỡ ống thoát nước thải hoặc nước mưa theo đơn vị xả hoặc diện tích mái, đảm bảo vận tốc tự rửa.",
        fields = listOf(
            REGION_FIELD,
            select("system_type", "Hệ thống", "sanitary", "sanitary" to "Nước thải sinh hoạt", "rainwater" to "Nước mưa", "combined" to "Hỗn hợp"),
            number("discharge_units", "Đơn vị xả", "50"), number("roof_area_m2", "Diện tích mái (m²)", "0"),
            number("rainfall_intensity_mm_hr", "Cường độ mưa (mm/h)", "100"), number("gradient_percent", "Độ dốc (%)", "1"),
        ),
        run = engine::drainageSizing,
        view = { d ->
            ResultView(
                headline = Stat("Cỡ ống thoát", "DN${fmt(d, "selected_dn")}"),
                badge = Badge(flag(d, "compliant"), if (flag(d, "compliant")) "Tuân thủ" else "Cần xem lại vận tốc"),
                stats = listOf(
                    Stat("Lưu lượng thiết kế", fmt(d, "design_flow_l_s"), "L/s"), Stat("Công suất ống", fmt(d, "pipe_capacity_l_s"), "L/s"),
                    Stat("Vận tốc", fmt(d, "pipe_velocity_m_s"), "m/s"), Stat("Tự rửa", if (flag(d, "self_cleaning_velocity")) "Đạt" else "Không"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "pump-sizing", title = "Chọn công suất bơm", standard = "TCVN 4513:1988 / Darcy-Weisbach",
        blurb = "Cột áp làm việc và công suất động cơ bơm từ lưu lượng, cột áp tĩnh và tổn thất ma sát.",
        fields = listOf(
            REGION_FIELD,
            select(
                "system_type", "Hệ thống", "cold_water", "cold_water" to "Nước lạnh", "hot_water" to "Nước nóng",
                "chilled_water" to "Nước lạnh điều hòa", "condenser_water" to "Nước ngưng tụ",
            ),
            number("flow_rate_l_s", "Lưu lượng (L/s)", "5"), number("static_head_m", "Cột áp tĩnh (m)", "20"),
            number("pipe_friction_loss_m", "Tổn thất ma sát (m)", "10"), number("pump_efficiency", "Hiệu suất bơm", "0.75"),
        ),
        run = engine::pumpSizing,
        view = { d ->
            ResultView(
                headline = Stat("Động cơ chọn", fmt(d, "selected_motor_kw"), "kW"),
                stats = listOf(
                    Stat("Cột áp toàn phần", fmt(d, "total_dynamic_head_m"), "m"), Stat("Lưu lượng", fmt(d, "flow_rate_m3_h"), "m³/h"),
                    Stat("Công suất trục", fmt(d, "shaft_power_kw"), "kW"), Stat("Công suất động cơ", fmt(d, "motor_power_kw"), "kW"),
                    Stat("Số bơm", fmt(d, "num_pumps")),
                ),
            )
        },
    ),
    CalcSpec(
        id = "hot-water-system", title = "Hệ thống nước nóng", standard = "TCVN 4513:1988 / BS EN 806-3",
        blurb = "Thể tích bể chứa và công suất máy gia nhiệt cho nước nóng sinh hoạt, có kiểm tra vi khuẩn Legionella.",
        fields = listOf(
            REGION_FIELD,
            select(
                "system_type", "Hệ thống", "domestic", "domestic" to "Sinh hoạt", "solar_assisted" to "Hỗ trợ năng lượng mặt trời",
                "heat_pump" to "Máy bơm nhiệt", "centralized" to "Trung tâm",
            ),
            number("num_occupants", "Số người", "50"), number("hot_water_l_person_day", "Nước nóng (L/người·ngày)", "60"),
            number("inlet_water_temp_c", "Nhiệt độ nước vào (°C)", "15"), number("storage_temp_c", "Nhiệt độ chứa (°C)", "60"),
            number("recovery_time_hr", "Thời gian bù nhiệt (h)", "4"),
        ),
        run = engine::hotWaterSystem,
        view = { d ->
            val risk = mapOf("LOW" to "Thấp", "MEDIUM" to "Trung bình", "HIGH" to "Cao")[d["legionella_risk"].toString()] ?: "—"
            ResultView(
                headline = Stat("Bể chứa", fmt(d, "selected_tank_l"), "L"),
                badge = Badge(d["legionella_risk"].toString() == "LOW", "Nguy cơ Legionella: $risk"),
                stats = listOf(
                    Stat("Nhu cầu ngày", fmt(d, "daily_demand_l"), "L"), Stat("Công suất gia nhiệt", fmt(d, "heater_output_kw"), "kW"),
                    Stat("Năng lượng / ngày", fmt(d, "energy_required_kwh_day"), "kWh"), Stat("Nhu cầu giờ cao điểm", fmt(d, "peak_hourly_demand_l"), "L"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "rainwater-harvesting", title = "Thu gom nước mưa", standard = "TCVN 4474:1987 / BS 8515",
        blurb = "Khối lượng thu được, mức bù nhu cầu và bể chứa từ diện tích mái và lượng mưa.",
        fields = listOf(
            REGION_FIELD, number("roof_area_m2", "Diện tích mái (m²)", "1000"), number("annual_rainfall_mm", "Lượng mưa năm (mm)", "120"),
            number("runoff_coefficient", "Hệ số dòng chảy", "0.85"), number("num_occupants", "Số người", "200"),
            number("non_potable_l_person_day", "Nước phi sinh hoạt (L/người·ngày)", "40"), number("storage_days", "Thời gian chứa (ngày)", "7"),
        ),
        run = engine::rainwaterHarvesting,
        view = { d ->
            ResultView(
                headline = Stat("Bể chứa", fmt(d, "selected_tank_m3"), "m³"),
                stats = listOf(
                    Stat("Lượng thu năm", fmt(d, "annual_harvestable_m3"), "m³"), Stat("Mức bù nhu cầu", fmt(d, "demand_offset_pct"), "%"),
                    Stat("Dung tích cần", fmt(d, "storage_volume_required_m3"), "m³"), Stat("Xả nước đầu", fmt(d, "first_flush_volume_l"), "L"),
                    Stat("Lưu lượng đỉnh", fmt(d, "peak_flow_l_s"), "L/s"),
                ),
                warnings = complianceNotes(d),
            )
        },
    ),
    CalcSpec(
        id = "tank-sizing", title = "Chọn dung tích bể", standard = "TCVN 4513:1988 / BS EN 806",
        blurb = "Dung tích chứa nước lạnh và thể tích bể tổng, kèm tính cỡ ống tràn và lưu lượng đỉnh.",
        fields = listOf(
            REGION_FIELD,
            select("tank_type", "Loại bể", "cold_water", "cold_water" to "Nước lạnh", "domestic" to "Sinh hoạt"),
            number("num_occupants", "Số người", "500"), number("daily_demand_l_person", "Nhu cầu (L/người)", "200"),
            number("storage_hours", "Thời gian chứa (giờ)", "24"), number("fire_reserve_l", "Trữ nước PCCC (L)", "0"),
            select(
                "tank_material", "Vật liệu", "GRP", "GRP" to "GRP (sợi thủy tinh)", "MDPE" to "MDPE",
                "Stainless Steel" to "Inox", "Concrete" to "Bê tông",
            ),
        ),
        run = engine::plumbingTankSizing,
        view = { d ->
            ResultView(
                headline = Stat("Bể chọn", fmt(d, "selected_tank_l"), "L (${fmt(d, "selected_tank_m3")} m³)"),
                stats = listOf(
                    Stat("Nhu cầu ngày", fmt(d, "total_daily_demand_l"), "L"), Stat("Chứa nước lạnh", fmt(d, "cold_storage_l"), "L"),
                    Stat("Thể tích tổng", fmt(d, "gross_tank_volume_l"), "L"), Stat("Lưu lượng đỉnh", fmt(d, "peak_flow_l_min"), "L/phút"),
                    Stat("Ống tràn", "DN${fmt(d, "overflow_pipe_dn_mm")}"),
                ),
                warnings = complianceNotes(d),
            )
        },
    ),
)

fun fireSpecs(engine: FireEngine): List<CalcSpec> = listOf(
    CalcSpec(
        id = "sprinkler", title = "Thiết kế hệ thống Sprinkler", standard = "TCVN 7336:2021 / QCVN 06:2022 / NFPA 13",
        blurb = "Lưu lượng thiết kế, lưu lượng hệ thống và cột áp bơm/bể từ cấp nguy hiểm và diện tích bảo vệ.",
        fields = listOf(
            REGION_FIELD,
            select("occupancy_hazard", "Cấp nguy hiểm", "OH1", "LH" to "LH", "OH1" to "OH1", "OH2" to "OH2", "EH1" to "EH1", "EH2" to "EH2"),
            number("area_protected_m2", "Diện tích bảo vệ (m²)", "2500"), number("ceiling_height_m", "Chiều cao trần (m)", "4"),
            number("hose_allowance_l_min", "Phân bổ vòi (L/phút)", "500"),
        ),
        run = engine::sprinkler,
        view = { d ->
            ResultView(
                headline = Stat("Tổng lưu lượng hệ thống", fmt(d, "total_system_flow_l_min"), "L/phút"),
                stats = listOf(
                    Stat("Lưu lượng thiết kế", fmt(d, "design_flow_l_min"), "L/phút"), Stat("Áp suất dư", fmt(d, "residual_pressure_bar"), "bar"),
                    Stat("Công suất bơm", fmt(d, "pump_power_kw"), "kW"), Stat("Dung tích bể", fmt(d, "tank_capacity_m3"), "m³"),
                    Stat("Đầu phun (vùng thiết kế)", fmt(d, "num_sprinklers_design_area")),
                ),
                note = "${d["hazard_class"] ?: ""} · ${d["design_standard"] ?: ""}",
            )
        },
    ),
    CalcSpec(
        id = "fire-pump", title = "Chọn công suất máy bơm PCCC", standard = "TCVN 7336:2021 / TCVN 3890:2023 / NFPA 20",
        blurb = "Cột áp làm việc, động cơ và bơm tăng áp từ nhu cầu sprinkler, vòi chữa cháy và họng nước.",
        fields = listOf(
            REGION_FIELD,
            select("system_type", "Hệ thống", "wet_riser", "wet_riser" to "Ống đứng ướt", "combined" to "Kết hợp", "deluge" to "Deluge", "foam" to "Bọt (foam)"),
            number("sprinkler_demand_l_min", "Nhu cầu sprinkler (L/phút)", "2000"), number("hose_reel_demand_l_min", "Nhu cầu vòi cuộn (L/phút)", "600"),
            number("static_pressure_required_bar", "Áp suất tĩnh (bar)", "6.5"), number("pump_efficiency", "Hiệu suất bơm", "0.72"),
        ),
        run = engine::firePump,
        view = { d ->
            ResultView(
                headline = Stat("Động cơ chọn", fmt(d, "selected_motor_kw"), "kW"),
                stats = listOf(
                    Stat("Tổng lưu lượng", fmt(d, "total_flow_l_min"), "L/phút"), Stat("Cột áp toàn phần", fmt(d, "total_dynamic_head_m"), "m"),
                    Stat("Bơm chính", fmt(d, "duty_pump_kw"), "kW"), Stat("Động cơ bơm tăng áp", fmt(d, "jockey_motor_kw"), "kW"),
                ),
                note = noteOf(d, "pump_set_description"),
            )
        },
    ),
    CalcSpec(
        id = "fire-tank", title = "Bể chứa nước PCCC", standard = "QCVN 06:2022 / TCVN 7336:2021 / BS 9251",
        blurb = "Dung tích nước PCCC, phân khoang và lưu lượng cấp cho thời gian cấp nước yêu cầu.",
        fields = listOf(
            REGION_FIELD,
            select("system_type", "Hệ thống", "sprinkler", "sprinkler" to "Sprinkler", "wet_riser" to "Ống đứng ướt", "combined" to "Kết hợp", "foam" to "Bọt (foam)"),
            number("total_flow_l_min", "Tổng lưu lượng (L/phút)", "2000"), number("supply_duration_min", "Thời gian cấp (phút)", "60"),
            number("number_of_compartments", "Số khoang", "2"), number("refill_time_hr", "Thời gian bơm đầy (h)", "4"),
        ),
        run = engine::fireTank,
        view = { d ->
            ResultView(
                headline = Stat("Tổng dung tích bể", fmt(d, "total_tank_capacity_m3"), "m³"),
                stats = listOf(
                    Stat("Thể tích yêu cầu", fmt(d, "total_volume_required_m3"), "m³"), Stat("Mỗi khoang", fmt(d, "selected_tank_per_compartment_m3"), "m³"),
                    Stat("Số khoang", fmt(d, "number_of_compartments")), Stat("Lưu lượng cấp", fmt(d, "inlet_flow_l_min"), "L/phút"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "standpipe", title = "Hệ thống ống đứng PCCC", standard = "TCVN 3890:2023 / QCVN 06:2022 / NFPA 14",
        blurb = "Lưu lượng, áp suất và đường kính ống đứng ướt/khô theo hạng hệ thống và chiều cao công trình.",
        fields = listOf(
            REGION_FIELD,
            select("system_class", "Hạng hệ thống", "III", "I" to "Hạng I", "II" to "Hạng II", "III" to "Hạng III"),
            number("building_height_m", "Chiều cao công trình (m)", "30"), number("num_floors", "Số tầng", "10"),
            number("num_operating_standpipes", "Số ống đứng đồng thời", "2"), number("flow_per_standpipe_l_min", "Lưu lượng / ống đứng (L/phút)", "950"),
        ),
        run = engine::standpipe,
        view = { d ->
            ResultView(
                headline = Stat("Đường ống đứng chính", "DN${fmt(d, "selected_dn")}", "(${fmt(d, "riser_main_diameter_mm")} mm)"),
                stats = listOf(
                    Stat("Tổng lưu lượng", fmt(d, "total_flow_l_min"), "L/phút"), Stat("Áp suất yêu cầu", fmt(d, "total_pressure_required_bar"), "bar"),
                    Stat("Số trạm vòi", fmt(d, "num_hose_stations")), Stat("Số ống đứng", fmt(d, "num_operating_standpipes")),
                ),
            )
        },
    ),
)
