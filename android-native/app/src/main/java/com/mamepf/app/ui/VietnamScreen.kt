package com.mamepf.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.RemoveCircleOutline
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mamepf.app.engine.CalcError
import com.mamepf.app.engine.Candidate
import com.mamepf.app.engine.Check
import com.mamepf.app.engine.CheckStatus
import com.mamepf.app.engine.VietnamCatalog
import com.mamepf.app.engine.VietnamEngine
import com.mamepf.app.engine.VietnamResult
import com.mamepf.app.engine.formatG
import com.mamepf.app.engine.toFixed
import kotlinx.coroutines.launch

private class NumField(val key: String, val label: String, val default: String = "", val hint: String? = null)
private class ChoiceField(val key: String, val label: String, val options: List<Pair<String, String>>, val default: String)

private val MAIN_NUMBERS = listOf(
    NumField("load_kw", "Công suất điện (kW)", "15"),
    NumField("power_factor", "Hệ số công suất cosφ", "0.85"),
    NumField("voltage_v", "Điện áp (V)", "380", "Dây–dây cho 3 pha, pha–trung tính cho 1 pha"),
)
private val GEOMETRY = listOf(
    NumField("cable_length_m", "Chiều dài (m)", "30", "Một chiều"),
    NumField("ambient_temp_c", "Nhiệt độ không khí (°C)", "30", "10–80 °C"),
    NumField("num_grouped_circuits", "Số mạch bó sát nhau", "1", "1–9"),
    NumField("parallel_runs", "Số tuyến song song mỗi pha", "1", "1–6"),
    NumField("third_harmonic_pct", "Hài bậc ba của dòng pha (%)", "", "Để trống nếu không có dữ liệu"),
    NumField("upstream_voltage_drop_pct", "Sụt áp phía trước (%)", "0"),
)
private val BREAKER = listOf(
    NumField("breaker_rating_a", "Dòng định mức CB In (A)", "", "Để trống để tự chọn"),
    NumField("breaker_i2_factor", "Hệ số I2/In", "", "Từ dữ liệu thiết bị"),
    NumField("fault_current_ka", "Dòng ngắn mạch dự kiến (kA)"),
    NumField("breaking_capacity_ka", "Khả năng cắt của CB (kA)"),
    NumField("protection_trip_time_s", "Thời gian cắt thực tế (s)"),
)
private val EARTHING = listOf(
    NumField("fault_loop_zs_ohm", "Tổng trở vòng sự cố Zs (Ω)"),
    NumField("protection_ia_a", "Dòng tác động Ia (A)"),
    NumField("rcd_idn_ma", "RCD IΔn (mA)"),
    NumField("earth_resistance_ra_ohm", "Điện trở nối đất RA (Ω)"),
    NumField("pe_size_mm2", "Tiết diện PE (mm²)"),
)
private val ASSUMPTIONS = listOf(
    NumField("demand_factor", "Hệ số nhu cầu", "1"),
    NumField("max_voltage_drop_pct", "Giới hạn sụt áp dự án (%)", "", "Tối đa 3% chiếu sáng / 5% khác"),
    NumField("resistivity_ohm_mm2_m", "Điện trở suất (Ω·mm²/m)", "", "Để trống dùng mặc định"),
    NumField("reactance_ohm_km", "Điện kháng (Ω/km)", "0.08"),
)
private val ALL_NUMBERS = MAIN_NUMBERS + GEOMETRY + BREAKER + EARTHING + ASSUMPTIONS

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VietnamScreen(engine: VietnamEngine, onBack: () -> Unit) {
    val catalog = remember { VietnamCatalog(engine.d) }
    val values = remember { mutableStateMapOf<String, String>().apply { ALL_NUMBERS.forEach { put(it.key, it.default) } } }
    val choices = remember {
        mutableStateMapOf(
            "phases" to "3", "cable_type" to "XLPE_CU", "installation_method" to "C",
            "circuit_type" to "power", "earthing_system" to "", "circuit_role" to "final",
        )
    }
    var result by remember { mutableStateOf<VietnamResult?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val scroll = rememberScrollState()
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current

    fun calculate() {
        focusManager.clearFocus()
        val body = mutableMapOf<String, Any?>()
        for (f in ALL_NUMBERS) {
            val raw = values[f.key].orEmpty().trim().replace(',', '.')
            if (raw.isEmpty()) continue
            body[f.key] = raw.toDoubleOrNull() ?: run {
                error = "${f.label}: giá trị phải là một số hợp lệ"; result = null; return
            }
        }
        body["phases"] = choices["phases"]!!.toInt()
        body["cable_type"] = choices["cable_type"]
        body["installation_method"] = choices["installation_method"]
        body["circuit_type"] = choices["circuit_type"]
        body["circuit_role"] = choices["circuit_role"]
        choices["earthing_system"]!!.takeIf { it.isNotEmpty() }?.let { body["earthing_system"] = it }
        try {
            result = engine.calculate(body)
            error = null
            scope.launch { scroll.animateScrollTo(scroll.maxValue) }
        } catch (e: CalcError) {
            result = null
            error = friendly(e.message.orEmpty())
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text("Chọn dây dẫn & CB", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Quay lại") } },
                actions = {
                    IconButton(onClick = {
                        values.clear()
                        ALL_NUMBERS.forEach { values[it.key] = it.default }
                        choices["phases"] = "3"
                        choices["cable_type"] = "XLPE_CU"
                        choices["installation_method"] = "C"
                        choices["circuit_type"] = "power"
                        choices["earthing_system"] = ""
                        choices["circuit_role"] = "final"
                        result = null
                        error = null
                        focusManager.clearFocus()
                    }) {
                        Icon(Icons.Outlined.RestartAlt, "Đặt lại mặc định")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(scroll).padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                "Đối chiếu điều kiện theo TCVN 7447, nguồn hạ áp công cộng, đồng/nhôm PVC/XLPE. Dữ liệu ${catalog.dataVersion}.",
                fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Section("Thông số mạch điện", initiallyOpen = true) {
                MAIN_NUMBERS.forEach { NumberInput(it, values) }
                Choice("Số pha", listOf("1" to "1 pha", "3" to "3 pha cân bằng"), choices, "phases")
                Choice("Vật liệu và cách điện", catalog.cableTypes, choices, "cable_type")
                Choice("Cách lắp đặt", catalog.methods, choices, "installation_method")
                catalog.methodNotes[choices["installation_method"]]?.let {
                    Text(it, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                GEOMETRY.forEach { NumberInput(it, values) }
                Choice("Loại phụ tải", listOf("power" to "Động lực / tải khác — 5%", "lighting" to "Chiếu sáng — 3%"), choices, "circuit_type")
            }
            Section("Thông số CB & kiểm tra bổ sung") { BREAKER.forEach { NumberInput(it, values) } }
            Section("Hệ nối đất & dây bảo vệ PE") {
                Choice("Hệ nối đất", listOf("" to "Chưa chọn", "TN" to "TN", "TT" to "TT"), choices, "earthing_system")
                Choice("Vai trò mạch", listOf("final" to "Mạch cuối", "distribution" to "Mạch phân phối"), choices, "circuit_role")
                EARTHING.forEach { NumberInput(it, values) }
            }
            Section("Giả thiết tính toán") {
                ASSUMPTIONS.forEachIndexed { i, numField ->
                    NumberInput(numField, values, imeAction = if (i == ASSUMPTIONS.lastIndex) ImeAction.Done else ImeAction.Next)
                }
            }

            Button(onClick = ::calculate, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) {
                Text("Tính dây & CB", fontWeight = FontWeight.Bold)
            }
            error?.let { ErrorCard(it) }
            result?.let { ResultView(it) }
            Spacer(Modifier.height(24.dp))
        }
    }
}

private fun friendly(message: String): String {
    val key = message.substringBefore(':', "")
    val label = ALL_NUMBERS.firstOrNull { it.key == key }?.label
    return if (label != null) label + message.removePrefix(key) else message
}

@Composable
internal fun Section(title: String, initiallyOpen: Boolean = false, content: @Composable () -> Unit) {
    var open by rememberSaveable(title) { mutableStateOf(initiallyOpen) }
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            Modifier.fillMaxWidth().clickable { open = !open }.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(title, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
            Icon(if (open) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore, null)
        }
        AnimatedVisibility(open) {
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) { content() }
        }
    }
}

@Composable
private fun NumberInput(field: NumField, values: MutableMap<String, String>, imeAction: ImeAction = ImeAction.Next) {
    OutlinedTextField(
        value = values[field.key].orEmpty(),
        onValueChange = { values[field.key] = it },
        label = { Text(field.label) },
        supportingText = field.hint?.let { { Text(it) } },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = imeAction),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Choice(label: String, options: List<Pair<String, String>>, state: MutableMap<String, String>, key: String) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded, { expanded = it }) {
        OutlinedTextField(
            value = options.firstOrNull { it.first == state[key] }?.second.orEmpty(),
            onValueChange = {},
            readOnly = true,
            label = { Text(label) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
        )
        ExposedDropdownMenu(expanded, { expanded = false }) {
            options.forEach { (value, text) ->
                DropdownMenuItem(text = { Text(text) }, onClick = { state[key] = value; expanded = false })
            }
        }
    }
}

@Composable
internal fun ErrorCard(message: String) {
    Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.error.copy(alpha = 0.14f))) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
            Icon(Icons.Outlined.ErrorOutline, null, tint = MaterialTheme.colorScheme.error)
            Spacer(Modifier.size(10.dp))
            Text(message, fontSize = 14.sp)
        }
    }
}

@Composable
private fun ResultView(r: VietnamResult) {
    val ok = r.status == "preliminary"
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer), modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(18.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(if (ok) "Phương án sơ bộ" else "Chưa có phương án đạt", color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
                    Pill(if (ok) "Cần kiểm tra bổ sung" else "Không đạt", if (ok) WarningColor else MaterialTheme.colorScheme.error)
                }
                val cable = r.selectedCable
                Text(
                    cable?.let { "${formatG(it.sizeMm2)} mm²" } ?: "—",
                    fontSize = 36.sp, fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.primary,
                )
                Text("CB ứng viên: ${r.breakerRatingA?.let { "${formatG(it)} A" } ?: "—"}", fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(6.dp))
                Text("Chưa phải kết luận đạt toàn bộ TCVN. Dữ liệu: ${r.dataVersion}.", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        val shown: Candidate? = r.selectedCable ?: r.largestCandidate
        Metric("Dòng tải Ib", "${toFixed(r.designCurrentA, 3)} A")
        shown?.let { Metric("Dòng cho phép Iz", "${formatG(it.izA)} A") }
        Metric("Hệ số CA × CG", "${formatG(r.caFactor)} × ${formatG(r.cgFactor)}")
        shown?.let { Metric("Sụt áp toàn tuyến", "${toFixed(it.totalVoltageDropPct, 3)} % / ${formatG(r.voltageDropLimitPct)}%") }

        Text("Kiểm tra phương án", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
        r.checks.forEach { CheckRow(it) }

        if (r.warnings.isNotEmpty()) {
            Text("Cảnh báo", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
            r.warnings.forEach { w ->
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                    Icon(Icons.Outlined.WarningAmber, null, tint = WarningColor, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.size(8.dp))
                    Text(w, fontSize = 13.sp)
                }
            }
        }
        Section("Giả thiết tính toán") { r.assumptions.forEach { Text("• $it", fontSize = 13.sp) } }
        val uri = LocalUriHandler.current
        Section("Nguồn của phép tính") {
            r.sources.forEach { s ->
                Text(
                    s.title + (s.pdfPage?.let { " (trang $it)" } ?: ""),
                    fontSize = 13.sp, color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.clickable { runCatching { uri.openUri(s.url) } },
                )
            }
        }
    }
}

@Composable
internal fun Metric(label: String, value: String) {
    Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Text(label.uppercase(), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.SemiBold)
            Text(value, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun CheckRow(c: Check) {
    val (icon: ImageVector, color: Color, text: String) = when (c.status) {
        CheckStatus.PASS -> Triple(Icons.Outlined.CheckCircle, SuccessColor, "Đạt phép kiểm tra")
        CheckStatus.FAIL -> Triple(Icons.Outlined.ErrorOutline, MaterialTheme.colorScheme.error, "Không đạt")
        CheckStatus.NOT_CHECKED -> Triple(Icons.Outlined.RemoveCircleOutline, MaterialTheme.colorScheme.onSurfaceVariant, "Chưa kiểm tra")
    }
    Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(c.title, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                Icon(icon, null, tint = color, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(4.dp))
                Text(text, color = color, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
            c.detail?.let { Text(it, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 4.dp)) }
            Text(c.reference, fontSize = 11.sp, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 4.dp))
        }
    }
}
