package com.tinymuseum.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.data.Capsule
import com.tinymuseum.app.data.CapsuleWithMedia
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.toItem
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.ui.CapsuleEditRoute
import com.tinymuseum.app.ui.CapsuleRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MediaDraftViewModel
import com.tinymuseum.app.ui.components.AudioPlayer
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.DateField
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.ErrorSnackbar
import com.tinymuseum.app.ui.components.Field
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.InfoNote
import com.tinymuseum.app.ui.components.MediaEditor
import com.tinymuseum.app.ui.components.MuseumCard
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.VideoPlayer
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.theme.childTint
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.temporal.ChronoUnit

@Composable
fun CapsulesScreen(initialChild: String?, go: (Any) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    var childId by rememberSaveable { mutableStateOf(initialChild) }
    val shown = museum.capsules.filter { childId == null || it.capsule.childId == childId }
    ScreenScaffold(
        stringResource(R.string.room_capsule), onBack,
        floating = { if (museum.children.isNotEmpty()) ExtendedFloatingActionButton({ go(CapsuleEditRoute(childId = childId)) }) { Ic(R.drawable.ic_add); Text("  " + stringResource(R.string.capsule_new)) } },
    ) { padding ->
        LazyColumn(Modifier.padding(padding).fillMaxSize(), contentPadding = PaddingValues(bottom = 100.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            item { ChildChips(childId, { childId = it }, allowAll = true) }
            if (shown.isEmpty()) item { EmptyState(R.drawable.ic_hourglass_top, stringResource(R.string.empty_capsule_title), stringResource(R.string.empty_capsule_text)) }
            items(shown, key = { it.capsule.id }) { item ->
                val c = item.capsule
                val child = museum.childById[c.childId]
                val locked = c.isLocked()
                val tint = childTint(child?.color)
                MuseumCard(Modifier.padding(horizontal = ScreenPadding).fillMaxWidth(), { go(CapsuleRoute(c.id)) }) {
                    Row(Modifier.padding(16.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
                        Box(Modifier.size(54.dp).background(tint.main, CircleShape), Alignment.Center) { Ic(if (locked) R.drawable.ic_lock else R.drawable.ic_mail, tint = tint.strong) }
                        Column(Modifier.weight(1f)) {
                            Text(c.title, style = MaterialTheme.typography.titleLarge)
                            Text(stringResource(R.string.capsule_for, child?.name.orEmpty()), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(
                                if (locked) stringResource(R.string.capsule_opens, context.formatDate(LocalDate.ofEpochDay(c.openEpochDay))) else stringResource(if (c.opened) R.string.capsule_opened else R.string.capsule_ready),
                                style = MaterialTheme.typography.labelMedium, color = tint.strong,
                            )
                        }
                    }
                }
            }
            item { InfoNote(stringResource(R.string.capsule_note), Modifier.padding(horizontal = ScreenPadding)) }
        }
    }
}

@Composable
fun CapsuleScreen(id: String, go: (Any) -> Unit, onOpen: (CapsuleWithMedia) -> Unit, onDelete: (CapsuleWithMedia) -> Unit, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val store = LocalApp.current.media
    val item = museum.capsules.find { it.capsule.id == id }
    if (item == null) { LaunchedEffect(Unit) { onBack() }; return }
    val c = item.capsule
    val child = museum.childById[c.childId]
    val tint = childTint(child?.color)
    val locked = c.isLocked()
    var confirm by remember { mutableStateOf(false) }
    LaunchedEffect(locked) { if (!locked) onOpen(item) }

    ScreenScaffold(
        stringResource(R.string.room_capsule), onBack,
        actions = {
            // Kilitliyken içeriği göstereceği için düzenleme de kapalıdır; silmek mümkündür.
            if (!locked) IconButton({ go(CapsuleEditRoute(id)) }) { Ic(R.drawable.ic_edit, stringResource(R.string.edit)) }
            IconButton({ confirm = true }) { Ic(R.drawable.ic_delete, stringResource(R.string.delete)) }
        },
    ) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(16.dp), Alignment.CenterHorizontally) {
                Box(Modifier.size(112.dp).background(tint.main, CircleShape), Alignment.Center) { Ic(if (locked) R.drawable.ic_lock else R.drawable.ic_lock_open, modifier = Modifier.size(50.dp), tint = tint.strong) }
                Text(c.title, style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center)
                Text(stringResource(R.string.capsule_for, child?.name.orEmpty()) + if (c.sender.isNotBlank()) "\n" + stringResource(R.string.capsule_from, c.sender) else "", textAlign = TextAlign.Center)
                Text(stringResource(R.string.capsule_written, context.formatDate(LocalDate.ofEpochDay(c.createdEpochDay))), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (locked) {
                    val days = ChronoUnit.DAYS.between(LocalDate.now(), LocalDate.ofEpochDay(c.openEpochDay))
                    Text(stringResource(R.string.capsule_opens, context.formatDate(LocalDate.ofEpochDay(c.openEpochDay))), style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                    Text(stringResource(R.string.capsule_days, days), style = MaterialTheme.typography.titleMedium, color = tint.strong)
                    InfoNote(stringResource(R.string.capsule_note))
                } else {
                    if (c.message.isNotBlank()) Box(Modifier.fillMaxWidth().background(tint.soft, MaterialTheme.shapes.large).padding(24.dp)) {
                        Text(c.message, style = MaterialTheme.typography.titleLarge.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.Medium, lineHeight = MaterialTheme.typography.headlineMedium.lineHeight))
                    }
                    item.media.forEach { m ->
                        when (m.kind) {
                            MediaKind.AUDIO -> AudioPlayer(store.resolve(m.file), m.durationMs)
                            MediaKind.VIDEO -> VideoPlayer(store.resolve(m.file), Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(MaterialTheme.shapes.medium))
                            MediaKind.PHOTO -> CapsulePhoto(m.displayFile)
                        }
                    }
                }
            }
        }
    }
    if (confirm) ConfirmDialog(stringResource(R.string.capsule_delete_title), stringResource(R.string.delete_text), stringResource(R.string.delete), { confirm = false }) { onDelete(item) }
}

@Composable
private fun CapsulePhoto(file: String) {
    val store = LocalApp.current.media
    val image by androidx.compose.runtime.produceState<android.graphics.Bitmap?>(null, file) { value = store.load(file, 1600) }
    image?.let { Image(it.asImageBitmap(), null, Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium), contentScale = ContentScale.FillWidth) }
}

class CapsuleEditViewModel(app: TinyMuseumApp, handle: SavedStateHandle, route: CapsuleEditRoute) : MediaDraftViewModel(app, handle) {
    private val _draft = MutableStateFlow(handle.get<String>("draft")?.let { json.decodeFromString(Capsule.serializer(), it) })
    val draft: StateFlow<Capsule?> = _draft.asStateFlow()

    init {
        if (_draft.value == null) viewModelScope.launch {
            val existing = route.id?.let { id -> app.repository.allCapsules().find { it.capsule.id == id } }
            existing?.let { setMedia(it.media.map { m -> m.toItem() }) }
            store(existing?.capsule ?: Capsule(childId = route.childId ?: app.repository.allChildren().firstOrNull()?.id.orEmpty(), title = "", openEpochDay = LocalDate.now().plusYears(1).toEpochDay()))
        }
    }

    private fun store(value: Capsule) { _draft.value = value; handle["draft"] = json.encodeToString(Capsule.serializer(), value) }
    fun update(change: (Capsule) -> Capsule) { store(change(_draft.value ?: return)); dirty = true }

    fun save(onDone: () -> Unit) = saveOnce {
        val value = _draft.value ?: return@saveOnce
        app.repository.saveCapsule(value.copy(title = value.title.trim(), opened = false), media.value)
        finishStaging()
        onDone()
    }
}

@Composable
fun CapsuleEditScreen(model: CapsuleEditViewModel, onClose: () -> Unit, onBack: () -> Unit = onClose) {
    val museum = LocalMuseum.current
    val draft by model.draft.collectAsStateWithLifecycle()
    val busy by model.busy.collectAsStateWithLifecycle()
    val media by model.media.collectAsStateWithLifecycle()
    val error by model.error.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var confirmLeave by remember { mutableStateOf(false) }
    var confirmSave by remember { mutableStateOf(false) }
    val leave = { if (model.dirty) confirmLeave = true else onBack() }
    BackHandler(onBack = leave)
    ErrorSnackbar(snackbar, error, model::clearError)

    ScreenScaffold(stringResource(R.string.capsule_new), leave, snackbar = snackbar, backIcon = R.drawable.ic_close) { padding ->
        val c = draft ?: return@ScreenScaffold
        val child = museum.childById[c.childId]
        Column(Modifier.padding(padding).imePadding().fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(16.dp)) {
                if (museum.children.size > 1) FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    museum.children.forEach { ch -> FilterChip(c.childId == ch.id, { model.update { it.copy(childId = ch.id) } }, { Text(ch.name) }, leadingIcon = { ChildAvatar(ch, 24.dp) }) }
                }
                Field(c.title, { v -> model.update { it.copy(title = v) } }, stringResource(R.string.capsule_title), hint = stringResource(R.string.capsule_title_hint))
                Field(c.sender, { v -> model.update { it.copy(sender = v) } }, stringResource(R.string.capsule_sender), hint = stringResource(R.string.capsule_sender_hint))
                Field(c.message, { v -> model.update { it.copy(message = v) } }, stringResource(R.string.capsule_message), lines = 7)
                MediaEditor(model)
                val today = LocalDate.now()
                DateField(LocalDate.ofEpochDay(c.openEpochDay), { d -> model.update { it.copy(openEpochDay = d.toEpochDay()) } }, stringResource(R.string.capsule_open_date), min = today.plusDays(1))
                child?.birthDate?.let { birth ->
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        val age = Ages.at(birth, today)?.years ?: 0
                        listOf(age + 1, 10, 18, 21, 30).distinct().filter { it > age }.sorted().forEach { years ->
                            SuggestionChip({ model.update { it.copy(openEpochDay = Ages.birthday(birth, years).toEpochDay()) } }, { Text(stringResource(R.string.birthday_n, years)) })
                        }
                    }
                }
                InfoNote(stringResource(R.string.capsule_note))
                val hasContent = c.message.isNotBlank() || media.isNotEmpty()
                SaveButton(stringResource(R.string.capsule_seal), busy == 0 && c.title.isNotBlank() && c.childId.isNotEmpty() && hasContent && c.openEpochDay > today.toEpochDay()) { confirmSave = true }
            }
        }
    }
    if (confirmLeave) ConfirmDialog(stringResource(R.string.discard_title), stringResource(R.string.discard_text), stringResource(R.string.discard), { confirmLeave = false }, onConfirm = onClose)
    if (confirmSave) ConfirmDialog(stringResource(R.string.capsule_seal), stringResource(R.string.capsule_seal_text), stringResource(R.string.capsule_seal), { confirmSave = false }, destructive = false) { model.save(onClose) }
}
