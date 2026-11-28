package com.mamepf.app.data

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Air
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector

enum class Discipline(val label: String, val icon: ImageVector) {
    ELECTRICAL("Điện", Icons.Outlined.Bolt),
    PLUMBING("Nước", Icons.Outlined.WaterDrop),
    MECHANICAL("HVAC", Icons.Outlined.Air),
    FIRE("PCCC", Icons.Outlined.LocalFireDepartment),
    SOLAR("Solar", Icons.Outlined.WbSunny);

    fun themeColor(): Color = when (this) {
        ELECTRICAL -> Color(0xFFD97706)
        PLUMBING -> Color(0xFF0284C7)
        MECHANICAL -> Color(0xFF0D9488)
        FIRE -> Color(0xFFDC2626)
        SOLAR -> Color(0xFFEA580C)
    }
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
        Tool("voltage-drop", "Sụt áp", Discipline.ELECTRICAL, "IEC 60364-5-52"),
        Tool("maximum-demand", "Nhu cầu điện tối đa", Discipline.ELECTRICAL, "IEE / DEWA / IS 18-1"),
        Tool("short-circuit", "Ngắn mạch", Discipline.ELECTRICAL, "IEC 60909"),
        Tool("lighting", "Thiết kế chiếu sáng", Discipline.ELECTRICAL, "EN 12464-1"),
        Tool("pf-correction", "Bù công suất phản kháng", Discipline.ELECTRICAL, "IEC 60831"),
        Tool("generator-sizing", "Chọn công suất máy phát", Discipline.ELECTRICAL, "ISO 8528"),
        Tool("ups-sizing", "Chọn công suất UPS", Discipline.ELECTRICAL, "IEC 62040"),
        Tool("panel-schedule", "Bảng tủ phân phối", Discipline.ELECTRICAL, "BS 7671"),
        Tool("cooling-load", "Tải lạnh", Discipline.MECHANICAL, "ASHRAE"),
        Tool("duct-sizing", "Chọn tiết diện ống gió", Discipline.MECHANICAL, "ASHRAE"),
        Tool("heating-load", "Tải sưởi", Discipline.MECHANICAL, "EN 12831"),
        Tool("ventilation", "Thông gió", Discipline.MECHANICAL, "ASHRAE 62.1"),
        Tool("pipe-sizing", "Chọn tiết diện ống nước", Discipline.PLUMBING, "BS EN 806"),
        Tool("drainage-sizing", "Chọn tiết diện ống thoát nước", Discipline.PLUMBING, "BS EN 12056"),
        Tool("pump-sizing", "Chọn công suất bơm", Discipline.PLUMBING, "Darcy-Weisbach"),
        Tool("hot-water-system", "Hệ thống nước nóng", Discipline.PLUMBING, "BS EN 806-3"),
        Tool("rainwater-harvesting", "Thu gom nước mưa", Discipline.PLUMBING, "BS 8515"),
        Tool("tank-sizing", "Chọn dung tích bể", Discipline.PLUMBING, "BS EN 806"),
        Tool("sprinkler", "Thiết kế hệ thống Sprinkler", Discipline.FIRE, "TCVN 7336:2021 / QCVN 06:2022"),
        Tool("fire-pump", "Chọn công suất máy bơm PCCC", Discipline.FIRE, "TCVN 7336:2021 / TCVN 3890:2023"),
        Tool("fire-tank", "Bể chứa nước PCCC", Discipline.FIRE, "QCVN 06:2022 / TCVN 7336:2021"),
        Tool("standpipe", "Hệ thống ống đứng PCCC", Discipline.FIRE, "TCVN 3890:2023 / QCVN 06:2022"),
        Tool("solar-pv-sizing", "Công suất hệ pin mặt trời", Discipline.SOLAR, "Ước tính theo giờ nắng đỉnh"),
        Tool("solar-string", "Ghép chuỗi pin – inverter", Discipline.SOLAR, "Tham khảo IEC 62548"),
        Tool("solar-dc-cable", "Cáp DC hệ pin mặt trời", Discipline.SOLAR, "Sụt áp DC"),
        Tool("solar-battery", "Pin lưu trữ", Discipline.SOLAR, "Cân bằng năng lượng"),
        Tool("solar-payback", "Hoàn vốn điện mặt trời", Discipline.SOLAR, "Hoàn vốn giản đơn"),
    )

    /** Opens calculators that exist in [readyIds] through the generic calculator route. */
    fun withRoutes(readyIds: Set<String>): List<Tool> =
        all.map { if (it.route == null && it.id in readyIds) it.copy(route = "calc/${it.id}") else it }

    /** Shown on Home until the user has opened something. */
    val featuredIds = listOf("voltage-drop", "pipe-sizing", "cooling-load", "sprinkler")
}

/** Adds [id] to the end of the list, or removes it if already there. */
fun toggleFavorite(ids: List<String>, id: String): List<String> = if (id in ids) ids - id else ids + id

/** Tools the user pinned to Home, in the order they were added. Kept on the device only. */
class FavoriteTools(context: Context) {
    private val prefs = context.getSharedPreferences("favorites", Context.MODE_PRIVATE)

    /** Compose state, so every star and the Home list update together. */
    var ids: List<String> by mutableStateOf(prefs.getString("ids", "")!!.split(",").filter { it.isNotBlank() })
        private set

    fun contains(id: String) = id in ids

    fun toggle(id: String) {
        ids = toggleFavorite(ids, id)
        prefs.edit().putString("ids", ids.joinToString(",")).apply()
    }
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
