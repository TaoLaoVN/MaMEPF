package com.mamepf.app.engine

import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt
import kotlin.math.tan

typealias Out = LinkedHashMap<String, Any?>

private fun result(vararg pairs: Pair<String, Any?>): Out = LinkedHashMap<String, Any?>().apply { pairs.forEach { put(it.first, it.second) } }

private fun d(vararg v: Double) = v.toList()

private val TRANSFORMER_SIZES = d(50.0, 100.0, 160.0, 200.0, 250.0, 315.0, 400.0, 500.0, 630.0, 800.0, 1000.0, 1250.0, 1600.0, 2000.0, 2500.0, 3150.0)

private val ILLUMINANCE = mapOf(
    "office" to 500.0, "open_plan_office" to 500.0, "meeting_room" to 300.0, "reception" to 300.0, "corridor" to 100.0,
    "staircase" to 150.0, "toilet_wc" to 200.0, "lobby" to 200.0, "loading_bay" to 150.0, "warehouse" to 200.0, "workshop" to 300.0,
    "classroom" to 300.0, "library" to 500.0, "hospital_ward" to 100.0, "hospital_icu" to 500.0, "hospital_theatre" to 1000.0,
    "retail" to 500.0, "supermarket" to 750.0, "car_park_indoor" to 75.0, "car_park_ramp" to 300.0, "kitchen_commercial" to 500.0,
)
private val GCC_LPD = mapOf("office" to 10.7, "classroom" to 10.7, "corridor" to 7.6, "warehouse" to 8.0, "default" to 11.0)
private val EU_LPD = mapOf("office" to 9.0, "classroom" to 9.0, "corridor" to 6.0, "warehouse" to 7.0, "default" to 10.0)
private val VN_LPD = mapOf("office" to 9.0, "classroom" to 9.0, "corridor" to 6.0, "warehouse" to 7.0, "default" to 10.0)
private val LPD = mapOf("gcc" to GCC_LPD, "vietnam" to VN_LPD, "europe" to EU_LPD, "india" to GCC_LPD, "australia" to EU_LPD)
private val UF_K = d(0.6, 0.8, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0)
private val UF_V = d(0.33, 0.4, 0.46, 0.52, 0.57, 0.64, 0.69, 0.73, 0.79, 0.82)
private val LIGHTING_STANDARDS = mapOf(
    "vietnam" to "Việt Nam — độ rọi tham khảo EN 12464-1",
    "gcc" to "EN 12464-1:2021 / DEWA Circular / CIBSE LG Series",
    "europe" to "EN 12464-1:2021 (CEN) / CIBSE Lighting Guide",
    "india" to "NBC 2016 Part 8 / SP:72 (S&T):2010 / IS 3646",
    "australia" to "AS/NZS 1680 Interior Lighting / NCC Section J6",
)

private class PfRule(val minPf: Double, val note: String)

private val PF_THRESHOLDS = mapOf(
    "gcc" to PfRule(0.9, "DEWA/ADDC/KAHRAMAA: PF tối thiểu 0.90, bị phạt nếu thấp hơn"),
    "vietnam" to PfRule(0.9, "Việt Nam: ngưỡng PF 0,90 theo quy định Thông tư 39/2015/TT-BCT & Thông tư 30/2019/TT-BCT của Bộ Công Thương (cosφ ≥ 0.90)"),
    "europe" to PfRule(0.95, "UK/EU: PF tối thiểu 0.95 cho biểu giá công nghiệp"),
    "india" to PfRule(0.9, "CEA: PF tối thiểu 0.90; MSEDCL/BESCOM có ưu đãi trên 0.95"),
    "australia" to PfRule(0.9, "AS/NZS 3000: điện lực yêu cầu PF ≥ 0.90"),
)
private val STANDARD_KVAR = d(2.5, 5.0, 7.5, 10.0, 12.5, 15.0, 20.0, 25.0, 30.0, 40.0, 50.0, 60.0, 75.0, 100.0, 125.0, 150.0, 200.0, 250.0, 300.0, 400.0, 500.0, 600.0, 750.0, 1000.0)
private val APFC_STEPS = d(10.0, 12.5, 15.0, 20.0, 25.0, 30.0, 40.0, 50.0, 75.0, 100.0)

private fun nextKvar(kvar: Double): Double = STANDARD_KVAR.firstOrNull { it >= kvar } ?: (pyRound(kvar * 1.1 / 50) * 50)

private val MOTOR_START = mapOf("DOL" to 6.0, "STAR_DELTA" to 2.5, "VFD" to 1.5, "SOFT_STARTER" to 2.0, "CAPACITOR" to 2.5)
private val STANDARD_GEN = d(
    20.0, 25.0, 30.0, 38.0, 45.0, 60.0, 75.0, 100.0, 125.0, 150.0, 175.0, 200.0, 250.0, 275.0, 300.0, 350.0, 400.0, 450.0, 500.0, 600.0,
    650.0, 750.0, 850.0, 1000.0, 1100.0, 1250.0, 1500.0, 1750.0, 2000.0, 2250.0, 2500.0, 2750.0, 3000.0, 3500.0, 4000.0,
)

private class GenRule(val standard: String, val note: String, val oversizing: Double)

private val GEN_NOTES = mapOf(
    "gcc" to GenRule("ISO 8528 / BS 7671 / IEC 60034", "GCC: Giảm định mức cho nhiệt độ môi trường hiện trường 50°C. Nhiên liệu: diesel, LFO. Định mức tối thiểu 110% cho chế độ sự cố.", 1.25),
    "vietnam" to GenRule("Việt Nam — ISO 8528 / IEC 60034", "Hệ số dự phòng 1,20 là giả thiết thiết kế; kiểm tra điều kiện hiện trường và catalogue hãng.", 1.2),
    "europe" to GenRule("ISO 8528 / BS 7671 / EN 12601", "UK/EU: Định mức IEC 60034. Phần M của Quy chuẩn xây dựng để tuân thủ phòng cháy.", 1.2),
    "india" to GenRule("IS 4722 / IS 3043 / CPWD Spec 2019", "Ấn Độ: IS 4722 cho máy phát. CPWD khuyến nghị công suất dự phòng 1.25× tải cho bộ máy phát dự phòng.", 1.25),
    "australia" to GenRule("ISO 8528 / AS 3010 / AS/NZS 4509", "Úc: Dây dẫn máy phát theo AS 3010. Yêu cầu năng lượng Mục J của NCC.", 1.2),
)

private fun nextGen(kva: Double): Double = STANDARD_GEN.firstOrNull { it >= kva } ?: (pyRound(kva * 1.1 / 250) * 250)

private val STANDARD_UPS = d(
    1.0, 2.0, 3.0, 5.0, 6.0, 8.0, 10.0, 15.0, 20.0, 30.0, 40.0, 60.0, 80.0, 100.0, 120.0, 160.0, 200.0, 250.0, 300.0, 400.0, 500.0, 600.0,
    800.0, 1000.0, 1200.0, 1600.0, 2000.0, 2500.0, 3000.0,
)

private class Battery(val cell: Double, val dod: Double, val description: String)

private val BATTERY = mapOf(
    "VRLA_AGM" to Battery(2.0, 0.8, "Chì - axit điều tiết van — AGM (UPS tiêu chuẩn)"),
    "VRLA_GEL" to Battery(2.0, 0.8, "Chì - axit điều tiết van — Gel"),
    "LI_ION" to Battery(3.6, 0.9, "Lithium Ion — LFP hoặc NMC"),
)

private class UpsRule(val standard: String, val note: String, val autonomy: Double)

private val UPS_NOTES = mapOf(
    "gcc" to UpsRule("IEC 62040-1 / IEC 62040-3 / BS 6290", "GCC: Trung tâm dữ liệu thường yêu cầu dự phòng N+1. DEWA: 50Hz. Thông gió phòng ắc quy theo BS 6290.", 10.0),
    "vietnam" to UpsRule("Việt Nam — IEC 62040 / IEC 62040-3", "Thời gian 10 phút là giả thiết sơ bộ, xác nhận theo yêu cầu tải.", 10.0),
    "europe" to UpsRule("IEC 62040-1 / IEC 62040-3 / EN 50171", "EU: EN 50171 cho hệ ắc quy trung tâm. BS 6290 cho phòng ắc quy chì - axit. Bắt buộc gắn nhãn CE.", 10.0),
    "india" to UpsRule("IS 1885 / IEC 62040-1 / IS 16282", "Ấn Độ: IS 16282 cho hệ thống UPS. NBC 2016 khuyến nghị thời gian cấp điện tối thiểu 30 phút cho tải y tế quan trọng.", 30.0),
    "australia" to UpsRule("AS/NZS 62040.1 / AS 3011", "Úc: AS 3011 cho ắc quy thứ cấp. Tối thiểu 10 phút cho văn phòng, khuyến nghị 60 phút cho trung tâm dữ liệu.", 10.0),
)

private val PANEL_RATINGS = (d(6.0, 10.0, 13.0, 16.0, 20.0, 25.0, 32.0, 40.0, 50.0, 63.0) +
    d(63.0, 80.0, 100.0, 125.0, 160.0, 200.0, 250.0, 315.0, 400.0, 500.0, 630.0, 800.0, 1000.0, 1250.0, 1600.0) +
    d(800.0, 1000.0, 1250.0, 1600.0, 2000.0, 2500.0, 3200.0, 4000.0)).sorted()

private fun nextProtection(ib: Double): Double = PANEL_RATINGS.firstOrNull { it >= ib } ?: (pyRound(ib * 1.25 / 100) * 100)

private val AU_METHOD = mapOf("A1" to "col_6", "A2" to "col_6", "B1" to "col_6", "B2" to "col_6", "C" to "col_22", "D1" to "col_13", "D2" to "col_9", "E" to "col_23", "F" to "col_24")
private val AU_CABLE = mapOf("XLPE_CU" to "X90_CU", "PVC_CU" to "V75_CU", "XLPE_AL" to "X90_AL")

private fun normaliseAustralia(region: String, method: String, cable: String): Pair<String, String> =
    if (region.lowercase() == "australia") (AU_METHOD[method.uppercase()] ?: method) to (AU_CABLE[cable.uppercase()] ?: cable) else method to cable

private fun resolveMethod(adapter: Adapter, cableType: String, method: String): String {
    val probe = adapter.sizes[0]
    try {
        adapter.current(cableType, method, probe)
        return method
    } catch (_: RatingError) {
    }
    for (candidate in adapter.methods.keys) {
        try {
            adapter.current(cableType, candidate, probe)
            return candidate
        } catch (_: RatingError) {
        }
    }
    return method
}

/** Offline port of the general electrical calculators (numeric results only). */
class ElectricalEngine(data: StandardsData) {
    private val adapters = Adapters(data)

    private inline fun <T> guarded(block: () -> T): T {
        try {
            return block()
        } catch (e: RatingError) {
            throw CalcError(e.message.orEmpty())
        }
    }

    fun voltageDrop(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionEnum()
        val sub = b.string("sub_region", "")
        var cable = b.string("cable_type", "XLPE_CU")
        cable = normaliseAustralia(region, "C", cable).second
        val size = b.float("conductor_size_mm2", Rng(gt = 0.0))
        val lengthM = b.float("cable_length_m", Rng(gt = 0.0))
        val current = b.float("design_current_a", Rng(gt = 0.0))
        val phases = b.literalInt("phases", listOf(1, 3), 3)
        val circuit = b.literal("circuit_type", listOf("power", "lighting"), "power")
        val adapter = adapters.forRegion(region, sub)
        val voltage = if (phases == 3) adapter.voltageLv else adapter.voltagePhase
        val mvAm = adapter.voltageDropMv(cable, size, phases)
        val totalMv = current * lengthM * mvAm
        val totalV = totalMv / 1000
        val pct = (totalV / voltage) * 100
        val limit = adapter.voltageDropLimit(circuit)
        val compliant = pct <= limit
        val out = result(
            "status" to "success", "conductor_size_mm2" to size, "cable_length_m" to lengthM, "design_current_a" to current,
            "supply_voltage_v" to voltage, "vd_mv_am" to pyRound(mvAm, 3), "vd_total_mv" to pyRound(totalMv, 1),
            "vd_total_v" to pyRound(totalV, 3), "vd_percent" to pyRound(pct, 2), "vd_limit_percent" to limit,
            "receiving_end_voltage_v" to pyRound(voltage - totalV, 1), "compliant" to compliant,
            "recommended_size_mm2" to null, "recommended_vd_pct" to null, "standard" to adapter.cableSizingStandard,
        )
        if (!compliant) {
            for (candidate in adapter.sizes) {
                if (!(candidate > size)) continue
                val mv = current * lengthM * adapter.voltageDropMv(cable, candidate, phases)
                val nextPct = (mv / 1000 / voltage) * 100
                if (nextPct <= limit) {
                    out["recommended_size_mm2"] = candidate
                    out["recommended_vd_pct"] = pyRound(nextPct, 2)
                    break
                }
            }
        }
        out
    }

    fun maximumDemand(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionEnum()
        val supply = b.float("supply_voltage_lv", Rng(gt = 0.0), 400.0)
        val diversity = b.float("diversity_factor", Rng(ge = 0.1, le = 1.0), 1.0)
        val expansion = b.float("future_expansion_pct", Rng(ge = 0.0, le = 100.0), 20.0)
        val loads = b.list("loads")
        var connected = 0.0
        var demandKw = 0.0
        var kvar = 0.0
        val byType = LinkedHashMap<String, Double>()
        loads.forEachIndexed { index, item ->
            val description = item.nString("loads", index, "description")
            if (description.isEmpty() && !item.has("description")) throw CalcError("loads.$index.description: Trường bắt buộc")
            val quantity = item.nInt("loads", index, "quantity", Rng(ge = 1.0), 1)
            if (!item.has("quantity")) throw CalcError("loads.$index.quantity: Trường bắt buộc")
            val unit = item.nFloat("loads", index, "unit_kw", Rng(gt = 0.0))
            val pf = min(max(item.nFloat("loads", index, "power_factor", Rng(ge = 0.1, le = 1.0), 0.85), 0.01), 1.0)
            val df = item.nFloat("loads", index, "demand_factor", Rng(ge = 0.0, le = 1.0), 1.0)
            item.nInt("loads", index, "phases", Rng(ge = 1.0, le = 3.0), 3)
            val loadType = item.nString("loads", index, "load_type", "power")
            val connectedKw = quantity * unit
            val itemDemand = connectedKw * df
            connected += connectedKw
            demandKw += itemDemand
            val sinPhi = sqrt(1 - pf * pf)
            kvar += itemDemand * (sinPhi / pf)
            byType[loadType] = (byType[loadType] ?: 0.0) + itemDemand
        }
        demandKw *= diversity
        val designKw = demandKw * (1 + expansion / 100)
        val designKvar = kvar * diversity * (1 + expansion / 100)
        val designKva = sqrt(designKw * designKw + designKvar * designKvar)
        val pf = if (designKva > 0) designKw / designKva else 0.85
        val current = (designKva * 1000) / (sqrt(3.0) * supply)
        val adapter = adapters.forRegion(region)
        val protection = adapter.protection(current * 1.25)
        val txMin = TRANSFORMER_SIZES.firstOrNull { it >= designKva } ?: TRANSFORMER_SIZES.last()
        val txRec = TRANSFORMER_SIZES.firstOrNull { it >= designKva * 1.15 } ?: TRANSFORMER_SIZES.last()
        val breakdown = LinkedHashMap<String, Any?>()
        byType.forEach { (k, v) -> breakdown[k] = pyRound(v, 2) }
        result(
            "status" to "success", "total_connected_kw" to pyRound(connected, 2), "total_connected_kva" to pyRound(connected / 0.85, 2),
            "total_demand_kw" to pyRound(designKw, 2), "total_demand_kva" to pyRound(designKva, 2),
            "overall_power_factor" to pyRound(pf, 3), "total_demand_current_a" to pyRound(current, 1),
            "main_protection_a" to protection, "transformer_kva_min" to txMin, "transformer_kva_recommended" to txRec,
            "breakdown_by_type" to breakdown,
        )
    }

    fun shortCircuit(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionEnum()
        val transformerKva = b.float("transformer_kva", Rng(gt = 0.0))
        val impedance = b.float("transformer_impedance_pct", Rng(ge = 1.0, le = 20.0), 5.5)
        val lv = b.float("lv_voltage", Rng(gt = 0.0), 400.0)
        val scCableType = b.string("cable_type", "XLPE_CU")
        val cableSize = b.float("cable_size_mm2", Rng(gt = 0.0))
        val lengthM = b.float("cable_length_m", Rng(gt = 0.0))
        val upstream = b.optFloat("upstream_fault_level_ka")
        val rho = 0.0193
        val sTx = transformerKva * 1000
        val zBase = lv * lv / sTx
        val zTx = (impedance / 100) * zBase
        var zSource = 0.0
        if (upstream != null && upstream != 0.0) zSource = lv / (sqrt(3.0) * upstream * 1000)
        val zTotal = zTx + zSource
        val isc3Tx = lv / (sqrt(3.0) * zTotal)
        val rPerM = rho / cableSize
        val rPhase = rPerM * lengthM
        val zEnd3 = sqrt(zTotal * zTotal + rPhase * rPhase)
        val isc3End = lv / (sqrt(3.0) * zEnd3)
        val rLoopLn = 2 * rPhase
        val zEnd1 = sqrt(zTotal * zTotal + rLoopLn * rLoopLn)
        val isc1End = (lv / sqrt(3.0)) / zEnd1
        val rCpc = (rho * 2) / cableSize
        val rLoop = rPerM * lengthM + rCpc * lengthM
        val zFault = sqrt(zTotal * zTotal + rLoop * rLoop)
        val ief = (lv / sqrt(3.0)) / zFault
        val earth = adapters.forRegion(region).earth(cableSize)
        // k theo TCVN 7447-4-43 Bảng 43A (đồng): PVC 115, XLPE 143.
        val k = if (scCableType.uppercase().startsWith("PVC")) 115.0 else 143.0
        val tMax = if (isc3End > 0) Math.pow((k * earth) / isc3End, 2.0) else 999.0
        val sMin = sqrt(isc3End * isc3End * 0.4) / k
        result(
            "status" to "success", "transformer_kva" to transformerKva,
            "isc_tx_3ph_ka" to pyRound(isc3Tx / 1000, 2), "isc_tx_1ph_ka" to pyRound((isc3Tx * 0.87) / 1000, 2),
            "isc_end_3ph_ka" to pyRound(isc3End / 1000, 2), "isc_end_1ph_ka" to pyRound(isc1End / 1000, 2),
            "ief_min_ka" to pyRound(ief / 1000, 3), "max_fault_duration_s" to pyRound(min(tMax, 5.0), 3),
            "min_cpc_adiabatic_mm2" to pyRound(sMin, 1),
        )
    }

    fun lighting(map: Map<String, Any?>): Out {
        val b = Body(map)
        val region = b.regionEnum()
        val roomName = b.string("room_name", "Office")
        val roomType = b.string("room_type", "office")
        val lengthM = b.float("length_m", Rng(gt = 0.0))
        val widthM = b.float("width_m", Rng(gt = 0.0))
        val heightM = b.float("height_m", Rng(gt = 0.0))
        val workPlane = b.float("work_plane_height_m", Rng(ge = 0.0), 0.85)
        val targetIn = b.optFloat("target_lux", Rng(ge = 1.0))
        b.string("luminaire_type", "LED Panel")
        val lumens = b.float("luminaire_lumens", Rng(gt = 0.0), 4000.0)
        val watts = b.float("luminaire_watts", Rng(gt = 0.0), 40.0)
        val efficiency = b.float("luminaire_efficiency", Rng(ge = 0.1, le = 1.0), 1.0)
        val ceiling = b.float("ceiling_reflectance", Rng(ge = 0.0, le = 1.0), 0.7)
        val wall = b.float("wall_reflectance", Rng(ge = 0.0, le = 1.0), 0.5)
        val floor = b.float("floor_reflectance", Rng(ge = 0.0, le = 1.0), 0.2)
        b.float("llf", Rng(ge = 0.1, le = 1.0), 0.8)
        val area = lengthM * widthM
        val hm = max(heightM - workPlane, 0.01)
        val kIndex = (lengthM * widthM) / (hm * (lengthM + widthM))
        var uf = interp(kIndex, UF_K, UF_V)
        val refAdj = (ceiling - 0.7) * 0.1 + (wall - 0.5) * 0.05 + (floor - 0.2) * 0.02
        uf = max(0.2, min(0.95, uf + refAdj))
        val llfRaw = 0.9 * 0.97 * 0.95 * 0.97
        val target = targetIn ?: ILLUMINANCE[roomType] ?: 500.0
        val phi = max(lumens * efficiency, 1e-6)
        val nExact = (target * area) / (phi * uf * llfRaw)
        var n = ceil(nExact)
        if (n < 1) n = 1.0
        val aspect = lengthM / widthM
        val cols = max(1.0, pyRound(sqrt(n * aspect)))
        val rows = max(1.0, ceil(n / cols))
        val nActual = rows * cols
        val achieved = (nActual * phi * uf * llfRaw) / area
        val uniformity = if (roomType == "corridor" || roomType == "staircase") pyRound(min(0.7, 0.4 * kIndex), 2)
        else pyRound(min(0.8, 0.6 + 0.02 * kIndex), 2)
        val totalW = nActual * watts
        val lpd = totalW / area
        val limits = LPD[region] ?: GCC_LPD
        val lpdLimit = limits[roomType] ?: limits.getValue("default")
        val recommendations = mutableListOf<String>()
        if (achieved < target) {
            recommendations += "Độ rọi đạt được ${fixed(achieved, 0)} < Mục tiêu ${fixed(target, 0)} lux. Cân nhắc dùng đèn có quang thông cao hơn hoặc giảm khoảng cách lắp đặt."
        }
        if (!(lpd <= lpdLimit)) {
            recommendations += "LPD ${fixed(pyRound(lpd, 2), 2)} W/m² vượt giới hạn ${formatG(lpdLimit)} W/m². Chuyển sang đèn có hiệu suất cao hơn (lm/W lớn hơn)."
        }
        return result(
            "status" to "success", "room_name" to roomName, "room_area_m2" to pyRound(area, 2), "room_index_k" to pyRound(kIndex, 2),
            "uf_coefficient" to pyRound(uf, 3), "llf" to pyRound(llfRaw, 3), "target_lux_em" to target,
            "num_luminaires" to nActual, "luminaires_per_row" to cols, "num_rows" to rows,
            "achieved_lux" to pyRound(achieved, 0), "uniformity_achieved" to uniformity, "total_watts" to pyRound(totalW, 1),
            "lux_per_watt" to (if (totalW > 0) pyRound(achieved / totalW, 2) else 0.0),
            "lpd_w_per_m2" to pyRound(lpd, 2), "lpd_limit_w_per_m2" to lpdLimit, "lpd_compliant" to (lpd <= lpdLimit),
            "standard_reference" to (LIGHTING_STANDARDS[region] ?: "EN 12464-1"), "recommendations" to recommendations,
        )
    }

    fun pfCorrection(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionFree()
        val sub = b.string("sub_region", "")
        val active = b.float("active_power_kw", Rng(gt = 0.0))
        val existingIn = b.float("existing_pf", Rng(ge = 0.1, le = 1.0), 0.8)
        val targetIn = b.float("target_pf", Rng(ge = 0.1, le = 1.0), 0.95)
        val voltageIn = b.optFloat("supply_voltage_v")
        val phases = b.int("phases", Rng(), 3)
        b.int("num_transformers", Rng(), 1)
        val transformerKva = b.float("transformer_kva", Rng(), 1000.0)
        val harmonics = b.bool("apply_harmonic_derating", false)
        b.string("project_name", "")
        val adapter = adapters.forRegion(region, sub)
        val supply = voltageIn ?: (if (phases == 3) adapter.voltageLv else adapter.voltagePhase)
        val existingPf = min(max(existingIn, 0.01), 1.0)
        val targetPf = min(max(targetIn, 0.01), 1.0)
        val phi1 = acos(existingPf)
        val phi2 = acos(targetPf)
        val existingQ = active * tan(phi1)
        val existingS = active / existingPf
        val sqrt3 = sqrt(3.0)
        val existingI = if (phases == 3) (existingS * 1000) / (sqrt3 * supply) else (existingS * 1000) / supply
        var qc = active * (tan(phi1) - tan(phi2))
        val required = pyRound(qc, 2)
        if (harmonics) qc *= 1.15
        val bank = nextKvar(qc)
        val capI = if (phases == 3) (bank * 1000) / (sqrt3 * supply) else (bank * 1000) / supply
        val correctedQ = max(0.0, existingQ - bank)
        val correctedS = sqrt(active * active + correctedQ * correctedQ)
        var correctedPf = if (correctedS > 0) active / correctedS else 1.0
        correctedPf = min(1.0, correctedPf)
        val correctedI = if (phases == 3) (correctedS * 1000) / (sqrt3 * supply) else (correctedS * 1000) / supply
        var numSteps = 1.0
        var stepKvar = bank
        for (step in APFC_STEPS) {
            if (bank / step >= 6) {
                stepKvar = step
                numSteps = (bank / step).toLong().toDouble()
                break
            }
        }
        if (numSteps < 4) {
            stepKvar = nextKvar(max(10.0, bank / 6))
            numSteps = max(4.0, (bank / stepKvar).toLong().toDouble())
        }
        val regional = PF_THRESHOLDS[region.lowercase().trim()] ?: PF_THRESHOLDS.getValue("gcc")
        val loss = if (transformerKva > 0) (existingS - correctedS) * 0.01 else 0.0
        result(
            "status" to "success", "region" to region, "standard" to adapter.cableSizingStandard,
            "active_power_kw" to active, "existing_pf" to existingIn, "target_pf" to targetIn, "supply_voltage_v" to supply,
            "existing_reactive_kvar" to pyRound(existingQ, 2), "existing_apparent_kva" to pyRound(existingS, 2),
            "existing_current_a" to pyRound(existingI, 2), "required_correction_kvar" to required, "standard_bank_kvar" to bank,
            "capacitor_current_a" to pyRound(capI, 2), "corrected_pf" to pyRound(correctedPf, 4),
            "corrected_apparent_kva" to pyRound(correctedS, 2), "corrected_current_a" to pyRound(correctedI, 2),
            "current_reduction_a" to pyRound(existingI - correctedI, 2),
            "current_reduction_pct" to (if (existingI > 0) pyRound(((existingI - correctedI) / existingI) * 100, 1) else 0.0),
            "apfc_steps" to numSteps, "apfc_step_kvar" to stepKvar, "apfc_panel_kvar" to pyRound(numSteps * stepKvar, 1),
            "utility_min_pf" to regional.minPf, "compliant" to (correctedPf >= regional.minPf), "tariff_note" to regional.note,
            "loss_reduction_kw" to pyRound(loss, 2), "annual_saving_kwh" to pyRound(loss * 6000, 0),
        )
    }

    fun generatorSizing(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionFree()
        val sub = b.string("sub_region", "")
        val loads = b.list("loads")
        val altitude = b.float("site_altitude_m", Rng(), 0.0)
        val ambientIn = b.optFloat("ambient_temp_c")
        val genVoltage = b.int("gen_voltage", Rng(), 400)
        b.int("phases", Rng(), 3)
        val ratedPf = b.float("rated_pf", Rng(), 0.8)
        val supplySystem = b.string("supply_system", "standby")
        val maxDip = b.float("max_voltage_dip_pct", Rng(), 15.0)
        if (b.has("future_expansion_pct")) b.float("future_expansion_pct", Rng())
        b.string("project_name", "")
        val regional = GEN_NOTES[region.lowercase().trim()] ?: GEN_NOTES.getValue("gcc")
        val adapter = adapters.forRegion(region, sub)
        val ambient = ambientIn ?: adapter.designAmbientAir
        var totalKw = 0.0
        var totalKvar = 0.0
        var largestKw = 0.0
        var largestMethod = "VFD"
        loads.forEachIndexed { index, item ->
            item.nString("loads", index, "description", "")
            val kw = item.nFloat("loads", index, "kw", Rng(gt = 0.0))
            val pf = max(0.1, min(1.0, item.nFloat("loads", index, "power_factor", Rng(ge = 0.1, le = 1.0), 0.85)))
            val df = item.nFloat("loads", index, "demand_factor", Rng(ge = 0.1, le = 1.0), 1.0)
            val loadType = item.nString("loads", index, "load_type", "general")
            val starting = item.nString("loads", index, "starting_method", "VFD")
            val demandKw = kw * df
            totalKw += demandKw
            totalKvar += demandKw * tan(acos(pf))
            if (loadType == "motor" && demandKw > largestKw) {
                largestKw = demandKw
                largestMethod = starting
            }
        }
        val sumSq = totalKw * totalKw + totalKvar * totalKvar
        val totalKva = if (sumSq > 0) sqrt(sumSq) else 1.0
        val weighted = if (totalKva > 0) totalKw / totalKva else 0.85
        val running = totalKw / ratedPf
        val altAbove = max(0.0, altitude - 1000)
        val altDerate = (altAbove / 100) * 0.01
        val tempDerate = (max(0.0, ambient - 25) / 5) * 0.01
        val totalDerate = altDerate + tempDerate
        val derated = if (totalDerate < 1) running / (1 - totalDerate) else running * 1.5
        val startFactor = MOTOR_START[largestMethod] ?: 2.0
        val startKva = (largestKw / 0.85) * startFactor
        val requiredStart = totalKva - largestKw / 0.85 + startKva
        val design = max(derated, requiredStart) * regional.oversizing
        val standardKva = nextGen(design)
        val stepDip = if (standardKva > 0) (startKva / standardKva) * 100 * 0.12 else 0.0
        val standardKw = pyRound(standardKva * ratedPf, 2)
        val fuel = pyRound(standardKw * 0.75 * 0.21, 2)
        val zBase = genVoltage.toDouble() * genVoltage / (standardKva * 1000)
        val faultKa = genVoltage / (sqrt(3.0) * (0.12 * zBase)) / 1000
        result(
            "status" to "success", "region" to region, "standard" to regional.standard, "supply_system" to supplySystem,
            "total_demand_kw" to pyRound(totalKw, 2), "total_demand_kva" to pyRound(totalKva, 2), "weighted_pf" to pyRound(weighted, 4),
            "site_altitude_m" to altitude, "site_ambient_c" to ambient,
            "altitude_derating_pct" to pyRound(altDerate * 100, 2), "temp_derating_pct" to pyRound(tempDerate * 100, 2),
            "total_derating_pct" to pyRound(totalDerate * 100, 2), "derated_demand_kva" to pyRound(derated, 2),
            "required_kva_running" to pyRound(derated, 2), "required_kva_starting" to pyRound(requiredStart, 2),
            "design_kva" to pyRound(design, 2), "standard_kva" to standardKva, "standard_kw" to standardKw,
            "largest_motor_kw" to pyRound(largestKw, 2), "largest_motor_start_kva" to pyRound(startKva, 2),
            "motor_start_method" to largestMethod,
            "step_load_voltage_dip_pct" to (if (standardKva > 0) pyRound(stepDip, 1) else 0.0),
            "step_load_ok" to (if (standardKva > 0) stepDip <= maxDip else true),
            "fuel_consumption_l_hr" to fuel, "tank_capacity_24h_l" to pyRound(fuel * 24 * 1.1, 0),
            "subtransient_fault_ka" to pyRound(faultKa, 2), "note" to regional.note,
        )
    }

    fun upsSizing(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionFree()
        val sub = b.string("sub_region", "")
        val loads = b.list("loads")
        val autonomyMin = b.int("required_autonomy_min", Rng(ge = 1.0), 15)
        b.int("input_voltage_v", Rng(), 400)
        b.int("output_voltage_v", Rng(), 400)
        b.int("phases", Rng(), 3)
        val technology = b.string("battery_technology", "VRLA_AGM")
        val batteryV = b.float("battery_voltage_dc", Rng(), 240.0)
        val redundancy = b.string("redundancy", "N")
        val expansion = b.float("future_expansion_pct", Rng(), 20.0)
        val efficiency = b.float("efficiency_assumption", Rng(), 0.92)
        val upsPf = 0.9
        b.string("project_name", "")
        b.string("location", "")
        adapters.forRegion(region, sub)
        val regional = UPS_NOTES[region.lowercase().trim()] ?: UPS_NOTES.getValue("gcc")
        var totalKva = 0.0
        var totalKw = 0.0
        loads.forEachIndexed { index, item ->
            item.nString("loads", index, "description", "")
            val kva = item.nFloat("loads", index, "kva", Rng(gt = 0.0))
            val pf = item.nFloat("loads", index, "power_factor", Rng(ge = 0.1, le = 1.0), 0.9)
            val quantity = item.nInt("loads", index, "quantity", Rng(), 1)
            item.nBool("is_critical", true)
            val block = kva * quantity
            totalKva += block
            totalKw += block * pf
        }
        val weighted = if (totalKva > 0) totalKw / totalKva else 0.9
        val design = totalKva * (1 + expansion / 100)
        val numUnits = if (redundancy == "2N" || redundancy == "N+1") 2 else 1
        val selected = STANDARD_UPS.firstOrNull { it >= design } ?: (pyRound(design * 1.1 / 100) * 100)
        val totalSelected = selected * numUnits
        val tech = BATTERY[technology] ?: BATTERY.getValue("VRLA_AGM")
        val batteryKw = totalKw / efficiency
        val batteryW = batteryKw * 1000
        val rawAh = (batteryW * (autonomyMin / 60.0)) / (batteryV * tech.dod)
        val designAh = rawAh * 1.15
        val ah = pyRound(designAh, 0)
        var cells = 0.0
        var roomNote = "Module Li-ion — tham khảo nhà sản xuất về cấu hình chuỗi"
        if (technology == "VRLA_AGM" || technology == "VRLA_GEL") {
            cells = ceil(batteryV / tech.cell)
            roomNote = "${formatG(cells)} × bình 2V mắc nối tiếp (chuỗi ${fixed(batteryV, 0)}V)"
        }
        val achievable = if (batteryW > 0) ((designAh * batteryV * tech.dod) / batteryW) * 60 else 0.0
        val charger = designAh / 10
        result(
            "status" to "success", "region" to region, "standard" to regional.standard,
            "total_load_kva" to pyRound(totalKva, 3), "total_load_kw" to pyRound(totalKw, 3), "weighted_pf" to pyRound(weighted, 4),
            "design_kva" to pyRound(design, 2), "selected_kva" to selected, "selected_kw" to pyRound(selected * upsPf, 2),
            "num_ups_units" to numUnits.toDouble(), "redundancy" to redundancy, "loading_pct" to pyRound((totalKva / totalSelected) * 100, 1),
            "battery_technology" to tech.description, "battery_voltage_dc" to batteryV, "battery_capacity_ah" to ah,
            "num_battery_strings" to 1.0, "num_cells_per_string" to cells, "battery_room_note" to roomNote,
            "charger_current_a" to pyRound(charger, 2), "recharge_time_h" to pyRound(designAh / charger, 1),
            "required_autonomy_min" to autonomyMin.toDouble(), "achievable_autonomy_min" to pyRound(achievable, 1),
            "autonomy_ok" to (achievable >= autonomyMin), "regional_min_autonomy_min" to regional.autonomy,
            "compliant" to (achievable >= regional.autonomy), "note" to regional.note,
        )
    }

    fun panelSchedule(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionFree()
        val sub = b.string("sub_region", "")
        val panelName = b.string("panel_name", "Distribution Board DB-01")
        val panelRef = b.string("panel_reference", "DB-01")
        b.string("location", "")
        b.string("fed_from", "MLVDB")
        val supply = b.float("supply_voltage_lv", Rng(), 400.0)
        b.float("incoming_cable_size_mm2", Rng(), 150.0)
        val circuitsIn = b.list("circuits")
        val spare = b.float("future_spare_pct", Rng(), 20.0)
        val kvaLimit = b.optFloat("panel_kva_limit")
        val adapter = adapters.forRegion(region, sub)
        val sqrt3 = sqrt(3.0)
        val v1 = supply / sqrt3
        var totalKw = 0.0
        var totalKvar = 0.0
        var connected = 0.0
        val phaseKw = doubleArrayOf(0.0, 0.0, 0.0)
        var phaseIdx = 0
        val circuits = mutableListOf<LinkedHashMap<String, Any?>>()
        circuitsIn.forEachIndexed { index, item ->
            var cable = item.nString("circuits", index, "cable_type", "XLPE_CU")
            var methodIn = item.nString("circuits", index, "installation_method", "C")
            normaliseAustralia(region, methodIn, cable).let { methodIn = it.first; cable = it.second }
            val circuitNo = item.nString("circuits", index, "circuit_no", "")
            val description = item.nString("circuits", index, "description", "")
            val loadKw = item.nFloat("circuits", index, "load_kw", Rng(ge = 0.0), 0.0)
            val pfIn = item.nFloat("circuits", index, "power_factor", Rng(ge = 0.1, le = 1.0), 0.85)
            val df = item.nFloat("circuits", index, "demand_factor", Rng(ge = 0.1, le = 1.0), 1.0)
            val phases = item.nInt("circuits", index, "phases", Rng(), 1)
            val circuitType = item.nString("circuits", index, "circuit_type", "power")
            val lengthM = item.nFloat("circuits", index, "cable_length_m", Rng(gt = 0.0), 30.0)
            val reserved = item.nBool("space_reserved", false)
            val row = result(
                "circuit_no" to circuitNo, "description" to description, "load_kw" to loadKw, "demand_kw" to 0.0, "demand_kva" to 0.0,
                "current_a" to 0.0, "protection_a" to 0.0, "cable_size_mm2" to 0.0, "vd_percent" to 0.0, "phases" to phases.toDouble(),
                "space_reserved" to reserved, "compliant" to true, "notes" to "",
            )
            if (reserved || loadKw <= 0) {
                row["notes"] = "Dành trống"
                circuits += row
                return@forEachIndexed
            }
            val demandKw = loadKw * df
            val pf = max(0.1, min(1.0, pfIn))
            val demandKva = demandKw / pf
            val demandKvar = demandKw * tan(acos(pf))
            val ib = if (phases == 3) (demandKva * 1000) / (sqrt3 * supply) else (demandKva * 1000) / v1
            val voltage = if (phases == 3) supply else v1
            val method = resolveMethod(adapter, cable, methodIn)
            fun ratingOf(size: Double): Double? = try {
                adapter.current(cable, method, size)
            } catch (_: RatingError) {
                null
            }
            var selected: Double? = null
            for (size in adapter.sizes) {
                val it = ratingOf(size)
                if (it != null && it >= ib) {
                    selected = size
                    break
                }
            }
            if (selected == null) {
                for (i in adapter.sizes.indices.reversed()) {
                    if (ratingOf(adapter.sizes[i]) != null) {
                        selected = adapter.sizes[i]
                        break
                    }
                }
                selected = selected ?: adapter.sizes.last()
                row["notes"] = "⚠️ Dòng tải ${fixed(ib, 0)}A vượt cáp có định mức lớn nhất trong bảng; kiểm tra với các đường chạy song song."
            }
            var sel: Double = selected
            var mv = adapter.voltageDropMv(cable, sel, phases)
            var vdPct = ((mv * ib * lengthM) / 1000 / voltage) * 100
            val limit = adapter.voltageDropLimit(circuitType)
            if (vdPct > limit && adapter.sizes.size > 1) {
                for (size in adapter.sizes) {
                    if (size <= sel) continue
                    mv = adapter.voltageDropMv(cable, size, phases)
                    val nextPct = ((mv * ib * lengthM) / 1000 / voltage) * 100
                    if (nextPct <= limit) {
                        sel = size
                        vdPct = nextPct
                        break
                    }
                }
            }
            row["demand_kw"] = pyRound(demandKw, 3)
            row["demand_kva"] = pyRound(demandKva, 3)
            row["current_a"] = pyRound(ib, 2)
            row["protection_a"] = nextProtection(ib)
            row["cable_size_mm2"] = sel
            row["vd_percent"] = pyRound(vdPct, 2)
            row["compliant"] = vdPct <= limit
            if (phases == 1) {
                phaseKw[phaseIdx % 3] += demandKw
                phaseIdx += 1
            } else {
                phaseKw[0] += demandKw / 3
                phaseKw[1] += demandKw / 3
                phaseKw[2] += demandKw / 3
            }
            totalKw += demandKw
            totalKvar += demandKvar
            connected += loadKw
            circuits += row
        }
        val sumSq = totalKw * totalKw + totalKvar * totalKvar
        val totalKva = if (sumSq > 0) sqrt(sumSq) else 0.0
        val incomer = if (totalKva > 0) (totalKva * 1000) / (sqrt3 * supply) else 0.0
        var imbalance = 0.0
        if (phaseKw.max() > 0) {
            val avg = (phaseKw[0] + phaseKw[1] + phaseKw[2]) / 3
            val maxDev = phaseKw.maxOf { abs(it - avg) }
            imbalance = if (avg > 0) (maxDev / avg) * 100 else 0.0
        }
        val active = circuits.filter { it["space_reserved"] != true }
        result(
            "status" to "success", "region" to region, "standard" to adapter.wiringStandard, "panel_name" to panelName,
            "panel_reference" to panelRef, "num_circuits" to active.size.toDouble(), "num_ways" to circuits.size.toDouble(),
            "total_connected_kw" to pyRound(connected, 2), "total_demand_kw" to pyRound(totalKw, 2), "total_demand_kva" to pyRound(totalKva, 2),
            "overall_pf" to (if (totalKva > 0) pyRound(totalKw / totalKva, 4) else 1.0),
            "incomer_current_a" to pyRound(incomer, 2), "incomer_protection_a" to nextProtection(incomer),
            "phase_a_kw" to pyRound(phaseKw[0], 2), "phase_b_kw" to pyRound(phaseKw[1], 2), "phase_c_kw" to pyRound(phaseKw[2], 2),
            "phase_imbalance_pct" to pyRound(imbalance, 1), "phase_balanced" to (imbalance <= 10),
            "spare_pct" to (if (kvaLimit != null && kvaLimit != 0.0) pyRound((1 - totalKva / kvaLimit) * 100, 1) else pyRound(spare, 1)),
            "compliant" to active.all { it["compliant"] == true }, "circuits" to circuits,
        )
    }

    private fun adiabaticK(cableType: String): Double {
        val ct = cableType.uppercase()
        if (ct.contains("AL")) return if (ct.contains("XLPE") || ct.contains("X90")) 94.0 else 76.0
        if (ct.contains("PVC")) return 115.0
        return 143.0
    }

    fun cableSizing(map: Map<String, Any?>): Out = guarded {
        val b = Body(map)
        val region = b.regionEnum()
        val subRegion = b.string("sub_region", "")
        val loadKw = b.float("load_kw", Rng(gt = 0.0, le = 10000.0))
        val powerFactor = b.float("power_factor", Rng(ge = 0.1, le = 1.0), 0.85)
        val phases = b.literalInt("phases", listOf(1, 3), 3)
        val voltageOverride = b.optFloat("voltage_v")
        var cableType = b.string("cable_type", "XLPE_CU")
        var methodIn = b.string("installation_method", "C")
        val lengthM = b.float("cable_length_m", Rng(gt = 0.0, le = 10000.0))
        val runs = b.int("number_of_runs", Rng(ge = 1.0, le = 10.0), 1)
        val ambientIn = b.optFloat("ambient_temp_c")
        val grouped = b.int("num_grouped_circuits", Rng(ge = 1.0, le = 50.0), 1)
        val touching = b.bool("cables_touching", true)
        val circuitType = b.literal("circuit_type", listOf("power", "lighting"), "power")
        val demand = b.float("demand_factor", Rng(ge = 0.1, le = 1.0), 1.0)
        val projectName = b.string("project_name", "")
        val circuitFrom = b.string("circuit_from", "")
        val circuitTo = b.string("circuit_to", "")
        val faultKa = b.optFloat("fault_level_ka", Rng(ge = 0.0, le = 100.0))
        val protectionTime = b.float("protection_time_s", Rng(ge = 0.001, le = 5.0), 0.4)
        normaliseAustralia(region, methodIn, cableType).let { methodIn = it.first; cableType = it.second }

        val adapter = adapters.forRegion(region, subRegion)
        val method = resolveMethod(adapter, cableType, methodIn)
        val voltage = voltageOverride ?: (if (phases == 3) adapter.voltageLv else adapter.voltagePhase)
        val ib = if (phases == 3) (loadKw * 1000 * demand) / (sqrt(3.0) * voltage * powerFactor)
        else (loadKw * 1000 * demand) / (voltage * powerFactor)
        val ibPerRun = ib / max(runs, 1)
        val ambient = ambientIn ?: adapter.designAmbientAir
        val ca = adapter.ambient(cableType, ambient)
        val cg = adapter.grouping(grouped.toDouble(), touching)
        val warnings = mutableListOf<String>()

        fun ratingOf(size: Double): Double? = try {
            adapter.current(cableType, method, size)
        } catch (_: RatingError) {
            null
        }

        var selectedSize: Double? = null
        var selectedIt: Double? = null
        var selectedIz: Double? = null
        for (size in adapter.sizes) {
            val rating = ratingOf(size) ?: continue
            val iz = rating * ca * cg
            if (iz >= ibPerRun) {
                selectedSize = size; selectedIt = rating; selectedIz = iz
                break
            }
        }
        if (selectedSize == null) {
            for (i in adapter.sizes.indices.reversed()) {
                val size = adapter.sizes[i]
                val rating = ratingOf(size)
                if (rating != null) {
                    selectedSize = size; selectedIt = rating; selectedIz = rating * ca * cg
                    break
                }
            }
            warnings += "⚠️ Dòng thiết kế ${fixed(pyRound(ibPerRun, 1), 1)}A vượt định mức tối đa của cáp. Cân nhắc dùng nhiều đường cáp chạy song song hoặc hệ cáp có định mức cao hơn."
        }
        if (selectedSize == null || selectedIt == null || selectedIz == null) {
            throw CalcError("Lỗi tính toán: không tìm được tiết diện cáp nào đạt định mức")
        }
        var size0: Double = selectedSize
        var it0: Double = selectedIt
        var iz0: Double = selectedIz

        val vdLimit = adapter.voltageDropLimit(circuitType)
        fun vdPercent(size: Double): Double {
            val mv = adapter.voltageDropMv(cableType, size, phases)
            val volts = (ibPerRun * lengthM * mv) / 1000
            return (volts / voltage) * 100
        }
        var vdPct = vdPercent(size0)
        if (vdPct > vdLimit) {
            var upsized = false
            for (size in adapter.sizes) {
                if (!(size > size0)) continue
                val itNew = ratingOf(size) ?: continue
                val vdNew = vdPercent(size)
                if (vdNew <= vdLimit) {
                    warnings += "⚠️ Cáp được nâng lên ${formatG(size)}mm² để đạt giới hạn sụt áp ${pyFloatText(vdLimit)}% (${formatG(size0)}mm² cho ${fixed(pyRound(vdPct, 2), 2)}%, ${formatG(size)}mm² cho ${fixed(pyRound(vdNew, 2), 2)}%)."
                    size0 = size; it0 = itNew; iz0 = itNew * ca * cg; vdPct = vdNew; upsized = true
                    break
                }
            }
            if (!upsized) {
                warnings += "⚠️ Sụt áp ${fixed(pyRound(vdPct, 2), 2)}% vượt giới hạn ${pyFloatText(vdLimit)}% ngay cả với cáp lớn nhất. Cân nhắc tăng số đường cáp chạy song song."
            }
        }

        val currentPass = iz0 >= ibPerRun
        val vdMv = (vdPct / 100) * voltage
        val vdPass = vdPct <= vdLimit
        val protectionA = adapter.protection(ib)
        val earth = adapter.earth(size0)
        var faultLevel: Double? = null
        var minCpc: Double? = null
        var faultPass: Boolean? = null
        if (faultKa != null && faultKa != 0.0) {
            faultLevel = faultKa
            val k = adiabaticK(cableType)
            val iFault = faultKa * 1000
            val sMin = sqrt(iFault * iFault * protectionTime) / k
            minCpc = pyRound(sMin, 1)
            faultPass = earth >= sMin
        }
        var overall = currentPass && vdPass
        if (faultPass != null) overall = overall && faultPass
        val derated = pyRound(iz0, 1)
        val ibRounded = pyRound(ib, 2)
        val vdPctRounded = pyRound(vdPct, 2)
        val vdMvRounded = pyRound(vdMv * 1000, 1)
        val statements = listOf(
            adapter.compliance(
                "Khả năng dẫn dòng", currentPass,
                "Iz = ${pyFloatText(derated)}A ≥ Ib = ${pyFloatText(ibRounded)}A (Ca=${fixed(pyRound(ca, 3), 3)} × Cg=${fixed(pyRound(cg, 3), 3)} × It=${fixed(pyRound(it0, 1), 1)}A)",
            ),
            adapter.compliance(
                "Sụt áp", vdPass,
                "VD = ${pyFloatText(vdPctRounded)}% ${if (vdPass) "≤" else ">"} ${pyFloatText(vdLimit)}% (${fixed(vdMvRounded, 0)}mV trên ${pyFloatText(lengthM)}m)",
            ),
        )
        result(
            "status" to "success", "region" to region, "standard" to adapter.cableSizingStandard, "authority" to adapter.authority,
            "project_name" to projectName, "circuit_from" to circuitFrom, "circuit_to" to circuitTo,
            "load_kw" to loadKw, "power_factor" to powerFactor, "phases" to phases.toDouble(), "supply_voltage_v" to voltage,
            "design_current_ib_a" to ibRounded, "cable_type" to cableType,
            "cable_type_description" to (adapter.cableTypes[cableType] ?: cableType),
            "installation_method" to method, "installation_method_description" to (adapter.methods[method] ?: method),
            "selected_size_mm2" to size0, "tabulated_rating_it_a" to pyRound(it0, 1), "ambient_temp_c" to ambient,
            "ca_factor" to pyRound(ca, 3), "num_grouped_circuits" to grouped.toDouble(), "cg_factor" to pyRound(cg, 3),
            "derated_rating_iz_a" to derated, "cable_length_m" to lengthM, "voltage_drop_mv" to vdMvRounded,
            "voltage_drop_pct" to vdPctRounded, "voltage_drop_limit_pct" to vdLimit, "voltage_drop_pass" to vdPass,
            "protection_device_a" to protectionA, "protection_standard" to adapter.protectionStandard,
            "earth_conductor_mm2" to earth, "earthing_standard" to adapter.wiringStandard,
            "fault_level_ka" to faultLevel, "min_cpc_adiabatic_mm2" to minCpc, "fault_protection_pass" to faultPass,
            "current_check_pass" to currentPass, "overall_compliant" to overall,
            "compliance_statements" to statements, "warnings" to warnings,
        )
    }

    /** Python-style float text for whole numbers (5 -> "5.0"). */
    private fun pyFloatText(n: Double): String = if (n == Math.floor(n) && !n.isInfinite()) "${n.toLong()}.0" else formatG(n)

    /** Installation methods that have a rating column for the chosen region and cable. */
    fun installationMethods(region: String, cableType: String): List<Pair<String, String>> {
        val adapter = adapters.forRegion(region)
        val effective = normaliseAustralia(region, "C", cableType).second
        return adapter.methods.entries.filter {
            try {
                adapter.current(effective, it.key, adapter.sizes[0]) > 0
            } catch (_: Exception) {
                false
            }
        }.map { it.key to "${it.key} — ${it.value}" }
    }
}
