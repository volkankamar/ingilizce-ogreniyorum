package com.tinymuseum.app.ui.components

import androidx.annotation.StringRes
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImagePainter
import coil3.compose.rememberAsyncImagePainter
import coil3.request.ImageRequest
import coil3.size.Precision
import com.tinymuseum.app.R
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.domain.ageText
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.ui.theme.ChildPalette
import java.io.File
import kotlin.math.min

enum class GalleryTheme(@param:StringRes val label: Int, val frame: FrameStyle, val onWall: Color) {
    MODERN(R.string.gallery_modern, FrameStyle(Color(0xFF242424), 7.dp, 24.dp, Color.White), Color(0xFF2C2A28)),
    CLASSIC(R.string.gallery_classic, FrameStyle(Color(0xFF7A4E2D), 24.dp, 14.dp, Color(0xFFFBF4E6), ornate = true), Color(0xFFF3E7D0)),
    MINIMAL(R.string.gallery_minimal, FrameStyle(Color(0xFFF7F5F1), 8.dp, 30.dp, Color.White), Color(0xFF3A3632)),
    PASTEL(R.string.gallery_pastel, FrameStyle(Color(0xFFD1AE84), 14.dp, 18.dp, Color(0xFFFFFDF9), grain = true), Color(0xFF4A3F38)),
    YEARLY(R.string.gallery_yearly, FrameStyle(Color(0xFF9A6E48), 14.dp, 20.dp, Color(0xFFFFFCF5), grain = true), Color(0xFF4B3A2A)),
    ;

    companion object { fun of(name: String?) = entries.find { it.name == name } ?: MODERN }
}

data class FrameStyle(val color: Color, val width: Dp, val mat: Dp, val matColor: Color, val ornate: Boolean = false, val grain: Boolean = false)

/** Köşeleri gönyeli, ışığı sol üstten alan çerçeve çizimi. */
private fun DrawScope.frame(style: FrameStyle, t: Float) {
    val w = size.width
    val h = size.height
    fun quad(a: Offset, b: Offset, c: Offset, d: Offset) = Path().apply { moveTo(a.x, a.y); listOf(b, c, d).forEach { lineTo(it.x, it.y) }; close() }
    val tl = Offset.Zero; val tr = Offset(w, 0f); val br = Offset(w, h); val bl = Offset(0f, h)
    val itl = Offset(t, t); val itr = Offset(w - t, t); val ibr = Offset(w - t, h - t); val ibl = Offset(t, h - t)
    val c = style.color
    val sides = listOf(
        quad(tl, tr, itr, itl) to Brush.verticalGradient(listOf(lerp(c, Color.White, 0.28f), c), 0f, t),
        quad(tl, itl, ibl, bl) to Brush.horizontalGradient(listOf(lerp(c, Color.White, 0.16f), lerp(c, Color.Black, 0.06f)), 0f, t),
        quad(tr, br, ibr, itr) to Brush.horizontalGradient(listOf(lerp(c, Color.Black, 0.08f), lerp(c, Color.Black, 0.26f)), w - t, w),
        quad(bl, ibl, ibr, br) to Brush.verticalGradient(listOf(lerp(c, Color.Black, 0.1f), lerp(c, Color.Black, 0.32f)), h - t, h),
    )
    sides.forEachIndexed { i, (path, brush) ->
        drawPath(path, brush)
        if (style.grain || style.ornate) clipPath(path) {
            val horizontal = i == 0 || i == 3
            for (k in 1..4) {
                val o = t * k / 5f + (if (i > 1) (if (horizontal) h - t else w - t) else 0f)
                val line = if (horizontal) Path().apply { moveTo(0f, o); cubicTo(w * 0.3f, o + t * 0.09f, w * 0.6f, o - t * 0.09f, w, o) }
                else Path().apply { moveTo(o, 0f); cubicTo(o + t * 0.09f, h * 0.3f, o - t * 0.09f, h * 0.6f, o, h) }
                drawPath(line, Color.Black.copy(alpha = 0.09f), style = Stroke(1.2f))
            }
        }
    }
    if (style.ornate) {
        val gold = Color(0xFFC9A45C)
        fun ring(inset: Float, width: Float, color: Color) = drawRect(color, Offset(inset, inset), Size(w - 2 * inset, h - 2 * inset), style = Stroke(width))
        ring(t * 0.26f, t * 0.05f, Color.Black.copy(alpha = 0.25f))
        ring(t * 0.33f, t * 0.06f, Color.White.copy(alpha = 0.18f))
        ring(t * 0.9f, t * 0.2f, gold)
        ring(t * 0.98f, t * 0.05f, lerp(gold, Color.Black, 0.35f))
    }
}

/** Görselin oranına tam oturan çerçeve; verilen alanın ortasına sığacak şekilde küçülür. */
@Composable
fun ArtFrame(file: File, style: FrameStyle, modifier: Modifier = Modifier, scale: Float = 1f, description: String? = null, onClick: (() -> Unit)? = null) {
    val context = LocalContext.current
    BoxWithConstraints(modifier, contentAlignment = Alignment.Center) {
        val request = remember(file) { ImageRequest.Builder(context).data(file).precision(Precision.INEXACT).size(1440).build() }
        val painter = rememberAsyncImagePainter(request)
        val state by painter.state.collectAsState()
        val ratio = (state as? AsyncImagePainter.State.Success)?.painter?.intrinsicSize
            ?.takeIf { it.isSpecified && it.height > 0 }?.let { it.width / it.height } ?: 0.8f
        val border = (style.width + style.mat) * scale
        val maxW = (maxWidth - border * 2).coerceAtLeast(40.dp)
        val maxH = (maxHeight - border * 2).coerceAtLeast(40.dp)
        val w = min(maxW.value, maxH.value * ratio).dp
        Box(
            Modifier
                .size(w + border * 2, w / ratio + border * 2)
                .shadow(16.dp * scale, RectangleShape, ambientColor = Color(0x99000000), spotColor = Color(0xB3000000))
                .background(style.matColor)
                .drawBehind {
                    val t = (style.width * scale).toPx()
                    frame(style, t)
                    // Çerçevenin paspartu üzerine düşen ince gölgesi.
                    drawRect(Brush.verticalGradient(listOf(Color(0x30000000), Color.Transparent), t, t + 10.dp.toPx() * scale), Offset(t, t), Size(size.width - 2 * t, 10.dp.toPx() * scale))
                }
                .then(if (onClick != null) Modifier.clickableNoRipple(description, onClick) else Modifier)
                .padding(border),
        ) {
            Image(painter, description, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
            Canvas(Modifier.fillMaxSize()) { drawRect(Color.Black.copy(alpha = 0.14f), style = Stroke(1.dp.toPx())) }
        }
    }
}

/** Gerçek bir müze etiketi: eser adı, sanatçı, tarih, yaş, hikâye. */
@Composable
fun MuseumLabel(item: MemoryWithMedia, child: Child?, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val context = LocalContext.current
    val ink = Color(0xFF2B241D)
    val quiet = Color(0xFF6B5F52)
    Surface(onClick, modifier.widthIn(max = 340.dp).fillMaxWidth().shadow(5.dp, RectangleShape), color = Color(0xFFFFFDF8), contentColor = ink, shape = RectangleShape) {
        Column(Modifier.padding(horizontal = 18.dp, vertical = 14.dp), Arrangement.spacedBy(3.dp)) {
            Text(item.memory.title, style = MaterialTheme.typography.titleLarge, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(child?.name.orEmpty(), style = MaterialTheme.typography.titleSmall)
            Text(
                listOfNotNull(context.formatDate(item.memory.date), context.ageText(item, child)).joinToString("  ·  "),
                style = MaterialTheme.typography.bodySmall, color = quiet,
            )
            val story = item.memory.description.ifBlank { item.memory.childWords.takeIf { it.isNotBlank() }?.let { "“$it”" }.orEmpty() }
            if (story.isNotBlank()) Text(story, Modifier.padding(top = 5.dp), style = MaterialTheme.typography.bodyMedium, color = quiet, maxLines = 3, overflow = TextOverflow.Ellipsis)
        }
    }
}

/** Galeri duvarı: temaya göre duvar, süpürgelik, zemin ve spot ışığı. */
@Composable
fun GalleryWall(theme: GalleryTheme, child: Child?, modifier: Modifier = Modifier, year: String? = null) {
    val p = ChildPalette.of(child?.color)
    Box(modifier) {
        Canvas(Modifier.fillMaxSize()) {
            val floorY = size.height * 0.88f
            val (top, bottom) = when (theme) {
                GalleryTheme.MODERN -> Color(0xFFE7E4DF) to Color(0xFFD3CFC8)
                GalleryTheme.CLASSIC -> Color(0xFF47534A) to Color(0xFF36413A)
                GalleryTheme.MINIMAL -> Color(0xFFFDFCFA) to Color(0xFFF3F1ED)
                GalleryTheme.PASTEL -> p.soft to lerp(p.main, Color.White, 0.35f)
                GalleryTheme.YEARLY -> Color(0xFFF6EDDD) to Color(0xFFEADBC3)
            }
            drawRect(Brush.verticalGradient(listOf(top, bottom)), size = Size(size.width, floorY))
            if (theme == GalleryTheme.PASTEL) {
                drawCircle(p.accent.copy(alpha = 0.55f), size.width * 0.62f, Offset(size.width * 0.5f, size.height * 0.44f))
                drawRect(p.accent.copy(alpha = 0.55f), Offset(size.width * -0.12f, size.height * 0.44f), Size(size.width * 1.24f, floorY - size.height * 0.44f))
            }
            if (theme == GalleryTheme.CLASSIC) {
                // İnce şeritli duvar kâğıdı ve ahşap lambri.
                val step = 22.dp.toPx()
                var x = 0f
                while (x < size.width) { drawRect(Color.White.copy(alpha = 0.025f), Offset(x, 0f), Size(step / 2, floorY)); x += step }
                val rail = size.height * 0.78f
                drawRect(Brush.verticalGradient(listOf(Color(0xFF6E4A2E), Color(0xFF52351F)), rail, floorY), Offset(0f, rail), Size(size.width, floorY - rail))
                drawRect(Color(0xFF8A6242), Offset(0f, rail), Size(size.width, 5.dp.toPx()))
                val panel = 120.dp.toPx()
                var px = 14.dp.toPx()
                while (px < size.width) {
                    drawRect(Color.Black.copy(alpha = 0.22f), Offset(px, rail + 16.dp.toPx()), Size(panel - 20.dp.toPx(), (floorY - rail - 32.dp.toPx()).coerceAtLeast(1f)), style = Stroke(1.5.dp.toPx()))
                    px += panel
                }
            }
            val floor = when (theme) {
                GalleryTheme.MODERN -> listOf(Color(0xFFB9B4AB), Color(0xFFA19B91))
                GalleryTheme.CLASSIC -> listOf(Color(0xFF4A2F1B), Color(0xFF2F1D10))
                GalleryTheme.MINIMAL -> listOf(Color(0xFFE6E3DD), Color(0xFFDAD6CF))
                GalleryTheme.PASTEL -> listOf(Color(0xFFDCC3A1), Color(0xFFC9AB84))
                GalleryTheme.YEARLY -> listOf(Color(0xFFB98E64), Color(0xFF9A7049))
            }
            drawRect(Brush.verticalGradient(floor, floorY, size.height), Offset(0f, floorY), Size(size.width, size.height - floorY))
            drawRect((if (theme == GalleryTheme.CLASSIC) Color(0xFF7A5236) else Color.White).copy(alpha = 0.75f), Offset(0f, floorY - 7.dp.toPx()), Size(size.width, 7.dp.toPx()))
            // Yukarıdan gelen yumuşak spot ışığı.
            val glow = if (theme == GalleryTheme.CLASSIC) Color(0xFFFFE7B8).copy(alpha = 0.34f) else Color.White.copy(alpha = 0.75f)
            drawRect(Brush.radialGradient(listOf(glow, Color.Transparent), Offset(size.width / 2, size.height * 0.3f), size.width.coerceAtMost(size.height) * 0.75f), size = Size(size.width, floorY))
        }
        if (theme == GalleryTheme.YEARLY && year != null) Text(
            year, Modifier.align(Alignment.TopCenter).padding(top = 84.dp).fillMaxWidth(), textAlign = TextAlign.Center, maxLines = 1, softWrap = false,
            style = MaterialTheme.typography.displayLarge.copy(fontSize = MaterialTheme.typography.displayLarge.fontSize * 3.1f, lineHeight = MaterialTheme.typography.displayLarge.lineHeight * 3.1f),
            color = Color(0xFF9A6E48).copy(alpha = 0.16f),
        )
    }
}
