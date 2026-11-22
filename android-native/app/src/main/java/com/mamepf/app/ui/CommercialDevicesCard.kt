package com.mamepf.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun CommercialDevicesCard(
    cableSizeMm2: Double?,
    phases: Int,
    breakerRatingA: Double?,
    modifier: Modifier = Modifier,
) {
    val size = cableSizeMm2 ?: 4.0
    val rating = breakerRatingA ?: 32.0

    // Cadivi specs
    val cableModel = if (phases == 1) "Cadivi CV 1x${formatMm2(size)} mm² - 0.6/1kV" else "Cadivi CXV 4x${formatMm2(size)} mm² - 0.6/1kV"
    val outerDiaMm = when {
        size <= 2.5 -> "12.5"
        size <= 4.0 -> "14.0"
        size <= 6.0 -> "15.6"
        size <= 10.0 -> "18.2"
        size <= 16.0 -> "20.8"
        size <= 25.0 -> "25.0"
        size <= 35.0 -> "27.5"
        size <= 50.0 -> "31.5"
        size <= 70.0 -> "36.0"
        size <= 95.0 -> "41.5"
        size <= 120.0 -> "45.5"
        else -> "56.0"
    }
    val conduitMm = when {
        size <= 2.5 -> "Ø20"
        size <= 6.0 -> "Ø25"
        size <= 16.0 -> "Ø32"
        size <= 25.0 -> "Ø40"
        size <= 50.0 -> "Ø50"
        size <= 70.0 -> "Ø65"
        size <= 120.0 -> "Ø80"
        else -> "Ø100"
    }

    // Schneider Breaker specs
    val pole = if (phases == 1) "1P/2P" else "3P/4P"
    val breakerModel = when {
        rating <= 63.0 -> "Schneider Acti9 iC60N $pole ${rating.toInt()}A (6 kA)"
        rating <= 100.0 -> "Schneider EasyPact EZC100N $pole ${rating.toInt()}A (15 kA)"
        rating <= 250.0 -> "Schneider ComPact NSX250F $pole ${rating.toInt()}A (36 kA)"
        rating <= 630.0 -> "Schneider ComPact NSX630F $pole ${rating.toInt()}A (36 kA)"
        else -> "Schneider MasterPact MTZ1 $pole ${rating.toInt()}A (65 kA)"
    }

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerHigh),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.Inventory2, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text(
                    "QUY CÁCH THƯƠNG MẠI (CADIVI & SCHNEIDER)",
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.primary,
                    letterSpacing = 0.5.sp,
                )
            }

            Spacer(Modifier.height(12.dp))

            // Cable row
            Column {
                Text("Cáp điện thương phẩm khuyến nghị:", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(cableModel, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface)
                Spacer(Modifier.height(2.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    Text("Đường kính ngoài: ~$outerDiaMm mm", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Ống luồn gợi ý: $conduitMm", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
                }
            }

            HorizontalDivider(Modifier.padding(vertical = 10.dp), color = MaterialTheme.colorScheme.outlineVariant)

            // Breaker row
            Column {
                Text("Aptomat / Thiết bị bảo vệ khuyến nghị:", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(breakerModel, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface)
                Spacer(Modifier.height(2.dp))
                Text("Đặc tính đường cong: C (Chiếu sáng / Động lực nhẹ), IEC/EN 60947-2 & TCVN", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

private fun formatMm2(size: Double): String {
    return if (size % 1.0 == 0.0) size.toInt().toString() else size.toString()
}
