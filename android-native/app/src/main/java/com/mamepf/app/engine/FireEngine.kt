package com.mamepf.app.engine

import java.math.BigDecimal
import java.math.RoundingMode
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.sqrt

private val SPRINKLER_STANDARDS = mapOf(
    "gcc" to "BS EN 12845:2015 / NFPA 13 (2022 Ed.) / Civil Defence", "vietnam" to "Việt Nam — bảng mật độ phun tham khảo BS EN 12845:2015 (Bảng 3)",
    "europe" to "BS EN 12845:2015 / BS 9251", "india" to "IS 15105:2002 / NBC 2016 Part 4 / TAC", "australia" to "AS 2118.1:2017 / AS 2118.6",
)

private class Hazard(val densityMmMin: Double, val areaM2: Double, val durationMin: Double)

private val HAZARDS = mapOf(
    "LH" to Hazard(2.25, 84.0, 30.0), "OH1" to Hazard(5.0, 72.0, 60.0), "OH2" to Hazard(5.0, 144.0, 60.0),
    "OH3" to Hazard(5.0, 216.0, 60.0), "OH4" to Hazard(5.0, 360.0, 60.0),
    "EH1" to Hazard(7.5, 260.0, 90.0), "EH2" to Hazard(10.0, 260.0, 90.0),
)
private val PUMP_STANDARDS = mapOf(
    "gcc" to "BS EN 12845 / NFPA 13/20 / UAE Civil Defence SOP", "vietnam" to "Việt Nam — công thức thủy lực chung và giả thiết sơ bộ của công cụ (tham khảo BS EN 12845 / NFPA 20)",
    "europe" to "BS EN 12845:2015+A1:2019 / BS EN 12259 / FM Global", "india" to "NBC 2016 Part 4 / IS 908 / NFPA 13 / TAC",
    "australia" to "AS 2941:2013 / AS/NZS 1221 / NCC Spec C2.3",
)
private val TANK_STANDARDS = mapOf(
    "gcc" to "BS EN 12845 / NFPA 22 / UAE Civil Defence SOP 2021", "vietnam" to "Việt Nam — dung tích = lưu lượng × thời gian cấp nước theo đầu vào (tham khảo BS EN 12845)",
    "europe" to "BS EN 12845:2015+A1 / FM Global DS 10-2", "india" to "NBC 2016 Part 4 / IS 3844 / TAC Guidelines",
    "australia" to "AS 2118 series / NCC Spec C2.3 / AS 2941",
)
private val STANDPIPE_STANDARDS = mapOf(
    "gcc" to "NFPA 14 / UAE Civil Defence SOP / BS 5306-1", "vietnam" to "Việt Nam — giả thiết sơ bộ của công cụ (tham khảo NFPA 14)",
    "europe" to "BS 5306-1:2016 / BS EN 671 / PD 7974-1", "india" to "NBC 2016 Part 4 / IS 3844 / NFPA 14",
    "australia" to "AS 2118.1:2017 / NCC Spec C2.3 / AFAC",
)
private val STD_MOTORS = listOf(1.5, 2.2, 3.0, 4.0, 5.5, 7.5, 11.0, 15.0, 18.5, 22.0, 30.0, 37.0, 45.0, 55.0, 75.0, 90.0, 110.0, 132.0)
private val STD_TANKS = listOf(5.0, 10.0, 15.0, 20.0, 25.0, 30.0, 40.0, 50.0, 60.0, 75.0, 100.0, 125.0, 150.0, 200.0, 250.0, 300.0, 400.0, 500.0)
private val STD_PIPES = listOf(50.0, 65.0, 80.0, 100.0, 125.0, 150.0, 200.0)
private val TRUE_WORDS = setOf("true", "1", "yes", "y", "on", "t")
private val FALSE_WORDS = setOf("false", "0", "no", "n", "off", "f")

/** Python round(): half-even on the exact decimal expansion of the double. */
private fun fRound(n: Double, digits: Int): Double =
    if (n.isNaN() || n.isInfinite()) n else BigDecimal(n).setScale(digits, RoundingMode.HALF_EVEN).toDouble()

private fun fail(key: String, message: String): Nothing = throw CalcError("$key: $message")

private class FIn(val body: Map<String, Any?>) {
    private fun missing(k: String) = !body.containsKey(k)

    private fun asFloat(k: String, v: Any?): Double = when (v) {
        is Boolean -> if (v) 1.0 else 0.0
        is Number -> v.toDouble()
        is String -> v.trim().takeIf { it.isNotEmpty() }?.toDoubleOrNull() ?: fail(k, "Giá trị phải là một số hợp lệ, không thể phân tích chuỗi thành số")
        else -> fail(k, "Giá trị phải là một số hợp lệ")
    }

    fun float(k: String, def: Double?, rule: String? = null): Double {
        if (missing(k)) return def ?: fail(k, "Trường bắt buộc")
        if (body[k] == null) fail(k, "Giá trị phải là một số hợp lệ")
        val n = asFloat(k, body[k])
        if (rule == "gt0" && !(n > 0)) fail(k, "Giá trị phải lớn hơn 0")
        if (rule == "ge0" && !(n >= 0)) fail(k, "Giá trị phải lớn hơn hoặc bằng 0")
        return n
    }

    fun optFloat(k: String): Double? = if (missing(k) || body[k] == null) null else asFloat(k, body[k])

    fun int(k: String, def: Int): Int {
        if (missing(k)) return def
        val v = body[k] ?: fail(k, "Giá trị phải là một số nguyên hợp lệ")
        return when (v) {
            is Boolean -> if (v) 1 else 0
            is Number -> v.toDouble().takeIf { it == Math.floor(it) }?.toInt() ?: fail(k, "Giá trị phải là số nguyên hợp lệ, số đã cho có phần thập phân")
            is String -> v.trim().toDoubleOrNull()?.takeIf { it == Math.floor(it) }?.toInt()
                ?: fail(k, "Giá trị phải là số nguyên hợp lệ, không thể phân tích chuỗi thành số nguyên")
            else -> fail(k, "Giá trị phải là một số nguyên hợp lệ")
        }
    }

    fun string(k: String, def: String): String {
        if (missing(k)) return def
        return body[k] as? String ?: fail(k, "Giá trị phải là một chuỗi hợp lệ")
    }

    fun bool(k: String, def: Boolean): Boolean {
        if (missing(k)) return def
        return when (val v = body[k]) {
            is Boolean -> v
            is Number -> if (v.toDouble() == 1.0) true else if (v.toDouble() == 0.0) false else fail(k, "Giá trị phải là giá trị boolean hợp lệ")
            is String -> v.trim().lowercase().let { if (it in TRUE_WORDS) true else if (it in FALSE_WORDS) false else fail(k, "Giá trị phải là giá trị boolean hợp lệ") }
            else -> fail(k, "Giá trị phải là giá trị boolean hợp lệ")
        }
    }

    fun region(): String {
        if (missing("region")) return "vietnam"
        val v = body["region"]
        if (v is String && v in Body.REGIONS) return v
        fail("region", "Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'")
    }
}

private fun firstAtLeast(values: List<Double>, target: Double, fallback: Double): Double = values.firstOrNull { it >= target } ?: fallback

private fun selectMotor(target: Double, last: Boolean): Double =
    STD_MOTORS.firstOrNull { it >= target } ?: if (last) STD_MOTORS.last() else STD_MOTORS.first()

private fun motorLabel(kw: Double): String = if (kw == Math.floor(kw) && kw < 10) "${kw.toLong()}.0" else formatG(kw)

/** Offline port of the fire-protection calculators (numeric results only). */
class FireEngine {
    fun sprinkler(map: Map<String, Any?>): Out {
        val b = FIn(map)
        val region = b.region()
        val occupancy = b.string("occupancy_hazard", "OH1")
        b.float("area_protected_m2", null, "gt0")
        val ceiling = b.float("ceiling_height_m", 4.0, "gt0")
        val coverage = b.float("sprinkler_coverage_m2", 9.0, "gt0")
        val kFactor = b.float("sprinkler_k_factor", 80.0, "gt0")
        val designAreaInput = b.optFloat("design_area_m2")
        val designDensityInput = b.optFloat("design_density_mm_min")
        val hose = b.float("hose_allowance_l_min", 500.0, "ge0")

        val params = HAZARDS[occupancy.uppercase()] ?: HAZARDS.getValue("OH1")
        val designDensity = if (designDensityInput != null && designDensityInput > 0) designDensityInput else params.densityMmMin
        val designArea = if (designAreaInput != null && designAreaInput > 0) designAreaInput else params.areaM2
        val duration = params.durationMin
        val standard = SPRINKLER_STANDARDS[region] ?: "BS EN 12845"

        val nSprinklers = ceil(designArea / coverage)
        val qDesign = designDensity * designArea
        val qTotal = qDesign + hose
        val qPer = qDesign / nSprinklers
        val pResidual = Math.pow(qPer / kFactor, 2.0)
        val residual = fRound(max(pResidual, 0.5), 2)
        val staticHead = max(ceiling * 1.5, 30.0)
        val pumpHead = fRound(staticHead + pResidual * 10.2 + 10, 1)
        val qM3s = qTotal / 60000
        val efficiency = 0.65
        val pumpKw = (1000 * 9.81 * qM3s * pumpHead) / (1000 * efficiency)
        val tank = fRound(((qTotal * duration) / 1000) * 1.1, 1)
        return linkedMapOf(
            "status" to "success", "hazard_class" to occupancy, "design_standard" to standard, "num_sprinklers_design_area" to nSprinklers,
            "design_flow_l_min" to fRound(qDesign, 1), "hose_allowance_l_min" to hose, "total_system_flow_l_min" to fRound(qTotal, 1),
            "residual_pressure_bar" to residual, "pump_flow_l_min" to fRound(qTotal, 1), "pump_head_m" to pumpHead,
            "pump_power_kw" to fRound(pumpKw, 2), "tank_capacity_m3" to tank, "supply_duration_min" to duration,
        )
    }

    fun firePump(map: Map<String, Any?>): Out {
        val b = FIn(map)
        val region = b.string("region", "vietnam")
        val systemType = b.string("system_type", "wet_riser")
        val sprinklerDemand = b.float("sprinkler_demand_l_min", 2000.0)
        val hoseReel = b.float("hose_reel_demand_l_min", 600.0)
        val hydrant = b.float("hydrant_demand_l_min", 0.0)
        val staticPressure = b.float("static_pressure_required_bar", 6.5)
        val friction = b.float("friction_loss_bar", 1.5)
        val elevation = b.float("elevation_loss_bar", 2.0)
        val pumpEff = b.float("pump_efficiency", 0.72)
        val motorEff = b.float("motor_efficiency", 0.9)
        val dutyStandby = b.bool("duty_standby_jockey", true)
        val standard = PUMP_STANDARDS[region] ?: "BS EN 12845"
        val totalFlow = sprinklerDemand + hoseReel + hydrant
        val totalHeadBar = staticPressure + friction + elevation
        val totalHeadM = totalHeadBar * 10.2
        val flowM3s = totalFlow / 60000
        val hydraulicKw = (1000 * 9.81 * flowM3s * totalHeadM) / 1000
        val shaftKw = hydraulicKw / pumpEff
        val motorKw = shaftKw / motorEff
        val jockeyFlow = max(totalFlow * 0.05, 100.0)
        val jockeyKw = motorKw * 0.08
        val dutyMotor = selectMotor(motorKw, true)
        val jockeyMotor = selectMotor(jockeyKw, false)
        val description = if (dutyStandby) "1 bơm chính + 1 bơm dự phòng ${motorLabel(dutyMotor)} kW + 1 bơm tăng áp ${motorLabel(jockeyMotor)} kW"
        else "1 bơm chính ${motorLabel(dutyMotor)} kW + 1 bơm tăng áp ${motorLabel(jockeyMotor)} kW"
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_type" to systemType,
            "total_flow_l_min" to fRound(totalFlow, 0), "total_flow_m3_h" to fRound(totalFlow * 0.06, 1),
            "total_dynamic_head_bar" to fRound(totalHeadBar, 2), "total_dynamic_head_m" to fRound(totalHeadM, 1),
            "hydraulic_power_kw" to fRound(hydraulicKw, 2), "duty_pump_kw" to fRound(motorKw, 2), "selected_motor_kw" to dutyMotor,
            "jockey_pump_flow_l_min" to fRound(jockeyFlow, 0), "jockey_pump_kw" to fRound(jockeyKw, 2), "jockey_motor_kw" to jockeyMotor,
            "duty_standby_jockey" to dutyStandby, "pump_set_description" to description,
        )
    }

    fun fireTank(map: Map<String, Any?>): Out {
        val b = FIn(map)
        val region = b.string("region", "vietnam")
        val systemType = b.string("system_type", "sprinkler")
        val totalFlow = b.float("total_flow_l_min", 2000.0)
        val duration = b.float("supply_duration_min", 60.0)
        val hose = b.float("hose_allowance_l", 3000.0)
        val allowancePct = b.float("additional_allowance_pct", 10.0)
        val compartments = b.int("number_of_compartments", 2)
        val refillHr = b.float("refill_time_hr", 4.0)
        val standard = TANK_STANDARDS[region] ?: "BS EN 12845"
        val baseVolume = totalFlow * duration
        val withHose = baseVolume + hose
        val totalVolume = withHose * (1 + allowancePct / 100)
        val totalM3 = totalVolume / 1000
        val perM3 = totalM3 / compartments
        val selectedPer = firstAtLeast(STD_TANKS, perM3, STD_TANKS.last())
        val totalSelected = selectedPer * compartments
        val inlet = (totalSelected * 1000) / (refillHr * 60)
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_type" to systemType,
            "design_flow_l_min" to totalFlow, "supply_duration_min" to duration, "base_volume_l" to fRound(baseVolume, 0),
            "hose_allowance_l" to hose, "additional_allowance_pct" to allowancePct, "total_volume_required_l" to fRound(totalVolume, 0),
            "total_volume_required_m3" to fRound(totalM3, 1), "number_of_compartments" to compartments.toDouble(),
            "volume_per_compartment_m3" to fRound(perM3, 1), "selected_tank_per_compartment_m3" to selectedPer,
            "total_tank_capacity_m3" to totalSelected, "refill_time_hr" to refillHr, "inlet_flow_l_min" to fRound(inlet, 0),
        )
    }

    fun standpipe(map: Map<String, Any?>): Out {
        val b = FIn(map)
        val region = b.string("region", "vietnam")
        val systemClass = b.string("system_class", "III")
        val height = b.float("building_height_m", 30.0)
        val floors = b.int("num_floors", 10)
        b.float("floor_height_m", 3.0)
        val spacing = b.float("hose_connection_spacing_m", 30.0)
        val outlet = b.float("pressure_at_outlet_bar", 6.5)
        val flowEach = b.float("flow_per_standpipe_l_min", 950.0)
        val operating = b.int("num_operating_standpipes", 2)
        val material = b.string("pipe_material", "steel_galvanised")
        val standard = STANDPIPE_STANDARDS[region] ?: "NFPA 14"
        val totalFlow = flowEach * operating
        val hoseStations = ceil(height / spacing) * 2
        val elevationBar = height * 0.0981
        val frictionBar = (height / 30) * 0.05
        val totalPressure = outlet + elevationBar + frictionBar
        val flowM3s = totalFlow / 60000
        val area = flowM3s / 2.5
        val diameterMm = sqrt((4 * area) / Math.PI) * 1000
        val selectedDn = firstAtLeast(STD_PIPES, diameterMm, STD_PIPES.last())
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_class" to systemClass,
            "building_height_m" to height, "num_floors" to floors.toDouble(), "total_flow_l_min" to fRound(totalFlow, 0),
            "total_flow_m3_h" to fRound(totalFlow * 0.06, 1), "num_operating_standpipes" to operating.toDouble(),
            "num_hose_stations" to hoseStations, "elevation_head_bar" to fRound(elevationBar, 2), "friction_loss_bar" to fRound(frictionBar, 2),
            "total_pressure_required_bar" to fRound(totalPressure, 2), "riser_main_diameter_mm" to fRound(diameterMm, 1),
            "selected_dn" to selectedDn, "pipe_material" to material,
        )
    }
}
