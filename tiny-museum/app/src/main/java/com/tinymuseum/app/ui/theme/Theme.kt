package com.tinymuseum.app.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import com.tinymuseum.app.R
import com.tinymuseum.app.data.ThemeMode

val Serif = FontFamily(
    Font(R.font.cormorant_medium, FontWeight.Medium),
    Font(R.font.cormorant_bold, FontWeight.Bold),
    Font(R.font.cormorant_italic, FontWeight.Medium, FontStyle.Italic),
)
val Sans = FontFamily(
    Font(R.font.figtree_regular, FontWeight.Normal),
    Font(R.font.figtree_semibold, FontWeight.SemiBold),
)

private val Light = lightColorScheme(
    primary = Color(0xFF7A5539), onPrimary = Color(0xFFFFFBF5),
    primaryContainer = Color(0xFFEBDCC8), onPrimaryContainer = Color(0xFF3D2817),
    secondary = Color(0xFF6D6154), onSecondary = Color.White,
    secondaryContainer = Color(0xFFEFE6D8), onSecondaryContainer = Color(0xFF3B3228),
    tertiary = Color(0xFF6B5185), onTertiary = Color.White,
    tertiaryContainer = Color(0xFFF1E9F5), onTertiaryContainer = Color(0xFF3B2A4C),
    background = Color(0xFFFAF6EF), onBackground = Color(0xFF2B241D),
    surface = Color(0xFFFAF6EF), onSurface = Color(0xFF2B241D),
    surfaceVariant = Color(0xFFEFE7DA), onSurfaceVariant = Color(0xFF62574A),
    surfaceContainerLowest = Color(0xFFFFFFFF), surfaceContainerLow = Color(0xFFFFFCF7),
    surfaceContainer = Color(0xFFF5EFE5), surfaceContainerHigh = Color(0xFFF1E9DC), surfaceContainerHighest = Color(0xFFEBE2D3),
    outline = Color(0xFF8E8172), outlineVariant = Color(0xFFDDD1C0),
    error = Color(0xFFA23B32), onError = Color.White, errorContainer = Color(0xFFF8E0DB), onErrorContainer = Color(0xFF5C1A14),
)

private val Dark = darkColorScheme(
    primary = Color(0xFFDDB894), onPrimary = Color(0xFF3D2817),
    primaryContainer = Color(0xFF553C28), onPrimaryContainer = Color(0xFFF5E2CC),
    secondary = Color(0xFFCFC2B1), onSecondary = Color(0xFF362E24),
    secondaryContainer = Color(0xFF3A332B), onSecondaryContainer = Color(0xFFEBDFCF),
    tertiary = Color(0xFFD3BDE3), onTertiary = Color(0xFF3B2A4C),
    tertiaryContainer = Color(0xFF483859), onTertiaryContainer = Color(0xFFF0E4F8),
    background = Color(0xFF1A1714), onBackground = Color(0xFFEDE5DA),
    surface = Color(0xFF1A1714), onSurface = Color(0xFFEDE5DA),
    surfaceVariant = Color(0xFF3A332B), onSurfaceVariant = Color(0xFFCABDAC),
    surfaceContainerLowest = Color(0xFF13110E), surfaceContainerLow = Color(0xFF221E1A),
    surfaceContainer = Color(0xFF272320), surfaceContainerHigh = Color(0xFF312C27), surfaceContainerHighest = Color(0xFF3C3630),
    outline = Color(0xFF988B7B), outlineVariant = Color(0xFF494138),
    error = Color(0xFFF0B2A8), onError = Color(0xFF5C1A14), errorContainer = Color(0xFF7A2A22), onErrorContainer = Color(0xFFF8E0DB),
)

private fun serif(size: Int, line: Int, weight: FontWeight = FontWeight.Bold) =
    // lnum: bu yazı tipinin eski usul rakamlarında 1, I gibi görünür; düz rakamlar kullanılır.
    TextStyle(fontFamily = Serif, fontWeight = weight, fontSize = size.sp, lineHeight = line.sp, fontFeatureSettings = "lnum")

private fun sans(size: Int, line: Int, weight: FontWeight = FontWeight.Normal, spacing: Double = 0.0) =
    TextStyle(fontFamily = Sans, fontWeight = weight, fontSize = size.sp, lineHeight = line.sp, letterSpacing = spacing.sp)

private val Type = Typography(
    displayLarge = serif(52, 54), displayMedium = serif(44, 46), displaySmall = serif(36, 40),
    headlineLarge = serif(32, 36), headlineMedium = serif(28, 32), headlineSmall = serif(25, 29),
    titleLarge = serif(23, 27), titleMedium = sans(16, 22, FontWeight.SemiBold), titleSmall = sans(14, 19, FontWeight.SemiBold),
    bodyLarge = sans(16, 24), bodyMedium = sans(14, 20), bodySmall = sans(12, 17),
    labelLarge = sans(14, 19, FontWeight.SemiBold), labelMedium = sans(12, 16, FontWeight.SemiBold), labelSmall = sans(11, 15, FontWeight.SemiBold, 0.3),
)

val LocalDarkTheme = staticCompositionLocalOf { false }

/** Çocuğun renklerinin açık/koyu temaya uyarlanmış hâli. */
data class ChildTint(val main: Color, val strong: Color, val onStrong: Color, val soft: Color, val accent: Color)

@Composable
fun childTint(key: String?): ChildTint {
    val p = ChildPalette.of(key)
    return if (LocalDarkTheme.current) ChildTint(
        main = p.main.copy(alpha = 0.55f).compositeOver(Dark.surface),
        strong = p.main, onStrong = Color(0xFF231E19),
        soft = p.main.copy(alpha = 0.16f).compositeOver(Dark.surface),
        accent = p.accent.copy(alpha = 0.4f).compositeOver(Dark.surface),
    ) else ChildTint(p.main, p.deep, Color.White, p.soft, p.accent)
}

@Composable
fun MuseumTheme(mode: ThemeMode = ThemeMode.SYSTEM, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val view = LocalView.current
    SideEffect {
        (view.context as? Activity)?.window?.let {
            WindowCompat.getInsetsController(it, view).apply {
                isAppearanceLightStatusBars = !dark
                isAppearanceLightNavigationBars = !dark
            }
        }
    }
    CompositionLocalProvider(LocalDarkTheme provides dark) {
        MaterialTheme(
            colorScheme = if (dark) Dark else Light,
            typography = Type,
            shapes = Shapes(
                extraSmall = RoundedCornerShape(6.dp), small = RoundedCornerShape(10.dp), medium = RoundedCornerShape(16.dp),
                large = RoundedCornerShape(22.dp), extraLarge = RoundedCornerShape(28.dp),
            ),
            content = content,
        )
    }
}
