package com.mamepf.app.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Inputs of one calculator: flat fields plus the repeating rows. */
data class SavedInputs(val values: Map<String, String>, val rows: List<Map<String, String>>)

data class HistoryEntry(val time: Long, val summary: String, val inputs: SavedInputs)

/**
 * Remembers what the user typed per calculator, the live-calculation preference and a short
 * calculation history. Everything stays on the device.
 */
class CalcStore(context: Context) {
    private val prefs = context.getSharedPreferences("calc_store", Context.MODE_PRIVATE)

    var liveCalc: Boolean
        get() = prefs.getBoolean("live", true)
        set(value) = prefs.edit().putBoolean("live", value).apply()

    fun loadInputs(id: String): SavedInputs? = runCatching {
        decodeInputs(JSONObject(prefs.getString("in:$id", null) ?: return null))
    }.getOrNull()

    fun saveInputs(id: String, inputs: SavedInputs) {
        prefs.edit().putString("in:$id", encodeInputs(inputs).toString()).apply()
    }

    fun history(id: String): List<HistoryEntry> = runCatching {
        val arr = JSONArray(prefs.getString("hist:$id", null) ?: return emptyList())
        (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            HistoryEntry(o.getLong("t"), o.getString("s"), decodeInputs(o.getJSONObject("i")))
        }
    }.getOrDefault(emptyList())

    /** Adds a calculation to the top; identical consecutive inputs are not repeated. */
    fun pushHistory(id: String, summary: String, inputs: SavedInputs): List<HistoryEntry> {
        val current = history(id)
        val next = (listOf(HistoryEntry(System.currentTimeMillis(), summary, inputs)) + current.filter { it.inputs != inputs }).take(MAX_HISTORY)
        val arr = JSONArray()
        next.forEach { e ->
            arr.put(JSONObject().put("t", e.time).put("s", e.summary).put("i", encodeInputs(e.inputs)))
        }
        prefs.edit().putString("hist:$id", arr.toString()).apply()
        return next
    }

    fun clearHistory(id: String) {
        prefs.edit().remove("hist:$id").apply()
    }

    private fun encodeInputs(inputs: SavedInputs): JSONObject {
        val values = JSONObject().also { o -> inputs.values.forEach { (k, v) -> o.put(k, v) } }
        val rows = JSONArray().also { a ->
            inputs.rows.forEach { r -> a.put(JSONObject().also { o -> r.forEach { (k, v) -> o.put(k, v) } }) }
        }
        return JSONObject().put("v", values).put("r", rows)
    }

    private fun decodeInputs(o: JSONObject): SavedInputs {
        val v = o.getJSONObject("v")
        val r = o.getJSONArray("r")
        return SavedInputs(
            v.keys().asSequence().associateWith { v.getString(it) },
            (0 until r.length()).map { i ->
                val row = r.getJSONObject(i)
                row.keys().asSequence().associateWith { row.getString(it) }
            },
        )
    }

    private companion object {
        const val MAX_HISTORY = 8
    }
}

/** Plain-text version of a result, for copying or sharing. */
fun ResultView.toPlainText(title: String, standard: String): String = buildString {
    appendLine("$title — $standard")
    headline?.let { appendLine("${it.label}: ${it.value}${it.unit?.let { u -> " $u" } ?: ""}") }
    badge?.let { appendLine(it.text) }
    stats.forEach { appendLine("${it.label}: ${it.value}${it.unit?.let { u -> " $u" } ?: ""}") }
    if (breakdown.isNotEmpty()) {
        appendLine(breakdownTitle ?: "Phân tích")
        breakdown.forEach { (label, value) -> appendLine("  $label: ${Math.round(value)} W") }
    }
    warnings.forEach { appendLine("• $it") }
    note?.takeIf { it.isNotBlank() }?.let { appendLine(it) }
}.trimEnd()
