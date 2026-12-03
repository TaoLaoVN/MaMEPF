package com.mamepf.app

import com.mamepf.app.ui.defaultVoltage
import com.mamepf.app.ui.reportSupply
import org.junit.Assert.assertEquals
import org.junit.Test

class ReportSupplyTest {
    @Test
    fun defaultVoltageFollowsPhases() {
        assertEquals("220", defaultVoltage("1"))
        assertEquals("380", defaultVoltage("3"))
    }

    @Test
    fun usesEnteredVoltage() {
        assertEquals("400 V, 3 pha cân bằng, 50 Hz", reportSupply("400", "3"))
        assertEquals("230 V, 1 pha, 50 Hz", reportSupply("230", "1"))
    }

    @Test
    fun acceptsDecimalCommaAndSpaces() {
        assertEquals("230.5 V, 1 pha, 50 Hz", reportSupply(" 230,5 ", "1"))
    }

    @Test
    fun blankVoltageFollowsPhases() {
        assertEquals("380 V, 3 pha cân bằng, 50 Hz", reportSupply("", "3"))
        assertEquals("220 V, 1 pha, 50 Hz", reportSupply("", "1"))
    }
}
