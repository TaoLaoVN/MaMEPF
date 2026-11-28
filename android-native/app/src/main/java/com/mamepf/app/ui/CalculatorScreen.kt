package com.mamepf.app.ui

import android.content.Intent
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.Share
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
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateMap
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mamepf.app.data.CalcSpec
import com.mamepf.app.data.CalcStore
import com.mamepf.app.data.FieldSpec
import com.mamepf.app.data.FieldType
import com.mamepf.app.data.HistoryEntry
import com.mamepf.app.data.Opt
import com.mamepf.app.data.ResultView
import com.mamepf.app.data.RowsSpec
import com.mamepf.app.data.SavedInputs
import com.mamepf.app.data.toPlainText
import com.mamepf.app.engine.CalcError
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private fun parseNumber(raw: String): Double? = raw.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it.isFinite() }

private fun payloadValue(field: FieldSpec, raw: String): Any? = when (field.type) {
    FieldType.NUMBER -> parseNumber(raw) ?: 0.0
    else -> raw
}

/** Per-field problems found before calculating; keys are `name` or `rows.<index>.<name>`. */
private fun validateInputs(spec: CalcSpec, values: Map<String, String>, rows: List<Map<String, String>>): Map<String, String> {
    val issues = LinkedHashMap<String, String>()
    fun check(f: FieldSpec, raw: String, key: String) {
        if (f.type != FieldType.NUMBER) return
        if (raw.isBlank()) issues[key] = "Vui lòng nhập giá trị" else if (parseNumber(raw) == null) issues[key] = "Giá trị phải là một số hợp lệ"
    }
    spec.fields.forEach { check(it, values[it.name].orEmpty(), it.name) }
    spec.rows?.let { rs -> rows.forEachIndexed { i, r -> rs.itemFields.forEach { check(it, r[it.name].orEmpty(), "rows.$i.${it.name}") } } }
    return issues
}

private fun friendlyMessage(spec: CalcSpec, message: String): String {
    val key = message.substringBefore(':', "")
    val field = spec.fields.firstOrNull { it.name == key }
    if (field != null) return field.label + message.removePrefix(key)
    val rows = spec.rows ?: return message
    // Row errors look like "loads.2.unit_kw: ..."
    val parts = key.split('.')
    if (parts.size == 3 && parts[0] == rows.name) {
        val item = rows.itemFields.firstOrNull { it.name == parts[2] }
        val n = parts[1].toIntOrNull()
        if (item != null && n != null) return "${rows.label} — dòng ${n + 1}, ${item.label}" + message.removePrefix(key)
    }
    return message
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
@Composable
fun CalculatorScreen(spec: CalcSpec, favoriteAction: @Composable () -> Unit = {}, onBack: () -> Unit) {
    val context = LocalContext.current
    val store = remember { CalcStore(context) }
    val saved = remember(spec.id) { store.loadInputs(spec.id) }

    fun defaultRow(rs: RowsSpec) = rs.itemFields.associate { it.name to it.default }
    val values = remember(spec.id) {
        mutableStateMapOf<String, String>().apply { spec.fields.forEach { put(it.name, saved?.values?.get(it.name) ?: it.default) } }
    }
    val rows = remember(spec.id) {
        mutableStateListOf<SnapshotStateMap<String, String>>().apply {
            val rs = spec.rows
            if (rs != null) {
                val source = saved?.rows?.takeIf { it.isNotEmpty() } ?: rs.default
                source.forEach { r ->
                    add(mutableStateMapOf<String, String>().apply {
                        putAll(defaultRow(rs))
                        putAll(r.filterKeys { k -> rs.itemFields.any { it.name == k } })
                    })
                }
            }
        }
    }
    var result by remember(spec.id) { mutableStateOf<ResultView?>(null) }
    var error by remember(spec.id) { mutableStateOf<String?>(null) }
    var calcSnapshot by remember(spec.id) { mutableStateOf<String?>(null) }
    var calcTick by remember(spec.id) { mutableIntStateOf(0) }
    var live by remember { mutableStateOf(store.liveCalc) }
    var history by remember(spec.id) { mutableStateOf(store.history(spec.id)) }
    val fieldErrors = remember(spec.id) { mutableStateMapOf<String, String>() }
    val focusers = remember(spec.id) { mutableMapOf<String, FocusRequester>() }

    val scroll = rememberScrollState()
    val resultAnchor = remember { BringIntoViewRequester() }
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current
    val clipboard = LocalClipboardManager.current
    val snackbar = remember { SnackbarHostState() }

    // Changes whenever any input changes; used for saving, live calculation and the "stale" marker.
    val snapshot = buildString {
        spec.fields.forEach { append(values[it.name]).append('\u0001') }
        rows.forEach { r ->
            spec.rows?.itemFields?.forEach { append(r[it.name]).append('\u0001') }
            append('\u0002')
        }
    }
    val stale = result != null && calcSnapshot != snapshot

    fun currentInputs() = SavedInputs(values.toMap(), rows.map { it.toMap() })

    fun applyInputs(inputs: SavedInputs) {
        values.clear()
        spec.fields.forEach { values[it.name] = inputs.values[it.name] ?: it.default }
        rows.clear()
        spec.rows?.let { rs ->
            val source = inputs.rows.takeIf { it.isNotEmpty() } ?: rs.default
            source.forEach { r -> rows.add(mutableStateMapOf<String, String>().apply { putAll(defaultRow(rs)); putAll(r) }) }
        }
        fieldErrors.clear()
        focusers.clear()
    }

    fun compute(explicit: Boolean) {
        val issues = validateInputs(spec, values, rows)
        if (issues.isNotEmpty()) {
            if (explicit) {
                fieldErrors.clear()
                fieldErrors.putAll(issues)
                error = null
                focusManager.clearFocus()
                val first = issues.keys.first()
                scope.launch {
                    withFrameNanos { }
                    runCatching { focusers[first]?.requestFocus() }
                }
            }
            return
        }
        try {
            val body = LinkedHashMap<String, Any?>()
            spec.fields.forEach { body[it.name] = payloadValue(it, values[it.name].orEmpty()) }
            spec.rows?.let { rs ->
                body[rs.name] = rows.map { r -> rs.itemFields.associate { f -> f.name to payloadValue(f, r[f.name].orEmpty()) } }
            }
            val view = spec.view(spec.run(body))
            result = view
            error = null
            calcSnapshot = snapshot
            fieldErrors.clear()
            if (explicit) {
                focusManager.clearFocus()
                val summary = view.headline?.let { "${it.label}: ${it.value}${it.unit?.let { u -> " $u" } ?: ""}" } ?: spec.title
                history = store.pushHistory(spec.id, summary, currentInputs())
                calcTick++
            }
        } catch (e: CalcError) {
            result = null
            error = friendlyMessage(spec, e.message.orEmpty())
            calcSnapshot = snapshot
            if (explicit) {
                focusManager.clearFocus()
                calcTick++
            }
        }
    }

    // Remember inputs; with live calculation on, recompute shortly after the user stops typing.
    LaunchedEffect(snapshot, live) {
        store.saveInputs(spec.id, currentInputs())
        if (live) {
            if (calcSnapshot != null) delay(350)
            compute(explicit = false)
        }
    }

    // Scroll to the result once the new content has been laid out.
    LaunchedEffect(calcTick) {
        if (calcTick > 0) {
            withFrameNanos { }
            resultAnchor.bringIntoView()
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            TopAppBar(
                title = { Text(spec.title, fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Quay lại") } },
                actions = {
                    favoriteAction()
                    IconButton(onClick = {
                        val before = currentInputs()
                        applyInputs(SavedInputs(emptyMap(), emptyList()))
                        result = null
                        error = null
                        calcSnapshot = null
                        focusManager.clearFocus()
                        scope.launch {
                            snackbar.currentSnackbarData?.dismiss()
                            val r = snackbar.showSnackbar("Đã đặt lại về mặc định", actionLabel = "Hoàn tác", duration = SnackbarDuration.Long)
                            if (r == SnackbarResult.ActionPerformed) applyInputs(before)
                        }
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
            Text(spec.blurb, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(spec.standard, fontSize = 12.sp, color = MaterialTheme.colorScheme.outline)
            Section("Thông số", initiallyOpen = true) {
                spec.fields.forEachIndexed { index, f ->
                    val isLast = index == spec.fields.lastIndex && spec.rows == null
                    FieldInput(
                        f,
                        values[f.name].orEmpty(),
                        f.optionsFor?.invoke(values),
                        imeAction = if (isLast) ImeAction.Done else ImeAction.Next,
                        error = fieldErrors[f.name],
                        focusRequester = focusers.getOrPut(f.name) { FocusRequester() },
                        onDone = { compute(explicit = true) },
                    ) { v ->
                        fieldErrors.remove(f.name)
                        values[f.name] = v
                    }
                }
            }
            spec.rows?.let { rs -> RowsEditor(rs, rows, fieldErrors, focusers) { compute(explicit = true) } }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Tính tự động", fontWeight = FontWeight.Medium, fontSize = 14.sp)
                    Text("Cập nhật kết quả khi bạn đổi thông số", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Switch(checked = live, onCheckedChange = { live = it; store.liveCalc = it })
            }
            Button(onClick = { compute(explicit = true) }, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) {
                Text("Tính toán", fontWeight = FontWeight.Bold)
            }
            Column(Modifier.fillMaxWidth().bringIntoViewRequester(resultAnchor), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                error?.let { ErrorCard(it) }
                result?.let { view ->
                    if (stale) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Outlined.WarningAmber, null, tint = WarningColor, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Thông số đã thay đổi — nhấn Tính toán để cập nhật", fontSize = 12.sp, color = WarningColor)
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                clipboard.setText(AnnotatedString(view.toPlainText(spec.title, spec.standard)))
                                scope.launch { snackbar.showSnackbar("Đã sao chép kết quả", duration = SnackbarDuration.Short) }
                            },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(14.dp),
                        ) {
                            Icon(Icons.Outlined.ContentCopy, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Sao chép")
                        }
                        OutlinedButton(
                            onClick = {
                                val send = Intent(Intent.ACTION_SEND).apply {
                                    type = "text/plain"
                                    putExtra(Intent.EXTRA_SUBJECT, spec.title)
                                    putExtra(Intent.EXTRA_TEXT, view.toPlainText(spec.title, spec.standard))
                                }
                                context.startActivity(Intent.createChooser(send, "Chia sẻ kết quả"))
                            },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(14.dp),
                        ) {
                            Icon(Icons.Outlined.Share, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Chia sẻ")
                        }
                    }
                    Column(Modifier.alpha(if (stale) 0.5f else 1f)) { ResultCards(view) }
                }
            }
            if (history.isNotEmpty()) {
                HistorySection(
                    history,
                    onPick = { applyInputs(it.inputs); scope.launch { scroll.animateScrollTo(0) } },
                    onClear = { store.clearHistory(spec.id); history = emptyList() },
                )
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun HistorySection(history: List<HistoryEntry>, onPick: (HistoryEntry) -> Unit, onClear: () -> Unit) {
    val format = remember { SimpleDateFormat("dd/MM HH:mm", Locale("vi", "VN")) }
    Section("Lịch sử tính toán") {
        history.forEach { e ->
            Card(
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
                modifier = Modifier.fillMaxWidth().clickable { onPick(e) },
            ) {
                Column(Modifier.padding(12.dp)) {
                    Text(e.summary, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    Text(
                        "${format.format(Date(e.time))} · chạm để nạp lại thông số",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
        TextButton(onClick = onClear) { Text("Xóa lịch sử") }
    }
}

@Composable
private fun RowsEditor(
    rs: RowsSpec,
    rows: MutableList<SnapshotStateMap<String, String>>,
    fieldErrors: SnapshotStateMap<String, String>,
    focusers: MutableMap<String, FocusRequester>,
    onDone: () -> Unit,
) {
    Section(rs.label, initiallyOpen = true) {
        rows.forEachIndexed { index, row ->
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("${rs.label} ${index + 1}", fontWeight = FontWeight.SemiBold, fontSize = 13.sp, modifier = Modifier.weight(1f))
                        if (rows.size > 1) {
                            IconButton(onClick = {
                                rows.removeAt(index)
                                // Row indices shift after a removal, so old per-row errors would point at the wrong row.
                                fieldErrors.keys.filter { it.startsWith("rows.") }.forEach { fieldErrors.remove(it) }
                                focusers.keys.removeAll { it.startsWith("rows.") }
                            }) { Icon(Icons.Outlined.Delete, "Xóa dòng") }
                        }
                    }
                    rs.itemFields.forEachIndexed { fieldIndex, f ->
                        val isLast = fieldIndex == rs.itemFields.lastIndex && index == rows.lastIndex
                        val key = "rows.$index.${f.name}"
                        FieldInput(
                            f,
                            row[f.name].orEmpty(),
                            null,
                            imeAction = if (isLast) ImeAction.Done else ImeAction.Next,
                            error = fieldErrors[key],
                            focusRequester = focusers.getOrPut(key) { FocusRequester() },
                            onDone = onDone,
                        ) { v ->
                            fieldErrors.remove(key)
                            row[f.name] = v
                        }
                    }
                }
            }
        }
        OutlinedButton(
            onClick = {
                rows.add(mutableStateMapOf<String, String>().apply { rs.itemFields.forEach { put(it.name, it.default) } })
            },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(14.dp),
        ) {
            Icon(Icons.Outlined.Add, null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.size(6.dp))
            Text(rs.addLabel)
        }
    }
}

@Composable
private fun FieldInput(
    field: FieldSpec,
    value: String,
    dynamicOptions: List<Opt>?,
    imeAction: ImeAction = ImeAction.Next,
    error: String? = null,
    focusRequester: FocusRequester? = null,
    onDone: () -> Unit = {},
    onChange: (String) -> Unit,
) {
    when (field.type) {
        FieldType.SELECT -> {
            val options = dynamicOptions ?: field.options
            LaunchedEffect(options, value) {
                if (options.isNotEmpty() && options.none { it.value == value }) {
                    onChange((options.firstOrNull { it.value == field.default } ?: options.first()).value)
                }
            }
            Dropdown(field.label, options, value, onChange)
        }
        else -> {
            val isNumber = field.type == FieldType.NUMBER
            OutlinedTextField(
                value = value,
                // Keep numeric fields clean: digits, decimal separator (. or ,) and a minus sign only.
                onValueChange = { v -> onChange(if (isNumber) v.filter { it.isDigit() || it == '.' || it == ',' || it == '-' } else v) },
                label = { Text(field.label) },
                isError = error != null,
                supportingText = (error ?: field.hint)?.let { { Text(it) } },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = if (isNumber) KeyboardType.Decimal else KeyboardType.Text,
                    imeAction = imeAction,
                ),
                keyboardActions = KeyboardActions(onDone = { onDone() }),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().let { if (focusRequester != null) it.focusRequester(focusRequester) else it },
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Dropdown(label: String, options: List<Opt>, value: String, onChange: (String) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded, { expanded = it }) {
        OutlinedTextField(
            value = options.firstOrNull { it.value == value }?.label.orEmpty(),
            onValueChange = {},
            readOnly = true,
            label = { Text(label) },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
        )
        ExposedDropdownMenu(expanded, { expanded = false }) {
            options.forEach { o -> DropdownMenuItem(text = { Text(o.label) }, onClick = { onChange(o.value); expanded = false }) }
        }
    }
}

@Composable
private fun ResultCards(view: ResultView) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        view.headline?.let { h ->
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(Modifier.padding(18.dp)) {
                    Text(h.label, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(h.value, fontSize = 36.sp, fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.primary)
                        h.unit?.let { Text("  $it", fontSize = 16.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(bottom = 6.dp)) }
                    }
                    view.badge?.let { b ->
                        Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                if (b.ok) Icons.Outlined.CheckCircle else Icons.Outlined.ErrorOutline, null,
                                tint = if (b.ok) SuccessColor else MaterialTheme.colorScheme.error, modifier = Modifier.size(18.dp),
                            )
                            Spacer(Modifier.size(6.dp))
                            Text(b.text, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }
        view.stats.forEach { s -> Metric(s.label, if (s.unit != null) "${s.value} ${s.unit}" else s.value) }
        if (view.breakdown.isNotEmpty()) {
            val total = view.breakdown.sumOf { maxOf(it.second, 0.0) }.takeIf { it > 0 } ?: 1.0
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(view.breakdownTitle ?: "Phân tích", fontWeight = FontWeight.SemiBold)
                    view.breakdown.forEach { (label, value) ->
                        Column {
                            Row(Modifier.fillMaxWidth()) {
                                Text(label, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
                                Text("${Math.round(value)} W", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                            }
                            LinearProgressIndicator(
                                progress = { (maxOf(value, 0.0) / total).toFloat().coerceIn(0f, 1f) },
                                modifier = Modifier.fillMaxWidth().padding(top = 4.dp).height(6.dp),
                                trackColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                                drawStopIndicator = {},
                            )
                        }
                    }
                }
            }
        }
        view.warnings.forEach { w ->
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
                Icon(Icons.Outlined.WarningAmber, null, tint = WarningColor, modifier = Modifier.size(20.dp))
                Spacer(Modifier.size(8.dp))
                Text(w, fontSize = 13.sp)
            }
        }
        view.note?.takeIf { it.isNotBlank() }?.let { Text(it, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
}
