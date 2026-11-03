package com.mamepf.app

import com.mamepf.app.engine.CalcError
import com.mamepf.app.engine.CheckStatus
import com.mamepf.app.engine.StandardsData
import com.mamepf.app.engine.VietnamEngine
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File

/** Checks the Kotlin engine against the Python/TypeScript results stored in `backend/tests`. */
class VietnamEngineParityTest {
    private val root = File("../../backend")
    private val engine = VietnamEngine(StandardsData { File(root, "standards_data/$it").readText() })

    private fun JSONObject.toMap(): Map<String, Any?> = keys().asSequence().associateWith { k -> get(k).takeIf { it != JSONObject.NULL } }

    @Test
    fun matchesRecordedInstallationCases() {
        val cases = JSONArray(File(root, "tests/vietnam_installation_fixtures.json").readText())
        assertTrue(cases.length() > 0)
        for (i in 0 until cases.length()) {
            val case = cases.getJSONObject(i)
            val payload = case.getJSONObject("payload")
            val expected = case.getJSONObject("expected")
            val label = payload.toString()
            val actual = engine.calculate(payload.toMap())

            assertEquals(label, expected.getString("status"), actual.status)
            assertEquals(label, expected.getDouble("ca_factor"), actual.caFactor, 1e-9)
            assertEquals(label, expected.getDouble("cg_factor"), actual.cgFactor, 1e-9)

            val exp = expected.optJSONObject("selected_cable")
            val sel = actual.selectedCable
            if (exp == null) {
                assertEquals(label, null, sel)
            } else {
                assertNotNull(label, sel)
                assertEquals(label, exp.getDouble("size_mm2"), sel!!.sizeMm2, 1e-9)
                assertEquals(label, exp.getDouble("tabulated_rating_a"), sel.tabulatedRatingA, 1e-9)
                assertEquals(label, exp.getDouble("iz_a"), sel.izA, 1e-9)
                assertEquals(label, exp.getDouble("voltage_drop_pct"), sel.voltageDropPct, 1e-9)
                assertEquals(label, exp.getDouble("total_voltage_drop_pct"), sel.totalVoltageDropPct, 1e-9)
            }

            val expSources = expected.getJSONArray("sources")
            assertEquals(label, expSources.length(), actual.sources.size)
            for (s in 0 until expSources.length()) {
                val e = expSources.getJSONObject(s)
                assertEquals(label, e.getString("title"), actual.sources[s].title)
                assertEquals(label, e.getString("url"), actual.sources[s].url)
                val page = if (e.isNull("pdf_page")) null else e.getInt("pdf_page")
                assertEquals(label, page, actual.sources[s].pdfPage)
            }
        }
    }

    @Test
    fun harmonicWorkedExampleE522() {
        // TCVN 7447-5-52 E.52.2: 39 A load.
        val base = mapOf("load_kw" to 25.667, "phases" to 3, "voltage_v" to 380, "power_factor" to 1.0, "installation_method" to "C", "cable_type" to "PVC_CU")
        val plain = engine.calculate(base)
        assertEquals(39.0, plain.designCurrentA, 0.05)
        val harmonic = engine.calculate(base + ("third_harmonic_pct" to 20.0))
        assertEquals(0.86, harmonic.harmonicFactor, 1e-9)
        assertTrue(harmonic.selectedCable!!.sizeMm2 >= plain.selectedCable!!.sizeMm2)
    }

    @Test
    fun shockAndThermalChecksRun() {
        val r = engine.calculate(
            mapOf(
                "load_kw" to 15.0, "earthing_system" to "TN", "fault_loop_zs_ohm" to 0.5, "protection_ia_a" to 100.0,
                "fault_current_ka" to 6.0, "protection_trip_time_s" to 0.2, "cable_type" to "PVC_CU", "pe_size_mm2" to 25.0,
            ),
        )
        assertEquals(CheckStatus.PASS, r.checks.first { it.id == "shock" }.status)
        // Table 43A: PVC copper k=115 -> S >= 6000*sqrt(0.2)/115 = 23.3 mm2.
        assertEquals(23.3, r.thermalMinSizeMm2!!, 0.05)
    }

    @Test
    fun rejectsInvalidInput() {
        try {
            engine.calculate(mapOf("load_kw" to -1.0))
            fail("expected CalcError")
        } catch (e: CalcError) {
            assertTrue(e.message!!.startsWith("load_kw"))
        }
        try {
            engine.calculate(mapOf("load_kw" to 15.0, "installation_method" to "F_TREFOIL", "phases" to 1))
            fail("expected CalcError")
        } catch (e: CalcError) {
            assertTrue(e.message!!.contains("ba pha"))
        }
    }
}
