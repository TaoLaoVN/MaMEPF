package com.mamepf.app.engine

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.sqrt

/** HVAC rounding: Python half-even, with the TypeScript port's 1e-9 tie tolerance. */
private fun mRound(value: Double, ndigits: Int): Double {
    if (value.isNaN() || value.isInfinite()) return value
    val factor = Math.pow(10.0, ndigits.toDouble())
    val scaled = value * factor
    val neg = scaled < 0
    val a = abs(scaled)
    val fl = floor(a)
    val diff = a - fl
    val roundedAbs = when {
        abs(diff - 0.5) <= 1e-9 -> if (fl % 2.0 == 0.0) fl else fl + 1
        diff > 0.5 -> fl + 1
        else -> fl
    }
    val result = (if (neg) -1.0 else 1.0) * roundedAbs / factor
    return if (result == 0.0) 0.0 else result
}

private val SOLAR_GAIN = mapOf(
    "gcc" to mapOf("N" to 90.0, "NE" to 320.0, "E" to 480.0, "SE" to 420.0, "S" to 200.0, "SW" to 420.0, "W" to 480.0, "NW" to 320.0, "H" to 800.0),
    "vietnam" to mapOf("N" to 80.0, "NE" to 300.0, "E" to 450.0, "SE" to 400.0, "S" to 250.0, "SW" to 400.0, "W" to 450.0, "NW" to 300.0, "H" to 750.0),
    "europe" to mapOf("N" to 60.0, "NE" to 200.0, "E" to 350.0, "SE" to 320.0, "S" to 250.0, "SW" to 320.0, "W" to 350.0, "NW" to 200.0, "H" to 650.0),
    "india" to mapOf("N" to 80.0, "NE" to 300.0, "E" to 450.0, "SE" to 400.0, "S" to 250.0, "SW" to 400.0, "W" to 450.0, "NW" to 300.0, "H" to 750.0),
    "australia" to mapOf("N" to 250.0, "NE" to 380.0, "E" to 450.0, "SE" to 320.0, "S" to 120.0, "SW" to 320.0, "W" to 450.0, "NW" to 380.0, "H" to 700.0),
)

private class Cond(val db: Double, val wb: Double, val indoorDb: Double, val indoorRh: Double, val standard: String)

private val DESIGN = mapOf(
    "gcc" to Cond(46.0, 28.0, 24.0, 50.0, "ASHRAE 55 / CIBSE A / DEWA"),
    "vietnam" to Cond(35.0, 28.0, 24.0, 50.0, "Việt Nam — TCVN 5687:2024 / QCVN 02:2022/BXD; giả thiết sơ bộ 35 °C DB / 28 °C WB, bức xạ mẫu nhiệt đới"),
    "europe" to Cond(32.0, 23.0, 24.0, 50.0, "EN 15251 / CIBSE Guide A"),
    "india" to Cond(42.0, 28.0, 24.0, 55.0, "NBC 2016 Part 8 / ASHRAE 55"),
    "australia" to Cond(38.0, 27.0, 24.0, 50.0, "AS 1668.2 / ASHRAE 55 / NCC"),
)

private val HEATING_STANDARDS = mapOf(
    "gcc" to "ASHRAE 90.1 / ADM Guidelines", "vietnam" to "Việt Nam — TCVN 5687:2024 / QCVN 02:2022/BXD (Tổn thất nhiệt mùa đông)",
    "europe" to "EN 12831:2017 / CIBSE Guide A", "india" to "NBC 2016 Part 8 / IS SP7", "australia" to "NCC 2022 Section J / AS/NZS 4600",
)

private val VENTILATION_STANDARDS = mapOf(
    "gcc" to "ASHRAE 62.1 / DEWA / ADDC Guidelines", "vietnam" to "Việt Nam — TCVN 5687:2024 (Bảng 1: Định mức cấp gió tươi ngoài trời)",
    "europe" to "CIBSE Guide B2 / BS EN 15251 / BS EN 16798", "india" to "NBC 2016 / IS 3103 / ECBC 2017",
    "australia" to "AS 1668.2 / NCC 2022 / AIRAH DA19",
)

private val NUMERIC = Regex("^[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?$")

private class FloatOpts(val required: Boolean = false, val def: Double = 0.0, val gt: Double? = null, val ge: Double? = null, val le: Double? = null)

/** Collects every field problem, then reports them together like the web version. */
private class MechIn(val body: Map<String, Any?>) {
    val errors = mutableListOf<String>()

    fun float(name: String, o: FloatOpts = FloatOpts()): Double {
        if (!body.containsKey(name)) {
            if (o.required) errors += "$name: Trường bắt buộc"
            return o.def
        }
        val raw = body[name]
        val n: Double = when {
            raw is Boolean -> if (raw) 1.0 else 0.0
            raw is Number && raw.toDouble().isFinite() -> raw.toDouble()
            raw is String -> {
                val t = raw
                if (!NUMERIC.matches(t)) {
                    errors += "$name: Không thể phân tích chuỗi thành một số hợp lệ"; return o.def
                }
                t.toDouble()
            }
            else -> {
                errors += "$name: Giá trị phải là một số hợp lệ"; return o.def
            }
        }
        if (o.gt != null && !(n > o.gt)) { errors += "$name: Giá trị phải lớn hơn ${formatG(o.gt)}"; return o.def }
        if (o.ge != null && !(n >= o.ge)) { errors += "$name: Giá trị phải lớn hơn hoặc bằng ${formatG(o.ge)}"; return o.def }
        if (o.le != null && !(n <= o.le)) { errors += "$name: Giá trị phải nhỏ hơn hoặc bằng ${formatG(o.le)}"; return o.def }
        return n
    }

    fun int(name: String, o: FloatOpts = FloatOpts()): Double {
        if (!body.containsKey(name)) {
            if (o.required) errors += "$name: Trường bắt buộc"
            return o.def
        }
        val raw = body[name]
        val v: Double = when {
            raw is Boolean -> return if (raw) 1.0 else 0.0
            raw is Number -> {
                val d = raw.toDouble()
                if (d != floor(d)) {
                    errors += "$name: Giá trị phải là số nguyên hợp lệ, không được có phần thập phân"; return o.def
                }
                d
            }
            raw is String -> {
                val p = if (NUMERIC.matches(raw)) raw.toDouble() else null
                if (p == null || p != floor(p)) {
                    errors += "$name: Không thể phân tích chuỗi thành một số nguyên hợp lệ"; return o.def
                }
                p
            }
            else -> {
                errors += "$name: Giá trị phải là một số nguyên hợp lệ"; return o.def
            }
        }
        if (o.ge != null && !(v >= o.ge)) { errors += "$name: Giá trị phải lớn hơn hoặc bằng ${formatG(o.ge)}"; return o.def }
        return v
    }

    fun string(name: String, def: String): String {
        if (!body.containsKey(name)) return def
        val raw = body[name]
        if (raw is String) return raw
        errors += "$name: Giá trị phải là một chuỗi hợp lệ"
        return def
    }

    fun throwIfAny() {
        if (errors.isNotEmpty()) throw CalcError(errors.joinToString("; "))
    }
}

private fun pyRepr(n: Double): String = when {
    n.isNaN() || n.isInfinite() -> n.toString()
    n == floor(n) -> "${n.toLong()}.0"
    else -> {
        var out: String? = null
        for (digits in 1..15) {
            if (abs(mRound(n, digits) - n) <= 1e-9) {
                val t = mFixed(n, digits).trimEnd('0')
                out = if (t.contains('.')) t else "$t.0"
                break
            }
        }
        out ?: formatG(n)
    }
}

private fun mFixed(value: Double, digits: Int): String {
    val rounded = mRound(value, digits)
    val neg = rounded < 0
    val factor = Math.pow(10.0, digits.toDouble())
    val scaled = Math.round(abs(rounded) * factor + 1e-8)
    val intPart = scaled / factor.toLong()
    val frac = scaled % factor.toLong()
    val body = if (digits > 0) "$intPart.${frac.toString().padStart(digits, '0')}" else intPart.toString()
    return if (neg && scaled != 0L) "-$body" else body
}

/** Offline port of the HVAC calculators (numeric results only). */
class MechanicalEngine {
    fun coolingLoad(map: Map<String, Any?>): Out {
        val m = MechIn(map)
        var region = "vietnam"
        if (map.containsKey("region")) {
            val raw = map["region"]
            if (raw is String && raw in Body.REGIONS) region = raw
            else m.errors += "region: Giá trị phải là 'vietnam', 'gcc', 'europe', 'india' hoặc 'australia'"
        }
        val zoneName = m.string("zone_name", "Zone 1")
        m.string("zone_type", "office")
        val floorArea = m.float("floor_area_m2", FloatOpts(required = true, gt = 0.0))
        val height = m.float("height_m", FloatOpts(def = 3.0, gt = 0.0))
        val glassArea = m.float("glass_area_m2", FloatOpts(def = 10.0, ge = 0.0))
        val glassU = m.float("glass_u_value", FloatOpts(def = 2.8, gt = 0.0))
        val shgc = m.float("glass_shgc", FloatOpts(def = 0.4, ge = 0.0, le = 1.0))
        val orientation = m.string("glass_orientation", "W")
        val wallArea = m.float("wall_area_m2", FloatOpts(def = 60.0, ge = 0.0))
        val wallU = m.float("wall_u_value", FloatOpts(def = 0.45, gt = 0.0))
        val roofArea = m.float("roof_area_m2", FloatOpts(def = 0.0, ge = 0.0))
        val roofU = m.float("roof_u_value", FloatOpts(def = 0.35, gt = 0.0))
        val occupancy = m.int("occupancy", FloatOpts(def = 10.0, ge = 0.0))
        val metabolic = m.float("metabolic_rate_w", FloatOpts(def = 90.0, gt = 0.0))
        val equipmentWm2 = m.float("equipment_w_m2", FloatOpts(def = 20.0, ge = 0.0))
        val lightingWm2 = m.float("lighting_w_m2", FloatOpts(def = 10.0, ge = 0.0))
        val freshPerPerson = m.float("fresh_air_l_s_person", FloatOpts(def = 10.0, ge = 0.0))
        val cop = m.float("cop", FloatOpts(def = 3.0, gt = 0.0))
        val safety = m.float("safety_factor", FloatOpts(def = 1.1, ge = 1.0, le = 2.0))
        m.throwIfAny()

        val cond = DESIGN.getValue(region)
        val dt = cond.db - cond.indoorDb
        val isol = SOLAR_GAIN.getValue(region)[orientation.uppercase()] ?: 400.0
        val solarW = glassArea * isol * shgc
        val condGlassW = glassArea * glassU * dt
        val condWallW = (wallArea - glassArea) * wallU * dt
        val condRoofW = roofArea * roofU * (cond.db + 10 - cond.indoorDb)
        val occSensibleW = occupancy * metabolic
        val occLatentW = occupancy * 55
        val lightingW = floorArea * lightingWm2
        val equipmentW = floorArea * equipmentWm2
        val freshLs = occupancy * freshPerPerson
        val rho = 1.2
        val cp = 1006.0
        val ventSensibleW = rho * (freshLs / 1000) * cp * dt
        val ventLatentW = rho * (freshLs / 1000) * 2501000 * (0.019 - 0.01)
        val ventilationLoadW = ventSensibleW + max(ventLatentW, 0.0)
        val totalSensibleW = solarW + condGlassW + condWallW + condRoofW + occSensibleW + lightingW + equipmentW + ventSensibleW
        val totalLatentW = occLatentW + max(ventLatentW, 0.0)
        val totalW = (totalSensibleW + totalLatentW) * safety
        val vol = floorArea * height
        val supplyM3s = totalSensibleW / (rho * cp * 8)
        val breakdown = LinkedHashMap<String, Any?>()
        breakdown["solar_gain"] = mRound(solarW, 1)
        breakdown["conduction_glass"] = mRound(condGlassW, 1)
        breakdown["conduction_wall"] = mRound(condWallW, 1)
        breakdown["conduction_roof"] = mRound(condRoofW, 1)
        breakdown["occupants"] = mRound(occSensibleW, 1)
        breakdown["lighting"] = mRound(lightingW, 1)
        breakdown["equipment"] = mRound(equipmentW, 1)
        breakdown["ventilation"] = mRound(ventilationLoadW, 1)
        return linkedMapOf(
            "status" to "success", "zone_name" to zoneName, "standard_reference" to cond.standard,
            "outdoor_db_c" to cond.db, "outdoor_wb_c" to cond.wb, "indoor_db_c" to cond.indoorDb, "indoor_rh_pct" to cond.indoorRh,
            "floor_area_m2" to floorArea, "load_breakdown_w" to breakdown,
            "total_sensible_w" to mRound(totalSensibleW, 0), "total_latent_w" to mRound(totalLatentW, 0),
            "total_cooling_w" to mRound(totalW, 0), "total_cooling_kw" to mRound(totalW / 1000, 2),
            "total_cooling_tr" to mRound(totalW / 3517, 2), "cooling_w_per_m2" to mRound(totalW / floorArea, 1),
            "cooling_tr_per_100m2" to mRound(((totalW / floorArea) * 100) / 3517, 2),
            "supply_airflow_l_s" to mRound(supplyM3s * 1000, 1), "fresh_air_l_s" to mRound(freshLs, 1),
            "room_air_changes_per_hour" to mRound((supplyM3s * 3600) / vol, 1), "chiller_power_kw" to mRound(totalW / 1000 / cop, 2),
        )
    }

    fun ductSizing(map: Map<String, Any?>): Out {
        val m = MechIn(map)
        val segmentId = m.string("segment_id", "S1")
        val airflow = m.float("airflow_l_s", FloatOpts(required = true, gt = 0.0))
        val ductType = m.string("duct_type", "rectangular")
        val maxVelocity = m.float("max_velocity_m_s", FloatOpts(def = 8.0, gt = 0.0))
        val friction = m.float("friction_rate_pa_m", FloatOpts(def = 0.8, gt = 0.0))
        m.throwIfAny()

        val q = airflow / 1000
        val rho = 1.2
        val f = 0.02
        var d = Math.pow(f * rho * 8 * q * q / (Math.PI * Math.PI * friction), 1.0 / 5)
        var v = q / ((Math.PI * d * d) / 4)
        val pressureDrop: Double
        var velocityLimited = false
        if (v > maxVelocity) {
            velocityLimited = true
            v = maxVelocity
            d = sqrt((4 * q) / (Math.PI * v))
            pressureDrop = (f * rho * v * v) / (2 * d)
        } else {
            pressureDrop = friction
        }
        val areaRound = (Math.PI * d * d) / 4
        var diameterMm: Double? = null
        var widthMm: Double? = null
        var heightMm: Double? = null
        val velocity: Double
        val hydraulicMm: Double
        val pressure: Double
        val ductArea: Double
        if (ductType == "circular") {
            diameterMm = mRound(d * 1000, 0)
            velocity = mRound(v, 2)
            hydraulicMm = mRound(d * 1000, 0)
            pressure = mRound(pressureDrop, 3)
            ductArea = mRound(areaRound, 4)
        } else {
            val w = sqrt(areaRound * 2)
            val h = w / 2
            val wStd = ceil((w * 1000) / 50) * 50
            val hStd = ceil((h * 1000) / 50) * 50
            val wM = wStd / 1000
            val hM = hStd / 1000
            val areaRect = wM * hM
            val vActual = q / areaRect
            val dh = (2 * wM * hM) / (wM + hM)
            widthMm = wStd
            heightMm = hStd
            velocity = mRound(vActual, 2)
            hydraulicMm = mRound(dh * 1000, 1)
            pressure = mRound((f * rho * vActual * vActual) / (2 * dh), 3)
            ductArea = mRound(areaRect, 4)
        }
        val region = (map["region"] as? String) ?: "vietnam"
        return linkedMapOf(
            "status" to "success", "region" to region,
            "standard" to (if (region == "vietnam") "Việt Nam — TCVN 5687:2024 (Mục 6: Vận tốc giới hạn đường ống theo tiêu chuẩn độ ồn)" else "ASHRAE / CIBSE"),
            "segment_id" to segmentId, "airflow_l_s" to airflow, "duct_type" to ductType, "velocity_m_s" to velocity,
            "diameter_mm" to diameterMm, "width_mm" to widthMm, "height_mm" to heightMm, "hydraulic_diameter_mm" to hydraulicMm,
            "pressure_drop_pa_m" to pressure, "duct_area_m2" to ductArea,
            "velocity_limited" to velocityLimited,
            "note" to (if (velocityLimited)
                "Giới hạn vận tốc ở ${pyRepr(maxVelocity)} m/s; ống gió được nâng cỡ, ma sát thực tế ${mFixed(pressureDrop, 3)} Pa/m khác mục tiêu ${pyRepr(friction)} Pa/m."
            else ""),
        )
    }

    fun heatingLoad(map: Map<String, Any?>): Out {
        val m = MechIn(map)
        val region = m.string("region", "vietnam")
        val zoneName = m.string("zone_name", "Zone 1")
        val zoneType = m.string("zone_type", "office")
        val floorArea = m.float("floor_area_m2", FloatOpts(def = 100.0))
        val height = m.float("height_m", FloatOpts(def = 3.0))
        val wallArea = m.float("wall_area_m2", FloatOpts(def = 80.0))
        val wallU = m.float("wall_u_value", FloatOpts(def = 0.3))
        val roofArea = m.float("roof_area_m2", FloatOpts(def = 100.0))
        val roofU = m.float("roof_u_value", FloatOpts(def = 0.2))
        val windowArea = m.float("window_area_m2", FloatOpts(def = 20.0))
        val windowU = m.float("window_u_value", FloatOpts(def = 1.4))
        val floorUninsulated = m.float("floor_area_m2_uninsulated", FloatOpts(def = 0.0))
        val floorU = m.float("floor_u_value", FloatOpts(def = 0.25))
        val infiltration = m.float("infiltration_ach", FloatOpts(def = 0.5))
        val outdoor = m.float("outdoor_design_temp_c", FloatOpts(def = -5.0))
        val indoor = m.float("indoor_design_temp_c", FloatOpts(def = 21.0))
        val safety = m.float("safety_factor", FloatOpts(def = 1.15))
        m.throwIfAny()
        val dt = indoor - outdoor
        val fabricW = (wallArea * wallU + roofArea * roofU + windowArea * windowU + floorUninsulated * floorU) * dt
        val infiltrationW = infiltration * floorArea * height * 0.33 * dt
        val totalW = (fabricW + infiltrationW) * safety
        val perM2 = totalW / max(floorArea, 1.0)
        return linkedMapOf(
            "status" to "success", "zone_name" to zoneName, "zone_type" to zoneType, "region" to region,
            "standard" to (HEATING_STANDARDS[region] ?: "EN 12831:2017"),
            "outdoor_design_temp_c" to outdoor, "indoor_design_temp_c" to indoor, "delta_t_k" to mRound(dt, 1),
            "fabric_heat_loss_w" to mRound(fabricW, 0), "infiltration_heat_loss_w" to mRound(infiltrationW, 0),
            "total_heat_loss_w" to mRound(totalW, 0), "total_heat_loss_kw" to mRound(totalW / 1000, 2),
            "heat_load_w_per_m2" to mRound(perM2, 1), "safety_factor" to safety,
        )
    }

    fun ventilation(map: Map<String, Any?>): Out {
        val m = MechIn(map)
        val region = m.string("region", "vietnam")
        val zoneName = m.string("zone_name", "Zone 1")
        m.string("zone_type", "office")
        val floorArea = m.float("floor_area_m2", FloatOpts(def = 200.0))
        val height = m.float("height_m", FloatOpts(def = 3.0))
        val occupancy = m.int("occupancy", FloatOpts(def = 20.0))
        val method = m.string("fresh_air_method", "occupancy")
        val perPerson = m.float("fresh_air_l_s_person", FloatOpts(def = 10.0))
        val freshAch = m.float("fresh_air_ach", FloatOpts(def = 6.0))
        val freshPerM2 = m.float("fresh_air_l_s_m2", FloatOpts(def = 1.5))
        val supplyTemp = m.float("supply_air_temp_c", FloatOpts(def = 18.0))
        val roomTemp = m.float("room_temp_c", FloatOpts(def = 22.0))
        val coolingKw = m.float("cooling_load_kw", FloatOpts(def = 10.0))
        m.throwIfAny()
        val volume = floorArea * height
        val freshAirLs: Double
        val methodDesc: String
        when (method) {
            "occupancy" -> {
                freshAirLs = occupancy * perPerson
                methodDesc = "${formatG(occupancy)} người × ${pyRepr(perPerson)} L/s·người"
            }
            "ach" -> {
                freshAirLs = (freshAch * volume) / 3.6
                methodDesc = "${pyRepr(freshAch)} ACH × ${mFixed(volume, 0)} m³"
            }
            else -> {
                freshAirLs = freshPerM2 * floorArea
                methodDesc = "${pyRepr(freshPerM2)} L/s·m² × ${mFixed(floorArea, 0)} m²"
            }
        }
        val freshAirM3h = freshAirLs * 3.6
        val achAchieved = freshAirM3h / max(volume, 1.0)
        val rawDt = roomTemp - supplyTemp
        val deltaT = if (rawDt >= 2) rawDt else 2.0
        val supplyAirM3h = (coolingKw * 3600) / (1.2 * 1.005 * deltaT)
        val totalSupply = max(supplyAirM3h, freshAirM3h)
        return linkedMapOf(
            "status" to "success", "zone_name" to zoneName, "region" to region,
            "standard" to (VENTILATION_STANDARDS[region] ?: "ASHRAE 62.1"), "fresh_air_method" to method,
            "method_description" to methodDesc, "fresh_air_l_s" to mRound(freshAirLs, 1), "fresh_air_m3_h" to mRound(freshAirM3h, 0),
            "ach_achieved" to mRound(achAchieved, 2), "supply_air_delta_t_k" to mRound(deltaT, 1),
            "supply_air_from_cooling_m3_h" to mRound(supplyAirM3h, 0), "total_supply_air_m3_h" to mRound(totalSupply, 0),
            "fresh_air_l_s_person" to mRound(freshAirLs / max(occupancy, 1.0), 1),
            "fresh_air_l_s_m2" to mRound(freshAirLs / max(floorArea, 1.0), 2),
        )
    }
}
