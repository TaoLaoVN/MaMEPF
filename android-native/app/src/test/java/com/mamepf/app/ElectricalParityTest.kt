package com.mamepf.app

import com.mamepf.app.engine.CalcError
import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.StandardsData
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File

/** Compares the Kotlin electrical engines with outputs recorded from the TypeScript engines. */
class ElectricalParityTest {
    private val engine = ElectricalEngine(StandardsData { File("../../backend/standards_data/$it").readText() })

    private fun toKotlin(v: Any?): Any? = when (v) {
        JSONObject.NULL, null -> null
        is JSONObject -> v.keys().asSequence().associateWith { toKotlin(v.get(it)) }
        is JSONArray -> (0 until v.length()).map { toKotlin(v.get(it)) }
        else -> v
    }

    private fun run(tool: String, payload: Map<String, Any?>): Map<String, Any?> = when (tool) {
        "cableSizing" -> engine.cableSizing(payload)
        "voltageDrop" -> engine.voltageDrop(payload)
        "maximumDemand" -> engine.maximumDemand(payload)
        "shortCircuit" -> engine.shortCircuit(payload)
        "lighting" -> engine.lighting(payload)
        "pfCorrection" -> engine.pfCorrection(payload)
        "generatorSizing" -> engine.generatorSizing(payload)
        "upsSizing" -> engine.upsSizing(payload)
        "panelSchedule" -> engine.panelSchedule(payload)
        else -> error("unknown tool $tool")
    }

    private fun same(path: String, expected: Any?, actual: Any?) {
        when {
            expected == null -> assertEquals(path, null, actual)
            expected is Number -> {
                assertTrue("$path: expected number $expected got $actual", actual is Number)
                val e = expected.toDouble()
                val a = (actual as Number).toDouble()
                assertEquals(path, e, a, 1e-9 * maxOf(1.0, Math.abs(e)))
            }
            expected is Map<*, *> -> {
                @Suppress("UNCHECKED_CAST")
                val act = actual as Map<String, Any?>
                for ((k, v) in expected) {
                    if (k == "summary" || k == "calculation_summary") continue
                    assertTrue("$path.$k missing", act.containsKey(k))
                    same("$path.$k", v, act[k])
                }
            }
            expected is List<*> -> {
                val act = actual as List<*>
                assertEquals("$path size", expected.size, act.size)
                expected.forEachIndexed { i, v -> same("$path[$i]", v, act[i]) }
            }
            else -> assertEquals(path, expected, actual)
        }
    }

    @Test
    fun matchesTypeScriptEngines() {
        val cases = JSONArray(File("src/test/resources/electrical_fixtures.json").readText())
        assertTrue(cases.length() > 50)
        var errors = 0
        for (i in 0 until cases.length()) {
            val case = cases.getJSONObject(i)
            val tool = case.getString("tool")
            @Suppress("UNCHECKED_CAST")
            val payload = toKotlin(case.getJSONObject("payload")) as Map<String, Any?>
            val label = "#$i $tool ${case.getJSONObject("payload")}"
            if (case.has("error")) {
                errors++
                try {
                    run(tool, payload)
                    fail("$label: expected error '${case.getString("error")}'")
                } catch (e: CalcError) {
                    assertEquals(label, case.getString("error"), e.message)
                }
            } else {
                same(label, toKotlin(case.get("expected")), run(tool, payload))
            }
        }
        assertEquals(10, errors)
    }
}
