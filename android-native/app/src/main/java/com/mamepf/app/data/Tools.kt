package com.mamepf.app.data

import android.content.Context
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Air
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.ui.graphics.vector.ImageVector

enum class Discipline(val label: String, val icon: ImageVector) {
    ELECTRICAL("Điện", Icons.Outlined.Bolt),
    PLUMBING("Nước", Icons.Outlined.WaterDrop),
    MECHANICAL("HVAC", Icons.Outlined.Air),
    FIRE("PCCC", Icons.Outlined.LocalFireDepartment),
}

/** [route] is null while the calculator has not been ported to the native engine yet. */
data class Tool(
    val id: String,
    val nameVi: String,
    val discipline: Discipline,
    val standard: String,
    val route: String? = null,
    val tcvn: Boolean = false,
)

object Tools {
    const val VIETNAM_ROUTE = "tool/vietnam-electrical"

    val all: List<Tool> = listOf(
        Tool("vietnam-electrical", "Chọn dây dẫn & CB", Discipline.ELECTRICAL, "TCVN 7447", VIETNAM_ROUTE, tcvn = true),
        Tool("cable-sizing", "Tiết diện cáp (quốc tế)", Discipline.ELECTRICAL, "BS 7671 / IEC 60364 / IS 3961 / AS 3008"),
        Tool("voltage-drop", "Sụt áp", Discipline.ELECTRICAL, "TCVN 7447 / IEC 60364-5-52", tcvn = true),
        Tool("maximum-demand", "Nhu cầu điện tối đa", Discipline.ELECTRICAL, "TCVN / IEE / DEWA / IS 18-1", tcvn = true),
        Tool("short-circuit", "Ngắn mạch", Discipline.ELECTRICAL, "TCVN 7447-4-43 / IEC 60909", tcvn = true),
        Tool("lighting", "Thiết kế chiếu sáng", Discipline.ELECTRICAL, "TCVN 7114 / QCVN 09 / EN 12464-1", tcvn = true),
        Tool("pf-correction", "Bù công suất phản kháng", Discipline.ELECTRICAL, "TT 39/2015/TT-BCT / IEC 60831", tcvn = true),
        Tool("generator-sizing", "Chọn công suất máy phát", Discipline.ELECTRICAL, "TCVN 9729 (ISO 8528)", tcvn = true),
        Tool("ups-sizing", "Chọn công suất UPS", Discipline.ELECTRICAL, "TCVN 11324 (IEC 62040)", tcvn = true),
        Tool("panel-schedule", "Bảng tủ phân phối", Discipline.ELECTRICAL, "TCVN 7447 / BS 7671", tcvn = true),
        Tool("cooling-load", "Tải lạnh", Discipline.MECHANICAL, "TCVN 5687:2024 / QCVN 02 / ASHRAE", tcvn = true),
        Tool("duct-sizing", "Chọn tiết diện ống gió", Discipline.MECHANICAL, "TCVN 5687:2024 / ASHRAE", tcvn = true),
        Tool("heating-load", "Tải sưởi", Discipline.MECHANICAL, "TCVN 5687:2024 / EN 12831", tcvn = true),
        Tool("ventilation", "Thông gió", Discipline.MECHANICAL, "TCVN 5687:2024 / ASHRAE 62.1", tcvn = true),
        Tool("pipe-sizing", "Chọn tiết diện ống nước", Discipline.PLUMBING, "TCVN 4513:1988 / BS EN 806", tcvn = true),
        Tool("drainage-sizing", "Chọn tiết diện ống thoát nước", Discipline.PLUMBING, "TCVN 4474:1987 / BS EN 12056", tcvn = true),
        Tool("pump-sizing", "Chọn công suất bơm", Discipline.PLUMBING, "TCVN 4513:1988 / Darcy-Weisbach", tcvn = true),
        Tool("hot-water-system", "Hệ thống nước nóng", Discipline.PLUMBING, "TCVN 4513:1988 / BS EN 806-3", tcvn = true),
        Tool("rainwater-harvesting", "Thu gom nước mưa", Discipline.PLUMBING, "TCVN 4474:1987 / QCVN 02 / BS 8515", tcvn = true),
        Tool("tank-sizing", "Chọn dung tích bể", Discipline.PLUMBING, "TCVN 4513:1988 / BS EN 806", tcvn = true),
        Tool("sprinkler", "Thiết kế hệ thống Sprinkler", Discipline.FIRE, "TCVN 7336:2021 / QCVN 06:2022", tcvn = true),
        Tool("fire-pump", "Chọn công suất máy bơm PCCC", Discipline.FIRE, "TCVN 7336:2021 / TCVN 3890:2023", tcvn = true),
        Tool("fire-tank", "Bể chứa nước PCCC", Discipline.FIRE, "QCVN 06:2022 / TCVN 7336:2021", tcvn = true),
        Tool("standpipe", "Hệ thống ống đứng PCCC", Discipline.FIRE, "TCVN 3890:2023 / QCVN 06:2022", tcvn = true),
    )

    /** Opens calculators that exist in [readyIds] through the generic calculator route. */
    fun withRoutes(readyIds: Set<String>): List<Tool> =
        all.map { if (it.route == null && it.id in readyIds) it.copy(route = "calc/${it.id}") else it }

    /** Shown on Home until the user has opened something. */
    val featuredIds = listOf("voltage-drop", "pipe-sizing", "cooling-load", "sprinkler")
}

/** Last opened tools, kept on the device only. */
class RecentTools(context: Context) {
    private val prefs = context.getSharedPreferences("recent", Context.MODE_PRIVATE)

    fun get(): List<String> = prefs.getString("ids", "")!!.split(",").filter { it.isNotBlank() }.take(MAX)

    fun push(id: String) {
        val next = (listOf(id) + get().filter { it != id }).take(MAX)
        prefs.edit().putString("ids", next.joinToString(",")).apply()
    }

    private companion object {
        const val MAX = 3
    }
}
