package com.mamepf.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.Cable
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Power
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale

@Composable
fun SingleLineDiagram(
    voltageV: Double,
    phases: Int,
    loadKw: Double,
    designCurrentA: Double,
    breakerRatingA: Double?,
    cableSizeMm2: Double?,
    cableLengthM: Double,
    voltageDropPct: Double?,
    voltageDropLimitPct: Double = 5.0,
    isOverload: Boolean = false,
    isVoltageDropPass: Boolean = true,
    modifier: Modifier = Modifier,
) {
    val cbOk = !isOverload
    val cbColor = if (cbOk) SuccessColor else DangerColor
    val cableColor = if (isVoltageDropPass) SuccessColor else DangerColor
    val sourceColor = Color(0xFF3B82F6) // Blue
    val loadColor = ElectricalColor    // Amber

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
    ) {
        Column(Modifier.padding(16.dp)) {
            // Header bar
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "SƠ ĐỒ NGUYÊN LÝ ĐƠN TUYẾN (SLD)",
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.primary,
                    letterSpacing = 0.5.sp,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Box(Modifier.size(8.dp).clip(CircleShape).background(SuccessColor))
                        Text("Đạt", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Box(Modifier.size(8.dp).clip(CircleShape).background(DangerColor))
                        Text("Không đạt", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }

            Spacer(Modifier.height(14.dp))

            // Schematic flow (horizontal scrollable)
            Row(
                Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // 1. NGUỒN CẤP (Busbar)
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier
                            .height(64.dp)
                            .width(8.dp)
                            .clip(RoundedCornerShape(4.dp))
                            .background(sourceColor),
                    )
                    Spacer(Modifier.height(6.dp))
                    Text("NGUỒN CẤP", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Text("${voltageV.toInt()}V · ${phases}P", fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }

                ConnectionLine()

                // 2. APTOMAT (CB)
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier
                            .size(68.dp, 64.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surface)
                            .border(2.dp, cbColor, RoundedCornerShape(12.dp))
                            .padding(4.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(Icons.Outlined.Shield, null, tint = cbColor, modifier = Modifier.size(20.dp))
                            Text(
                                "CB ${breakerRatingA?.toInt() ?: "--"}A",
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = cbColor,
                            )
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text(if (cbOk) "Ib ≤ In ≤ Iz" else "Quá tải", fontSize = 10.sp, fontWeight = FontWeight.Medium, color = cbColor)
                    Text("Bảo vệ quá tải", fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }

                ConnectionLine()

                // 3. TUYẾN CÁP (Cable Run)
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier
                            .width(110.dp)
                            .height(64.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surface)
                            .border(2.dp, cableColor, RoundedCornerShape(12.dp))
                            .padding(6.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Icon(Icons.Outlined.Cable, null, tint = cableColor, modifier = Modifier.size(16.dp))
                                Text(
                                    "${formatSize(cableSizeMm2)} mm²",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    color = cableColor,
                                )
                            }
                            Text("L = ${cableLengthM.toInt()} m", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurface)
                            Text(
                                "ΔU ${String.format(Locale.US, "%.2f", voltageDropPct ?: 0.0)}%",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = cableColor,
                            )
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("Cu / XLPE", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Text("≤ ${voltageDropLimitPct.toInt()}% sụt áp", fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }

                ConnectionLine()

                // 4. PHỤ TẢI (Load)
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier
                            .size(68.dp, 64.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.surface)
                            .border(2.dp, loadColor, CircleShape)
                            .padding(4.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(Icons.Outlined.Power, null, tint = loadColor, modifier = Modifier.size(18.dp))
                            Text(
                                "${String.format(Locale.US, "%.1f", loadKw)} kW",
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = loadColor,
                            )
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("PHỤ TẢI", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Text("Ib = ${String.format(Locale.US, "%.1f", designCurrentA)} A", fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable
private fun ConnectionLine() {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 4.dp)) {
        Box(
            Modifier
                .width(20.dp)
                .height(2.dp)
                .background(MaterialTheme.colorScheme.outlineVariant),
        )
        Icon(
            Icons.AutoMirrored.Outlined.ArrowForward,
            null,
            tint = MaterialTheme.colorScheme.outline,
            modifier = Modifier.size(12.dp),
        )
    }
}

private fun formatSize(size: Double?): String {
    if (size == null) return "--"
    return if (size % 1.0 == 0.0) size.toInt().toString() else String.format(Locale.US, "%.1f", size)
}
