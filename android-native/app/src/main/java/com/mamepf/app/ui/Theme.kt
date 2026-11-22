package com.mamepf.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Brand = Color(0xFF60A5FA)

private val Dark = darkColorScheme(
    primary = Brand,
    onPrimary = Color(0xFF0B1220),
    primaryContainer = Color(0xFF16233B),
    onPrimaryContainer = Color(0xFFBFD9FF),
    background = Color(0xFF0A0E17),
    onBackground = Color(0xFFE6EAF2),
    surface = Color(0xFF0A0E17),
    onSurface = Color(0xFFE6EAF2),
    surfaceVariant = Color(0xFF121826),
    onSurfaceVariant = Color(0xFF9AA4B8),
    surfaceContainer = Color(0xFF121826),
    surfaceContainerHigh = Color(0xFF182033),
    outlineVariant = Color(0xFF232C40),
    outline = Color(0xFF3A4660),
    error = Color(0xFFF87171),
)

private val Light = lightColorScheme(
    primary = Color(0xFF1D4ED8),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFDCE8FF),
    onPrimaryContainer = Color(0xFF0B2A6B),
    background = Color(0xFFF7F8FB),
    onBackground = Color(0xFF111827),
    surface = Color(0xFFF7F8FB),
    onSurface = Color(0xFF111827),
    surfaceVariant = Color.White,
    onSurfaceVariant = Color(0xFF5B6475),
    surfaceContainer = Color.White,
    surfaceContainerHigh = Color(0xFFEEF1F7),
    outlineVariant = Color(0xFFDDE2EC),
    outline = Color(0xFFB4BCCB),
)

val SuccessColor = Color(0xFF22C55E)
val WarningColor = Color(0xFFF59E0B)
val DangerColor = Color(0xFFEF4444)

// MEP Discipline Colors
val ElectricalColor = Color(0xFFD97706)
val PlumbingColor = Color(0xFF0284C7)
val MechanicalColor = Color(0xFF0D9488)
val FireColor = Color(0xFFDC2626)

@Composable
fun MaMEPFTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) Dark else Light, content = content)
}
