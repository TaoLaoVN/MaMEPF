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
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.StarOutline
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.draw.clip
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
import com.mamepf.app.data.FavoriteTools
import com.mamepf.app.data.RecentTools
import com.mamepf.app.data.Tool
import com.mamepf.app.data.Tools
import com.mamepf.app.data.CalculatorRegistry
import com.mamepf.app.engine.ElectricalEngine
import com.mamepf.app.engine.FireEngine
import com.mamepf.app.engine.MechanicalEngine
import com.mamepf.app.engine.PlumbingEngine
import com.mamepf.app.engine.SolarEngine
import com.mamepf.app.engine.StandardsData
import com.mamepf.app.engine.VietnamEngine

private const val HOME = "home"
private const val ABOUT = "about"
private const val CALC = "calc/{id}"
private fun listRoute(d: Discipline) = "list/${d.name}"

@Composable
fun MaMEPFApp() {
    val context = LocalContext.current
    val nav = rememberNavController()
    val recent = remember { RecentTools(context) }
    val favorites = remember { FavoriteTools(context) }
    val standards = remember { StandardsData { path -> context.assets.open(path).bufferedReader(Charsets.UTF_8).use { it.readText() } } }
    val engine = remember { VietnamEngine(standards) }
    val registry = remember { CalculatorRegistry(ElectricalEngine(standards), MechanicalEngine(), PlumbingEngine(), FireEngine(), SolarEngine()) }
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
            composable(HOME) {
                HomeScreen(
                    tools = tools,
                    recent = recent,
                    favorites = favorites,
                    onOpen = { openTool(nav, recent, it) },
                    onSelectDiscipline = { switchTab(nav, listRoute(it)) },
                    onOpenAbout = { nav.navigate(ABOUT) },
                )
            }
            // One destination per discipline: tabs sharing a route pattern would be treated as the same screen.
            Discipline.entries.forEach { discipline ->
                composable(listRoute(discipline)) {
                    ToolListScreen(tools, discipline, favorites, onSelectDiscipline = { switchTab(nav, listRoute(it)) }) { openTool(nav, recent, it) }
                }
            }
            composable(ABOUT) { AboutScreen { if (!nav.popBackStack()) nav.navigate(HOME) } }
            composable(Tools.VIETNAM_ROUTE) {
                VietnamScreen(engine, favoriteAction = { FavoriteButton(favorites, "vietnam-electrical") }) {
                    if (!nav.popBackStack()) nav.navigate(HOME)
                }
            }
            composable(CALC) { back ->
                val spec = registry.find(back.arguments!!.getString("id")!!)
                if (spec != null) {
                    CalculatorScreen(spec, favoriteAction = { FavoriteButton(favorites, spec.id) }) {
                        if (!nav.popBackStack()) nav.navigate(HOME)
                    }
                }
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
        val defaultColor = MaterialTheme.colorScheme.primary
        NavigationBarItem(
            selected = route == HOME,
            onClick = { switchTab(nav, HOME) },
            colors = NavigationBarItemDefaults.colors(
                indicatorColor = defaultColor.copy(alpha = 0.16f),
                selectedIconColor = defaultColor,
                selectedTextColor = defaultColor,
            ),
            icon = { Icon(Icons.Outlined.Home, null) },
            label = { Text("Trang chủ", fontSize = 11.sp, maxLines = 1) },
        )
        // Solar has no tab of its own: it sits under Điện, so five labels fit without being cut off.
        Discipline.entries.filter { it != Discipline.SOLAR }.forEach { d ->
            val dColor = d.themeColor()
            NavigationBarItem(
                selected = route == listRoute(d) || (d == Discipline.ELECTRICAL && route == listRoute(Discipline.SOLAR)),
                onClick = { switchTab(nav, listRoute(d)) },
                colors = NavigationBarItemDefaults.colors(
                    indicatorColor = dColor.copy(alpha = 0.18f),
                    selectedIconColor = dColor,
                    selectedTextColor = dColor,
                ),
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
private fun Header(onOpenAbout: (() -> Unit)? = null) {
    Surface(
        color = MaterialTheme.colorScheme.background,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Brush.linearGradient(listOf(Color(0xFF2563EB), Color(0xFF1D4ED8)))),
                contentAlignment = Alignment.Center,
            ) { Text("M", color = Color.White, fontWeight = FontWeight.Black, fontSize = 20.sp) }
            Spacer(Modifier.size(12.dp))
            Column(Modifier.weight(1f)) {
                Text("MaMEPF", fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.5).sp)
                Text("Kỹ thuật MEP · Chuẩn TCVN 7447 & Quốc tế", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            if (onOpenAbout != null) {
                Box(
                    Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceContainerHigh)
                        .clickable { onOpenAbout() },
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Outlined.Info,
                        contentDescription = "Giới thiệu & Gói Pro",
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(20.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun HomeScreen(
    tools: List<Tool>,
    recent: RecentTools,
    favorites: FavoriteTools,
    onOpen: (Tool) -> Unit,
    onSelectDiscipline: (Discipline) -> Unit,
    onOpenAbout: () -> Unit = {},
) {
    val recentTools = recent.get().mapNotNull { id -> tools.firstOrNull { it.id == id } }.filter { it.route != null }
    val featured = Tools.featuredIds.mapNotNull { id -> tools.firstOrNull { it.id == id } }.filter { it.route != null }
    val shown = recentTools.ifEmpty { featured }
    val vietnam = tools.first { it.id == "vietnam-electrical" }
    val pinned = favorites.ids.mapNotNull { id -> tools.firstOrNull { it.id == id } }.filter { it.route != null }

    Column(Modifier.fillMaxSize()) {
        Header(onOpenAbout = onOpenAbout)
        LazyColumn(
            modifier = Modifier.fillMaxWidth().weight(1f),
            contentPadding = PaddingValues(top = 4.dp, bottom = 16.dp),
        ) {
            // Pinned tools come first so they are one tap away.
            item {
                Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                    Text("Công cụ ưa thích", fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 4.dp, bottom = 8.dp))
                    ToolCard {
                        if (pinned.isEmpty()) {
                            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Outlined.StarOutline, null, tint = WarningColor)
                                Spacer(Modifier.size(12.dp))
                                Text(
                                    "Chạm ngôi sao cạnh một công cụ để ghim lên đây.",
                                    fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                        pinned.forEachIndexed { i, tool ->
                            if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                            ToolRow(tool, showDiscipline = true, favorites, onOpen)
                        }
                    }
                }
            }
            item {
                Box(
                    Modifier
                        .padding(horizontal = 16.dp)
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(24.dp))
                        .background(Brush.linearGradient(listOf(Color(0xFF1E3A8A), Color(0xFF2563EB))))
                        .clickable { onOpen(vietnam) }
                        .padding(20.dp),
                ) {
                Column {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(44.dp).background(Color.White.copy(alpha = 0.15f), RoundedCornerShape(16.dp)), contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Bolt, null, tint = Color.White)
                        }
                        Text(
                            "TCVN 7447 · NGOẠI TUYẾN", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold,
                            modifier = Modifier.background(Color.White.copy(alpha = 0.2f), RoundedCornerShape(50)).padding(horizontal = 12.dp, vertical = 5.dp),
                        )
                    }
                    Spacer(Modifier.height(16.dp))
                    Text("Chọn dây dẫn & CB", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text("Tính chọn cáp điện, CB bảo vệ, kiểm tra sụt áp, quá tải và ngắn mạch theo TCVN 7447.", color = Color(0xFFDBEAFE), fontSize = 13.sp)
                    Spacer(Modifier.height(16.dp))
                    Row(
                        Modifier.background(Color.White, RoundedCornerShape(14.dp)).padding(horizontal = 16.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Bắt đầu tính toán", color = Color(0xFF1E40AF), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        Spacer(Modifier.size(8.dp))
                        Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, tint = Color(0xFF1E40AF), modifier = Modifier.size(16.dp))
                    }
                }
            }
        }

        // Lưới các phân ngành
        item {
            Column(Modifier.padding(horizontal = 16.dp, vertical = 16.dp)) {
                Text("Phân ngành kỹ thuật MEP", fontSize = 16.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(10.dp))
                Discipline.entries.chunked(2).forEachIndexed { rowIndex, pair ->
                    if (rowIndex > 0) Spacer(Modifier.height(10.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        pair.forEach { d ->
                            DisciplineCard(
                                discipline = d,
                                count = tools.count { it.discipline == d },
                                modifier = Modifier.weight(1f),
                                onClick = { onSelectDiscipline(d) },
                            )
                        }
                    }
                }
            }
        }

        item {
            Text(
                if (recentTools.isEmpty()) "Công cụ nổi bật" else "Dùng gần đây",
                fontSize = 18.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 20.dp, top = 8.dp, bottom = 8.dp),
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
                    ToolRow(tool, showDiscipline = true, favorites, onOpen)
                }
            }
        }

        // Banner Giới thiệu app, Gói Pro, Pháp lý & Bảo mật
        item {
            Spacer(Modifier.height(10.dp))
            Card(
                modifier = Modifier
                    .padding(horizontal = 16.dp)
                    .fillMaxWidth()
                    .clickable { onOpenAbout() },
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
            ) {
                Row(
                    Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        Modifier
                            .size(44.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Brush.linearGradient(listOf(Color(0xFFD97706), Color(0xFFF59E0B)))),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Outlined.WorkspacePremium, null, tint = Color.White, modifier = Modifier.size(24.dp))
                    }
                    Spacer(Modifier.size(12.dp))
                    Column(Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("MaMEPF Pro & Bản quyền", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Pill("Mới", WarningColor)
                        }
                        Text(
                            "Gói dịch vụ, quyền hạn, chính sách bảo mật & hỗ trợ",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(top = 2.dp),
                        )
                    }
                    Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}
}

@Composable
private fun DisciplineCard(
    discipline: Discipline,
    count: Int,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val color = discipline.themeColor()
    Card(
        modifier = modifier.clickable { onClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
    ) {
        Row(
            Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(color.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(discipline.icon, null, tint = color, modifier = Modifier.size(22.dp))
            }
            Spacer(Modifier.size(10.dp))
            Column {
                Text(discipline.label, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                Text("$count công cụ", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun ToolListScreen(
    tools: List<Tool>,
    discipline: Discipline,
    favorites: FavoriteTools,
    onSelectDiscipline: (Discipline) -> Unit,
    onOpen: (Tool) -> Unit,
) {
    var query by rememberSaveable(discipline) { mutableStateOf("") }
    val q = query.trim().lowercase()
    val items = tools.filter { it.discipline == discipline && (q.isEmpty() || "${it.nameVi} ${it.standard}".lowercase().contains(q)) }

    Column(Modifier.fillMaxSize()) {
        Header()
        Row(Modifier.padding(horizontal = 20.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(discipline.icon, null, tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.size(8.dp))
            Text(discipline.label, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Text("  · ${items.size} công cụ", fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (discipline == Discipline.ELECTRICAL || discipline == Discipline.SOLAR) {
            Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(Discipline.ELECTRICAL, Discipline.SOLAR).forEach { d ->
                    FilterChip(
                        selected = d == discipline,
                        onClick = { if (d != discipline) onSelectDiscipline(d) },
                        label = { Text(d.label) },
                        leadingIcon = { Icon(d.icon, null, Modifier.size(18.dp)) },
                    )
                }
            }
        }
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Tìm công cụ…") },
            leadingIcon = { Icon(Icons.Outlined.Search, null) },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        )
        LazyColumn(
            modifier = Modifier.fillMaxWidth().weight(1f),
            contentPadding = PaddingValues(bottom = 16.dp),
        ) {
            if (items.isEmpty()) {
                item { Text("Không tìm thấy công cụ phù hợp.", modifier = Modifier.padding(24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant) }
            } else {
                item {
                    ToolCard(Modifier.padding(horizontal = 16.dp)) {
                        items.forEachIndexed { i, tool ->
                            if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                            ToolRow(tool, showDiscipline = false, favorites, onOpen)
                        }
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
private fun ToolRow(tool: Tool, showDiscipline: Boolean, favorites: FavoriteTools, onOpen: (Tool) -> Unit) {
    val ready = tool.route != null
    val discColor = tool.discipline.themeColor()
    Row(
        Modifier.fillMaxWidth().clickable(enabled = ready) { onOpen(tool) }.padding(start = 12.dp, end = 4.dp, top = 10.dp, bottom = 10.dp).height(44.dp + 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(40.dp).background(discColor.copy(alpha = 0.16f), RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) { Icon(tool.discipline.icon, null, tint = discColor, modifier = Modifier.size(20.dp)) }
        Spacer(Modifier.size(12.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    tool.nameVi, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    color = if (ready) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f, fill = false),
                )
                if (tool.tcvn) Pill("TCVN", SuccessColor)
                if (!ready) Pill("Sắp có", MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Text(
                if (showDiscipline) "${tool.discipline.label} · ${tool.standard}" else tool.standard,
                fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
        }
        if (ready) FavoriteButton(favorites, tool.id)
    }
}

/** Star that pins a tool to Home or unpins it. */
@Composable
fun FavoriteButton(favorites: FavoriteTools, toolId: String) {
    val on = favorites.contains(toolId)
    IconButton(onClick = { favorites.toggle(toolId) }) {
        Icon(
            if (on) Icons.Filled.Star else Icons.Outlined.StarOutline,
            contentDescription = if (on) "Bỏ khỏi công cụ ưa thích" else "Thêm vào công cụ ưa thích",
            tint = if (on) WarningColor else MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
fun Pill(text: String, color: Color) {
    Surface(color = color.copy(alpha = 0.14f), shape = RoundedCornerShape(50), modifier = Modifier.padding(start = 8.dp)) {
        Text(text, color = color, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), maxLines = 1)
    }
}
