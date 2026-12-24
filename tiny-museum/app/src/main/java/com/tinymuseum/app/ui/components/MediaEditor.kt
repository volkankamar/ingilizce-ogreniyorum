package com.tinymuseum.app.ui.components

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import androidx.activity.compose.ManagedActivityResultLauncher
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.tinymuseum.app.MainActivity
import com.tinymuseum.app.R
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.media.MediaItem
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.MediaDraftViewModel
import kotlinx.coroutines.delay

/** Kamera, seçici gibi dış ekranlara gidip dönerken uygulama kilidinin hemen araya girmesini önler. */
fun <I> ManagedActivityResultLauncher<I, *>.launchExternal(input: I): Boolean = try {
    MainActivity.expectReturn()
    launch(input)
    true
} catch (_: ActivityNotFoundException) {
    false
}

/** Fotoğraf çek/seç, video çek/seç, ses kaydet; eklenenleri düzenle. */
@Composable
fun MediaEditor(model: MediaDraftViewModel, modifier: Modifier = Modifier) {
    val media by model.media.collectAsStateWithLifecycle()
    val busy by model.busy.collectAsStateWithLifecycle()
    val recording by model.recording.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val store = LocalApp.current.media
    var cropping by remember { mutableStateOf<MediaItem?>(null) }
    var videoMenu by remember { mutableStateOf(false) }
    var deniedMic by remember { mutableStateOf(false) }
    var noApp by remember { mutableStateOf(false) }

    val pickImages = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(50)) { if (it.isNotEmpty()) model.import(it, MediaKind.PHOTO) }
    val pickVideo = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { it?.let { uri -> model.import(listOf(uri), MediaKind.VIDEO) } }
    val takePhoto = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { model.endCapture() }
    val takeVideo = rememberLauncherForActivityResult(ActivityResultContracts.CaptureVideo()) { model.endCapture() }
    val askMic = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { if (it) model.startRecording() else deniedMic = true }

    val visuals = media.filter { it.kind != MediaKind.AUDIO }
    Column(modifier, Arrangement.spacedBy(12.dp)) {
        if (visuals.isEmpty()) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp)) {
            BigAction(R.drawable.ic_photo_camera, stringResource(R.string.take_photo), Modifier.weight(1f)) { noApp = !takePhoto.launchExternal(model.beginCapture(MediaKind.PHOTO)) }
            BigAction(R.drawable.ic_photo_library, stringResource(R.string.pick_photos), Modifier.weight(1f)) { noApp = !pickImages.launchExternal(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
        } else LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            items(visuals, key = { it.id }) { item ->
                VisualTile(item, item == visuals.first(), { cropping = item }, { model.makeCover(item) }, { model.remove(item) })
            }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            if (visuals.isNotEmpty()) {
                Chip(R.drawable.ic_photo_camera, stringResource(R.string.camera)) { noApp = !takePhoto.launchExternal(model.beginCapture(MediaKind.PHOTO)) }
                Chip(R.drawable.ic_photo_library, stringResource(R.string.gallery)) { noApp = !pickImages.launchExternal(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
            }
            Box {
                Chip(R.drawable.ic_videocam, stringResource(R.string.add_video)) { videoMenu = true }
                DropdownMenu(videoMenu, { videoMenu = false }) {
                    DropdownMenuItem({ Text(stringResource(R.string.record_video)) }, { videoMenu = false; noApp = !takeVideo.launchExternal(model.beginCapture(MediaKind.VIDEO)) }, leadingIcon = { Ic(R.drawable.ic_videocam) })
                    DropdownMenuItem({ Text(stringResource(R.string.pick_video)) }, { videoMenu = false; noApp = !pickVideo.launchExternal(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)) }, leadingIcon = { Ic(R.drawable.ic_movie) })
                }
            }
            Chip(R.drawable.ic_mic, stringResource(R.string.record_audio)) {
                if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) model.startRecording()
                else askMic.launchExternal(Manifest.permission.RECORD_AUDIO)
            }
            if (busy > 0) CircularProgressIndicator(Modifier.padding(8.dp).size(28.dp), strokeWidth = 3.dp)
        }
        media.filter { it.kind == MediaKind.AUDIO }.forEach { item ->
            AudioPlayer(store.resolve(item.file), item.durationMs) { IconButton({ model.remove(item) }) { Ic(R.drawable.ic_delete, stringResource(R.string.remove)) } }
        }
    }

    cropping?.let { item -> CropDialog(item.file, { cropping = null }) { turns, crop -> cropping = null; model.edit(item, turns, crop) } }
    if (recording) RecordingDialog({ model.stopRecording() }, { model.stopRecording(keep = false) })
    if (deniedMic) ConfirmDialog(stringResource(R.string.mic_denied_title), stringResource(R.string.mic_denied_text), stringResource(R.string.open_settings), { deniedMic = false }, destructive = false) {
        MainActivity.expectReturn()
        context.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.fromParts("package", context.packageName, null)))
    }
    if (noApp) ConfirmDialog(stringResource(R.string.no_app_title), stringResource(R.string.no_app_text), stringResource(R.string.ok), { noApp = false }, destructive = false) {}
}

@Composable
private fun Chip(icon: Int, label: String, onClick: () -> Unit) =
    AssistChip(onClick, { Text(label) }, leadingIcon = { Ic(icon, modifier = Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary) }, shape = CircleShape)

@Composable
private fun BigAction(icon: Int, label: String, modifier: Modifier, onClick: () -> Unit) =
    Surface(onClick, modifier, shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.primaryContainer) {
        Column(Modifier.padding(vertical = 26.dp, horizontal = 8.dp), Arrangement.spacedBy(8.dp), Alignment.CenterHorizontally) {
            Ic(icon, modifier = Modifier.size(34.dp))
            Text(label, style = MaterialTheme.typography.titleSmall)
        }
    }

@Composable
private fun VisualTile(item: MediaItem, isCover: Boolean, onCrop: () -> Unit, onCover: () -> Unit, onRemove: () -> Unit) {
    var menu by remember { mutableStateOf(false) }
    Box(Modifier.size(140.dp).clip(MaterialTheme.shapes.medium).clickable(onClickLabel = stringResource(R.string.edit)) { menu = true }) {
        MediaThumb(item.displayFile, item.kind, Modifier.fillMaxSize())
        if (isCover) Text(
            stringResource(R.string.cover), Modifier.align(Alignment.BottomStart).padding(8.dp).background(Color(0xA6000000), CircleShape).padding(horizontal = 10.dp, vertical = 3.dp),
            color = Color.White, style = MaterialTheme.typography.labelSmall,
        )
        Ic(R.drawable.ic_more_vert, stringResource(R.string.edit), Modifier.align(Alignment.TopEnd).padding(6.dp).size(28.dp).background(Color(0x99000000), CircleShape).padding(4.dp), Color.White)
        DropdownMenu(menu, { menu = false }) {
            if (item.kind == MediaKind.PHOTO) DropdownMenuItem({ Text(stringResource(R.string.crop_title)) }, { menu = false; onCrop() }, leadingIcon = { Ic(R.drawable.ic_crop) })
            if (!isCover) DropdownMenuItem({ Text(stringResource(R.string.make_cover)) }, { menu = false; onCover() }, leadingIcon = { Ic(R.drawable.ic_star) })
            DropdownMenuItem({ Text(stringResource(R.string.remove)) }, { menu = false; onRemove() }, leadingIcon = { Ic(R.drawable.ic_delete) })
        }
    }
}

@Composable
private fun RecordingDialog(onStop: () -> Unit, onCancel: () -> Unit) = Dialog({}, DialogProperties(dismissOnBackPress = false, dismissOnClickOutside = false)) {
    var seconds by remember { mutableLongStateOf(0L) }
    LaunchedEffect(Unit) { while (true) { delay(1000); seconds++ } }
    // Ekran kararırsa Android mikrofonu susturur; kayıt sürerken ekran açık kalır, uygulamadan çıkılırsa kayıt eklenir.
    val view = LocalView.current
    DisposableEffect(view) { view.keepScreenOn = true; onDispose { view.keepScreenOn = false } }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { onStop() }
    Surface(shape = MaterialTheme.shapes.extraLarge, color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.padding(32.dp), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally) {
            Box(Modifier.size(84.dp).background(MaterialTheme.colorScheme.errorContainer, CircleShape), Alignment.Center) {
                Ic(R.drawable.ic_mic, modifier = Modifier.size(40.dp), tint = MaterialTheme.colorScheme.error)
            }
            Text(formatDuration(seconds * 1000), style = MaterialTheme.typography.displaySmall)
            Text(stringResource(R.string.recording), color = MaterialTheme.colorScheme.onSurfaceVariant)
            Button(onStop) { Ic(R.drawable.ic_stop); Text("  " + stringResource(R.string.stop_and_add)) }
            TextButton(onCancel) { Text(stringResource(R.string.cancel)) }
        }
    }
}
