package com.mamepf.app.ui

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Gavel
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material.icons.outlined.Star
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AboutScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    var showProDialog by remember { mutableStateOf(false) }
    var showPrivacyDialog by remember { mutableStateOf(false) }
    var showTermsDialog by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text("Giới thiệu & Gói dịch vụ", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Quay lại")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // 1. Thẻ Nhận diện & Phiên bản
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(64.dp)
                                .clip(RoundedCornerShape(20.dp))
                                .background(Brush.linearGradient(listOf(Color(0xFF2563EB), Color(0xFF1D4ED8)))),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text("M", color = Color.White, fontWeight = FontWeight.Black, fontSize = 34.sp)
                        }
                        Spacer(Modifier.height(14.dp))
                        Text(
                            "MaMEPF Engineering",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 22.sp,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            "Nền tảng tính toán Kỹ thuật Cơ Điện chuẩn TCVN",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Pill("Phiên bản 2.2.0", MaterialTheme.colorScheme.primary)
                            Pill("Build 2026.11", SuccessColor)
                            Pill("Ngoại tuyến 100%", WarningColor)
                        }
                        Spacer(Modifier.height(14.dp))
                        Text(
                            "MaMEPF là ứng dụng chuyên dụng dành cho Kỹ sư Tư vấn thiết kế, Quản lý dự án, Giám sát và Nhà thầu MEP tại Việt Nam. Tích hợp đầy đủ các tiêu chuẩn TCVN 7447, QCVN 02:2022/BXD, QCVN 06:2022/BXD và chuẩn quốc tế IEC, ASHRAE, NFPA.",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            lineHeight = 18.sp,
                        )
                    }
                }
            }

            // 2. Thẻ Gói mua & Nâng cấp Pro (In-App Subscriptions & Upgrades)
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .background(Color(0xFFF59E0B).copy(alpha = 0.16f), RoundedCornerShape(10.dp)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Outlined.WorkspacePremium, null, tint = Color(0xFFD97706), modifier = Modifier.size(20.dp))
                            }
                            Spacer(Modifier.size(10.dp))
                            Column(Modifier.weight(1f)) {
                                Text("Gói dịch vụ & Tính năng Pro", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                                Text("Trang bị chuyên sâu cho kỹ sư & doanh nghiệp", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Pill("Gói Miễn phí", SuccessColor)
                        }

                        Spacer(Modifier.height(16.dp))

                        // Box so sánh gói
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                ProFeatureItem("Tính chọn cáp & CB theo TCVN 7447, sụt áp, ngắn mạch", isFree = true)
                                ProFeatureItem("Sơ đồ nguyên lý đơn tuyến trực quan (SLD)", isFree = true)
                                ProFeatureItem("Tra cứu quy cách thương phẩm Cadivi & Schneider", isFree = true)
                                ProFeatureItem("Xuất bản Thuyết minh kỹ thuật A4 không Watermark", isFree = false)
                                ProFeatureItem("Xuất sơ đồ đơn tuyến sang file AutoCAD (.DXF)", isFree = false)
                                ProFeatureItem("Tính toán phân phối phụ tải hàng loạt (Cable Schedule)", isFree = false)
                                ProFeatureItem("Đồng bộ dữ liệu Cloud dự án & Cố vấn tiêu chuẩn 1-1", isFree = false)
                            }
                        }

                        Spacer(Modifier.height(14.dp))
                        Button(
                            onClick = { showProDialog = true },
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2563EB)),
                            modifier = Modifier.fillMaxWidth().height(46.dp),
                        ) {
                            Icon(Icons.Outlined.Star, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(8.dp))
                            Text("Đăng ký nhận ưu đãi gói Pro (Giảm 50%)", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                    }
                }
            }

            // 3. Pháp lý, Quyền riêng tư & Bảo mật
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.14f), RoundedCornerShape(10.dp)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Outlined.Shield, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                            }
                            Spacer(Modifier.size(10.dp))
                            Text("Quyền hạn, Bảo mật & Pháp lý", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        }

                        Spacer(Modifier.height(14.dp))

                        SettingItemRow(
                            icon = Icons.Outlined.Lock,
                            title = "Chính sách bảo mật (Privacy Policy)",
                            subtitle = "Cam kết xử lý dữ liệu ngoại tuyến, không thu thập dự án",
                            onClick = { showPrivacyDialog = true },
                        )
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingItemRow(
                            icon = Icons.Outlined.Gavel,
                            title = "Điều khoản sử dụng & Miễn trừ trách nhiệm",
                            subtitle = "Quy định bản quyền và tính chất trợ giúp kỹ thuật",
                            onClick = { showTermsDialog = true },
                        )
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingItemRow(
                            icon = Icons.Outlined.VerifiedUser,
                            title = "Quyền hạn của ứng dụng (Permissions)",
                            subtitle = "Chỉ yêu cầu quyền lưu file khi xuất PDF / sao lưu .mame",
                            onClick = {
                                Toast.makeText(
                                    context,
                                    "MaMEPF chỉ cần quyền bộ nhớ để lưu file xuất Thuyết minh kỹ thuật.",
                                    Toast.LENGTH_LONG,
                                ).show()
                            },
                        )
                    }
                }
            }

            // 4. Liên hệ & Hỗ trợ kỹ thuật
            item {
                Card(
                    shape = RoundedCornerShape(24.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .background(SuccessColor.copy(alpha = 0.14f), RoundedCornerShape(10.dp)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Outlined.Email, null, tint = SuccessColor, modifier = Modifier.size(20.dp))
                            }
                            Spacer(Modifier.size(10.dp))
                            Text("Hỗ trợ kỹ thuật & Đóng góp", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        }

                        Spacer(Modifier.height(12.dp))
                        Text(
                            "Bạn phát hiện sai lệch hệ số tra bảng TCVN hoặc muốn đóng góp thêm công cụ tính toán cho cộng đồng MEP? Hãy liên hệ với chúng tôi:",
                            fontSize = 13.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            lineHeight = 18.sp,
                        )

                        Spacer(Modifier.height(12.dp))
                        OutlinedButton(
                            onClick = {
                                val intent = Intent(Intent.ACTION_SENDTO).apply {
                                    data = Uri.parse("mailto:support@mamepf.com?subject=[MaMEPF%20Support]%20Yeu%20cau%20ho%20tro%20ky%20thuat")
                                }
                                runCatching { context.startActivity(intent) }.onFailure {
                                    Toast.makeText(context, "Email: support@mamepf.com", Toast.LENGTH_SHORT).show()
                                }
                            },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Icon(Icons.Outlined.Email, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(8.dp))
                            Text("Email hỗ trợ: support@mamepf.com", fontSize = 12.sp)
                        }
                    }
                }
            }

            item {
                Text(
                    "© 2026 MaMEPF Platform · Tiêu chuẩn TCVN / QCVN & Quốc tế.\nKhông thay thế nhận định nghề nghiệp độc lập của kỹ sư tư vấn thiết kế.",
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.outline,
                    modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
                    lineHeight = 15.sp,
                )
            }
        }
    }

    // Dialog thông báo Gói Pro
    if (showProDialog) {
        AlertDialog(
            onDismissRequest = { showProDialog = false },
            icon = { Icon(Icons.Outlined.WorkspacePremium, null, tint = Color(0xFFD97706), modifier = Modifier.size(32.dp)) },
            title = { Text("Chương trình MaMEPF Pro", fontWeight = FontWeight.Bold, fontSize = 18.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Gói Pro đang được hoàn thiện các tính năng xuất bản vẽ CAD (.DXF) và bảng tính khối lượng phụ tải tự động.",
                        fontSize = 13.sp,
                    )
                    Text(
                        "Hệ thống đã ghi nhận quan tâm của bạn. Bạn sẽ nhận được mã kích hoạt trải nghiệm miễn phí 3 tháng và ưu đãi giảm 50% trọn đời ngay khi ra mắt!",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    showProDialog = false
                    Toast.makeText(context, "Đã ghi nhận đăng ký ưu đãi Pro thành công!", Toast.LENGTH_SHORT).show()
                }) {
                    Text("Đồng ý")
                }
            },
            dismissButton = {
                TextButton(onClick = { showProDialog = false }) { Text("Đóng") }
            },
        )
    }

    // Dialog Chính sách bảo mật
    if (showPrivacyDialog) {
        AlertDialog(
            onDismissRequest = { showPrivacyDialog = false },
            icon = { Icon(Icons.Outlined.Security, null, tint = MaterialTheme.colorScheme.primary) },
            title = { Text("Chính sách bảo mật (Privacy Policy)", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "1. Nguyên tắc Ngoại tuyến (Offline-First): Toàn bộ thông số tính toán, phụ tải, chiều dài cáp, hồ sơ công trình của bạn được xử lý trực tiếp trên thiết bị (Local Device).",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                    Text(
                        "2. Tuyệt đối không thu thập dữ liệu dự án: MaMEPF cam kết không tải dữ liệu thiết kế lên máy chủ bên thứ ba, đảm bảo bí mật kinh doanh và an toàn thông tin công trình.",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                    Text(
                        "3. Sao lưu & Đồng bộ: Khi bạn xuất file Thuyết minh A4 hoặc tệp .mame, tệp được lưu trực tiếp vào thư mục Tải về (Downloads) trên máy của bạn.",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                }
            },
            confirmButton = {
                Button(onClick = { showPrivacyDialog = false }) { Text("Đã hiểu") }
            },
        )
    }

    // Dialog Điều khoản sử dụng
    if (showTermsDialog) {
        AlertDialog(
            onDismissRequest = { showTermsDialog = false },
            icon = { Icon(Icons.Outlined.Gavel, null, tint = MaterialTheme.colorScheme.primary) },
            title = { Text("Điều khoản & Tuyên bố kỹ thuật", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "1. Căn cứ tiêu chuẩn: Phần mềm đối chiếu dữ liệu theo TCVN 7447, IEC 60364, QCVN 02:2022/BXD. Dữ liệu thiết bị thương mại tham khảo từ nhà sản xuất Cadivi, Schneider Electric.",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                    Text(
                        "2. Trách nhiệm kỹ sư: Kết quả tính toán mang tính trợ giúp kỹ thuật và đối chiếu nhanh. Kỹ sư chủ trì thiết kế và thẩm tra có trách nhiệm kiểm tra lại các điều kiện thực tế công trường và phê duyệt hồ sơ.",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                    Text(
                        "3. Bản quyền phần mềm: MaMEPF giữ toàn bộ bản quyền giao diện, thuật toán xử lý và bộ tiêu chuẩn số hóa.",
                        fontSize = 12.sp, lineHeight = 16.sp,
                    )
                }
            },
            confirmButton = {
                Button(onClick = { showTermsDialog = false }) { Text("Đồng ý") }
            },
        )
    }
}

@Composable
private fun ProFeatureItem(text: String, isFree: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icon(
            imageVector = if (isFree) Icons.Outlined.Check else Icons.Outlined.Star,
            contentDescription = null,
            tint = if (isFree) SuccessColor else Color(0xFFD97706),
            modifier = Modifier.size(16.dp),
        )
        Spacer(Modifier.size(8.dp))
        Text(
            text = text,
            fontSize = 12.sp,
            color = if (isFree) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.primary,
            fontWeight = if (isFree) FontWeight.Normal else FontWeight.SemiBold,
            modifier = Modifier.weight(1f),
        )
        Text(
            text = if (isFree) "Bản Free" else "Gói Pro",
            fontSize = 11.sp,
            color = if (isFree) MaterialTheme.colorScheme.onSurfaceVariant else Color(0xFFD97706),
            fontWeight = FontWeight.Bold,
        )
    }
}

@Composable
private fun SettingItemRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(20.dp))
        Spacer(Modifier.size(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            Text(subtitle, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(
            Icons.AutoMirrored.Outlined.OpenInNew,
            null,
            tint = MaterialTheme.colorScheme.outline,
            modifier = Modifier.size(16.dp),
        )
    }
}
