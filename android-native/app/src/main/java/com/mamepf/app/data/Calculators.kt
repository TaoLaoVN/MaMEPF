package com.mamepf.app.data

import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine
import com.mamepf.app.engine.SolarEngine
import com.mamepf.app.engine.formatG

enum class FieldType { NUMBER, TEXT, SELECT }

data class Opt(val value: String, val label: String)

data class FieldSpec(
    val name: String,
    val label: String,
    val type: FieldType,
    val default: String,
    val options: List<Opt> = emptyList(),
    val hint: String? = null,
    /** Options that depend on other fields (for example installation methods by region). */
    val optionsFor: ((Map<String, String>) -> List<Opt>)? = null,
)

data class RowsSpec(
    val name: String,
    val label: String,
    val addLabel: String,
    val itemFields: List<FieldSpec>,
    val default: List<Map<String, String>>,
)

data class Stat(val label: String, val value: String, val unit: String? = null)

data class Badge(val ok: Boolean, val text: String)

data class ResultView(
    val headline: Stat? = null,
    val badge: Badge? = null,
    val stats: List<Stat> = emptyList(),
    val warnings: List<String> = emptyList(),
    val note: String? = null,
    /** Labelled magnitudes shown as bars (for example a cooling load breakdown). */
    val breakdown: List<Pair<String, Double>> = emptyList(),
    val breakdownTitle: String? = null,
)

/** Config-driven calculator, the Kotlin twin of `frontend/src/data/calculators.tsx`. */
class CalcSpec(
    val id: String,
    val title: String,
    val standard: String,
    val blurb: String,
    val fields: List<FieldSpec>,
    val rows: RowsSpec? = null,
    val run: (Map<String, Any?>) -> Map<String, Any?>,
    val view: (Map<String, Any?>) -> ResultView,
)

internal fun num(d: Map<String, Any?>, key: String): Double = (d[key] as? Number)?.toDouble() ?: 0.0
internal fun fmt(d: Map<String, Any?>, key: String): String = formatG(num(d, key))
internal fun flag(d: Map<String, Any?>, key: String): Boolean = d[key] == true

internal fun number(name: String, label: String, default: String, hint: String? = null) = FieldSpec(name, label, FieldType.NUMBER, default, hint = hint)
internal fun text(name: String, label: String, default: String) = FieldSpec(name, label, FieldType.TEXT, default)
internal fun select(name: String, label: String, default: String, vararg options: Pair<String, String>) =
    FieldSpec(name, label, FieldType.SELECT, default, options.map { Opt(it.first, it.second) })

internal val REGION_FIELD = select(
    "region", "Khu vực", "vietnam",
    "vietnam" to "Việt Nam — TCVN / QCVN",
    "gcc" to "GCC (UAE · Ả Rập Xê Út · Qatar · Kuwait) — BS 7671 / IEC 60364",
    "europe" to "Châu Âu / Vương quốc Anh — BS 7671:2018+A2:2022",
    "india" to "Ấn Độ — IS 3961 / IS 732",
    "australia" to "Úc / New Zealand — AS/NZS 3008 / 3000",
)

internal val PHASES_FIELD = select("phases", "Số pha", "3", "3" to "3 pha", "1" to "1 pha")
internal val CU_CABLE = select("cable_type", "Loại cáp", "XLPE_CU", "XLPE_CU" to "Cáp đồng XLPE", "PVC_CU" to "Cáp đồng PVC")

internal fun row(vararg pairs: Pair<String, String>) = mapOf(*pairs)

fun electricalSpecs(engine: ElectricalEngine): List<CalcSpec> = listOf(
    CalcSpec(
        id = "voltage-drop", title = "Sụt áp", standard = "IEC 60364-5-52",
        blurb = "Sụt áp cho tiết diện cáp đã biết, kèm khuyến nghị nâng cỡ nếu vượt giới hạn theo khu vực.",
        fields = listOf(
            REGION_FIELD,
            number("conductor_size_mm2", "Tiết diện ruột dẫn S (mm²)", "16"),
            number("design_current_a", "Dòng thiết kế Ib (A)", "80"),
            number("cable_length_m", "Chiều dài L (m)", "100"),
            PHASES_FIELD, CU_CABLE,
            select("circuit_type", "Loại mạch", "power", "power" to "Động lực", "lighting" to "Chiếu sáng"),
        ),
        run = engine::voltageDrop,
        view = { d ->
            ResultView(
                headline = Stat("Sụt áp ΔU", "${fmt(d, "vd_percent")}%", "/ ${fmt(d, "vd_limit_percent")}%"),
                badge = Badge(flag(d, "compliant"), if (flag(d, "compliant")) "Trong giới hạn" else "Vượt giới hạn"),
                stats = listOfNotNull(
                    Stat("Tổng sụt áp ΔU", fmt(d, "vd_total_v"), "V"),
                    Stat("Điện áp cuối tuyến U", fmt(d, "receiving_end_voltage_v"), "V"),
                    Stat("mV/A/m", fmt(d, "vd_mv_am")),
                    if (d["recommended_size_mm2"] != null) Stat("Nâng cỡ lên S", fmt(d, "recommended_size_mm2"), "mm²") else null,
                ),
                note = d["standard"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "maximum-demand", title = "Nhu cầu điện tối đa", standard = "IEE / DEWA / IS 18-1",
        blurb = "Nhu cầu điện tối đa và công suất máy biến áp khuyến nghị từ bảng tải có tính hệ số đồng thời.",
        fields = listOf(
            REGION_FIELD,
            number("supply_voltage_lv", "Điện áp nguồn U (V)", "380"),
            number("diversity_factor", "Hệ số đồng thời Kđt", "1"),
            number("future_expansion_pct", "Dự phòng mở rộng (%)", "20"),
        ),
        rows = RowsSpec(
            "loads", "Bảng tải", "Thêm tải",
            listOf(
                text("description", "Mô tả", "Chiếu sáng"), number("quantity", "Số lượng", "1"), number("unit_kw", "P mỗi cái (kW)", "10"),
                number("power_factor", "cosφ", "0.9"), number("demand_factor", "Knc", "0.8"),
            ),
            listOf(
                row("description" to "Chiếu sáng", "quantity" to "1", "unit_kw" to "12", "power_factor" to "0.95", "demand_factor" to "0.9"),
                row("description" to "Động lực / ổ cắm", "quantity" to "3", "unit_kw" to "20", "power_factor" to "0.85", "demand_factor" to "0.7"),
                row("description" to "HVAC", "quantity" to "2", "unit_kw" to "30", "power_factor" to "0.85", "demand_factor" to "0.85"),
            ),
        ),
        run = engine::maximumDemand,
        view = { d ->
            ResultView(
                headline = Stat("Nhu cầu tối đa S", fmt(d, "total_demand_kva"), "kVA"),
                stats = listOf(
                    Stat("Nhu cầu P", fmt(d, "total_demand_kw"), "kW"), Stat("Dòng nhu cầu I", fmt(d, "total_demand_current_a"), "A"),
                    Stat("Bảo vệ chính In", fmt(d, "main_protection_a"), "A"), Stat("Máy biến áp Sđm", fmt(d, "transformer_kva_recommended"), "kVA"),
                    Stat("cosφ tổng", fmt(d, "overall_power_factor")), Stat("Tải lắp đặt P", fmt(d, "total_connected_kw"), "kW"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "short-circuit", title = "Ngắn mạch", standard = "IEC 60909",
        blurb = "Dòng ngắn mạch dự kiến theo phương pháp tổng trở, kèm kiểm tra nhiệt CPC (adiabatic).",
        fields = listOf(
            REGION_FIELD,
            number("transformer_kva", "Máy biến áp Sđm (kVA)", "1000"),
            number("transformer_impedance_pct", "Điện áp ngắn mạch MBA Uk (%)", "5.5"),
            number("lv_voltage", "Điện áp hạ thế U (V)", "380"),
            number("cable_size_mm2", "Tiết diện cáp S (mm²)", "150"),
            number("cable_length_m", "Chiều dài cáp L (m)", "100"),
            CU_CABLE,
        ),
        run = engine::shortCircuit,
        view = { d ->
            ResultView(
                headline = Stat("Ngắn mạch Ik tại cực MBA (3 pha)", fmt(d, "isc_tx_3ph_ka"), "kA"),
                stats = listOf(
                    Stat("Ik cuối tuyến cáp (3 pha)", fmt(d, "isc_end_3ph_ka"), "kA"), Stat("Ik cuối tuyến cáp (1 pha)", fmt(d, "isc_end_1ph_ka"), "kA"),
                    Stat("Dòng sự cố đất tối thiểu Ief", fmt(d, "ief_min_ka"), "kA"), Stat("Tiết diện CPC tối thiểu S (adiabatic)", fmt(d, "min_cpc_adiabatic_mm2"), "mm²"),
                    Stat("Thời gian sự cố tối đa t", fmt(d, "max_fault_duration_s"), "s"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "lighting", title = "Thiết kế chiếu sáng", standard = "EN 12464-1",
        blurb = "Số lượng đèn theo phương pháp thông lượng và mật độ công suất chiếu sáng đối chiếu giới hạn LPD theo khu vực.",
        fields = listOf(
            REGION_FIELD,
            select(
                "room_type", "Loại phòng", "office", "office" to "Văn phòng", "classroom" to "Lớp học", "corridor" to "Hành lang",
                "warehouse" to "Kho", "retail" to "Cửa hàng", "workshop" to "Xưởng",
            ),
            number("length_m", "Chiều dài L (m)", "10"), number("width_m", "Chiều rộng W (m)", "8"), number("height_m", "Chiều cao H (m)", "3"),
            number("target_lux", "Độ rọi mục tiêu E (lx)", "500"), number("luminaire_lumens", "Quang thông Φ / đèn (lm)", "4000"),
            number("luminaire_watts", "Công suất P / đèn (W)", "40"),
        ),
        run = engine::lighting,
        view = { d ->
            @Suppress("UNCHECKED_CAST")
            val recs = (d["recommendations"] as? List<String>).orEmpty()
            ResultView(
                headline = Stat("Số đèn cần dùng N", fmt(d, "num_luminaires"), "(${fmt(d, "luminaires_per_row")}×${fmt(d, "num_rows")})"),
                badge = Badge(flag(d, "lpd_compliant"), if (flag(d, "lpd_compliant")) "LPD đạt yêu cầu" else "LPD vượt giới hạn"),
                stats = listOf(
                    Stat("Độ rọi đạt được E", fmt(d, "achieved_lux"), "lx"), Stat("Công suất lắp đặt P", fmt(d, "total_watts"), "W"),
                    Stat("LPD", fmt(d, "lpd_w_per_m2"), "/ ${fmt(d, "lpd_limit_w_per_m2")} W/m²"),
                    Stat("Chỉ số phòng K", fmt(d, "room_index_k")), Stat("Hệ số sử dụng UF", fmt(d, "uf_coefficient")),
                ),
                warnings = recs,
            )
        },
    ),
    CalcSpec(
        id = "pf-correction", title = "Bù công suất phản kháng", standard = "IEC 60831",
        blurb = "Công suất tụ bù kVAr để đạt hệ số công suất mục tiêu, kèm mức giảm dòng và tiết kiệm.",
        fields = listOf(
            REGION_FIELD,
            number("active_power_kw", "Công suất tác dụng P (kW)", "500"),
            number("existing_pf", "cosφ₁ hiện tại", "0.8"), number("target_pf", "cosφ₂ mục tiêu", "0.95"),
            PHASES_FIELD,
        ),
        run = engine::pfCorrection,
        view = { d ->
            ResultView(
                headline = Stat("Tụ bù Qc", fmt(d, "standard_bank_kvar"), "kVAr"),
                badge = Badge(flag(d, "compliant"), if (flag(d, "compliant")) "Đạt PF yêu cầu của đơn vị điện" else "Thấp hơn PF yêu cầu"),
                stats = listOf(
                    Stat("Công suất bù cần thiết Qc", fmt(d, "required_correction_kvar"), "kVAr"), Stat("cosφ sau bù", fmt(d, "corrected_pf")),
                    Stat("Mức giảm dòng", fmt(d, "current_reduction_pct"), "%"), Stat("Số bậc APFC", fmt(d, "apfc_steps")),
                    Stat("Điện năng tiết kiệm năm E", formatG(Math.round(num(d, "annual_saving_kwh")).toDouble()), "kWh"),
                ),
                note = d["tariff_note"] as? String,
            )
        },
    ),
    CalcSpec(
        id = "generator-sizing", title = "Chọn công suất máy phát", standard = "ISO 8528",
        blurb = "Công suất máy phát dự phòng/liên tục từ bảng tải, có tính hệ số giảm định mức theo độ cao và nhiệt độ.",
        fields = listOf(
            REGION_FIELD,
            number("site_altitude_m", "Độ cao công trình H (m)", "0"), number("ambient_temp_c", "Nhiệt độ môi trường θa (°C)", "45"),
            number("rated_pf", "cosφ định mức", "0.8"), number("future_expansion_pct", "Dự phòng mở rộng (%)", "20"),
        ),
        rows = RowsSpec(
            "loads", "Bảng tải", "Thêm tải",
            listOf(
                text("description", "Mô tả", "Tải"), number("kw", "P (kW)", "50"), number("power_factor", "cosφ", "0.85"),
                select("load_type", "Loại", "general", "general" to "Chung", "motor" to "Động cơ", "lighting" to "Chiếu sáng", "hvac" to "HVAC"),
                select(
                    "starting_method", "Khởi động", "VFD", "DOL" to "Khởi động trực tiếp (DOL)", "STAR_DELTA" to "Sao – tam giác",
                    "VFD" to "Biến tần (VFD)", "SOFT_STARTER" to "Khởi động mềm",
                ),
            ),
            listOf(
                row("description" to "Động lực chung", "kw" to "120", "power_factor" to "0.85", "load_type" to "general", "starting_method" to "VFD"),
                row("description" to "Động cơ chiller", "kw" to "90", "power_factor" to "0.85", "load_type" to "motor", "starting_method" to "STAR_DELTA"),
            ),
        ),
        run = engine::generatorSizing,
        view = { d ->
            ResultView(
                headline = Stat("Máy phát chọn S", fmt(d, "standard_kva"), "kVA"),
                badge = Badge(flag(d, "step_load_ok"), if (flag(d, "step_load_ok")) "Bậc tải đạt" else "Bậc tải vượt giới hạn sụt áp"),
                stats = listOf(
                    Stat("Công suất định mức P", fmt(d, "standard_kw"), "kW"), Stat("Công suất thiết kế S", fmt(d, "design_kva"), "kVA"),
                    Stat("Tổng nhu cầu S", fmt(d, "total_demand_kva"), "kVA"), Stat("Sụt áp bậc tải ΔU", fmt(d, "step_load_voltage_dip_pct"), "%"),
                    Stat("Nhiên liệu @ 75%", fmt(d, "fuel_consumption_l_hr"), "L/h"), Stat("Dòng ngắn mạch Ik", fmt(d, "subtransient_fault_ka"), "kA"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "ups-sizing", title = "Chọn công suất UPS", standard = "IEC 62040",
        blurb = "Công suất UPS, phương án dự phòng và thời gian tự vận hành của pin từ bảng tải quan trọng.",
        fields = listOf(
            REGION_FIELD,
            number("required_autonomy_min", "Thời gian cấp điện t (phút)", "15"),
            select("battery_technology", "Ắc quy", "VRLA_AGM", "VRLA_AGM" to "VRLA AGM", "VRLA_GEL" to "VRLA Gel", "LI_ION" to "Li-Ion"),
            number("battery_voltage_dc", "Điện áp dãy ắc quy U (V DC)", "240"),
            select("redundancy", "Dự phòng", "N", "N" to "N (không dự phòng)", "N+1" to "N+1", "2N" to "2N"),
        ),
        rows = RowsSpec(
            "loads", "Tải quan trọng", "Thêm tải",
            listOf(text("description", "Mô tả", "Tủ máy chủ"), number("kva", "S (kVA)", "20"), number("power_factor", "cosφ", "0.9"), number("quantity", "Số lượng", "1")),
            listOf(
                row("description" to "Tủ máy chủ", "kva" to "40", "power_factor" to "0.9", "quantity" to "1"),
                row("description" to "Mạng / viễn thông", "kva" to "15", "power_factor" to "0.9", "quantity" to "1"),
            ),
        ),
        run = engine::upsSizing,
        view = { d ->
            ResultView(
                headline = Stat("Số bộ UPS", "${fmt(d, "num_ups_units")} × ${fmt(d, "selected_kva")}", "kVA"),
                badge = Badge(flag(d, "autonomy_ok"), if (flag(d, "autonomy_ok")) "Đủ thời gian cấp điện" else "Thời gian cấp điện không đủ"),
                stats = listOf(
                    Stat("Định mức P mỗi bộ", fmt(d, "selected_kw"), "kW"), Stat("Mức tải", fmt(d, "loading_pct"), "%"),
                    Stat("Dung lượng ắc quy C", fmt(d, "battery_capacity_ah"), "Ah"), Stat("Thời gian cấp đạt được t", fmt(d, "achievable_autonomy_min"), "phút"),
                    Stat("Dòng sạc I", fmt(d, "charger_current_a"), "A"),
                ),
            )
        },
    ),
    CalcSpec(
        id = "panel-schedule", title = "Bảng tủ phân phối", standard = "BS 7671 / AS 3000",
        blurb = "Bảng tính tổng với tính chọn tiết diện cáp từng mạch và cân bằng pha.",
        fields = listOf(
            REGION_FIELD,
            text("panel_name", "Tên tủ", "DB-01"),
            number("supply_voltage_lv", "Điện áp nguồn U (V)", "380"),
            number("incoming_cable_size_mm2", "Tiết diện cáp nguồn vào S (mm²)", "150"),
        ),
        rows = RowsSpec(
            "circuits", "Các mạch", "Thêm mạch",
            listOf(
                text("circuit_no", "Số", "1"), text("description", "Mô tả", "Chiếu sáng"), number("load_kw", "P (kW)", "3"),
                select("phases", "Pha", "1", "1" to "1", "3" to "3"), number("cable_length_m", "Chiều dài L (m)", "30"),
            ),
            listOf(
                row("circuit_no" to "1", "description" to "Chiếu sáng L1", "load_kw" to "3", "phases" to "1", "cable_length_m" to "25"),
                row("circuit_no" to "2", "description" to "Ổ cắm L1", "load_kw" to "5", "phases" to "1", "cable_length_m" to "30"),
                row("circuit_no" to "3", "description" to "AHU", "load_kw" to "15", "phases" to "3", "cable_length_m" to "40"),
            ),
        ),
        run = engine::panelSchedule,
        view = { d ->
            ResultView(
                headline = Stat("Nhu cầu S của tủ", fmt(d, "total_demand_kva"), "kVA"),
                badge = Badge(flag(d, "phase_balanced"), if (flag(d, "phase_balanced")) "Các pha cân bằng" else "Mất cân bằng pha cao"),
                stats = listOf(
                    Stat("Dòng nguồn vào I", fmt(d, "incomer_current_a"), "A"), Stat("Bảo vệ nguồn vào In", fmt(d, "incomer_protection_a"), "A"),
                    Stat("Số mạch", fmt(d, "num_circuits")), Stat("Mất cân bằng pha", fmt(d, "phase_imbalance_pct"), "%"),
                    Stat("cosφ tổng", fmt(d, "overall_pf")), Stat("Ngõ dự phòng", fmt(d, "spare_pct"), "%"),
                ),
            )
        },
    ),
)

/** Resolves a calculator by tool id once all engines are available. */
class CalculatorRegistry(electrical: ElectricalEngine, mechanical: MechanicalEngine, plumbing: PlumbingEngine, fire: FireEngine, solar: SolarEngine) {
    private val specs: Map<String, CalcSpec> =
        (electricalSpecs(electrical) + cableSizingSpec(electrical) + mechanicalSpecs(mechanical) + plumbingSpecs(plumbing) + fireSpecs(fire) + solarSpecs(solar)).associateBy { it.id }
    fun find(id: String): CalcSpec? = specs[id]
    fun has(id: String) = specs.containsKey(id)
}
