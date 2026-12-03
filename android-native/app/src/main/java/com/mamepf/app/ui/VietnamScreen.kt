package com.mamepf.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.HelpOutline
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.RemoveCircleOutline
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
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
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private class NumField(val key: String, val label: String, val default: String = "", val hint: String? = null)
private class ChoiceField(val key: String, val label: String, val options: List<Pair<String, String>>, val default: String)

private val MAIN_NUMBERS = listOf(
    NumField("load_kw", "Công suất điện P (kW)", "15"),
    NumField("power_factor", "Hệ số công suất cosφ", "0.85"),
    NumField("voltage_v", "Điện áp U (V)", "380", "Dây–dây cho 3 pha, pha–trung tính cho 1 pha"),
)
private val GEOMETRY = listOf(
    NumField("cable_length_m", "Chiều dài L (m)", "30", "Một chiều"),
    NumField("ambient_temp_c", "Nhiệt độ không khí θa (°C)", "30", "10–80 °C"),
    NumField("num_grouped_circuits", "Số mạch bó sát nhau", "1", "1–9"),
    NumField("parallel_runs", "Số tuyến song song mỗi pha", "1", "1–6"),
    NumField("third_harmonic_pct", "Hài bậc ba của dòng pha h₃ (%)", "", "Để trống nếu không có dữ liệu"),
    NumField("upstream_voltage_drop_pct", "Sụt áp phía trước ΔU (%)", "0"),
)
private val BREAKER = listOf(
    NumField("breaker_rating_a", "Dòng định mức CB In (A)", "", "Để trống để tự chọn"),
    NumField("breaker_i2_factor", "Hệ số I2/In", "", "Từ dữ liệu thiết bị"),
    NumField("fault_current_ka", "Dòng ngắn mạch dự kiến Ik (kA)"),
    NumField("breaking_capacity_ka", "Khả năng cắt của CB Icn/Icu (kA)"),
    NumField("protection_trip_time_s", "Thời gian cắt thực tế t (s)"),
)
private val EARTHING = listOf(
    NumField("fault_loop_zs_ohm", "Tổng trở vòng sự cố Zs (Ω)"),
    NumField("protection_ia_a", "Dòng tác động Ia (A)"),
    NumField("rcd_idn_ma", "RCD IΔn (mA)"),
    NumField("earth_resistance_ra_ohm", "Điện trở nối đất RA (Ω)"),
    NumField("pe_size_mm2", "Tiết diện PE Spe (mm²)"),
)
private val ASSUMPTIONS = listOf(
    NumField("demand_factor", "Hệ số nhu cầu Knc", "1"),
    NumField("max_voltage_drop_pct", "Giới hạn sụt áp dự án ΔUmax (%)", "", "Tối đa 3% chiếu sáng / 5% khác"),
    NumField("resistivity_ohm_mm2_m", "Điện trở suất ρ (Ω·mm²/m)", "", "Để trống dùng mặc định"),
    NumField("reactance_ohm_km", "Điện kháng X (Ω/km)", "0.08"),
)
private val ALL_NUMBERS = MAIN_NUMBERS + GEOMETRY + BREAKER + EARTHING + ASSUMPTIONS

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VietnamScreen(engine: VietnamEngine, favoriteAction: @Composable () -> Unit = {}, onBack: () -> Unit) {
    val catalog = remember { VietnamCatalog(engine.d) }
    val values = remember { mutableStateMapOf<String, String>().apply { ALL_NUMBERS.forEach { put(it.key, it.default) } } }
    val choices = remember {
        mutableStateMapOf(
            "phases" to "3", "cable_type" to "XLPE_CU", "installation_method" to "C",
            "circuit_type" to "power", "earthing_system" to "", "circuit_role" to "final",
        )
    }
    var result by remember { mutableStateOf<VietnamResult?>(null) }
    var usedValues by remember { mutableStateOf(emptyMap<String, String>()) }
    var usedChoices by remember { mutableStateOf(emptyMap<String, String>()) }
    var error by remember { mutableStateOf<String?>(null) }
    val resultAnchor = remember { BringIntoViewRequester() }
    var cbSectionOpen by rememberSaveable { mutableStateOf(false) }
    var earthingSectionOpen by rememberSaveable { mutableStateOf(false) }
    val cbSectionAnchor = remember { BringIntoViewRequester() }
    val earthingSectionAnchor = remember { BringIntoViewRequester() }
    var calcTick by remember { mutableIntStateOf(0) }
    val scroll = rememberScrollState()
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current

    LaunchedEffect(calcTick) {
        if (calcTick > 0) {
            withFrameNanos { }
            resultAnchor.bringIntoView()
        }
    }

    fun navigateToTarget(target: String) {
        scope.launch {
            if (target == "cb") {
                cbSectionOpen = true
                delay(120)
                cbSectionAnchor.bringIntoView()
            } else if (target == "earthing") {
                earthingSectionOpen = true
                delay(120)
                earthingSectionAnchor.bringIntoView()
            }
        }
    }

    fun calculate() {
        focusManager.clearFocus()
        val body = mutableMapOf<String, Any?>()
        for (f in ALL_NUMBERS) {
            val raw = values[f.key].orEmpty().trim().replace(',', '.')
            if (raw.isEmpty()) continue
            body[f.key] = raw.toDoubleOrNull() ?: run {
                error = "${f.label}: giá trị phải là một số hợp lệ"; result = null; calcTick++; return
            }
        }
        body["phases"] = choices["phases"]!!.toInt()
        body.getOrPut("voltage_v") { defaultVoltage(choices["phases"]!!).toDouble() }
        body["cable_type"] = choices["cable_type"]
        body["installation_method"] = choices["installation_method"]
        body["circuit_type"] = choices["circuit_type"]
        body["circuit_role"] = choices["circuit_role"]
        choices["earthing_system"]!!.takeIf { it.isNotEmpty() }?.let { body["earthing_system"] = it }
        try {
            result = engine.calculate(body)
            usedValues = values.toMap()
            usedChoices = choices.toMap()
            error = null
            calcTick++
        } catch (e: CalcError) {
            result = null
            error = friendly(e.message.orEmpty())
            calcTick++
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text("Chọn dây dẫn & CB", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Quay lại") } },
                actions = {
                    favoriteAction()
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
                Choice("Số pha", listOf("1" to "1 pha", "3" to "3 pha cân bằng"), choices, "phases") { values["voltage_v"] = defaultVoltage(it) }
                Choice("Vật liệu và cách điện", catalog.cableTypes, choices, "cable_type")
                Choice("Cách lắp đặt", catalog.methods, choices, "installation_method")
                catalog.methodNotes[choices["installation_method"]]?.let {
                    Text(it, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                GEOMETRY.forEach { NumberInput(it, values) }
                Choice("Loại phụ tải", listOf("power" to "Động lực / tải khác — 5%", "lighting" to "Chiếu sáng — 3%"), choices, "circuit_type")
            }
            Box(Modifier.fillMaxWidth().bringIntoViewRequester(cbSectionAnchor)) {
                Section(
                    title = "Thông số CB & kiểm tra bổ sung",
                    isOpen = cbSectionOpen,
                    onOpenChange = { cbSectionOpen = it },
                ) {
                    BREAKER.forEach { NumberInput(it, values) }
                }
            }
            Box(Modifier.fillMaxWidth().bringIntoViewRequester(earthingSectionAnchor)) {
                Section(
                    title = "Hệ nối đất & dây bảo vệ PE",
                    isOpen = earthingSectionOpen,
                    onOpenChange = { earthingSectionOpen = it },
                ) {
                    Choice(
                        label = "Hệ nối đất (Earthing System)",
                        options = listOf(
                            "" to "Chưa chọn (Chưa kiểm tra)",
                            "TN" to "TN — Vỏ nối PE về nguồn (Trạm riêng)",
                            "TT" to "TT — Vỏ nối cọc đất riêng (Lưới EVN / Cần RCD)",
                        ),
                        state = choices,
                        key = "earthing_system",
                    )
                    Text(
                        text = when (choices["earthing_system"]) {
                            "TN" -> "• Hệ TN (Terre-Neutre): Vỏ thiết bị nối với dây PE dẫn về điểm nối đất của nguồn (trạm biến áp riêng). Khi chạm vỏ tạo ngắn mạch pha-PE, CB cắt nhanh theo Zs × Ia ≤ U0."
                            "TT" -> "• Hệ TT (Terre-Terre): Vỏ thiết bị nối cọc tiếp địa độc lập tại công trình (phổ biến với điện hạ thế EVN). Bắt buộc dùng RCD chống giật theo điều kiện RA × IΔn ≤ 50V."
                            else -> "• Theo TCVN 7447: Hệ TN dùng khi có trạm riêng / kéo PE về nguồn; Hệ TT dùng cọc tiếp địa riêng tại nhà và bắt buộc có RCD chống giật."
                        },
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        lineHeight = 16.sp,
                    )
                    Choice(
                        label = "Vai trò mạch",
                        options = listOf(
                            "final" to "Mạch cuối (≤ 32A, ngắt an toàn ≤ 0,4s)",
                            "distribution" to "Mạch phân phối (cấp nguồn tủ)",
                        ),
                        state = choices,
                        key = "circuit_role",
                    )
                    EARTHING.forEach { NumberInput(it, values) }
                }
            }
            Section("Giả thiết tính toán") {
                ASSUMPTIONS.forEachIndexed { i, numField ->
                    NumberInput(numField, values, imeAction = if (i == ASSUMPTIONS.lastIndex) ImeAction.Done else ImeAction.Next)
                }
            }

            Button(onClick = ::calculate, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) {
                Text("Tính dây & CB", fontWeight = FontWeight.Bold)
            }
            Column(
                modifier = Modifier.fillMaxWidth().bringIntoViewRequester(resultAnchor),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                error?.let { ErrorCard(it) }
                result?.let {
                    ResultView(
                        r = it,
                        values = usedValues,
                        choices = usedChoices,
                        onNavigateToCheck = { checkKey ->
                            val target = when (checkKey) {
                                "overload", "breaking", "thermal_fault" -> "cb"
                                "pe_size", "shock" -> "earthing"
                                else -> "cb"
                            }
                            navigateToTarget(target)
                        },
                    )
                }
            }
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
internal fun Section(
    title: String,
    isOpen: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    initiallyOpen: Boolean = false,
    content: @Composable () -> Unit,
) {
    var internalOpen by rememberSaveable(title) { mutableStateOf(initiallyOpen) }
    val open = isOpen ?: internalOpen
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            Modifier.fillMaxWidth().clickable {
                if (onOpenChange != null) {
                    onOpenChange(!open)
                } else {
                    internalOpen = !internalOpen
                }
            }.padding(horizontal = 16.dp, vertical = 14.dp),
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
private fun Choice(
    label: String,
    options: List<Pair<String, String>>,
    state: MutableMap<String, String>,
    key: String,
    onSelect: (String) -> Unit = {},
) {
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
                DropdownMenuItem(text = { Text(text) }, onClick = { if (state[key] != value) { state[key] = value; onSelect(value) }; expanded = false })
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
private fun ResultView(
    r: VietnamResult,
    values: Map<String, String>,
    choices: Map<String, String>,
    onNavigateToCheck: (String) -> Unit = {},
) {
    val ok = r.status == "preliminary"
    var showReport by remember { mutableStateOf(false) }

    val voltage = values["voltage_v"]?.toDoubleOrNull() ?: (if (choices["phases"] == "1") 220.0 else 380.0)
    val phases = choices["phases"]?.toIntOrNull() ?: 3
    val loadKw = values["load_kw"]?.toDoubleOrNull() ?: 15.0
    val cableLengthM = values["cable_length_m"]?.toDoubleOrNull() ?: 30.0
    val isOverload = r.checks.any { it.title.contains("dòng mang tải", ignoreCase = true) && it.status == CheckStatus.FAIL }
    val isVoltageDropPass = r.checks.none { it.title.contains("Sụt áp", ignoreCase = true) && it.status == CheckStatus.FAIL }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        // 1. Sơ đồ đơn tuyến SLD trực quan
        SingleLineDiagram(
            voltageV = voltage,
            phases = phases,
            loadKw = loadKw,
            designCurrentA = r.designCurrentA,
            breakerRatingA = r.breakerRatingA,
            cableSizeMm2 = r.selectedCable?.sizeMm2,
            cableLengthM = cableLengthM,
            voltageDropPct = r.selectedCable?.totalVoltageDropPct,
            voltageDropLimitPct = r.voltageDropLimitPct,
            isOverload = isOverload,
            isVoltageDropPass = isVoltageDropPass,
        )

        // 2. Thẻ kết quả tổng quan
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
            modifier = Modifier.fillMaxWidth(),
        ) {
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
                Text("Dữ liệu đối chiếu: ${r.dataVersion}. Theo TCVN 7447.", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)

                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = { showReport = true },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                ) {
                    Icon(Icons.Outlined.Description, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.size(8.dp))
                    Text("Xem Thuyết minh kỹ thuật A4", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
        }

        // 3. Quy cách thương phẩm Cadivi & Schneider
        CommercialDevicesCard(
            cableSizeMm2 = r.selectedCable?.sizeMm2,
            phases = phases,
            breakerRatingA = r.breakerRatingA,
        )

        // 4. Các thông số kiểm tra kỹ thuật
        val shown: Candidate? = r.selectedCable ?: r.largestCandidate
        Metric("Dòng tải Ib", "${toFixed(r.designCurrentA, 3)} A")
        shown?.let { Metric("Dòng cho phép Iz", "${formatG(it.izA)} A") }
        Metric("Hệ số CA × CG", "${formatG(r.caFactor)} × ${formatG(r.cgFactor)}")
        shown?.let { Metric("Sụt áp toàn tuyến ΔU", "${toFixed(it.totalVoltageDropPct, 3)} % / ${formatG(r.voltageDropLimitPct)}%") }

        Text("Kiểm tra phương án", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 8.dp))
        r.checks.forEach { check ->
            CheckRow(check, onNavigate = { onNavigateToCheck(check.id) })
        }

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

    if (showReport) {
        val reportText = generateTechnicalReport(r, values, choices)
        CalculationReportSheet(
            reportTitle = "Thuyết minh tính chọn Dây & CB - MaMEPF",
            reportText = reportText,
            onDismiss = { showReport = false },
        )
    }
}

/** Kết luận của thuyết minh, viết theo đúng kết quả kiểm tra; không bao giờ khẳng định đạt toàn bộ TCVN. */
internal fun reportConclusion(cableSizeMm2: Double?, breakerRatingA: Double?, checks: List<Check>): String {
    fun titles(status: CheckStatus) = checks.filter { it.status == status }.map { "   - ${it.title}" }
    val failed = titles(CheckStatus.FAIL)
    val unchecked = titles(CheckStatus.NOT_CHECKED)
    val option = "Phương án cáp ${cableSizeMm2?.let { "${formatG(it)} mm²" }}" +
        (breakerRatingA?.let { " và Aptomat ${formatG(it)} A" } ?: "")
    val lines = mutableListOf<String>()
    when {
        cableSizeMm2 == null -> lines += "   KHÔNG ĐẠT: chưa tìm được tiết diện cáp phù hợp trong dải hỗ trợ."
        failed.isNotEmpty() -> lines += "   $option: KHÔNG ĐẠT."
        unchecked.isNotEmpty() -> lines += "   $option: phương án SƠ BỘ, chưa phát hiện mục không đạt."
        else -> lines += "   $option: các phép kiểm tra đã thực hiện đều đạt."
    }
    if (failed.isNotEmpty()) {
        lines += "   Mục không đạt:"
        lines += failed
    }
    if (unchecked.isNotEmpty()) {
        lines += "   Mục chưa kiểm tra:"
        lines += unchecked
    }
    if (cableSizeMm2 == null || failed.isNotEmpty()) {
        lines += "   Cần điều chỉnh và tính lại; không dùng làm phương án thiết kế."
    } else if (unchecked.isNotEmpty()) {
        lines += "   Cần kiểm tra bổ sung trước khi chốt thiết kế."
    }
    lines += "   Phần mềm chưa đánh giá toàn bộ yêu cầu của TCVN 7447."
    return lines.joinToString("\n")
}

/** Điện áp lưới hạ thế theo số pha: 220 V cho 1 pha, 380 V cho 3 pha. */
internal fun defaultVoltage(phases: String): String = if (phases == "1") "220" else "380"

/** Dòng nguồn cấp của thuyết minh; ô điện áp để trống thì theo số pha. */
internal fun reportSupply(voltageInput: String?, phases: String): String {
    val voltage = voltageInput?.trim()?.replace(',', '.')?.toDoubleOrNull() ?: defaultVoltage(phases).toDouble()
    val system = if (phases == "1") "1 pha" else "3 pha cân bằng"
    return "${formatG(voltage)} V, $system, 50 Hz"
}

private fun generateTechnicalReport(r: VietnamResult, values: Map<String, String>, choices: Map<String, String>): String {
    val cable = r.selectedCable
    val phases = choices["phases"] ?: "3"
    val loadKw = values["load_kw"] ?: "15"
    val lengthM = values["cable_length_m"] ?: "30"
    val method = choices["installation_method"] ?: "C"
    val cableType = choices["cable_type"] ?: "XLPE_CU"

    val checksStr = r.checks.joinToString("\n") { c ->
        val statusTag = when (c.status) {
            CheckStatus.PASS -> "[ĐẠT]"
            CheckStatus.FAIL -> "[K.ĐẠT]"
            CheckStatus.NOT_CHECKED -> "[CHƯA KIỂM TRA]"
        }
        "$statusTag ${c.title}: ${c.detail ?: ""} (${c.reference})"
    }

    val conclusion = reportConclusion(cable?.sizeMm2, r.breakerRatingA, r.checks)

    return """
================================================================================
                    BẢN THUYẾT MINH TÍNH TOÁN KỸ THUẬT
       HỆ THỐNG CẤP ĐIỆN HẠ THẾ — TÍNH CHỌN TIẾT DIỆN CÁP & APTOMAT
               (Căn cứ tiêu chuẩn: TCVN 7447 / IEC 60364)
================================================================================

1. CĂN CỨ VÀ TIÊU CHUẨN THIẾT KẾ:
   - TCVN 7447-4-43:2010 (IEC 60364-4-43): Bảo vệ quá dòng và ngắn mạch
   - TCVN 7447-5-52:2010 (IEC 60364-5-52): Lựa chọn và lắp đặt đường đi dây
   - TCVN 7447-5-54:2015: Bố trí nối đất và dây bảo vệ PE

2. THÔNG SỐ ĐẦU VÀO CỦA MẠCH:
   - Nguồn cấp (U): ${reportSupply(values["voltage_v"], phases)}
   - Công suất tính toán (P): $loadKw kW
   - Dòng điện tính toán cực đại (Ib): ${toFixed(r.designCurrentA, 2)} A
   - Chiều dài tuyến cáp (L): $lengthM m
   - Loại cáp: $cableType
   - Phương pháp lắp đặt: Phương pháp $method

3. KẾT QUẢ TÍNH TOÁN VÀ ĐỀ XUẤT THIẾT BỊ:
   - Tiết diện cáp chọn (S): ${cable?.let { "${formatG(it.sizeMm2)} mm²" } ?: "Chưa có phương án đạt"}
   - Dòng mang tải cho phép đã hiệu chỉnh (Iz): ${cable?.let { "${formatG(it.izA)} A" } ?: "—"}
   - Hệ số hiệu chỉnh môi trường: CA = ${formatG(r.caFactor)}, CG = ${formatG(r.cgFactor)}
   - Sụt áp toàn tuyến (ΔU): ${cable?.let { "${toFixed(it.totalVoltageDropPct, 2)}%" } ?: "—"} (Giới hạn: ${formatG(r.voltageDropLimitPct)}%)
   - Aptomat bảo vệ đề xuất (In): ${r.breakerRatingA?.let { "${formatG(it)} A" } ?: "—"}

4. KIỂM TRA ĐIỀU KIỆN TUÂN THỦ THEO TCVN 7447:
$checksStr

5. KẾT LUẬN:
$conclusion
================================================================================
    """.trimIndent()
}

@Composable
internal fun Metric(label: String, value: String) {
    Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, fontWeight = FontWeight.SemiBold)
            Text(value, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun CheckRow(c: Check, onNavigate: (() -> Unit)? = null) {
    val (icon: ImageVector, color: Color, text: String) = when (c.status) {
        CheckStatus.PASS -> Triple(Icons.Outlined.CheckCircle, SuccessColor, "Đạt phép kiểm tra")
        CheckStatus.FAIL -> Triple(Icons.Outlined.ErrorOutline, MaterialTheme.colorScheme.error, "Không đạt")
        CheckStatus.NOT_CHECKED -> Triple(Icons.Outlined.HelpOutline, WarningColor, "Chưa kiểm tra")
    }

    val isNotChecked = c.status == CheckStatus.NOT_CHECKED
    val missingInfo = when (c.id) {
        "overload" -> Triple(
            "Cần nhập Hệ số I2/In từ catalogue nhà sản xuất CB để kiểm tra điều kiện bảo vệ quá tải: I2 ≤ 1,45 × Iz.",
            "Bổ sung hệ số I2/In",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
        "breaking" -> Triple(
            "Cần nhập Dòng ngắn mạch Ik và Khả năng cắt của CB (Icu/Icn) để kiểm tra khả năng cắt dòng ngắn mạch.",
            "Bổ sung dòng ngắn mạch & CB",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
        "thermal_fault" -> Triple(
            "Cần nhập Dòng ngắn mạch Ik và Thời gian cắt t để kiểm tra khả năng chịu nhiệt đoạn nhiệt I²t của cáp.",
            "Bổ sung thông số chịu nhiệt",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
        "pe_size" -> Triple(
            "Cần nhập Tiết diện dây PE để kiểm tra theo Bảng 54.2 và công thức đoạn nhiệt 543.1.2 (TCVN 7447).",
            "Bổ sung tiết diện PE",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
        "shock" -> Triple(
            "Cần chọn Hệ nối đất: TN (vỏ nối PE về nguồn / trạm riêng) hoặc TT (vỏ nối cọc đất riêng / lưới EVN) và nhập thông số chạm vỏ để kiểm tra an toàn điện giật.",
            "Bổ sung hệ nối đất (TN/TT)",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
        else -> Triple(
            "Cần bổ sung thêm thông số kỹ thuật tương ứng để thực hiện phép kiểm tra này.",
            "Bổ sung thông số",
            Icons.AutoMirrored.Outlined.ArrowForward,
        )
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(c.title, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                Icon(icon, null, tint = color, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(4.dp))
                Text(text, color = color, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
            c.detail?.let { Text(it, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 4.dp)) }

            if (isNotChecked) {
                Spacer(Modifier.height(8.dp))
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = WarningColor.copy(alpha = 0.12f)),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(10.dp)) {
                        Row(verticalAlignment = Alignment.Top) {
                            Icon(Icons.Outlined.Info, null, tint = WarningColor, modifier = Modifier.size(16.dp).padding(top = 1.dp))
                            Spacer(Modifier.size(6.dp))
                            Text(
                                missingInfo.first,
                                fontSize = 12.sp,
                                color = MaterialTheme.colorScheme.onSurface,
                                lineHeight = 17.sp,
                            )
                        }
                        if (onNavigate != null) {
                            Spacer(Modifier.height(8.dp))
                            OutlinedButton(
                                onClick = onNavigate,
                                shape = RoundedCornerShape(10.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.primary),
                                modifier = Modifier.align(Alignment.End),
                            ) {
                                Text(missingInfo.second, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.size(4.dp))
                                Icon(missingInfo.third, null, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }
            }

            Text(c.reference, fontSize = 11.sp, color = MaterialTheme.colorScheme.outline, modifier = Modifier.padding(top = 4.dp))
        }
    }
}
