package com.tinymuseum.app.ui.theme

import androidx.annotation.StringRes
import androidx.compose.ui.graphics.Color
import com.tinymuseum.app.R

/**
 * Çocuğa özel renk ailesi.
 * [main] pastel yüzey, [deep] yazı/düğme (krem üzerinde okunaklı), [accent] eşlik eden ikinci renk.
 */
enum class ChildPalette(val key: String, @param:StringRes val label: Int, val main: Color, val deep: Color, val accent: Color, val soft: Color) {
    LILAC("lilac", R.string.color_lilac, Color(0xFFC3AED6), Color(0xFF6B5185), Color(0xFFD9C6E6), Color(0xFFF1E9F5)),
    SAGE("sage", R.string.color_sage, Color(0xFFAFC2A3), Color(0xFF4F6646), Color(0xFFB9D0DE), Color(0xFFEAF0E5)),
    BLUE("blue", R.string.color_blue, Color(0xFFA9C4D8), Color(0xFF41637C), Color(0xFFC9D8C5), Color(0xFFE7EFF5)),
    ROSE("rose", R.string.color_rose, Color(0xFFE0B4B4), Color(0xFF8A4B52), Color(0xFFEBCFC0), Color(0xFFF8EAE8)),
    SAND("sand", R.string.color_sand, Color(0xFFDCC59B), Color(0xFF7A5C2B), Color(0xFFE6D3BD), Color(0xFFF7EFDF)),
    TERRACOTTA("terracotta", R.string.color_terracotta, Color(0xFFDDA98C), Color(0xFF8B4C2F), Color(0xFFD8C4A8), Color(0xFFF8E9E0)),
    ;

    companion object {
        fun of(key: String?) = entries.find { it.key == key } ?: LILAC
    }
}
