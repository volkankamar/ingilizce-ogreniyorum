package com.tinymuseum.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import com.tinymuseum.app.R
import kotlinx.coroutines.delay
import java.io.File
import java.util.Locale

fun formatDuration(ms: Long): String = String.format(Locale.ROOT, "%d:%02d", ms / 60_000, ms / 1000 % 60)

@Composable
private fun rememberPlayer(file: File): ExoPlayer {
    val context = LocalContext.current
    val player = remember(file) {
        ExoPlayer.Builder(context)
            // Telefon çalınca veya başka uygulama ses çalınca kendiliğinden duraklar.
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .build().apply { setMediaItem(MediaItem.fromUri(android.net.Uri.fromFile(file))); prepare() }
    }
    DisposableEffect(player) { onDispose { player.release() } }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { player.pause() }
    return player
}

@androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
@Composable
fun VideoPlayer(file: File, modifier: Modifier = Modifier, active: Boolean = true) {
    val player = rememberPlayer(file)
    LaunchedEffect(active) { if (!active) player.pause() }
    AndroidView(
        factory = { PlayerView(it).apply { setShowNextButton(false); setShowPreviousButton(false) } },
        modifier = modifier,
        update = { it.player = player },
        onRelease = { it.player = null },
    )
}

@Composable
fun AudioPlayer(file: File, durationMs: Long, modifier: Modifier = Modifier, trailing: @Composable () -> Unit = {}) {
    // Oynatıcı ancak ilk dokunuşta oluşturulur; listede onlarca kayıt olsa da bellek harcanmaz.
    var started by remember(file) { mutableStateOf(false) }
    Row(
        modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.medium).padding(horizontal = 8.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (started) ActiveAudio(file, durationMs, Modifier.weight(1f))
        else {
            FilledTonalIconButton({ started = true }) { Ic(R.drawable.ic_play_arrow, stringResource(R.string.play)) }
            Slider(0f, {}, Modifier.weight(1f).padding(horizontal = 8.dp), enabled = false)
            Text(formatDuration(durationMs), style = MaterialTheme.typography.labelMedium)
        }
        trailing()
    }
}

@Composable
private fun ActiveAudio(file: File, knownDuration: Long, modifier: Modifier) {
    val player = rememberPlayer(file)
    var playing by remember { mutableStateOf(false) }
    var position by remember { mutableLongStateOf(0L) }
    var duration by remember { mutableLongStateOf(knownDuration) }
    DisposableEffect(player) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(isPlaying: Boolean) { playing = isPlaying }
            override fun onPlaybackStateChanged(state: Int) {
                if (player.duration > 0) duration = player.duration
                if (state == Player.STATE_ENDED) { player.pause(); player.seekTo(0); position = 0 }
            }
        }
        player.addListener(listener)
        player.play()
        onDispose { player.removeListener(listener) }
    }
    LaunchedEffect(playing) { while (playing) { position = player.currentPosition; delay(200) } }
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        FilledTonalIconButton({ if (playing) player.pause() else player.play() }) {
            Ic(if (playing) R.drawable.ic_pause else R.drawable.ic_play_arrow, stringResource(if (playing) R.string.pause else R.string.play))
        }
        Slider(
            position.toFloat().coerceIn(0f, duration.coerceAtLeast(1).toFloat()), { position = it.toLong(); player.seekTo(position) },
            Modifier.weight(1f).padding(horizontal = 8.dp), valueRange = 0f..duration.coerceAtLeast(1).toFloat(),
        )
        Text(formatDuration(if (playing || position > 0) position else duration), style = MaterialTheme.typography.labelMedium)
    }
}
