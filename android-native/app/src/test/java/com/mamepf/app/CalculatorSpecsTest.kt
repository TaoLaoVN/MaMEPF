package com.mamepf.app

import com.mamepf.app.data.CalcSpec
import com.mamepf.app.data.CalculatorRegistry
import com.mamepf.app.data.Discipline
import com.mamepf.app.data.FieldSpec
import com.mamepf.app.data.FieldType
import com.mamepf.app.data.Tools
import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine
import com.mamepf.app.engine.SolarEngine
import com.mamepf.app.engine.StandardsData
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** Every calculator opens with its default inputs and produces a result view. */
class CalculatorSpecsTest {
    private val standards = StandardsData { File("../../backend/standards_data/$it").readText() }
    private val electrical = ElectricalEngine(standards)
    private val registry = CalculatorRegistry(electrical, MechanicalEngine(), PlumbingEngine(), FireEngine(), SolarEngine())

    private fun value(f: FieldSpec, raw: String): Any = if (f.type == FieldType.NUMBER) raw.toDouble() else raw

    private fun defaultBody(spec: CalcSpec): Map<String, Any?> {
        val body = LinkedHashMap<String, Any?>()
        spec.fields.forEach { body[it.name] = value(it, it.default) }
        spec.rows?.let { rs ->
            body[rs.name] = rs.default.map { row -> rs.itemFields.associate { f -> f.name to value(f, row[f.name] ?: f.default) } }
        }
        return body
    }

    @Test
    fun everyListedCalculatorHasASpecExceptTcvn() {
        val missing = Tools.all.filter { it.id != "vietnam-electrical" && !registry.has(it.id) }.map { it.id }
        assertEquals("tools without a calculator: $missing", emptyList<String>(), missing)
    }

    @Test
    fun defaultsRunForEveryCalculatorAndRegion() {
        for (tool in Tools.all.filter { it.id != "vietnam-electrical" }) {
            val spec = registry.find(tool.id)!!
            // Solar calculators do not depend on a region, so they run once with their defaults.
            val regionField = spec.fields.firstOrNull { it.name == "region" }
            assertEquals("${tool.id} region field", tool.discipline != Discipline.SOLAR, regionField != null)
            val regions = regionField?.options?.map { it.value } ?: listOf(null)
            if (regionField != null) assertEquals(5, regions.size)
            for (region in regions) {
                val body = defaultBody(spec).toMutableMap().also { if (region != null) it["region"] = region }
                // Methods differ per region, so take a valid one for the cable calculator.
                spec.fields.firstOrNull { it.optionsFor != null }?.let { f ->
                    val values = spec.fields.associate { it.name to (body[it.name]?.toString() ?: "") }
                    body[f.name] = f.optionsFor!!(values).first().value
                }
                val view = spec.view(spec.run(body))
                assertNotNull("${tool.id}/$region headline", view.headline)
                assertTrue("${tool.id}/$region stats", view.stats.isNotEmpty() || view.breakdown.isNotEmpty())
            }
        }
    }

    @Test
    fun cableMethodsFollowRegion() {
        val vn = electrical.installationMethods("vietnam", "XLPE_CU").map { it.first }
        val au = electrical.installationMethods("australia", "XLPE_CU").map { it.first }
        assertTrue("C" in vn)
        assertTrue("col_23" in au)
        assertTrue("C" !in au)
    }
}
