package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import coil3.request.ImageRequest
import com.tinymuseum.app.R
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.VideoPlayer
import java.io.File

/** Tam ekran: fotoğrafta iki parmakla yakınlaştırma, videoda oynatma. */
@Composable
fun ViewerScreen(memoryId: String, index: Int, onBack: () -> Unit) {
    val item = LocalMuseum.current.memoryById[memoryId]
    val store = LocalApp.current.media
    val media = item?.media.orEmpty().filter { it.kind != MediaKind.AUDIO }
    if (item == null || media.isEmpty()) {
        LaunchedEffect(Unit) { onBack() }
        return
    }
    val pager = rememberPagerState(index.coerceIn(media.indices)) { media.size }
    var zoomed by remember { mutableStateOf(false) }
    Box(Modifier.fillMaxSize().background(Color(0xFF0E0C0A))) {
        HorizontalPager(pager, Modifier.fillMaxSize(), userScrollEnabled = !zoomed, key = { media[it].id }) { page ->
            val m = media[page]
            val active = pager.settledPage == page
            if (m.kind == MediaKind.VIDEO) VideoPlayer(store.resolve(m.file), Modifier.fillMaxSize().safeDrawingPadding(), active)
            else ZoomableImage(store.resolve(m.displayFile), item.memory.title, active) { if (active) zoomed = it }
        }
        if (!zoomed) Row(Modifier.fillMaxWidth().background(Color(0x66000000)).systemBarsPadding().padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onBack) { Ic(R.drawable.ic_close, stringResource(R.string.back), tint = Color.White) }
            Text(item.memory.title, Modifier.weight(1f), color = Color.White, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (media.size > 1) Text("${pager.currentPage + 1}/${media.size}", Modifier.padding(end = 16.dp), color = Color.White)
        }
    }
}

@Composable
private fun ZoomableImage(file: File, description: String, active: Boolean, onZoom: (Boolean) -> Unit) {
    var scale by remember { mutableFloatStateOf(1f) }
    var offset by remember { mutableStateOf(Offset.Zero) }
    var box by remember { mutableStateOf(IntSize.Zero) }
    fun apply(newScale: Float, pan: Offset) {
        scale = newScale.coerceIn(1f, 6f)
        val mx = box.width * (scale - 1) / 2
        val my = box.height * (scale - 1) / 2
        offset = Offset((offset.x + pan.x).coerceIn(-mx, mx), (offset.y + pan.y).coerceIn(-my, my))
        onZoom(scale > 1.01f)
    }
    LaunchedEffect(active) { if (!active) { scale = 1f; offset = Offset.Zero } }
    Box(
        Modifier.fillMaxSize().onSizeChanged { box = it }
            .pointerInput(Unit) { detectTapGestures(onDoubleTap = { if (scale > 1.01f) { offset = Offset.Zero; apply(1f, Offset.Zero) } else apply(2.5f, Offset.Zero) }) }
            .pointerInput(Unit) {
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false)
                    do {
                        val event = awaitPointerEvent()
                        val fingers = event.changes.count { it.pressed }
                        // Tek parmak ve yakınlaştırma yoksa olay sayfa kaydırmaya bırakılır.
                        if (fingers > 1 || scale > 1.01f) {
                            apply(scale * event.calculateZoom(), event.calculatePan())
                            event.changes.forEach { if (it.positionChanged()) it.consume() }
                        }
                    } while (event.changes.any { it.pressed })
                }
            },
    ) {
        AsyncImage(
            ImageRequest.Builder(LocalContext.current).data(file).size(3072).build(), description,
            Modifier.fillMaxSize().graphicsLayer { scaleX = scale; scaleY = scale; translationX = offset.x; translationY = offset.y },
            contentScale = ContentScale.Fit,
        )
    }
}
