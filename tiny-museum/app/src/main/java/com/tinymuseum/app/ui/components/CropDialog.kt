package com.tinymuseum.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.tinymuseum.app.R
import com.tinymuseum.app.media.CropRect
import com.tinymuseum.app.ui.LocalApp
import kotlin.math.abs
import kotlin.math.min

/** Kırpma ve döndürme. Sonuç ayrı bir kopyadır; orijinal fotoğraf hep saklanır. */
@Composable
fun CropDialog(file: String, onDismiss: () -> Unit, onApply: (turns: Int, crop: CropRect) -> Unit) = Dialog(
    onDismiss, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
) {
    val store = LocalApp.current.media
    var turns by remember { mutableIntStateOf(0) }
    var crop by remember { mutableStateOf(CropRect()) }
    val bitmap by produceState<android.graphics.Bitmap?>(null, file) { value = store.load(file, 1600) }
    val shown = remember(bitmap, turns) {
        bitmap?.let {
            if (turns % 4 == 0) it else android.graphics.Bitmap.createBitmap(it, 0, 0, it.width, it.height, android.graphics.Matrix().apply { postRotate(90f * turns) }, true)
        }
    }
    Column(Modifier.fillMaxSize().background(Color(0xFF161412)).safeDrawingPadding()) {
        Row(Modifier.fillMaxWidth().padding(8.dp), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            IconButton(onDismiss) { Ic(R.drawable.ic_close, stringResource(R.string.cancel), tint = Color.White) }
            Text(stringResource(R.string.crop_title), color = Color.White, style = MaterialTheme.typography.titleLarge)
            Button({ onApply(turns, crop) }, enabled = bitmap != null) { Text(stringResource(R.string.apply)) }
        }
        BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(24.dp), Alignment.Center) {
            val image = shown
            if (image == null) CircularProgressIndicator()
            else {
                val k = min(maxWidth.value / image.width, maxHeight.value / image.height)
                Box(Modifier.size((image.width * k).dp, (image.height * k).dp)) {
                    Image(image.asImageBitmap(), null, Modifier.fillMaxSize())
                    CropOverlay(crop) { crop = it }
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(12.dp), Arrangement.SpaceEvenly, Alignment.CenterVertically) {
            IconButton({ turns = (turns + 3) % 4; crop = CropRect(crop.top, 1 - crop.right, crop.bottom, 1 - crop.left) }) { Ic(R.drawable.ic_rotate_left, stringResource(R.string.rotate_left), tint = Color.White) }
            TextButton({ turns = 0; crop = CropRect() }) { Text(stringResource(R.string.reset), color = Color.White) }
            IconButton({ turns = (turns + 1) % 4; crop = CropRect(1 - crop.bottom, crop.left, 1 - crop.top, crop.right) }) { Ic(R.drawable.ic_rotate_right, stringResource(R.string.rotate_right), tint = Color.White) }
        }
    }
}

@Composable
private fun CropOverlay(crop: CropRect, onChange: (CropRect) -> Unit) {
    val current by rememberUpdatedState(crop)
    val change by rememberUpdatedState(onChange)
    Canvas(
        Modifier.fillMaxSize().pointerInput(Unit) {
            val reach = 36.dp.toPx()
            var left = false; var top = false; var right = false; var bottom = false
            detectDragGestures(
                onDragStart = { p ->
                    val c = current
                    left = abs(p.x - c.left * size.width) < reach
                    right = !left && abs(p.x - c.right * size.width) < reach
                    top = abs(p.y - c.top * size.height) < reach
                    bottom = !top && abs(p.y - c.bottom * size.height) < reach
                },
            ) { event, drag ->
                event.consume()
                val c = current
                val dx = drag.x / size.width
                val dy = drag.y / size.height
                val gap = 0.1f
                change(
                    if (!left && !right && !top && !bottom) {
                        val x = dx.coerceIn(-c.left, 1 - c.right)
                        val y = dy.coerceIn(-c.top, 1 - c.bottom)
                        CropRect(c.left + x, c.top + y, c.right + x, c.bottom + y)
                    } else CropRect(
                        if (left) (c.left + dx).coerceIn(0f, c.right - gap) else c.left,
                        if (top) (c.top + dy).coerceIn(0f, c.bottom - gap) else c.top,
                        if (right) (c.right + dx).coerceIn(c.left + gap, 1f) else c.right,
                        if (bottom) (c.bottom + dy).coerceIn(c.top + gap, 1f) else c.bottom,
                    ),
                )
            }
        },
    ) {
        val l = crop.left * size.width; val t = crop.top * size.height
        val r = crop.right * size.width; val b = crop.bottom * size.height
        val dim = Color(0xA6000000)
        drawRect(dim, Offset.Zero, Size(size.width, t))
        drawRect(dim, Offset(0f, b), Size(size.width, size.height - b))
        drawRect(dim, Offset(0f, t), Size(l, b - t))
        drawRect(dim, Offset(r, t), Size(size.width - r, b - t))
        drawRect(Color.White, Offset(l, t), Size(r - l, b - t), style = Stroke(2.dp.toPx()))
        for (i in 1..2) {
            drawLine(Color(0x66FFFFFF), Offset(l + (r - l) * i / 3, t), Offset(l + (r - l) * i / 3, b))
            drawLine(Color(0x66FFFFFF), Offset(l, t + (b - t) * i / 3), Offset(r, t + (b - t) * i / 3))
        }
        val len = 22.dp.toPx(); val w = 5.dp.toPx()
        listOf(Triple(l, t, 1f to 1f), Triple(r, t, -1f to 1f), Triple(l, b, 1f to -1f), Triple(r, b, -1f to -1f)).forEach { (x, y, d) ->
            drawLine(Color.White, Offset(x, y), Offset(x + len * d.first, y), w)
            drawLine(Color.White, Offset(x, y), Offset(x, y + len * d.second), w)
        }
    }
}
