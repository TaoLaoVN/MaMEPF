package com.mamepf.app

import com.mamepf.app.engine.CalcError
import com.mamepf.app.engine.SolarEngine
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File

/** Solar engine against the outputs recorded from the TypeScript engine (also checked by pytest). */
class SolarParityTest {
    private val solar = SolarEngine()

    private fun toKotlin(v: Any?): Any? = when (v) {
        JSONObject.NULL, null -> null
        is JSONObject -> v.keys().asSequence().associateWith { toKotlin(v.get(it)) }
        is JSONArray -> (0 until v.length()).map { toKotlin(v.get(it)) }
        else -> v
    }

    private fun run(tool: String, p: Map<String, Any?>): Map<String, Any?> = when (tool) {
        "pv_sizing" -> solar.pvSizing(p)
        "string_sizing" -> solar.stringSizing(p)
        "dc_cable" -> solar.dcCable(p)
        "battery" -> solar.battery(p)
        "payback" -> solar.payback(p)
        else -> error("unknown tool $tool")
    }

    private fun same(path: String, expected: Any?, actual: Any?) {
        when (expected) {
            null -> assertEquals(path, null, actual)
            is Number -> {
                assertTrue("$path: expected number $expected got $actual", actual is Number)
                val e = expected.toDouble()
                assertEquals(path, e, (actual as Number).toDouble(), 1e-9 * maxOf(1.0, Math.abs(e)))
            }
            is Map<*, *> -> {
                val act = actual as Map<*, *>
                assertEquals("$path keys", expected.keys, act.keys)
                expected.forEach { (k, v) -> same("$path.$k", v, act[k]) }
            }
            is List<*> -> {
                val act = actual as List<*>
                assertEquals("$path size", expected.size, act.size)
                expected.forEachIndexed { i, v -> same("$path[$i]", v, act[i]) }
            }
            else -> assertEquals(path, expected, actual)
        }
    }

    @Test
    fun matchesTypeScriptEngine() {
        val cases = JSONArray(File("../../backend/tests/solar_fixtures.json").readText())
        assertTrue(cases.length() >= 30)
        for (i in 0 until cases.length()) {
            val case = cases.getJSONObject(i)
            val tool = case.getString("tool")
            @Suppress("UNCHECKED_CAST")
            val payload = toKotlin(case.getJSONObject("payload")) as Map<String, Any?>
            val label = "#$i $tool"
            if (case.optBoolean("error")) {
                try {
                    run(tool, payload)
                    fail("$label: expected an error")
                } catch (_: CalcError) {
                }
            } else {
                same(label, toKotlin(case.get("expected")), run(tool, payload))
            }
        }
    }
}
