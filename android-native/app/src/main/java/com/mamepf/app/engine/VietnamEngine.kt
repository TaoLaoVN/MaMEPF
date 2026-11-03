package com.mamepf.app.engine

import org.json.JSONArray
import org.json.JSONObject
import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import kotlin.math.max
import kotlin.math.sqrt

/** Validation / unsupported-input failure; [message] is Vietnamese and shown to the user. */
class CalcError(message: String) : Exception(message)

/** TCVN tables read from the shared `backend/standards_data` JSON files. */
class StandardsData(private val read: (String) -> String) {
    val tcvn = JSONObject(read("vietnam/electrical/tcvn_7447.json"))
    val overcurrent = JSONObject(read("vietnam/electrical/tcvn_7447_4_43.json"))
    val shock = JSONObject(read("vietnam/electrical/tcvn_7447_4_41.json"))
    val pe = JSONObject(read("vietnam/electrical/tcvn_7447_5_54.json"))
    val registry = JSONObject(read("vietnam/registry.json"))
    val gcc by lazy { JSONObject(read("gcc/electrical/bs7671_cable_tables.json")) }
    val europe by lazy { JSONObject(read("europe/electrical/bs7671_18th_tables.json")) }
    val india by lazy { JSONObject(read("india/electrical/is3961_cable_tables.json")) }
    val australia by lazy { JSONObject(read("australia/electrical/as3008_cable_tables.json")) }
}

data class Candidate(
    val sizeMm2: Double,
    val tabulatedRatingA: Double,
    val izA: Double,
    val voltageDropV: Double,
    val voltageDropPct: Double,
    val totalVoltageDropPct: Double,
    val currentPass: Boolean,
    val i2Pass: Boolean?,
    val voltageDropPass: Boolean,
)

enum class CheckStatus { PASS, FAIL, NOT_CHECKED }

data class Check(val id: String, val title: String, val status: CheckStatus, val reference: String, val detail: String?)

data class Source(val title: String, val url: String, val pdfPage: Int?)

data class VietnamResult(
    val status: String,
    val dataVersion: String,
    val designCurrentA: Double,
    val loadedConductors: Int,
    val parallelRuns: Int,
    val perRunCurrentA: Double,
    val harmonicFactor: Double,
    val harmonicBasis: String?,
    val neutralCurrentA: Double?,
    val breakerRatingA: Double?,
    val breakerI2A: Double?,
    val caFactor: Double,
    val cgFactor: Double,
    val voltageDropLimitPct: Double,
    val thermalMinSizeMm2: Double?,
    val peRequiredMm2: Double?,
    val requiredDisconnectionS: Double?,
    val u0V: Double,
    val selectedCable: Candidate?,
    val largestCandidate: Candidate?,
    val checks: List<Check>,
    val warnings: List<String>,
    val assumptions: List<String>,
    val sources: List<Source>,
)

/** Catalog of choices shown by the input form. */
class VietnamCatalog(data: StandardsData) {
    val dataVersion: String = data.tcvn.getString("version")
    val methods: List<Pair<String, String>> = data.tcvn.getJSONObject("methods").let { m -> m.keys().asSequence().map { it to m.getString(it) }.toList() }
    val cableTypes: List<Pair<String, String>> = listOf(
        "PVC_CU" to "Đồng / PVC — 70 °C",
        "XLPE_CU" to "Đồng / XLPE — 90 °C",
        "PVC_AL" to "Nhôm / PVC — 70 °C",
        "XLPE_AL" to "Nhôm / XLPE — 90 °C",
    )
    val methodNotes: Map<String, String> = data.tcvn.getJSONObject("method_notes").let { m -> m.keys().asSequence().associateWith { m.getString(it) } }
    val limitations: List<String> = data.tcvn.getJSONArray("limitations").strings()
}

private fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }
private fun JSONArray.doubles(): List<Double> = (0 until length()).map { getDouble(it) }
private fun JSONObject.keyList(): List<String> = keys().asSequence().toList()

private val MULTICORE_METHODS = listOf("A1", "A2", "B1", "B2", "C", "D1", "D2", "E")
private val SINGLE_CORE_METHODS = listOf("F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL")
private val DEFAULT_RHO = mapOf("PVC_CU" to 0.0225, "XLPE_CU" to 0.0237, "PVC_AL" to 0.0369, "XLPE_AL" to 0.0389)

private val FIELDS = setOf(
    "load_kw", "phases", "voltage_v", "power_factor", "demand_factor", "cable_type",
    "installation_method", "cable_length_m", "ambient_temp_c", "num_grouped_circuits",
    "circuit_type", "upstream_voltage_drop_pct", "max_voltage_drop_pct",
    "resistivity_ohm_mm2_m", "reactance_ohm_km", "breaker_rating_a", "breaker_i2_factor",
    "fault_current_ka", "breaking_capacity_ka", "protection_trip_time_s", "third_harmonic_pct",
    "parallel_runs", "earthing_system", "circuit_role", "fault_loop_zs_ohm", "protection_ia_a",
    "rcd_idn_ma", "earth_resistance_ra_ohm", "pe_size_mm2",
)

private fun fail(field: String, msg: String): Nothing = throw CalcError("$field: $msg")

/** Python-style float repr for whole numbers: 5 -> "5.0". */
private fun pyFloat(n: Double): String = if (n == Math.floor(n) && !n.isInfinite()) "${n.toLong()}.0" else formatG(n)

/** JS `String(Number(n.toPrecision(6)))`. */
fun formatG(n: Double): String {
    if (n.isNaN() || n.isInfinite()) return n.toString()
    if (n == Math.floor(n) && Math.abs(n) < 1e15) return n.toLong().toString()
    val r = BigDecimal(n).round(MathContext(6, RoundingMode.HALF_UP)).stripTrailingZeros()
    return if (r.signum() == 0) "0" else r.toPlainString()
}

/** JS `n.toFixed(digits)`. */
fun toFixed(n: Double, digits: Int): String = BigDecimal(n).setScale(digits, RoundingMode.HALF_UP).toPlainString()

private fun quote(v: Any): String = if (v is String) "'$v'" else formatG((v as Number).toDouble())

private fun literalMessage(allowed: List<Any>): String =
    if (allowed.size == 2) "Giá trị phải là ${quote(allowed[0])} hoặc ${quote(allowed[1])}"
    else "Giá trị phải là ${allowed.dropLast(1).joinToString(", ") { quote(it) }} hoặc ${quote(allowed.last())}"

private class Bounds(val gt: Double? = null, val ge: Double? = null, val lt: Double? = null, val le: Double? = null)

private fun checkBounds(field: String, n: Double, b: Bounds) {
    if (b.gt != null && !(n > b.gt)) fail(field, "Giá trị phải lớn hơn ${formatG(b.gt)}")
    if (b.ge != null && !(n >= b.ge)) fail(field, "Giá trị phải lớn hơn hoặc bằng ${formatG(b.ge)}")
    if (b.lt != null && !(n < b.lt)) fail(field, "Giá trị phải nhỏ hơn ${formatG(b.lt)}")
    if (b.le != null && !(n <= b.le)) fail(field, "Giá trị phải nhỏ hơn hoặc bằng ${formatG(b.le)}")
}

private fun coerce(field: String, raw: Any?, strict: Boolean): Double {
    val bad = if (strict) "Giá trị phải là số nguyên hợp lệ" else "Giá trị phải là một số hợp lệ"
    if (raw !is Number) fail(field, if (raw is String && !strict) "Giá trị phải là một số hợp lệ, không thể phân tích chuỗi thành số" else bad)
    val d = raw.toDouble()
    if (d.isNaN() || d.isInfinite()) fail(field, "Giá trị phải là một số hữu hạn")
    if (strict && d != Math.floor(d)) fail(field, bad)
    return d
}

private fun present(body: Map<String, Any?>, field: String) = body.containsKey(field)

private fun readFloat(body: Map<String, Any?>, field: String, b: Bounds, fallback: Double? = null): Double {
    if (!present(body, field)) return fallback ?: fail(field, "Trường bắt buộc")
    if (body[field] == null) fail(field, "Giá trị phải là một số hợp lệ")
    return coerce(field, body[field], false).also { checkBounds(field, it, b) }
}

private fun readOptional(body: Map<String, Any?>, field: String, b: Bounds): Double? {
    if (body[field] == null) return null
    return coerce(field, body[field], false).also { checkBounds(field, it, b) }
}

private fun readStrictInt(body: Map<String, Any?>, field: String, b: Bounds, fallback: Int): Int {
    if (!present(body, field)) return fallback
    if (body[field] == null) fail(field, "Giá trị phải là số nguyên hợp lệ")
    return coerce(field, body[field], true).also { checkBounds(field, it, b) }.toInt()
}

private fun sameValue(a: Any?, b: Any): Boolean = if (a is Number && b is Number) a.toDouble() == b.toDouble() else a == b

private fun <T : Any> readChoice(body: Map<String, Any?>, field: String, allowed: List<T>, fallback: T): T {
    if (!present(body, field)) return fallback
    val raw = body[field]
    return allowed.firstOrNull { sameValue(raw, it) } ?: fail(field, literalMessage(allowed))
}

private fun readChoiceOrNull(body: Map<String, Any?>, field: String, allowed: List<String>): String? {
    val raw = body[field] ?: return null
    return allowed.firstOrNull { sameValue(raw, it) } ?: fail(field, literalMessage(allowed))
}

private fun JSONObject.dbl(key: String) = getDouble(key)

private fun JSONObject.numOrNull(key: String): Double? = if (isNull(key)) null else getDouble(key)

class VietnamEngine(val d: StandardsData) {
    private val data = d.tcvn
    private val methods = data.getJSONObject("methods")

    fun calculate(body: Map<String, Any?>): VietnamResult {
        for (key in body.keys) if (key !in FIELDS) fail(key, "Không chấp nhận trường nhập thừa")
        val loadKw = readFloat(body, "load_kw", Bounds(gt = 0.0, le = 1000.0))
        val phases = readChoice(body, "phases", listOf(1, 3), 3)
        val voltage = readFloat(body, "voltage_v", Bounds(ge = 100.0, le = 1000.0), 380.0)
        val powerFactor = readFloat(body, "power_factor", Bounds(ge = 0.1, le = 1.0), 0.85)
        val demand = readFloat(body, "demand_factor", Bounds(gt = 0.0, le = 1.0), 1.0)
        val cableType = readChoice(body, "cable_type", listOf("PVC_CU", "XLPE_CU", "PVC_AL", "XLPE_AL"), "XLPE_CU")
        val method = readChoice(body, "installation_method", methods.keyList(), "C")
        val lengthM = readFloat(body, "cable_length_m", Bounds(gt = 0.0, le = 10000.0), 30.0)
        val ambient = readFloat(body, "ambient_temp_c", Bounds(ge = 10.0, le = 80.0), 30.0)
        val grouped = readStrictInt(body, "num_grouped_circuits", Bounds(ge = 1.0, le = 9.0), 1)
        val circuitType = readChoice(body, "circuit_type", listOf("power", "lighting"), "power")
        val upstream = readFloat(body, "upstream_voltage_drop_pct", Bounds(ge = 0.0, le = 100.0), 0.0)
        val maxDrop = readOptional(body, "max_voltage_drop_pct", Bounds(gt = 0.0, le = 5.0))
        val rhoIn = readOptional(body, "resistivity_ohm_mm2_m", Bounds(ge = 0.0175, le = 0.04))
        val reactance = readFloat(body, "reactance_ohm_km", Bounds(ge = 0.0, le = 2.0), 0.08)
        val breakerIn = readOptional(body, "breaker_rating_a", Bounds(ge = 1.0, le = 630.0))
        val i2Factor = readOptional(body, "breaker_i2_factor", Bounds(ge = 1.0, le = 3.0))
        val faultKa = readOptional(body, "fault_current_ka", Bounds(gt = 0.0, le = 100.0))
        val breakingKa = readOptional(body, "breaking_capacity_ka", Bounds(gt = 0.0, le = 200.0))
        val tripTime = readOptional(body, "protection_trip_time_s", Bounds(gt = 0.0, le = 5.0))
        val thirdHarmonic = readOptional(body, "third_harmonic_pct", Bounds(ge = 0.0, le = 100.0))
        val parallelRuns = readStrictInt(body, "parallel_runs", Bounds(ge = 1.0, le = 6.0), 1)
        val earthingSystem = readChoiceOrNull(body, "earthing_system", listOf("TN", "TT"))
        val circuitRole = readChoice(body, "circuit_role", listOf("final", "distribution"), "final")
        val zs = readOptional(body, "fault_loop_zs_ohm", Bounds(gt = 0.0, le = 1000.0))
        val ia = readOptional(body, "protection_ia_a", Bounds(gt = 0.0, le = 100000.0))
        val rcdMa = readOptional(body, "rcd_idn_ma", Bounds(gt = 0.0, le = 1000.0))
        val ra = readOptional(body, "earth_resistance_ra_ohm", Bounds(gt = 0.0, le = 10000.0))
        val peSize = readOptional(body, "pe_size_mm2", Bounds(gt = 0.0, le = 630.0))

        val loaded = if (phases == 1) 2 else 3
        val table = ratingTable(cableType, loaded, method)
        val (ca, tabulatedTemp) = ambientFactor(cableType, ambient, method)
        val ground = method == "D1" || method == "D2"
        val freeAir = data.getJSONObject("free_air_columns").has(method)
        val singleCore = method in SINGLE_CORE_METHODS
        if (freeAir && grouped != 1 && method.startsWith("G")) {
            throw CalcError("G hiện chỉ hỗ trợ một mạch độc lập; B.52.1 không cho G hệ số nhóm.")
        }
        val groupingFactors = data.getJSONObject("grouping").getJSONArray("factors")
        val groundGrouping = data.getJSONObject("ground_grouping")
        val cg = when {
            freeAir -> if (grouped == 1) 1.0 else groupingFactors.getDouble(grouped - 1)
            groundGrouping.has(method) -> groundGrouping.getJSONObject(method).getJSONArray("factors").getDouble(grouped - 1)
            else -> groupingFactors.getDouble(grouped - 1)
        }
        val source = if (freeAir) data.getJSONObject("free_air_sources").getJSONObject(cableType) else table
        val columnValue = if (freeAir) data.getJSONObject("free_air_columns").getJSONObject(method).getDouble(loaded.toString())
        else data.getJSONObject("method_columns").getDouble(method)
        val groupRef = if (groundGrouping.has(method)) groundGrouping.getJSONObject(method).let { it.getString("reference") to it.getInt("pdf_page") }
        else "B.52.17 hàng 1" to 59
        val phaseFactor = if (phases == 1) 1.0 else sqrt(3.0)
        val ib = (loadKw * 1000 * demand) / (phaseFactor * voltage * powerFactor)

        var hf = 1.0
        var harmonicBasis: String? = null
        var neutralCurrent: Double? = null
        if (thirdHarmonic != null && thirdHarmonic > 0) {
            if (method !in MULTICORE_METHODS) {
                throw CalcError("third_harmonic_pct: Bảng E.52.1 chỉ áp dụng cho cáp bốn lõi/năm lõi; cáp một lõi (F/G) cần chọn riêng theo dòng trung tính.")
            }
            val (basis, factor) = harmonicBand(thirdHarmonic)
            hf = factor
            harmonicBasis = basis
            if (basis == "neutral") neutralCurrent = (ib * 3 * thirdHarmonic) / 100
        }
        val requiredCurrent = if (harmonicBasis == "neutral") neutralCurrent!! else ib

        var nominal = breakerIn
        if (nominal == null) {
            nominal = data.getJSONArray("breaker_ratings_a").doubles().firstOrNull { it >= ib }
        }
        val i2 = if (nominal == null || i2Factor == null) null else nominal * i2Factor
        val referenceLimit = if (circuitType == "lighting") 3.0 else 5.0
        val limit = maxDrop ?: referenceLimit
        if (limit > referenceLimit) {
            throw CalcError("Giới hạn dự án không được lớn hơn ${pyFloat(referenceLimit)}% trong phạm vi nguồn hạ áp công cộng.")
        }
        val rho = rhoIn ?: DEFAULT_RHO.getValue(cableType)
        val sinPhi = sqrt(max(0.0, 1 - powerFactor * powerFactor))
        val vdMultiplier = if (phases == 1) 2.0 else sqrt(3.0)
        val minSize = data.getJSONObject("min_phase_size_mm2").getJSONObject("values").getDouble(cableType)
        val ratings = table.getJSONArray(method)
        val sizes = data.getJSONArray("sizes_mm2").doubles()
        val candidates = sizes.mapIndexedNotNull { index, size ->
            if (ratings.isNull(index) || size < minSize) return@mapIndexedNotNull null
            val rating = ratings.getDouble(index)
            val iz = rating * ca * cg * hf
            val perRun = ib / parallelRuns
            val vdV = vdMultiplier * perRun * lengthM * (rho / size * powerFactor + (reactance / 1000) * sinPhi)
            val vdPct = (100 * vdV) / voltage
            val izTotal = iz * parallelRuns
            Candidate(
                sizeMm2 = size,
                tabulatedRatingA = rating,
                izA = iz,
                voltageDropV = vdV,
                voltageDropPct = vdPct,
                totalVoltageDropPct = vdPct + upstream,
                currentPass = nominal != null && ib <= nominal && nominal <= izTotal && izTotal >= requiredCurrent,
                i2Pass = if (i2 == null) null else i2 <= 1.45 * izTotal,
                voltageDropPass = vdPct + upstream <= limit,
            )
        }
        val selected = candidates.firstOrNull { it.currentPass && it.i2Pass != false && it.voltageDropPass }
        val evaluated = selected ?: candidates.last()

        fun check(id: String, title: String, passed: Boolean?, reference: String, detail: String?) = Check(
            id, title, when (passed) { null -> CheckStatus.NOT_CHECKED; true -> CheckStatus.PASS; false -> CheckStatus.FAIL }, reference, detail,
        )

        val breakingOk = if (faultKa != null && breakingKa != null) breakingKa >= faultKa else null
        val kFault = d.overcurrent.getJSONObject("fault_k_values").getJSONObject("values").getDouble(cableType)
        var thermalOk: Boolean? = null
        var thermalMinSize: Double? = null
        if (faultKa != null && tripTime != null) {
            thermalMinSize = (faultKa * 1000 * sqrt(tripTime)) / kFault
            if (selected != null) thermalOk = selected.sizeMm2 >= thermalMinSize
        }

        val u0 = if (phases == 1) voltage else voltage / sqrt(3.0)
        var requiredTime: Double? = null
        var shockOk: Boolean? = null
        val times = d.shock.getJSONObject("disconnection_times")
        if (earthingSystem != null) {
            val finalCircuit = circuitRole == "final" && (nominal == null || nominal <= times.getDouble("final_circuit_max_a"))
            requiredTime = if (finalCircuit) disconnectionSeconds(earthingSystem, u0)
            else times.getJSONObject("distribution_seconds").getDouble(earthingSystem)
            if (earthingSystem == "TN") {
                val effectiveIa = if (rcdMa != null) rcdMa / 1000 else ia
                if (effectiveIa != null && zs != null) shockOk = zs * effectiveIa <= u0
            } else if (ra != null && rcdMa != null) {
                shockOk = ra * (rcdMa / 1000) <= 50
            }
        }

        var peOk: Boolean? = null
        var peRequired: Double? = null
        if (peSize != null && selected != null) {
            val phaseSize = selected.sizeMm2
            var req = if (phaseSize <= 16) phaseSize else if (phaseSize <= 35) 16.0 else phaseSize / 2
            if (faultKa != null && tripTime != null) {
                val kPe = d.pe.getJSONObject("pe_k_values_same_insulation").getJSONObject("values").getDouble(cableType)
                req = max(req, (faultKa * 1000 * sqrt(tripTime)) / kPe)
            }
            peRequired = req
            peOk = peSize >= req
        }

        val checks = listOf(
            check("current", "Phối hợp dòng tải, CB và dây", evaluated.currentPass, "TCVN 7447-4-43:2010, 433.1", "Ib ≤ In ≤ Iz"),
            check("overload", "Tác động bảo vệ quá tải", evaluated.i2Pass, "TCVN 7447-4-43:2010, 433.1", "I2 ≤ 1,45 × Iz; cần hệ số I2/In từ dữ liệu thiết bị."),
            check("voltage_drop", "Sụt áp toàn tuyến", evaluated.voltageDropPass, "TCVN 7447-5-52:2010, Phụ lục G (tham khảo)", "Sụt áp đoạn đang tính + sụt áp phía trước ≤ giới hạn dự án."),
            check("breaking", "Khả năng cắt tại điểm đặt CB", breakingOk, "TCVN 7447-4-43:2010, 434.5.1", "Khả năng cắt khai báo ≥ dòng ngắn mạch dự kiến tại CB; đúng điện áp sử dụng, chưa xét bảo vệ dự phòng."),
            check(
                "thermal_fault", "Chịu nhiệt ngắn mạch của dây", thermalOk, "TCVN 7447-4-43:2010, 434.5.2; Bảng 43A",
                thermalMinSize?.let { "S ≥ I·√t / k = ${toFixed(it, 1)} mm² (k = ${formatG(kFault)}). Dưới 0,1 s phải đối chiếu I²t cho qua của thiết bị." },
            ),
            check(
                "pe_size", "Tiết diện dây bảo vệ PE", peOk, "TCVN 7447-5-54:2015, Bảng 54.2; 543.1.2; Bảng A.54.4",
                peRequired?.let { "PE tối thiểu ${toFixed(it, 1)} mm² (cùng vật liệu với dây pha, theo Bảng 54.2${if (faultKa != null && tripTime != null) ", kèm công thức 543.1.2" else ""})." },
            ),
            check(
                "shock", "Thời gian cắt khi chạm chập", shockOk, "TCVN 7447-4-41:2010, Bảng 41.1; 411.4.4; 411.5.3",
                requiredTime?.let {
                    "Hệ $earthingSystem, U0 = ${toFixed(u0, 0)} V, thời gian ngắt yêu cầu ≤ ${formatG(it)} s. " +
                        (if (earthingSystem == "TN") "TN: kiểm tra Zs × Ia ≤ U0." else "TT: kiểm tra RA × IΔn ≤ 50 V.") +
                        " Ổ cắm ≤ 20 A dùng chung cần RCD ≤ 30 mA theo 415.1."
                },
            ),
        )

        val warnings = mutableListOf<String>()
        if (selected == null) warnings += "Không tìm được dây thỏa các điều kiện trong dải hỗ trợ. Kiểm tra tải, CB, cách lắp và chiều dài."
        if (breakingOk == false) warnings += "Khả năng cắt đã nhập nhỏ hơn dòng ngắn mạch dự kiến. Cần chọn lại CB."
        if (tabulatedTemp != ambient) warnings += "Nhiệt độ ${formatG(ambient)} °C dùng hệ số tại mốc cao hơn ${formatG(tabulatedTemp)} °C để bảo thủ."
        if (cableType.endsWith("_AL")) warnings += "Nhôm: tiết diện tối thiểu 10 mm² cho mạch động lực/chiếu sáng theo Bảng 52.2 (524.1)."
        if (parallelRuns > 1) {
            warnings += "Tuyến song song: các tuyến phải cùng vật liệu, tiết diện, chiều dài xấp xỉ và không có nhánh dọc tuyến (523.7); nhóm cách lắp cần tính cả các tuyến này khi nhóm mạch."
            if (singleCore && selected != null) {
                val limitSingle = if (cableType.endsWith("_CU")) 50 else 70
                if (selected.sizeMm2 > limitSingle) {
                    warnings += "Cáp một lõi song song trên $limitSingle mm² (${if (cableType.endsWith("_CU")) "đồng" else "nhôm"}) cần cấu hình cụ thể theo Phụ lục H và xem xét đặc biệt để chia dòng đều (523.7)."
                }
            }
        }
        if (harmonicBasis == "neutral") {
            warnings += "Hài bậc ba trên 33%: dây được chọn theo dòng trung tính; thiết bị bảo vệ cần phát hiện quá tải trên dây trung tính theo 431.2.3 của TCVN 7447-4-43:2010."
        }
        if (harmonicBasis == "phase" && thirdHarmonic != null && thirdHarmonic >= 15) {
            warnings += "Hài bậc ba 15–33%: hệ số suy giảm 0,86 theo Bảng E.52.1; dây trung tính cần cùng tiết diện với dây pha theo 524.2.1."
        }
        if (earthingSystem == "TT" && peSize != null) {
            val tt = d.pe.getJSONObject("tt_pe_maximum")
            val cu = cableType.endsWith("_CU")
            val peCap = if (cu) tt.getDouble("copper_mm2") else tt.getDouble("aluminium_mm2")
            if (peSize > peCap) {
                warnings += "Hệ TT với điện cực đất độc lập: PE không vượt quá ${formatG(peCap)} mm² (${if (cu) "đồng" else "nhôm"}) theo 543.1.1 của TCVN 7447-5-54:2015."
            }
        }
        if (circuitRole == "final" && nominal != null && nominal > 32) {
            warnings += "Mạch cuối trên 32 A dùng thời gian ngắt của mạch phân phối (411.3.2.3/411.3.2.4)."
        }

        val methodNote = data.getJSONObject("method_notes").getString(method)
        val assumptions = listOf(
            "Nguồn hạ áp công cộng, ${formatG(voltage)} V; điện áp là pha–trung tính cho 1 pha, dây–dây cho 3 pha.",
            if (thirdHarmonic == null) "$loaded dây mang tải, tải xoay chiều hình sin có cosφ trễ; ba pha cân bằng, chưa xét sóng hài."
            else "Hài bậc ba ${formatG(thirdHarmonic)}% theo Bảng E.52.1: hệ số suy giảm ${formatG(hf)}, chọn trên dòng ${if (harmonicBasis == "neutral") "trung tính" else "pha"}.",
            "Chiều dài nhập là một chiều. $methodNote",
            "Điện trở suất dùng tính sụt áp: ${formatG(rho)} Ω·mm²/m; điện kháng: ${formatG(reactance)} Ω/km, là giả thiết có thể thay bằng dữ liệu cáp.",
            "Mặc định rho PVC theo Phụ lục G; rho XLPE và điện kháng theo Schneider EIG; nhôm lấy theo tỉ lệ 1,64 lần đồng của cùng nguồn. Không tự thay hệ số đang khác nhau giữa các nguồn.",
            "Dòng CB là In hoặc giá trị chỉnh định tương ứng. Dãy tự chọn là dãy ứng viên, chưa chọn mã thiết bị/hãng.",
            "Giới hạn sụt áp 3% chiếu sáng / 5% tải khác cho toàn tuyến nguồn công cộng; không áp dụng phần tăng thêm cho đường dài.",
            "Kết quả chưa kiểm tra đầy đủ TCVN; cần xử lý các mục chưa kiểm tra trước khi chốt thiết kế.",
        )

        val tcvnUrl = data.getString("source_url")
        val ocUrl = d.overcurrent.getString("source_url")
        val freeAirGrouped = freeAir && grouped > 1 && !method.startsWith("G")
        val sources = mutableListOf(
            Source("${data.getString("standard")} — ${source.getString("table")}, cột ${formatG(columnValue)}", tcvnUrl, source.getInt("pdf_page")),
            Source("TCVN 7447-5-52:2010 — " + (if (ground) "B.52.15 (nhiệt độ đất); B.52.16 (đất 2,5 K·m/W)" else "B.52.14 (nhiệt độ)"), tcvnUrl, if (ground) 58 else 57),
            Source(
                "TCVN 7447-5-52:2010 — " + (if (freeAirGrouped) "B.52.17 hàng 1 (nhóm $grouped mạch)" else if (!freeAir) groupRef.first else "B.52.1; một mạch độc lập"),
                tcvnUrl,
                if (freeAirGrouped) 59 else if (freeAir) 44 else groupRef.second,
            ),
            Source("TCVN 7447-5-52:2010 — Phụ lục G (sụt áp)", tcvnUrl, 79),
            Source("TCVN 7447-4-43:2010 — 433.1, 434.5", ocUrl, 11),
            Source("Schneider Electric EIG — giả thiết R/X cho sụt áp", "https://www.electrical-installation.org/enwiki/Calculation_of_voltage_drop_in_steady_load_conditions", null),
        )
        if (cableType.endsWith("_AL")) {
            val m = data.getJSONObject("min_phase_size_mm2")
            sources += Source("TCVN 7447-5-52:2010 — Bảng 52.2 (tiết diện nhỏ nhất, 524.1)", tcvnUrl, m.getInt("pdf_page"))
        }
        if (parallelRuns > 1) sources += Source("TCVN 7447-5-52:2010 — 523.7 (ruột dẫn song song); Phụ lục H (cấu hình)", tcvnUrl, 19)
        if (harmonicBasis != null) {
            sources += Source("TCVN 7447-5-52:2010 — Bảng E.52.1 (hệ số suy giảm dòng hài)", tcvnUrl, data.getJSONObject("harmonic_reduction").getInt("pdf_page"))
        }
        if (thermalMinSize != null) {
            sources += Source("TCVN 7447-4-43:2010 — Bảng 43A (giá trị k dùng cho dây dẫn)", ocUrl, d.overcurrent.getJSONObject("fault_k_values").getInt("pdf_page"))
        }
        if (requiredTime != null) {
            sources += Source("TCVN 7447-4-41:2010 — Bảng 41.1; 411.3.2; 411.4.4; 411.5.3", d.shock.getString("source_url"), times.getInt("pdf_page"))
        }
        if (peSize != null) {
            sources += Source("TCVN 7447-5-54:2015 — Bảng 54.2; 543.1.2; Bảng A.54.4", d.pe.getString("source_url"), d.pe.getJSONObject("pe_size_rule").getInt("pdf_page"))
        }

        val knownPass = selected != null && checks.none { it.status == CheckStatus.FAIL }
        return VietnamResult(
            status = if (knownPass) "preliminary" else "failed",
            dataVersion = data.getString("version"),
            designCurrentA = ib,
            loadedConductors = loaded,
            parallelRuns = parallelRuns,
            perRunCurrentA = ib / parallelRuns,
            harmonicFactor = hf,
            harmonicBasis = harmonicBasis,
            neutralCurrentA = neutralCurrent,
            breakerRatingA = nominal,
            breakerI2A = i2,
            caFactor = ca,
            cgFactor = cg,
            voltageDropLimitPct = limit,
            thermalMinSizeMm2 = thermalMinSize,
            peRequiredMm2 = peRequired,
            requiredDisconnectionS = requiredTime,
            u0V = u0,
            selectedCable = selected,
            largestCandidate = if (selected == null) candidates.last() else null,
            checks = checks,
            warnings = warnings,
            assumptions = assumptions,
            sources = sources,
        )
    }

    private fun ambientFactor(cableType: String, temperature: Double, method: String): Pair<Double, Double> {
        val tables = data.getJSONObject(if (method == "D1" || method == "D2") "ground_ambient" else "ambient")
        val table = tables.optJSONObject(cableType)
            ?: throw CalcError("$cableType: nhiệt độ đã đối chiếu chỉ từ 10 đến 45 °C.")
        val temps = table.getJSONArray("temperatures").doubles()
        if (!(temps.first() <= temperature && temperature <= temps.last())) {
            throw CalcError("$cableType: nhiệt độ đã đối chiếu chỉ từ ${formatG(temps.first())} đến ${formatG(temps.last())} °C.")
        }
        val index = temps.indexOfFirst { it >= temperature }
        return table.getJSONArray("factors").getDouble(index) to temps[index]
    }

    private fun ratingTable(cableType: String, loaded: Int, method: String): JSONObject {
        if (!methods.has(method)) throw CalcError("Phương pháp lắp đặt không được hỗ trợ; không tự đổi phương pháp.")
        val table = data.getJSONObject("ampacity").optJSONObject(cableType)?.optJSONObject(loaded.toString())
            ?: throw CalcError("Chỉ hỗ trợ dây đồng hoặc nhôm PVC/XLPE với 2 hoặc 3 dây mang tải.")
        if (table.optJSONArray(method) == null) throw CalcError("Phương pháp này chỉ hỗ trợ ba pha; chọn cách lắp phù hợp cho một pha.")
        return table
    }

    private fun harmonicBand(pct: Double): Pair<String, Double> {
        if (!(pct in 0.0..100.0)) fail("third_harmonic_pct", "Thành phần hài bậc ba phải trong khoảng 0–100%.")
        val bands = data.getJSONObject("harmonic_reduction").getJSONArray("bands")
        for (i in 0 until bands.length()) {
            val band = bands.getJSONObject(i)
            val max = band.numOrNull("third_harmonic_max_pct")
            if (max == null || pct <= max) return band.getString("basis") to band.getDouble("factor")
        }
        fail("third_harmonic_pct", "Không tìm được dải hệ số hài.")
    }

    private fun disconnectionSeconds(system: String, u0: Double): Double {
        val bands = d.shock.getJSONObject("disconnection_times").getJSONObject("ac_by_u0").getJSONArray(system)
        for (i in 0 until bands.length()) {
            val band = bands.getJSONObject(i)
            val max = band.numOrNull("u0_max_v")
            if (u0 > band.getDouble("u0_min_v") && (max == null || u0 <= max)) return band.getDouble("seconds")
        }
        fail("voltage_v", "Điện áp pha–đất ngoài phạm vi Bảng 41.1.")
    }
}
