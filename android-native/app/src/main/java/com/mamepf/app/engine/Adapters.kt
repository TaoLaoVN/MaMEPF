package com.mamepf.app.engine

import org.json.JSONObject
import kotlin.math.sqrt

/** Raised when a rating cannot be looked up; surfaces to the user as a [CalcError]. */
class RatingError(message: String) : Exception(message)

val SIZES = listOf(1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0, 50.0, 70.0, 95.0, 120.0, 150.0, 185.0, 240.0, 300.0, 400.0, 630.0)

private fun dl(vararg v: Double) = v.toList()

private fun JSONObject.rec(key: String): JSONObject = optJSONObject(key) ?: JSONObject()

private fun JSONObject.numList(key: String): List<Double>? {
    val arr = optJSONArray(key) ?: return null
    if (arr.length() == 0) return null
    val out = ArrayList<Double>(arr.length())
    for (i in 0 until arr.length()) {
        val v = arr.opt(i)
        if (v !is Number) return null
        out += v.toDouble()
    }
    return out
}

private fun statusText(passed: Boolean) = if (passed) "✅ TUÂN THỦ" else "❌ KHÔNG TUÂN THỦ"

private fun pyTitle(v: String) = Regex("[A-Za-z]+").replace(v) { m -> m.value.substring(0, 1).uppercase() + m.value.substring(1).lowercase() }

private fun pyList(items: Collection<String>) = "[" + items.joinToString(", ") { "'$it'" } + "]"

private fun indexOfSize(size: Double): Int = SIZES.indexOf(size)

fun nextOf(ratings: List<Double>, minA: Double): Double {
    val all = ratings.sorted()
    return all.firstOrNull { it >= minA } ?: all.last()
}

/** Regional cable/protection tables used by the general electrical calculators. */
data class Adapter(
    val voltageLv: Double,
    val voltagePhase: Double,
    val designAmbientAir: Double,
    val cableSizingStandard: String,
    val wiringStandard: String,
    val authority: String,
    val protectionStandard: String,
    val cableTypes: Map<String, String>,
    val sizes: List<Double>,
    val methods: Map<String, String>,
    val current: (cableType: String, method: String, size: Double) -> Double,
    val ambient: (cableType: String, temp: Double) -> Double,
    val grouping: (numCircuits: Double, touching: Boolean) -> Double,
    val voltageDropMv: (cableType: String, size: Double, phases: Int) -> Double,
    val voltageDropLimit: (circuitType: String) -> Double,
    val earth: (phaseMm2: Double) -> Double,
    val protection: (minA: Double) -> Double,
    val compliance: (checkName: String, passed: Boolean, details: String) -> String,
)

private val MCB = dl(6.0, 10.0, 13.0, 16.0, 20.0, 25.0, 32.0, 40.0, 50.0, 63.0)
private val MCCB = dl(63.0, 80.0, 100.0, 125.0, 160.0, 200.0, 250.0, 315.0, 400.0, 500.0, 630.0, 800.0, 1000.0, 1250.0, 1600.0)
private val IN_MCB = dl(6.0, 10.0, 16.0, 20.0, 25.0, 32.0, 40.0, 50.0, 63.0)
private val IN_MCCB = dl(63.0, 100.0, 125.0, 160.0, 200.0, 250.0, 320.0, 400.0, 500.0, 630.0, 800.0, 1000.0, 1250.0, 1600.0)
private val AU_MCB = IN_MCB
private val AU_MCCB = dl(63.0, 80.0, 100.0, 125.0, 160.0, 200.0, 250.0, 320.0, 400.0, 500.0, 630.0, 800.0, 1000.0, 1250.0, 1600.0, 2000.0, 2500.0, 3200.0)

private val EUROPE_XLPE_EXTRA = mapOf(
    "A2" to dl(16.5, 23.0, 30.0, 38.0, 51.0, 69.0, 90.0, 111.0, 133.0, 168.0, 203.0, 234.0, 268.0, 305.0, 358.0, 410.0, 481.0, 640.0),
    "D2" to dl(26.0, 35.0, 46.0, 57.0, 76.0, 99.0, 128.0, 157.0, 188.0, 237.0, 285.0, 330.0, 376.0, 430.0, 505.0, 580.0, 686.0, 924.0),
    "F" to dl(33.0, 44.0, 59.0, 73.0, 99.0, 132.0, 171.0, 210.0, 255.0, 326.0, 395.0, 456.0, 521.0, 595.0, 700.0, 804.0, 960.0, 1289.0),
)
private val EUROPE_PVC = mapOf(
    "A1" to dl(13.5, 18.0, 24.0, 31.0, 42.0, 56.0, 73.0, 89.0, 108.0, 136.0, 164.0, 188.0, 216.0, 245.0, 286.0, 328.0, 382.0, 508.0),
    "B1" to dl(15.5, 21.0, 28.0, 36.0, 50.0, 68.0, 89.0, 110.0, 134.0, 171.0, 207.0, 239.0, 275.0, 314.0, 370.0, 424.0, 500.0, 668.0),
    "B2" to dl(17.5, 24.0, 32.0, 40.0, 54.0, 73.0, 95.0, 117.0, 141.0, 179.0, 216.0, 249.0, 285.0, 324.0, 380.0, 435.0, 511.0, 681.0),
    "C" to dl(19.5, 27.0, 36.0, 46.0, 63.0, 85.0, 110.0, 135.0, 163.0, 207.0, 250.0, 288.0, 330.0, 376.0, 442.0, 507.0, 600.0, 800.0),
    "D1" to dl(22.0, 29.0, 38.0, 47.0, 63.0, 83.0, 107.0, 130.0, 154.0, 194.0, 233.0, 269.0, 306.0, 349.0, 408.0, 466.0, 551.0, 741.0),
    "E" to dl(22.0, 30.0, 40.0, 51.0, 70.0, 94.0, 119.0, 147.0, 179.0, 229.0, 278.0, 322.0, 371.0, 424.0, 500.0, 576.0, 690.0, 930.0),
)
private val EU_XLPE_CA_T = dl(10.0, 15.0, 20.0, 25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0, 60.0, 65.0, 70.0, 75.0, 80.0)
private val EU_XLPE_CA_F = dl(1.15, 1.12, 1.08, 1.04, 1.0, 0.96, 0.91, 0.87, 0.82, 0.76, 0.71, 0.65, 0.58, 0.5, 0.41)
private val EU_PVC_CA_T = dl(10.0, 15.0, 20.0, 25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0, 60.0)
private val EU_PVC_CA_F = dl(1.22, 1.17, 1.12, 1.06, 1.0, 0.94, 0.87, 0.79, 0.71, 0.61, 0.5)
private val EU_CG_N = dl(1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 12.0, 16.0, 20.0)
private val EU_CG_T = dl(1.0, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5, 0.45, 0.41, 0.38)
private val EU_CG_S = dl(1.0, 0.88, 0.82, 0.77, 0.73, 0.72, 0.72, 0.71, 0.7, 0.7, 0.7, 0.7)
private val EU_VD_XLPE = dl(29.0, 18.0, 11.0, 7.3, 4.4, 2.8, 1.75, 1.25, 0.93, 0.63, 0.47, 0.37, 0.3, 0.24, 0.19, 0.15, 0.12, 0.077)
private val EU_VD_PVC = dl(31.0, 19.0, 12.0, 7.9, 4.7, 3.0, 1.85, 1.32, 0.98, 0.67, 0.49, 0.39, 0.31, 0.25, 0.2, 0.16, 0.12, 0.079)
private val CPC_LINE = dl(1.0, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0, 50.0, 70.0, 95.0, 120.0, 150.0, 185.0, 240.0, 300.0)
private val EU_CPC_MIN = dl(1.0, 1.0, 1.0, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 16.0, 35.0, 50.0, 70.0, 70.0, 95.0, 120.0, 150.0)

private val INDIA_PVC = mapOf(
    "D" to dl(22.0, 30.0, 40.0, 50.0, 67.0, 88.0, 112.0, 136.0, 163.0, 207.0, 249.0, 289.0, 328.0, 374.0, 438.0, 503.0, 587.0, 782.0),
    "B" to dl(16.0, 22.0, 29.0, 37.0, 49.0, 64.0, 83.0, 101.0, 122.0, 155.0, 187.0, 217.0, 248.0, 283.0, 333.0, 382.0, 446.0, 594.0),
)
private val INDIA_XLPE_KEY = mapOf("D" to "in_ground_30C", "B" to "on_tray_45C", "C" to "clipped_direct_45C", "A" to "in_conduit_45C")
private val IN_XLPE_CA_T = dl(25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0, 60.0, 65.0, 70.0)
private val IN_XLPE_CA_F = dl(1.13, 1.09, 1.05, 1.02, 1.0, 0.96, 0.91, 0.87, 0.82, 0.76)
private val IN_PVC_CA_T = dl(25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0)
private val IN_PVC_CA_F = dl(1.19, 1.14, 1.09, 1.04, 1.0, 0.94, 0.87)
private val IN_CG_N = dl(1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0, 10.0, 12.0)
private val IN_CG_T = dl(1.0, 0.8, 0.7, 0.65, 0.6, 0.57, 0.52, 0.49, 0.46)
private val IN_CG_TRAY = dl(1.0, 0.88, 0.77, 0.7, 0.66, 0.62, 0.58, 0.55, 0.52)
private val IN_VD_3 = dl(29.0, 18.0, 11.0, 7.5, 4.5, 2.85, 1.8, 1.28, 0.95, 0.65, 0.48, 0.38, 0.31, 0.25, 0.19, 0.15, 0.12, 0.077)
private val IN_VD_1 = dl(50.0, 31.0, 19.0, 13.0, 7.8, 4.9, 3.1, 2.2, 1.65, 1.12, 0.83, 0.65, 0.54, 0.43, 0.33, 0.26, 0.2, 0.13)
private val IN_CPC_MIN = dl(1.5, 1.5, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 16.0, 25.0, 35.0, 50.0, 70.0, 70.0, 95.0, 120.0, 150.0)

private val AU_X90_KEY = mapOf(
    "col_6" to "in_conduit_in_wall_col6", "col_9" to "direct_buried_col9", "col_13" to "buried_in_conduit_col13",
    "col_22" to "clipped_flat_col22", "col_23" to "on_tray_col23", "col_24" to "free_air_col24",
)
private val AU_V75 = mapOf(
    "col_6" to dl(12.0, 17.0, 22.0, 29.0, 39.0, 53.0, 68.0, 83.0, 100.0, 127.0, 153.0, 177.0, 202.0, 230.0, 272.0, 313.0, 368.0, 492.0),
    "col_9" to dl(23.0, 31.0, 41.0, 51.0, 68.0, 89.0, 114.0, 139.0, 167.0, 213.0, 256.0, 296.0, 337.0, 386.0, 454.0, 522.0, 611.0, 818.0),
    "col_13" to dl(19.0, 26.0, 34.0, 43.0, 58.0, 76.0, 97.0, 118.0, 142.0, 181.0, 218.0, 252.0, 287.0, 328.0, 386.0, 444.0, 521.0, 697.0),
    "col_22" to dl(19.0, 26.0, 34.0, 43.0, 58.0, 77.0, 99.0, 121.0, 147.0, 187.0, 226.0, 262.0, 300.0, 344.0, 407.0, 469.0, 551.0, 739.0),
    "col_23" to dl(21.0, 28.0, 38.0, 47.0, 63.0, 84.0, 108.0, 132.0, 160.0, 205.0, 247.0, 286.0, 327.0, 375.0, 444.0, 511.0, 601.0, 805.0),
)
private val AU_V75_CA_T = dl(20.0, 25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0)
private val AU_V75_CA_F = dl(1.2, 1.15, 1.1, 1.05, 1.0, 0.94, 0.87, 0.79)
private val AU_VD_V75 = dl(30.3, 18.2, 11.4, 7.64, 4.55, 2.89, 1.82, 1.3, 0.96, 0.66, 0.48, 0.38, 0.31, 0.25, 0.196, 0.157, 0.122, 0.079)
private val AU_CPC_MIN = dl(1.5, 1.5, 1.5, 2.5, 4.0, 4.0, 6.0, 10.0, 16.0, 25.0, 35.0, 50.0, 70.0, 70.0, 95.0, 120.0, 150.0)

private fun tableAt(table: List<Double>?, size: Double, message: String): Double {
    if (table == null) throw RatingError(message)
    val idx = indexOfSize(size)
    if (idx < 0 || idx >= table.size) throw RatingError(message)
    return table[idx]
}

class Adapters(private val d: StandardsData) {
    private val gcc = d.gcc
    private val europe = d.europe
    private val india = d.india
    private val australia = d.australia

    fun forRegion(region: String, sub: String = ""): Adapter {
        return when (region.lowercase().trim()) {
            "vietnam" -> europeAdapter("vietnam").copy(
                voltageLv = 380.0, voltagePhase = 220.0,
                authority = "Việt Nam — tính sơ bộ theo BS 7671 / IEC",
                cableSizingStandard = "Việt Nam — bảng tham khảo BS 7671; dùng công cụ Điện Việt Nam để tính theo dữ liệu TCVN đã đối chiếu",
                wiringStandard = "Việt Nam — tham khảo BS 7671 / IEC 60364, chưa xác nhận toàn bộ TCVN",
                compliance = { name, passed, details ->
                    "${if (passed) "ĐẠT" else "KHÔNG ĐẠT"} kiểm tra sơ bộ | $name | Việt Nam — tham khảo BS 7671 / IEC 60364, chưa xác nhận toàn bộ TCVN | $details"
                },
            )
            "gcc" -> gccAdapter(sub.ifEmpty { "general" })
            "europe" -> europeAdapter(sub.ifEmpty { "uk" })
            "india" -> indiaAdapter(sub.ifEmpty { "maharashtra" })
            "australia" -> australiaAdapter(sub.ifEmpty { "nsw" })
            else -> throw CalcError("Khu vực không hợp lệ '$region'. Khu vực hỗ trợ: 'vietnam', 'gcc', 'europe', 'india', 'australia'")
        }
    }

    private fun gccAdapter(subAuthority: String): Adapter {
        val sub = subAuthority.lowercase()
        val names = mapOf(
            "dewa" to "DEWA (Dubai Electricity and Water Authority)", "addc" to "ADDC (Abu Dhabi Distribution Company)",
            "kahramaa" to "KAHRAMAA (Qatar General Electricity & Water Corporation)", "sec" to "SEC (Saudi Electricity Company) / SBC",
            "mew" to "MEW (Ministry of Electricity & Water, Kuwait)",
        )
        val methods = linkedMapOf(
            "A1" to "Dây bọc trong ống đặt trong tường cách nhiệt", "A2" to "Dây bọc trong ống đặt trong tường gạch/xây",
            "B1" to "Dây bọc trong ống gắn trên tường hoặc trần (ống nổi)", "B2" to "Dây bọc trong máng cáp gắn trên tường",
            "C" to "Kẹp trực tiếp lên bề mặt (kẹp trên thang/khay cáp)", "D1" to "Trong cống ngầm (chôn dưới đất trong ống/ống bọc)",
            "D2" to "Chôn trực tiếp xuống đất", "E" to "Trên khay cáp có đục lỗ (nằm ngang, một lớp)", "F" to "Trên khay cáp (đặt dọc)",
        )
        return Adapter(
            voltageLv = 400.0, voltagePhase = 230.0, designAmbientAir = 50.0,
            cableSizingStandard = "BS 7671:2018+A2:2022 Table 4D5A (XLPE) / 4D2A (PVC)",
            wiringStandard = "BS 7671:2018 (IEE Wiring Regulations 18th Edition)",
            authority = names[sub] ?: "Cơ quan GCC",
            protectionStandard = "BS EN 60898 (MCB) / BS EN 60947-2 (MCCB) / IEC 60947",
            cableTypes = linkedMapOf(
                "XLPE_CU" to "Đồng XLPE/SWA/PVC — BS 5467 (ưu tiên cho khu vực GCC, cáp bọc giáp)",
                "PVC_CU" to "Đồng PVC/SWA/PVC — BS 6346",
                "XLPE_AL" to "Nhôm XLPE/SWA/PVC — BS 5467 (chỉ dùng cho đường cấp nguồn trung thế)",
            ),
            sizes = gcc.rec("current_ratings_xlpe_cu_multicore").numList("sizes_mm2") ?: SIZES,
            methods = methods,
            current = { cableType, method, size ->
                val key = method.uppercase()
                val block = if (cableType.uppercase().contains("XLPE")) gcc.rec("current_ratings_xlpe_cu_multicore") else gcc.rec("current_ratings_pvc_cu_multicore")
                val ratings = block.numList("method_$key")
                val sizes = block.numList("sizes_mm2") ?: SIZES
                if (ratings != null) interp(size, sizes, ratings)
                else throw RatingError("Phương pháp lắp đặt không hợp lệ '$key'. Chọn một trong: ${pyList(methods.keys)}")
            },
            ambient = { cableType, temp ->
                val block = if (cableType.uppercase().contains("XLPE")) gcc.rec("ambient_temp_correction_xlpe") else gcc.rec("ambient_temp_correction_pvc")
                val temps = block.numList("temperatures")
                val factors = block.numList("factors")
                if (temps == null || factors == null) throw RatingError("Thiếu bảng hệ số hiệu chỉnh nhiệt độ môi trường")
                interp(temp, temps, factors)
            },
            grouping = { n, touching ->
                val block = gcc.rec("grouping_correction_factors")
                val counts = block.numList("num_circuits")
                val factors = block.numList(if (touching) "factors_touching" else "factors_spaced")
                if (counts == null || factors == null) throw RatingError("Thiếu bảng hệ số tổ chức dây")
                interp(n, counts, factors)
            },
            voltageDropMv = { cableType, size, phases ->
                val block = if (cableType.uppercase().contains("XLPE")) gcc.rec("voltage_drop_xlpe_cu_mv_per_am") else gcc.rec("voltage_drop_pvc_cu_mv_per_am")
                val sizes = block.numList("sizes_mm2") ?: SIZES
                val vd3 = block.numList("total_mv_am_3ph") ?: throw RatingError("Thiếu bảng sụt áp")
                var mv = interp(size, sizes, vd3)
                if (phases == 1) mv *= 2 / sqrt(3.0)
                mv
            },
            voltageDropLimit = { circuitType ->
                val limits = gcc.rec("voltage_drop_limits")
                val jsonKey = if (sub != "general" && sub != "") "gcc_$sub" else "general_bs7671"
                val chosen = limits.optJSONObject(jsonKey) ?: limits.rec("general_bs7671")
                val ct = circuitType.lowercase()
                val lighting = chosen.opt("lighting")
                val power = chosen.opt("power")
                when {
                    ct == "lighting" && lighting is Number -> lighting.toDouble()
                    (ct == "power" || ct == "general") && power is Number -> power.toDouble()
                    ct == "lighting" -> if (sub == "sec") 2.5 else 3.0
                    sub == "dewa" || sub == "sec" -> 4.0
                    else -> 5.0
                }
            },
            earth = { p ->
                val block = gcc.rec("earthing_conductor_sizes")
                interp(p, block.numList("line_conductor_mm2") ?: CPC_LINE, block.numList("min_cpc_mm2") ?: EU_CPC_MIN)
            },
            protection = { nextOf(MCB + MCCB, it) },
            compliance = { name, passed, details ->
                "${statusText(passed)} | $name\n  Tiêu chuẩn: BS 7671:2018 (IEE Wiring Regulations 18th Edition)\n  Cơ quan quản lý: ${names[sub] ?: "Cơ quan GCC"}\n  Chi tiết: $details"
            },
        )
    }

    private fun europeXlpeRow(method: String): List<Double>? =
        europe.rec("current_ratings_xlpe_cu_multicore").numList("method_$method") ?: EUROPE_XLPE_EXTRA[method]

    private fun europeAdapter(country: String): Adapter {
        val methods = linkedMapOf(
            "A1" to "Trong ống đặt trong tường cách nhiệt (trường hợp xấu nhất)", "A2" to "Trong ống đặt trong tường gạch/xây",
            "B1" to "Trong ống gắn trên tường / trần (ống nổi)", "B2" to "Trong máng cáp gắn trên tường",
            "C" to "Kẹp trực tiếp lên bề mặt", "D1" to "Ngầm trong ống/đường ống", "D2" to "Chôn trực tiếp",
            "E" to "Trong không khí tự do / khay cáp (nằm ngang)", "F" to "Trên khay cáp (đặt dọc)",
        )
        return Adapter(
            voltageLv = 400.0, voltagePhase = 230.0, designAmbientAir = 30.0,
            cableSizingStandard = "BS 7671:2018+A2:2022 Appendix 4 (Table 4D5A XLPE / 4D2A PVC)",
            wiringStandard = "BS 7671:2018+A2:2022 (IEE Wiring Regulations 18th Edition)",
            authority = "BS 7671:2018+A2:2022 (18th Edition)",
            protectionStandard = "BS EN 60898 (MCB) / BS EN 60947-2 (MCCB)",
            cableTypes = linkedMapOf(
                "XLPE_CU" to "Đồng XLPE/SWA/PVC — BS 5467 / BS 6724 / BS 7846",
                "PVC_CU" to "Đồng PVC/SWA/PVC — BS 6346",
                "FP200" to "Cáp chống cháy — BS 7629-1 / BS EN 50200",
            ),
            sizes = SIZES, methods = methods,
            current = { cableType, method, size ->
                val key = method.uppercase()
                val xlpe = cableType.uppercase().contains("XLPE")
                val table = if (xlpe) europeXlpeRow(key) else EUROPE_PVC[key]
                if (table == null) {
                    val keys = if (xlpe) {
                        val b = europe.rec("current_ratings_xlpe_cu_multicore")
                        b.keys().asSequence().filter { it.startsWith("method_") }.map { it.substring(7) }.toList() + EUROPE_XLPE_EXTRA.keys
                    } else EUROPE_PVC.keys.toList()
                    throw RatingError("Phương pháp lắp đặt không được nhận diện '$key'. Các lựa chọn: ${pyList(keys)}")
                }
                val idx = indexOfSize(size)
                if (idx < 0) throw RatingError("${formatG(size)} không có trong danh sách")
                table[idx]
            },
            ambient = { cableType, temp ->
                if (cableType.uppercase().contains("XLPE")) interp(temp, EU_XLPE_CA_T, EU_XLPE_CA_F) else interp(temp, EU_PVC_CA_T, EU_PVC_CA_F)
            },
            grouping = { n, touching -> interp(n, EU_CG_N, if (touching) EU_CG_T else EU_CG_S) },
            voltageDropMv = { cableType, size, phases ->
                var mv = interp(size, SIZES, if (cableType.uppercase().contains("XLPE")) EU_VD_XLPE else EU_VD_PVC)
                if (phases == 1) mv *= 2 / sqrt(3.0)
                mv
            },
            voltageDropLimit = { if (it.lowercase() == "lighting") 3.0 else 5.0 },
            earth = { interp(it, CPC_LINE, EU_CPC_MIN) },
            protection = { nextOf(MCB + MCCB, it) },
            compliance = { name, passed, details ->
                "${statusText(passed)} | $name\n  Tiêu chuẩn: BS 7671:2018+A2:2022 (IEE Wiring Regulations 18th Edition)\n  Quốc gia: ${country.lowercase().uppercase()}\n  Chi tiết: $details"
            },
        )
    }

    private fun indiaAdapter(state: String): Adapter {
        val methods = linkedMapOf(
            "A" to "Bọc trong ống (âm hoặc nổi)", "B" to "Trên khay cáp có đục lỗ hoặc giá thang",
            "C" to "Kẹp trực tiếp lên tường/kết cấu", "D" to "Chôn dưới đất (trực tiếp) hoặc trong cống",
        )
        val xlpe = india.rec("current_ratings_xlpe_cu_3_5core")
        return Adapter(
            voltageLv = 415.0, voltagePhase = 240.0, designAmbientAir = 45.0,
            cableSizingStandard = "IS 3961:2011 / IS 7098 Part 1 (XLPE FRLS)",
            wiringStandard = "IS 732:2019 (Code of Practice for Electrical Wiring Installations)",
            authority = "IS 3961:2011 / IS 732:2019 / IS 7098 (XLPE)",
            protectionStandard = "IS 8828 (MCB) / IS 13947-2 (MCCB) / IS 2516 (ACB)",
            cableTypes = linkedMapOf(
                "XLPE_FRLS_CU" to "Đồng XLPE/FRLS/SWA (3.5 ruột) — IS 7098 Phần 1 [BẮT BUỘC trong công trình]",
                "PVC_FRLS_CU" to "Đồng PVC/FRLS/SWA (3.5 ruột) — IS 1554 Phần 1",
                "XLPE_AL" to "Nhôm XLPE/FRLS/SWA — IS 7098 Phần 2",
            ),
            sizes = SIZES, methods = methods,
            current = { cableType, method, size ->
                val key = method.uppercase()
                val isXlpe = cableType.uppercase().contains("XLPE")
                val table = if (isXlpe) xlpe.numList(INDIA_XLPE_KEY[key] ?: "") else INDIA_PVC[key]
                if (table == null) {
                    throw RatingError("Phương pháp '$key' không khả dụng. Sử dụng: ${pyList((if (isXlpe) INDIA_XLPE_KEY else INDIA_PVC).keys)}")
                }
                val idx = indexOfSize(size)
                if (idx < 0) throw RatingError("Tiết diện ${formatG(size)}mm² không phải tiêu chuẩn. Sử dụng: ${SIZES.map { formatG(it) }}")
                table[idx]
            },
            ambient = { cableType, temp ->
                if (cableType.uppercase().contains("XLPE")) interp(temp, IN_XLPE_CA_T, IN_XLPE_CA_F) else interp(temp, IN_PVC_CA_T, IN_PVC_CA_F)
            },
            grouping = { n, touching -> interp(n, IN_CG_N, if (touching) IN_CG_T else IN_CG_TRAY) },
            voltageDropMv = { _, size, phases -> interp(size, SIZES, if (phases == 1) IN_VD_1 else IN_VD_3) },
            voltageDropLimit = { if (it.lowercase() == "lighting") 2.5 else 5.0 },
            earth = { interp(it, CPC_LINE, IN_CPC_MIN) },
            protection = { nextOf(IN_MCB + IN_MCCB, it) },
            compliance = { name, passed, details ->
                "${statusText(passed)} | $name\n  Tiêu chuẩn: IS 732:2019 (Code of Practice for Electrical Wiring Installations)\n  DISCOM: MSEDCL | Bang: ${pyTitle(state)}\n  Chi tiết: $details\n  Ghi chú: Cáp FRLS là bắt buộc theo NBC 2016 Phần 4 Điều 4.12.1"
            },
        )
    }

    private fun australiaAdapter(state: String): Adapter {
        val methods = linkedMapOf(
            "col_6" to "Trong ống trong tường/trần (Bảng 1, Cột 6)", "col_9" to "Chôn trực tiếp xuống đất (Bảng 3, Cột 9)",
            "col_13" to "Chôn trong ống (Bảng 3, Cột 13)", "col_22" to "Kẹp lên bề mặt phẳng, nằm ngang (Bảng 7, Cột 22)",
            "col_23" to "Trên khay có đục lỗ, một lớp (Bảng 7, Cột 23)", "col_24" to "Trong không khí tự do, cáp sát nhau (Bảng 7, Cột 24)",
        )
        val x90 = australia.rec("current_ratings_x90_cu_multicore")
        val x90Ca = australia.rec("ambient_temp_correction_x90")
        val route = australia.rec("route_spacing_factors")
        val vd = australia.rec("voltage_drop_x90_cu_mv_per_am")
        fun isX90(c: String) = c.uppercase().let { it.contains("X90") || it.contains("XLPE") }
        return Adapter(
            voltageLv = 400.0, voltagePhase = 230.0, designAmbientAir = 40.0,
            cableSizingStandard = "AS/NZS 3008.1.1:2017 (Electrical Installations — Selection of Cables)",
            wiringStandard = "AS/NZS 3000:2018 (Wiring Rules)",
            authority = "AS/NZS 3008.1.1:2017 / AS/NZS 3000:2018",
            protectionStandard = "AS/NZS 3111 (MCB) / AS 60947-2 (MCCB)",
            cableTypes = linkedMapOf(
                "X90_CU" to "Đồng nhiều ruột X-90 XLPE — AS/NZS 5000.1 (ưu tiên cho phân phối hạ áp)",
                "V75_CU" to "Đồng nhiều ruột V-75 PVC — AS/NZS 5000.1",
                "X90_AL" to "Nhôm X-90 XLPE — AS/NZS 5000.1",
            ),
            sizes = SIZES, methods = methods,
            current = { cableType, method, size ->
                val key = method.lowercase()
                val x90Cable = isX90(cableType)
                val table = if (x90Cable) x90.numList(AU_X90_KEY[key] ?: "") else AU_V75[key]
                if (table == null) {
                    throw RatingError("Không tìm thấy phương pháp '$key'. Các lựa chọn: ${pyList((if (x90Cable) AU_X90_KEY else AU_V75).keys)}")
                }
                tableAt(table, size, "Tiết diện ${formatG(size)}mm² không phải tiêu chuẩn.")
            },
            ambient = { cableType, temp ->
                if (isX90(cableType)) {
                    interp(
                        temp,
                        x90Ca.numList("temperatures_air") ?: dl(20.0, 25.0, 30.0, 35.0, 40.0, 45.0, 50.0, 55.0, 60.0, 65.0),
                        x90Ca.numList("factors_air") ?: dl(1.15, 1.11, 1.07, 1.03, 1.0, 0.96, 0.91, 0.87, 0.82, 0.76),
                    )
                } else interp(temp, AU_V75_CA_T, AU_V75_CA_F)
            },
            grouping = { n, _ ->
                interp(
                    n,
                    route.numList("num_circuits") ?: dl(1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 12.0, 16.0, 20.0),
                    route.numList("factors_flat_touching") ?: dl(1.0, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5, 0.45, 0.41, 0.38),
                )
            },
            voltageDropMv = { cableType, size, phases ->
                if (isX90(cableType)) {
                    val sizes = vd.numList("sizes_mm2") ?: SIZES
                    val table = (if (phases == 3) vd.numList("mv_am_3phase") else vd.numList("mv_am_1phase")) ?: throw RatingError("Thiếu bảng sụt áp AS/NZS")
                    interp(size, sizes, table)
                } else interp(size, SIZES, AU_VD_V75)
            },
            voltageDropLimit = { 5.0 },
            earth = { interp(it, CPC_LINE, AU_CPC_MIN) },
            protection = { nextOf(AU_MCB + AU_MCCB, it) },
            compliance = { name, passed, details ->
                val states = mapOf("nsw" to "NSW", "vic" to "VIC", "qld" to "QLD", "sa" to "SA", "wa" to "WA", "tas" to "TAS")
                "${statusText(passed)} | $name\n  Tiêu chuẩn: AS/NZS 3000:2018 (Wiring Rules)\n  Lựa chọn cáp: AS/NZS 3008.1.1:2017 (Electrical Installations — Selection of Cables)\n  Bang: ${states[state.lowercase()] ?: state.uppercase()}\n  Chi tiết: $details"
            },
        )
    }
}
