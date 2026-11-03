package com.mamepf.app.engine

import kotlin.math.abs
import kotlin.math.floor

/** Bounds for numeric inputs; mirrors the TypeScript/Python validators. */
class Rng(val gt: Double? = null, val ge: Double? = null, val lt: Double? = null, val le: Double? = null)

/** Python 3 `round(value, ndigits)`: half to even on the IEEE product. */
fun pyRound(value: Double, ndigits: Int = 0): Double {
    if (value.isNaN() || value.isInfinite()) return value
    val sign = if (value < 0) -1.0 else 1.0
    val factor = Math.pow(10.0, ndigits.toDouble())
    val scaled = abs(value) * factor
    val fl = floor(scaled)
    val diff = scaled - fl
    val rounded = when {
        diff > 0.5 -> fl + 1
        diff < 0.5 -> fl
        else -> if (fl % 2.0 == 0.0) fl else fl + 1
    }
    val out = sign * rounded / factor
    return if (out == 0.0) 0.0 else out
}

/** numpy.interp semantics (clamped at both ends). */
fun interp(x: Double, xp: List<Double>, fp: List<Double>): Double {
    if (x <= xp.first()) return fp.first()
    val last = xp.size - 1
    if (x >= xp[last]) return fp[last]
    var lo = 0
    var hi = last
    while (hi - lo > 1) {
        val mid = (lo + hi) shr 1
        if (xp[mid] <= x) lo = mid else hi = mid
    }
    val span = xp[hi] - xp[lo]
    if (span == 0.0) return fp[lo]
    return fp[lo] + ((x - xp[lo]) * (fp[hi] - fp[lo])) / span
}

private fun fail(field: String, msg: String): Nothing = throw CalcError("$field: $msg")

private fun quoteLit(v: Any): String = if (v is String) "'$v'" else formatG((v as Number).toDouble())

private fun literalMessage(allowed: List<Any>): String =
    if (allowed.size == 2) "Giá trị phải là ${quoteLit(allowed[0])} hoặc ${quoteLit(allowed[1])}"
    else "Giá trị phải là ${allowed.dropLast(1).joinToString(", ") { quoteLit(it) }} hoặc ${quoteLit(allowed.last())}"

private val NUMERIC = Regex("^[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?$")

/** Typed reader over a request body; every method reproduces the TypeScript engine's validation. */
class Body(val map: Map<String, Any?>) {
    fun has(field: String) = map.containsKey(field)

    private fun check(field: String, n: Double, b: Rng) {
        if (b.gt != null && !(n > b.gt)) fail(field, "Giá trị phải lớn hơn ${formatG(b.gt)}")
        if (b.ge != null && !(n >= b.ge)) fail(field, "Giá trị phải lớn hơn hoặc bằng ${formatG(b.ge)}")
        if (b.lt != null && !(n < b.lt)) fail(field, "Giá trị phải nhỏ hơn ${formatG(b.lt)}")
        if (b.le != null && !(n <= b.le)) fail(field, "Giá trị phải nhỏ hơn hoặc bằng ${formatG(b.le)}")
    }

    /** kind: "float", "lax" (integer-valued) or "strict". */
    private fun coerce(field: String, raw: Any?, kind: String): Double {
        var value: Any? = raw
        if (value is Boolean) {
            if (kind == "strict") fail(field, "Giá trị phải là số nguyên hợp lệ")
            value = if (value) 1.0 else 0.0
        }
        if (value is String) {
            val t = value.trim()
            if (t.isEmpty() || !NUMERIC.matches(t)) {
                fail(
                    field,
                    if (kind == "float") "Giá trị phải là số hợp lệ, không thể phân tích chuỗi thành số"
                    else "Giá trị phải là số nguyên hợp lệ, không thể phân tích chuỗi thành số nguyên",
                )
            }
            value = t.toDouble()
        }
        if (value !is Number || value.toDouble().isNaN()) {
            fail(field, if (kind == "float") "Giá trị phải là số hợp lệ" else "Giá trị phải là số nguyên hợp lệ")
        }
        val d = value.toDouble()
        val isInt = d == floor(d) && !d.isInfinite()
        if (kind == "strict" && !isInt) fail(field, "Giá trị phải là số nguyên hợp lệ")
        if (kind == "lax" && !isInt) fail(field, "Giá trị phải là số nguyên hợp lệ, số đã cho có phần thập phân")
        return d
    }

    fun float(field: String, b: Rng = Rng(), fallback: Double? = null): Double {
        if (!has(field)) return fallback ?: throw CalcError("Trường '$field' bắt buộc")
        if (map[field] == null) {
            if (fallback == null) fail(field, "Giá trị phải là số hợp lệ")
            return fallback
        }
        return coerce(field, map[field], "float").also { check(field, it, b) }
    }

    fun optFloat(field: String, b: Rng = Rng()): Double? {
        if (map[field] == null) return null
        return coerce(field, map[field], "float").also { check(field, it, b) }
    }

    fun int(field: String, b: Rng = Rng(), fallback: Int? = null): Int {
        if (!has(field)) return fallback ?: throw CalcError("Trường '$field' bắt buộc")
        if (map[field] == null) fail(field, "Giá trị phải là số nguyên hợp lệ")
        return coerce(field, map[field], "lax").also { check(field, it, b) }.toInt()
    }

    fun string(field: String, fallback: String = ""): String {
        val raw = map[field] ?: return fallback
        return when (raw) {
            is String -> raw
            is Number -> formatG(raw.toDouble())
            is Boolean -> raw.toString()
            else -> fail(field, "Giá trị phải là chuỗi hợp lệ")
        }
    }

    fun bool(field: String, fallback: Boolean): Boolean {
        val raw = map[field] ?: return fallback
        return when (raw) {
            is Boolean -> raw
            is Number -> if (raw.toDouble() == 1.0) true else if (raw.toDouble() == 0.0) false else fail(field, "Giá trị phải là giá trị boolean hợp lệ")
            is String -> when (raw) {
                "1", "true", "True", "yes", "Yes" -> true
                "0", "false", "False", "no", "No" -> false
                else -> fail(field, "Giá trị phải là giá trị boolean hợp lệ")
            }
            else -> fail(field, "Giá trị phải là giá trị boolean hợp lệ")
        }
    }

    /** Numeric choice such as phases in {1, 3}. */
    fun literalInt(field: String, allowed: List<Int>, fallback: Int): Int {
        if (!has(field)) return fallback
        var raw = map[field]
        if (raw is String && Regex("^-?\\d+$").matches(raw.trim())) raw = raw.trim().toDouble()
        if (raw is Boolean) raw = if (raw) 1.0 else 0.0
        val hit = if (raw is Number) allowed.firstOrNull { it.toDouble() == raw.toDouble() } else null
        return hit ?: fail(field, literalMessage(allowed))
    }

    fun literal(field: String, allowed: List<String>, fallback: String): String {
        if (!has(field)) return fallback
        val raw = map[field]
        return allowed.firstOrNull { it == raw } ?: fail(field, literalMessage(allowed))
    }

    fun list(field: String): List<Body> {
        if (!has(field)) throw CalcError("Trường '$field' bắt buộc")
        val raw = map[field] as? List<*> ?: fail(field, "Giá trị phải là danh sách hợp lệ")
        return raw.mapIndexed { i, item ->
            @Suppress("UNCHECKED_CAST")
            Body((item as? Map<String, Any?>) ?: fail("$field.$i", "Giá trị phải là từ điển (đối tượng) hợp lệ"))
        }
    }

    fun regionFree(): String = if (map["region"] == null) "vietnam" else string("region", "vietnam")

    fun regionEnum(fallback: String = "vietnam"): String {
        if (!has("region")) return fallback
        return literal("region", REGIONS, fallback)
    }

    fun nFloat(parent: String, index: Int, field: String, b: Rng = Rng(), fallback: Double? = null): Double {
        val key = "$parent.$index.$field"
        if (map[field] == null) {
            if (!has(field) && fallback != null) return fallback
            if (map[field] == null && fallback == null) fail(key, if (!has(field)) "Trường bắt buộc" else "Giá trị phải là số hợp lệ")
            return fallback!!
        }
        return coerce(key, map[field], "float").also { check(key, it, b) }
    }

    fun nInt(parent: String, index: Int, field: String, b: Rng = Rng(), fallback: Int? = null): Int {
        val key = "$parent.$index.$field"
        if (!has(field)) return fallback ?: fail(key, "Trường bắt buộc")
        return coerce(key, map[field], "lax").also { check(key, it, b) }.toInt()
    }

    fun nString(parent: String, index: Int, field: String, fallback: String = ""): String {
        val raw = map[field] ?: return fallback
        return when (raw) {
            is String -> raw
            is Number -> formatG(raw.toDouble())
            is Boolean -> raw.toString()
            else -> fail("$parent.$index.$field", "Giá trị phải là chuỗi hợp lệ")
        }
    }

    fun nBool(field: String, fallback: Boolean): Boolean {
        val raw = map[field] ?: return fallback
        if (raw is Boolean) return raw
        if (raw is Number && (raw.toDouble() == 0.0 || raw.toDouble() == 1.0)) return raw.toDouble() == 1.0
        return fallback
    }

    companion object {
        val REGIONS = listOf("vietnam", "gcc", "europe", "india", "australia")
    }
}

/** TypeScript `formatFixed`: Python round-half-even, then fixed digits. */
fun fixed(value: Double, digits: Int): String = toFixed(pyRound(value, digits), digits)
