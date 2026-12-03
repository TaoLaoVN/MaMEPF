package com.mamepf.app

import com.mamepf.app.engine.Check
import com.mamepf.app.engine.CheckStatus
import com.mamepf.app.ui.reportConclusion
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ReportConclusionTest {
    private fun check(title: String, status: CheckStatus) = Check(title, title, status, "ref", null)

    private val pass = check("Sụt áp", CheckStatus.PASS)
    private val fail = check("Khả năng cắt", CheckStatus.FAIL)
    private val unchecked = check("Chịu nhiệt", CheckStatus.NOT_CHECKED)

    private fun assertNoComplianceClaim(text: String) {
        assertFalse(text, text.contains("đáp ứng đầy đủ"))
        assertTrue(text, text.contains("chưa đánh giá toàn bộ yêu cầu của TCVN 7447"))
    }

    @Test
    fun failedCheckIsReportedAsFailed() {
        val text = reportConclusion(16.0, 63.0, listOf(pass, fail, unchecked))
        assertTrue(text, text.contains("KHÔNG ĐẠT"))
        assertTrue(text, text.contains("Khả năng cắt"))
        assertTrue(text, text.contains("Chịu nhiệt"))
        assertTrue(text, text.contains("không dùng làm phương án thiết kế"))
        assertNoComplianceClaim(text)
    }

    @Test
    fun uncheckedItemKeepsResultPreliminary() {
        val text = reportConclusion(16.0, 63.0, listOf(pass, unchecked))
        assertTrue(text, text.contains("SƠ BỘ"))
        assertTrue(text, text.contains("Chịu nhiệt"))
        assertFalse(text, text.contains("KHÔNG ĐẠT"))
        assertNoComplianceClaim(text)
    }

    @Test
    fun allPassStillDoesNotClaimFullCompliance() {
        val text = reportConclusion(16.0, 63.0, listOf(pass))
        assertTrue(text, text.contains("các phép kiểm tra đã thực hiện đều đạt"))
        assertNoComplianceClaim(text)
    }

    @Test
    fun missingCableIsFailedEvenWithoutFailedCheck() {
        val text = reportConclusion(null, null, listOf(pass))
        assertTrue(text, text.contains("KHÔNG ĐẠT: chưa tìm được tiết diện cáp"))
        assertFalse(text, text.contains("null"))
        assertNoComplianceClaim(text)
    }
}
