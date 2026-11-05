package com.mamepf.app.engine

import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

private val HW_C = mapOf("copper" to 140.0, "pvc" to 150.0, "ppr" to 140.0, "gi" to 100.0, "hdpe" to 150.0, "stainless" to 145.0)
private val STANDARD_DN = listOf(15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300)
private val DN_TO_ID_MM = mapOf(15 to 14, 20 to 19, 25 to 23, 32 to 30, 40 to 37, 50 to 50, 65 to 62, 80 to 77, 100 to 100, 125 to 122, 150 to 145, 200 to 192, 250 to 242, 300 to 290)
private val DRAIN_DN = listOf(50, 75, 100, 150, 200, 250, 300)

private val PLUMBING_STANDARDS = mapOf(
    "gcc" to "BS EN 806 / DEWA Plumbing Regulations", "vietnam" to "Việt Nam — TCVN 4513:1988 (Cấp nước bên trong - Giới hạn vận tốc dòng chảy 0.8–2.0 m/s)",
    "europe" to "BS EN 806 / BS 6700", "india" to "IS 1172:2011 / NBC 2016 Part 9", "australia" to "AS/NZS 3500.1:2021",
)
private val DRAIN_STANDARDS = mapOf(
    "gcc" to "BS EN 12056 / UAE Civil Defence Regs", "vietnam" to "Việt Nam — TCVN 4474:1987 (Thoát nước bên trong - Độ dốc tối thiểu và độ đầy giới hạn)",
    "europe" to "BS EN 12056-2:2000 / EN 12056-3", "india" to "IS 1742:1983 / NBC 2016 Part 9", "australia" to "AS/NZS 3500.2:2021 / NCC",
)
private val PUMP_STANDARDS = mapOf(
    "gcc" to "CIBSE Guide C / ASHRAE Applications / BS EN 806", "vietnam" to "Việt Nam — TCVN 4513:1988 (Mục 6: Trạm bơm và áp lực tự do cấp nước)",
    "europe" to "CIBSE Guide C / BS EN 806-3 / BREEAM", "india" to "IS 1011 / NBC 2016 / BIS Standards",
    "australia" to "AS 2941:2013 / AS/NZS 3500 / AIRAH DA",
)
private val STD_MOTORS = listOf(0.18, 0.25, 0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3.0, 4.0, 5.5, 7.5, 11.0, 15.0, 18.5, 22.0, 30.0, 37.0, 45.0, 55.0, 75.0, 90.0, 110.0)
private val HW_STANDARDS = mapOf(
    "gcc" to "CIBSE TM13 / Dubai Municipality / BS 6700", "vietnam" to "Việt Nam — TCVN 4513:1988 (Chương 7: Cấp nước nóng sinh hoạt 50–60 °C)",
    "europe" to "CIBSE Guide W / BS EN 806-2 / L8 Legionella", "india" to "IS 2065:1983 / NBC 2016 Part 9 / BEE Star Rating",
    "australia" to "AS/NZS 3500.4:2021 / NCC Volume One / WELS",
)
private val HW_TANKS = listOf(100.0, 150.0, 200.0, 300.0, 400.0, 500.0, 750.0, 1000.0, 1500.0, 2000.0, 3000.0)
private val RAIN_STANDARDS = mapOf(
    "gcc" to "BS 8515:2009+A1:2013 / Dubai Green Building Regulations / Estidama Pearl",
    "vietnam" to "Việt Nam — TCVN 4474:1987 / QCVN 02:2022/BXD (Cường độ mưa và thu gom nước mưa)",
    "europe" to "BS 8515:2009+A1:2013 / BS EN 16941-1:2018 / CIRIA C626",
    "india" to "NBC 2016 Part 9 / IS 15797 / CGWB Rainwater Harvesting Manual",
    "australia" to "AS/NZS 3500.1 / NCC Volume One / BASIX / AS 4020",
)

private class RainReq(val minCatchmentM2: Double, val minStorageDays: Double)

private val RAIN_REQUIREMENTS = mapOf(
    "gcc" to RainReq(500.0, 5.0), "vietnam" to RainReq(200.0, 21.0), "europe" to RainReq(200.0, 21.0),
    "india" to RainReq(100.0, 14.0), "australia" to RainReq(150.0, 30.0),
)
private val RAIN_TANKS = listOf(2.0, 3.0, 5.0, 7.5, 10.0, 15.0, 20.0, 25.0, 30.0, 40.0, 50.0, 75.0, 100.0)
private val TANK_STANDARDS = mapOf(
    "gcc" to "BS EN 806-2 / Dubai Municipality Guidelines / NFPA 22 / CIBSE Guide G",
    "vietnam" to "Việt Nam — TCVN 4513:1988 (Mục 5: Bể chứa nước ngầm và két nước mái sinh hoạt)",
    "europe" to "BS EN 806-2:2005 / BS 6700 / WRAS / BS EN 12845",
    "india" to "IS 1172:1993 / NBC 2016 Part 9 / IS 9668 / CPWD Plumbing Manual",
    "australia" to "AS/NZS 3500.1:2018 / NCC Volume One / AS 2118.1",
)
private val PER_CAPITA_L = mapOf("gcc" to 250.0, "vietnam" to 150.0, "europe" to 150.0, "india" to 135.0, "australia" to 180.0)
private val TANK_SIZES = listOf(1000.0, 1500.0, 2000.0, 3000.0, 5000.0, 7500.0, 10000.0, 15000.0, 20000.0, 25000.0, 30000.0, 40000.0, 50000.0, 75000.0, 100000.0, 150000.0, 200000.0)
private val FOOD_GRADE = setOf("GRP", "MDPE", "Stainless Steel", "Concrete")
private val TRUE_BOOL = setOf("true", "1", "yes", "on", "t", "y")
private val FALSE_BOOL = setOf("false", "0", "no", "off", "f", "n")

private fun reject(key: String, message: String): Nothing = throw CalcError("$key: $message")

/** Request reader with the plumbing engine's validation semantics. */
private class PIn(val body: Map<String, Any?>) {
    fun has(k: String) = body.containsKey(k)

    fun float(k: String, default: Double? = null, gt: Double? = null): Double {
        if (!has(k)) return default ?: reject(k, "Trường bắt buộc")
        val v = body[k]
        val parsed: Double = when (v) {
            is Number -> v.toDouble()
            is Boolean -> if (v) 1.0 else 0.0
            is String -> v.trim().toDoubleOrNull() ?: reject(k, "Không thể phân tích chuỗi thành một số hợp lệ")
            else -> reject(k, "Giá trị phải là một số hợp lệ")
        }
        if (gt != null && !(parsed > gt)) reject(k, "Giá trị phải lớn hơn ${formatG(gt)}")
        return parsed
    }

    fun int(k: String, fallback: Int): Int {
        if (!has(k)) return fallback
        val v = body[k]
        val d: Double = when (v) {
            is Boolean -> return if (v) 1 else 0
            is Number -> v.toDouble().also { if (it != Math.floor(it)) reject(k, "Giá trị phải là số nguyên hợp lệ, không được có phần thập phân") }
            is String -> v.trim().toDoubleOrNull()?.takeIf { it == Math.floor(it) } ?: reject(k, "Không thể phân tích chuỗi thành một số nguyên hợp lệ")
            else -> reject(k, "Giá trị phải là một số nguyên hợp lệ")
        }
        return d.toInt()
    }

    fun string(k: String, fallback: String): String {
        if (!has(k)) return fallback
        return body[k] as? String ?: reject(k, "Giá trị phải là một chuỗi hợp lệ")
    }

    fun enum(k: String, options: List<String>, fallback: String): String {
        if (!has(k)) return fallback
        val v = body[k]
        if (v is String && v in options) return v
        reject(k, "Giá trị phải là ${options.dropLast(1).joinToString(", ") { "'$it'" }} hoặc '${options.last()}'")
    }

    fun bool(k: String, fallback: Boolean): Boolean {
        if (!has(k)) return fallback
        return when (val v = body[k]) {
            is Boolean -> v
            is Number -> if (v.toDouble() == 1.0) true else if (v.toDouble() == 0.0) false else reject(k, "Giá trị phải là giá trị boolean hợp lệ")
            is String -> v.lowercase().let { if (it in TRUE_BOOL) true else if (it in FALSE_BOOL) false else reject(k, "Giá trị phải là giá trị boolean hợp lệ") }
            else -> reject(k, "Giá trị phải là giá trị boolean hợp lệ")
        }
    }
}

private fun firstAtLeast(options: List<Double>, target: Double): Double = options.firstOrNull { it >= target } ?: options.last()

private fun check(check: String, required: String, actual: String, status: String): Map<String, Any?> =
    linkedMapOf("check" to check, "required" to required, "actual" to actual, "status" to status)

/** EN 806-3: Q = 0.25 L/s for DU <= 1, else Q = 0.682 × √DU. */
private fun duToFlowLs(du: Double): Double = if (du <= 0) 0.0 else if (du <= 1) 0.25 else 0.682 * sqrt(du)

private fun hazenWilliams(qLs: Double, dM: Double, c: Double): Double {
    if (qLs <= 0 || dM <= 0) return 0.0
    val qM3s = qLs / 1000
    val hf = (10.67 * Math.pow(qM3s, 1.852)) / (Math.pow(c, 1.852) * Math.pow(dM, 4.87))
    return hf * 9810
}

/** Offline port of the plumbing calculators (numeric results only). */
class PlumbingEngine {
    fun pipeSizing(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.enum("region", Body.REGIONS, "vietnam")
        b.string("system", "CWDS")
        val flowUnits = b.float("flow_units", gt = 0.0)
        val material = b.string("pipe_material", "copper")
        val maxVelocity = b.float("max_velocity_m_s", default = 2.0, gt = 0.0)
        val standard = PLUMBING_STANDARDS[region] ?: "BS EN 806"
        val qLs = duToFlowLs(flowUnits)
        val c = HW_C[material] ?: 130.0
        var selectedDn = STANDARD_DN.last()
        var velocity = 0.0
        var pressurePa = 0.0
        var matched = false
        for (dn in STANDARD_DN) {
            val dM = (DN_TO_ID_MM[dn] ?: dn) / 1000.0
            val area = Math.PI * Math.pow(dM / 2, 2.0)
            val v = qLs / 1000 / area
            if (v <= maxVelocity) {
                selectedDn = dn; velocity = v; pressurePa = hazenWilliams(qLs, dM, c); matched = true
                break
            }
        }
        if (!matched) {
            val dM = (DN_TO_ID_MM[selectedDn] ?: selectedDn) / 1000.0
            velocity = qLs / 1000 / (Math.PI * Math.pow(dM / 2, 2.0))
            pressurePa = hazenWilliams(qLs, dM, c)
        }
        return linkedMapOf(
            "status" to "success", "standard" to standard, "flow_rate_l_s" to pyRound(qLs, 3), "pipe_nominal_dn" to selectedDn.toDouble(),
            "pipe_diameter_mm" to (DN_TO_ID_MM[selectedDn] ?: selectedDn).toDouble(), "pipe_material" to material,
            "velocity_m_s" to pyRound(velocity, 2), "pressure_drop_kpa_m" to pyRound(pressurePa / 1000, 4),
        )
    }

    fun drainageSizing(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.string("region", "vietnam")
        val systemType = b.string("system_type", "sanitary")
        val dischargeUnits = b.float("discharge_units", default = 50.0)
        val roofArea = b.float("roof_area_m2", default = 0.0)
        val rainfall = b.float("rainfall_intensity_mm_hr", default = 100.0)
        val gradient = b.float("gradient_percent", default = 1.0)
        val material = b.string("pipe_material", "uPVC")
        val simultaneous = b.float("simultaneous_use_factor", default = 0.7)
        val standard = DRAIN_STANDARDS[region] ?: "BS EN 12056"
        var du = 0.0
        val flowLs: Double
        if (systemType == "rainwater" && roofArea > 0) {
            flowLs = (roofArea * rainfall) / 3600
        } else {
            du = dischargeUnits
            if (du < 0) throw CalcError("discharge_units: Giá trị không hợp lệ")
            flowLs = simultaneous * sqrt(du)
        }
        val slope = max(gradient, 0.1) / 100
        val manningN = 0.011
        var selectedDn = 100
        var capacityRaw = 0.0
        var velocityRaw = 0.0
        for (dn in DRAIN_DN) {
            val rM = dn / 1000.0 / 4
            val area = (Math.PI * Math.pow(dn / 1000.0, 2.0)) / 4
            val q = (1 / manningN) * area * Math.pow(rM, 2.0 / 3) * Math.pow(slope, 0.5)
            val cap = q * 1000
            val velocity = q / area
            if (cap >= flowLs * 1.1) {
                selectedDn = dn; capacityRaw = cap; velocityRaw = velocity
                break
            }
        }
        val capacityLs = pyRound(capacityRaw, 2)
        val velocityMs = pyRound(velocityRaw, 2)
        val minVelocity = 0.75
        val selfCleaning = velocityMs >= minVelocity
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_type" to systemType,
            "discharge_units" to du, "design_flow_l_s" to pyRound(flowLs, 2), "gradient_percent" to gradient, "pipe_material" to material,
            "selected_dn" to selectedDn.toDouble(), "pipe_capacity_l_s" to capacityLs, "pipe_velocity_m_s" to velocityMs,
            "self_cleaning_velocity" to selfCleaning, "min_velocity_m_s" to minVelocity, "compliant" to (selfCleaning && capacityLs >= flowLs),
        )
    }

    fun pumpSizing(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.string("region", "vietnam")
        val systemType = b.string("system_type", "cold_water")
        val flowLs = b.float("flow_rate_l_s", default = 2.0)
        val staticHead = b.float("static_head_m", default = 20.0)
        val friction = b.float("pipe_friction_loss_m", default = 10.0)
        val velocityHead = b.float("velocity_head_m", default = 0.5)
        val pumpEff = b.float("pump_efficiency", default = 0.75)
        val motorEff = b.float("motor_efficiency", default = 0.92)
        val safety = b.float("safety_factor", default = 1.15)
        val dutyStandby = b.bool("duty_standby", true)
        if (pumpEff == 0.0 || motorEff == 0.0) throw CalcError("Hiệu suất bơm/động cơ không được bằng 0")
        val standard = PUMP_STANDARDS[region] ?: "CIBSE Guide C"
        val tdh = staticHead + friction + velocityHead
        val flowM3s = flowLs / 1000
        val hydraulicKw = (1000 * 9.81 * flowM3s * tdh) / 1000
        val shaftKw = hydraulicKw / pumpEff
        val motorKw = (shaftKw / motorEff) * safety
        val selected = STD_MOTORS.firstOrNull { it >= motorKw } ?: STD_MOTORS.last()
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_type" to systemType,
            "flow_rate_l_s" to flowLs, "flow_rate_m3_h" to pyRound(flowLs * 3.6, 1), "static_head_m" to staticHead,
            "pipe_friction_loss_m" to friction, "total_dynamic_head_m" to pyRound(tdh, 1), "hydraulic_power_kw" to pyRound(hydraulicKw, 2),
            "shaft_power_kw" to pyRound(shaftKw, 2), "motor_power_kw" to pyRound(motorKw, 2), "selected_motor_kw" to selected,
            "pump_efficiency" to pumpEff, "motor_efficiency" to motorEff, "duty_standby" to dutyStandby,
            "num_pumps" to (if (dutyStandby) 2.0 else 1.0),
        )
    }

    fun hotWaterSystem(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.string("region", "vietnam")
        val systemType = b.string("system_type", "domestic")
        val occupants = b.int("num_occupants", 50)
        val litres = b.float("hot_water_l_person_day", default = 60.0)
        val inlet = b.float("inlet_water_temp_c", default = 15.0)
        val storageTemp = b.float("storage_temp_c", default = 60.0)
        val deliveryTemp = b.float("delivery_temp_c", default = 55.0)
        val pasteurisation = b.bool("legionella_pasteurisation", true)
        val recoveryHours = b.float("recovery_time_hr", default = 4.0)
        val standbyPct = b.float("standby_loss_pct", default = 5.0)
        val standard = HW_STANDARDS[region] ?: "CIBSE Guide W"
        val daily = occupants * litres
        val deltaT = storageTemp - inlet
        val energy = (daily * 4.186 * deltaT) / 3600
        val withStandby = energy * (1 + standbyPct / 100)
        val storage = daily * 0.6
        val recovery = max(recoveryHours, 1e-6)
        val heaterKw = energy / recovery
        val tank = firstAtLeast(HW_TANKS, storage)
        return linkedMapOf(
            "status" to "success", "region" to region, "standard" to standard, "system_type" to systemType,
            "num_occupants" to occupants.toDouble(), "daily_demand_l" to pyRound(daily, 0), "peak_hourly_demand_l" to pyRound(daily / 8, 0),
            "delta_t_k" to pyRound(deltaT, 1), "energy_required_kwh_day" to pyRound(withStandby, 1), "storage_volume_l" to pyRound(storage, 0),
            "selected_tank_l" to tank, "heater_output_kw" to pyRound(heaterKw, 1), "storage_temp_c" to storageTemp, "delivery_temp_c" to deliveryTemp,
            "legionella_pasteurisation" to pasteurisation, "legionella_risk" to (if (storageTemp >= 60 && pasteurisation) "LOW" else "HIGH"),
        )
    }

    fun rainwaterHarvesting(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.string("region", "vietnam")
        val subRegion = b.string("sub_region", "")
        val roofArea = b.float("roof_area_m2", default = 1000.0)
        val rainfall = b.float("annual_rainfall_mm", default = 120.0)
        val runoff = b.float("runoff_coefficient", default = 0.85)
        val filterPct = b.float("filter_efficiency_pct", default = 90.0)
        val occupants = b.int("num_occupants", 200)
        val nonPotable = b.float("non_potable_l_person_day", default = 40.0)
        val storageDays = b.int("storage_days", 7)
        val key = region.lowercase()
        val standard = RAIN_STANDARDS[key] ?: RAIN_STANDARDS.getValue("gcc")
        val reqs = RAIN_REQUIREMENTS[key] ?: RAIN_REQUIREMENTS.getValue("gcc")
        val annualHarvest = roofArea * (rainfall / 1000) * runoff * (filterPct / 100)
        val monthly = annualHarvest / 12
        val dailyNonPotable = occupants * nonPotable
        val annualDemand = (dailyNonPotable * 365) / 1000
        val offset = if (annualDemand > 0) min(100.0, (annualHarvest / annualDemand) * 100) else 0.0
        val storageM3 = (dailyNonPotable * storageDays) / 1000
        val catchmentOk = roofArea >= reqs.minCatchmentM2
        val firstFlush = roofArea * 2
        val peakFlow = (dailyNonPotable * 1.5) / (8 * 3600)
        val tank = RAIN_TANKS.firstOrNull { it >= storageM3 } ?: RAIN_TANKS.last()
        val checks = listOf(
            check("Diện tích hứng nước đạt", "≥${formatG(reqs.minCatchmentM2)} m²", "${fixed(roofArea, 0)} m²", if (catchmentOk) "PASS" else "FAIL"),
            check("Số ngày chứa", "≥${formatG(reqs.minStorageDays)} ngày", "$storageDays ngày", if (storageDays >= reqs.minStorageDays) "PASS" else "INFO"),
            check("Bộ xả nước đầu", "2 mm/m² mái", "${fixed(firstFlush, 0)} L", "PASS"),
            check("Lọc nước", "Yêu cầu", "Có lắp đặt", "PASS"),
            check("Mức bù nhu cầu năm", "≥30%", "${fixed(offset, 1)}%", if (offset >= 30) "PASS" else "REVIEW"),
        )
        return linkedMapOf(
            "status" to "success", "region" to region, "sub_region" to subRegion, "standard" to standard, "roof_area_m2" to roofArea,
            "annual_rainfall_mm" to rainfall, "runoff_coefficient" to runoff, "filter_efficiency_pct" to filterPct,
            "annual_harvestable_m3" to pyRound(annualHarvest, 1), "monthly_harvestable_m3" to pyRound(monthly, 1),
            "daily_non_potable_demand_l" to pyRound(dailyNonPotable, 0), "annual_non_potable_demand_m3" to pyRound(annualDemand, 1),
            "demand_offset_pct" to pyRound(offset, 1), "storage_volume_required_m3" to pyRound(storageM3, 1), "selected_tank_m3" to tank,
            "first_flush_volume_l" to pyRound(firstFlush, 0), "peak_flow_l_s" to pyRound(peakFlow, 3), "compliance_checks" to checks,
        )
    }

    fun plumbingTankSizing(map: Map<String, Any?>): Out {
        val b = PIn(map)
        val region = b.string("region", "vietnam")
        val subRegion = b.string("sub_region", "")
        val tankType = b.string("tank_type", "cold_water")
        val occupants = b.int("num_occupants", 500)
        val dwellings = b.int("dwelling_units", 0)
        val dailyPerPerson = b.float("daily_demand_l_person", default = 200.0)
        val storageHours = b.float("storage_hours", default = 24.0)
        val fireReserve = b.float("fire_reserve_l", default = 0.0)
        val material = b.string("tank_material", "GRP")
        b.float("operating_pressure_bar", default = 3.0)
        val key = region.lowercase()
        val standard = TANK_STANDARDS[key] ?: TANK_STANDARDS.getValue("gcc")
        val perCapita = PER_CAPITA_L[key] ?: 200.0
        val dailyDemand = occupants * dailyPerPerson
        val dwellingDemand = dwellings * 450.0
        val totalDaily = max(dailyDemand, dwellingDemand)
        val coldStorage = totalDaily * (storageHours / 24)
        val totalVolume = coldStorage + fireReserve
        val gross = totalVolume / 0.9
        val peakFlow = (totalDaily * 0.1) / 60
        val inletFlow = coldStorage / (12 * 3600)
        val tank = firstAtLeast(TANK_SIZES, gross)
        val overflowDn = if (gross < 5000) 50 else if (gross < 25000) 80 else 100
        val hoursOk = storageHours >= (if (key == "gcc" || key == "india") 24 else 12)
        val checks = listOf(
            check("Đủ chứa nước lạnh", "≥${formatG(perCapita)} L/người/ngày", "${fixed(dailyPerPerson, 0)} L/người", if (dailyPerPerson >= perCapita) "PASS" else "REVIEW"),
            check("Thời gian chứa", "≥24 giờ (GCC/Ấn Độ) / ≥12 giờ (Châu Âu/Úc)", "${fixed(storageHours, 0)} giờ", if (hoursOk) "PASS" else "REVIEW"),
            check("Tách khoang trữ nước PCCC", "Khu vực riêng hoặc bể riêng", if (fireReserve > 0) "Có trữ" else "Không yêu cầu", "PASS"),
            check("Ống tràn", "DN≥50 / xả trọng lực tự do", "DN$overflowDn", "PASS"),
            check("Vật liệu bể", "Chất lượng thực phẩm / đạt WRAS", material, if (material in FOOD_GRADE) "PASS" else "REVIEW"),
        )
        return linkedMapOf(
            "status" to "success", "region" to region, "sub_region" to subRegion, "standard" to standard, "tank_type" to tankType,
            "num_occupants" to occupants.toDouble(), "total_daily_demand_l" to pyRound(totalDaily, 0), "cold_storage_l" to pyRound(coldStorage, 0),
            "fire_reserve_l" to pyRound(fireReserve, 0), "total_volume_required_l" to pyRound(totalVolume, 0),
            "gross_tank_volume_l" to pyRound(gross, 0), "selected_tank_l" to tank, "selected_tank_m3" to pyRound(tank / 1000, 1),
            "peak_flow_l_min" to pyRound(peakFlow, 1), "inlet_flow_l_s" to pyRound(inletFlow, 3), "overflow_pipe_dn_mm" to overflowDn.toDouble(),
            "tank_material" to material, "compliance_checks" to checks,
        )
    }
}
