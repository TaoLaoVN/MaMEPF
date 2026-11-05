package com.mamepf.app.ui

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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.ErrorOutline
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
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateMap
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mamepf.app.data.CalcSpec
import com.mamepf.app.data.FieldSpec
import com.mamepf.app.data.FieldType
import com.mamepf.app.data.Opt
import com.mamepf.app.data.ResultView
import com.mamepf.app.data.RowsSpec
import com.mamepf.app.engine.CalcError
import kotlinx.coroutines.launch

private fun payloadValue(field: FieldSpec, raw: String, label: String): Any? = when (field.type) {
    FieldType.NUMBER -> {
        val t = raw.trim().replace(',', '.')
        if (t.isEmpty()) 0.0 else t.toDoubleOrNull() ?: throw CalcError("$label: giá trị phải là một số hợp lệ")
    }
    else -> raw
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalculatorScreen(spec: CalcSpec, onBack: () -> Unit) {
    val values = remember(spec.id) { mutableStateMapOf<String, String>().apply { spec.fields.forEach { put(it.name, it.default) } } }
    val rows = remember(spec.id) {
        mutableStateListOf<SnapshotStateMap<String, String>>().apply {
            spec.rows?.default?.forEach { add(mutableStateMapOf<String, String>().apply { putAll(it) }) }
        }
    }
    var result by remember(spec.id) { mutableStateOf<ResultView?>(null) }
    var error by remember(spec.id) { mutableStateOf<String?>(null) }
    val scroll = rememberScrollState()
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current

    fun calculate() {
        focusManager.clearFocus()
        try {
            val body = LinkedHashMap<String, Any?>()
            spec.fields.forEach { body[it.name] = payloadValue(it, values[it.name].orEmpty(), it.label) }
            spec.rows?.let { rs ->
                body[rs.name] = rows.mapIndexed { i, r ->
                    rs.itemFields.associate { f -> f.name to payloadValue(f, r[f.name].orEmpty(), "${rs.label} — dòng ${i + 1}, ${f.label}") }
                }
            }
            result = spec.view(spec.run(body))
            error = null
            scope.launch { scroll.animateScrollTo(scroll.maxValue) }
        } catch (e: CalcError) {
            result = null
            error = friendlyMessage(spec, e.message.orEmpty())
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text(spec.title, fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Quay lại") } },
                actions = {
                    IconButton(onClick = {
                        values.clear()
                        spec.fields.forEach { values[it.name] = it.default }
                        rows.clear()
                        spec.rows?.default?.forEach { rows.add(mutableStateMapOf<String, String>().apply { putAll(it) }) }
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
                    ) { v -> values[f.name] = v }
                }
            }
            spec.rows?.let { rs -> RowsEditor(rs, rows) }
            Button(onClick = ::calculate, modifier = Modifier.fillMaxWidth().height(52.dp), shape = RoundedCornerShape(14.dp)) {
                Text("Tính toán", fontWeight = FontWeight.Bold)
            }
            error?.let { ErrorCard(it) }
            result?.let { ResultCards(it) }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun RowsEditor(rs: RowsSpec, rows: MutableList<SnapshotStateMap<String, String>>) {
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
                            IconButton(onClick = { rows.removeAt(index) }) { Icon(Icons.Outlined.Delete, "Xóa dòng") }
                        }
                    }
                    rs.itemFields.forEachIndexed { fieldIndex, f ->
                        val isLast = fieldIndex == rs.itemFields.lastIndex && index == rows.lastIndex
                        FieldInput(
                            f,
                            row[f.name].orEmpty(),
                            null,
                            imeAction = if (isLast) ImeAction.Done else ImeAction.Next,
                        ) { v -> row[f.name] = v }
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
        else -> OutlinedTextField(
            value = value,
            onValueChange = onChange,
            label = { Text(field.label) },
            supportingText = field.hint?.let { { Text(it) } },
            singleLine = true,
            keyboardOptions = KeyboardOptions(
                keyboardType = if (field.type == FieldType.NUMBER) KeyboardType.Decimal else KeyboardType.Text,
                imeAction = imeAction,
            ),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        )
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
