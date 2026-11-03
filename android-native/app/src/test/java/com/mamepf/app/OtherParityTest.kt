package com.mamepf.app

import com.mamepf.app.engine.CalcError
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File

/** HVAC, plumbing and fire engines against outputs recorded from the TypeScript engines. */
class OtherParityTest {
    private val mech = MechanicalEngine()
    private val plumb = PlumbingEngine()
    private val fire = FireEngine()

    private fun toKotlin(v: Any?): Any? = when (v) {
        JSONObject.NULL, null -> null
        is JSONObject -> v.keys().asSequence().associateWith { toKotlin(v.get(it)) }
        is JSONArray -> (0 until v.length()).map { toKotlin(v.get(it)) }
        else -> v
    }

    private fun run(tool: String, p: Map<String, Any?>): Map<String, Any?> = when (tool) {
        "coolingLoad" -> mech.coolingLoad(p)
        "ductSizing" -> mech.ductSizing(p)
        "heatingLoad" -> mech.heatingLoad(p)
        "ventilation" -> mech.ventilation(p)
        "pipeSizing" -> plumb.pipeSizing(p)
        "drainageSizing" -> plumb.drainageSizing(p)
        "pumpSizing" -> plumb.pumpSizing(p)
        "hotWaterSystem" -> plumb.hotWaterSystem(p)
        "rainwaterHarvesting" -> plumb.rainwaterHarvesting(p)
        "plumbingTankSizing" -> plumb.plumbingTankSizing(p)
        "sprinkler" -> fire.sprinkler(p)
        "firePump" -> fire.firePump(p)
        "fireTank" -> fire.fireTank(p)
        "standpipe" -> fire.standpipe(p)
        else -> error("unknown tool $tool")
    }

    private fun same(path: String, expected: Any?, actual: Any?) {
        when {
            expected == null -> assertEquals(path, null, actual)
            expected is Number -> {
                assertTrue("$path: expected number $expected got $actual", actual is Number)
                val e = expected.toDouble()
                assertEquals(path, e, (actual as Number).toDouble(), 1e-9 * maxOf(1.0, Math.abs(e)))
            }
            expected is Map<*, *> -> {
                @Suppress("UNCHECKED_CAST")
                val act = actual as Map<String, Any?>
                for ((k, v) in expected) {
                    if (k == "summary") continue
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
        val cases = JSONArray(File("src/test/resources/other_fixtures.json").readText())
        assertTrue(cases.length() > 100)
        var errors = 0
        for (i in 0 until cases.length()) {
            val case = cases.getJSONObject(i)
            val tool = case.getString("tool")
            @Suppress("UNCHECKED_CAST")
            val payload = toKotlin(case.getJSONObject("payload")) as Map<String, Any?>
            val label = "#$i $tool ${case.getJSONObject("payload")}"
            if (case.optBoolean("error")) {
                errors++
                try {
                    run(tool, payload)
                    fail("$label: expected an error")
                } catch (_: CalcError) {
                }
            } else {
                same(label, toKotlin(case.get("expected")), run(tool, payload))
            }
        }
        assertEquals(7, errors)
    }
}
