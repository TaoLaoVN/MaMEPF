package com.mamepf.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.mamepf.app.data.Discipline
import com.mamepf.app.data.RecentTools
import com.mamepf.app.data.Tool
import com.mamepf.app.data.Tools
import com.mamepf.app.data.CalculatorRegistry
import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine
import com.mamepf.app.engine.StandardsData
import com.mamepf.app.engine.VietnamEngine

private const val HOME = "home"
private const val CALC = "calc/{id}"
private fun listRoute(d: Discipline) = "list/${d.name}"

@Composable
fun MaMEPFApp() {
    val context = LocalContext.current
    val nav = rememberNavController()
    val recent = remember { RecentTools(context) }
    val standards = remember { StandardsData { path -> context.assets.open(path).bufferedReader(Charsets.UTF_8).use { it.readText() } } }
    val engine = remember { VietnamEngine(standards) }
    val registry = remember { CalculatorRegistry(ElectricalEngine(standards), MechanicalEngine(), PlumbingEngine(), FireEngine()) }
    val tools = remember { Tools.withRoutes(Tools.all.map { it.id }.filter(registry::has).toSet()) }
    val entry by nav.currentBackStackEntryAsState()
    val route = entry?.destination?.route
    val showBar = route == HOME || route?.startsWith("list/") == true

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = { if (showBar) BottomTabs(nav, route) },
    ) { padding ->
        NavHost(nav, startDestination = HOME, modifier = Modifier.padding(padding)) {
            composable(HOME) { HomeScreen(tools, recent) { openTool(nav, recent, it) } }
            // One destination per discipline: tabs sharing a route pattern would be treated as the same screen.
            Discipline.entries.forEach { discipline ->
                composable(listRoute(discipline)) { ToolListScreen(tools, discipline) { openTool(nav, recent, it) } }
            }
            composable(Tools.VIETNAM_ROUTE) { VietnamScreen(engine) { nav.popBackStack() } }
            composable(CALC) { back ->
                val spec = registry.find(back.arguments!!.getString("id")!!)
                if (spec != null) CalculatorScreen(spec) { nav.popBackStack() }
            }
        }
    }
}

private fun openTool(nav: NavHostController, recent: RecentTools, tool: Tool) {
    val route = tool.route ?: return
    recent.push(tool.id)
    nav.navigate(route)
}

@Composable
private fun BottomTabs(nav: NavHostController, route: String?) {
    NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
        val itemColors = NavigationBarItemDefaults.colors(indicatorColor = MaterialTheme.colorScheme.primaryContainer)
        NavigationBarItem(
            selected = route == HOME,
            onClick = { switchTab(nav, HOME) },
            colors = itemColors,
            icon = { Icon(Icons.Outlined.Home, null) },
            label = { Text("Trang chủ", fontSize = 11.sp, maxLines = 1) },
        )
        Discipline.entries.forEach { d ->
            NavigationBarItem(
                selected = route == listRoute(d),
                onClick = { switchTab(nav, listRoute(d)) },
                colors = itemColors,
                icon = { Icon(d.icon, null) },
                label = { Text(d.label, fontSize = 11.sp, maxLines = 1) },
            )
        }
    }
}

private fun switchTab(nav: NavHostController, route: String) {
    nav.navigate(route) {
        popUpTo(nav.graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}

@Composable
private fun Header() {
    Row(
        Modifier
            .fillMaxWidth()
            .statusBarsPadding()
            .padding(horizontal = 20.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(34.dp).background(MaterialTheme.colorScheme.primary, RoundedCornerShape(10.dp)),
            contentAlignment = Alignment.Center,
        ) { Text("M", color = MaterialTheme.colorScheme.onPrimary, fontWeight = FontWeight.Black) }
        Spacer(Modifier.size(10.dp))
        Text("MaMEPF", fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
    }
}

@Composable
private fun HomeScreen(tools: List<Tool>, recent: RecentTools, onOpen: (Tool) -> Unit) {
    val recentTools = recent.get().mapNotNull { id -> tools.firstOrNull { it.id == id } }.filter { it.route != null }
    val featured = Tools.featuredIds.mapNotNull { id -> tools.firstOrNull { it.id == id } }.filter { it.route != null }
    val shown = recentTools.ifEmpty { featured }
    val vietnam = tools.first { it.id == "vietnam-electrical" }

    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 16.dp)) {
        item { Header() }
        item {
            Box(
                Modifier
                    .padding(horizontal = 16.dp)
                    .fillMaxWidth()
                    .background(Brush.linearGradient(listOf(Color(0xFF2563EB), Color(0xFF3730A3))), RoundedCornerShape(24.dp))
                    .clickable { onOpen(vietnam) }
                    .padding(20.dp),
            ) {
                Column {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(44.dp).background(Color.White.copy(alpha = 0.15f), RoundedCornerShape(16.dp)), contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Bolt, null, tint = Color.White)
                        }
                        Text(
                            "TCVN · Ngoại tuyến", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.background(Color.White.copy(alpha = 0.15f), RoundedCornerShape(50)).padding(horizontal = 12.dp, vertical = 5.dp),
                        )
                    }
                    Spacer(Modifier.height(16.dp))
                    Text("Chọn dây dẫn & CB", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text("Tính chọn cáp điện theo điều kiện lắp đặt và tiêu chuẩn Việt Nam.", color = Color(0xFFDBEAFE), fontSize = 14.sp)
                    Spacer(Modifier.height(16.dp))
                    Row(
                        Modifier.background(Color.White, RoundedCornerShape(14.dp)).padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Bắt đầu tính toán", color = Color(0xFF1E40AF), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Spacer(Modifier.size(8.dp))
                        Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, tint = Color(0xFF1E40AF), modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
        item {
            Text(
                if (recentTools.isEmpty()) "Công cụ nổi bật" else "Dùng gần đây",
                fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 20.dp, top = 24.dp, bottom = 8.dp),
            )
        }
        item {
            ToolCard(Modifier.padding(horizontal = 16.dp)) {
                if (shown.isEmpty()) {
                    Text(
                        "Các máy tính Điện, Nước, HVAC và PCCC đang được chuyển sang bản mới và sẽ có trong các bản cập nhật tới. Xem danh sách ở các tab bên dưới.",
                        fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(16.dp),
                    )
                }
                shown.forEachIndexed { i, tool ->
                    if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    ToolRow(tool, showDiscipline = true, onOpen)
                }
            }
        }
    }
}

@Composable
private fun ToolListScreen(tools: List<Tool>, discipline: Discipline, onOpen: (Tool) -> Unit) {
    var query by rememberSaveable(discipline) { mutableStateOf("") }
    val q = query.trim().lowercase()
    val items = tools.filter { it.discipline == discipline && (q.isEmpty() || "${it.nameVi} ${it.standard}".lowercase().contains(q)) }

    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 16.dp)) {
        item { Header() }
        item {
            Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(discipline.icon, null, tint = MaterialTheme.colorScheme.primary)
                Spacer(Modifier.size(8.dp))
                Text(discipline.label, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                Text("  · ${items.size} công cụ", fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Tìm công cụ…") },
                leadingIcon = { Icon(Icons.Outlined.Search, null) },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
            )
        }
        if (items.isEmpty()) {
            item { Text("Không tìm thấy công cụ phù hợp.", modifier = Modifier.padding(24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant) }
        } else {
            item {
                ToolCard(Modifier.padding(horizontal = 16.dp)) {
                    items.forEachIndexed { i, tool ->
                        if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        ToolRow(tool, showDiscipline = false, onOpen)
                    }
                }
            }
        }
    }
}

@Composable
private fun ToolCard(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
    ) { Column { content() } }
}

@Composable
private fun ToolRow(tool: Tool, showDiscipline: Boolean, onOpen: (Tool) -> Unit) {
    val ready = tool.route != null
    Row(
        Modifier.fillMaxWidth().clickable(enabled = ready) { onOpen(tool) }.padding(horizontal = 12.dp, vertical = 10.dp).height(44.dp + 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(40.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) { Icon(tool.discipline.icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp)) }
        Spacer(Modifier.size(12.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    tool.nameVi, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    color = if (ready) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f, fill = false),
                )
                if (tool.tcvn) Pill("TCVN", MaterialTheme.colorScheme.primary)
                if (!ready) Pill("Sắp có", MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Text(
                if (showDiscipline) "${tool.discipline.label} · ${tool.standard}" else tool.standard,
                fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
        }
        if (ready) Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun Pill(text: String, color: Color) {
    Surface(color = color.copy(alpha = 0.14f), shape = RoundedCornerShape(50), modifier = Modifier.padding(start = 8.dp)) {
        Text(text, color = color, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), maxLines = 1)
    }
}
