package com.tinymuseum.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.newId
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.formatAge
import com.tinymuseum.app.media.MediaItem
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MediaDraftViewModel
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.CropDialog
import com.tinymuseum.app.ui.components.DateField
import com.tinymuseum.app.ui.components.ErrorSnackbar
import com.tinymuseum.app.ui.components.Field
import com.tinymuseum.app.ui.components.GalleryTheme
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.components.launchExternal
import com.tinymuseum.app.ui.theme.ChildPalette
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate

class ChildEditViewModel(app: TinyMuseumApp, handle: SavedStateHandle, childId: String?) : MediaDraftViewModel(app, handle) {
    private val _draft = MutableStateFlow(handle.get<String>("draft")?.let { json.decodeFromString(Child.serializer(), it) })
    val draft: StateFlow<Child?> = _draft.asStateFlow()

    init {
        if (_draft.value == null) viewModelScope.launch {
            val child = childId?.let { id -> app.repository.allChildren().find { it.id == id } } ?: Child(id = newId(), name = "", color = "rose")
            _draft.value = child
        }
    }

    fun update(change: (Child) -> Child) {
        val next = change(_draft.value ?: return)
        _draft.value = next
        handle["draft"] = json.encodeToString(Child.serializer(), next)
        dirty = true
    }

    override fun onAdded(item: MediaItem) = update { it.copy(photoFile = item.displayFile) }

    /** Profil fotoğrafı kırpılırsa kırpılmış hâli profile yazılır. */
    fun cropPhoto(file: String, turns: Int, crop: com.tinymuseum.app.media.CropRect) = work(R.string.error_edit) {
        val edited = app.media.edit(file, turns, crop)
        handle["staged"] = ArrayList(handle.get<ArrayList<String>>("staged").orEmpty() + edited)
        update { it.copy(photoFile = edited) }
    }

    fun save(onDone: () -> Unit) = saveOnce {
        val child = _draft.value ?: return@saveOnce
        app.repository.saveChild(child.copy(name = child.name.trim()))
        finishStaging()
        onDone()
    }
}

@Composable
fun ChildEditScreen(model: ChildEditViewModel, isNew: Boolean, onDelete: (() -> Unit)?, onClose: () -> Unit, onBack: () -> Unit = onClose) {
    val draft by model.draft.collectAsStateWithLifecycle()
    val error by model.error.collectAsStateWithLifecycle()
    val busy by model.busy.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var confirmLeave by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    val leave = { if (model.dirty) confirmLeave = true else onBack() }
    BackHandler(onBack = leave)
    ErrorSnackbar(snackbar, error, model::clearError)

    ScreenScaffold(
        stringResource(if (isNew) R.string.child_new else R.string.child_edit), leave, snackbar = snackbar, backIcon = R.drawable.ic_close,
        actions = { TextButton({ model.save(onClose) }, enabled = busy == 0 && !draft?.name.isNullOrBlank()) { Text(stringResource(R.string.save)) } },
    ) { padding ->
        val child = draft ?: return@ScreenScaffold
        Column(Modifier.padding(padding).imePadding().fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(16.dp)) {
                ChildForm(child, model, Modifier.fillMaxWidth())
                if (onDelete != null) TextButton({ confirmDelete = true }, Modifier.align(Alignment.CenterHorizontally)) {
                    Text(stringResource(R.string.child_delete), color = MaterialTheme.colorScheme.error)
                }
            }
        }
    }
    if (confirmLeave) ConfirmDialog(stringResource(R.string.discard_title), stringResource(R.string.discard_text), stringResource(R.string.discard), { confirmLeave = false }, onConfirm = onClose)
    if (confirmDelete) {
        val count = LocalMuseum.current.memoriesOf(draft?.id.orEmpty()).size
        ConfirmDialog(stringResource(R.string.child_delete_title, draft?.name.orEmpty()), stringResource(R.string.child_delete_text, count), stringResource(R.string.delete), { confirmDelete = false }) { onDelete?.invoke() }
    }
}

@Composable
fun ChildForm(child: Child, model: ChildEditViewModel, modifier: Modifier = Modifier, full: Boolean = true) {
    val context = LocalContext.current
    var cropping by remember { mutableStateOf<String?>(null) }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri -> uri?.let { model.import(listOf(it), MediaKind.PHOTO) } }
    Column(modifier, Arrangement.spacedBy(16.dp)) {
        Column(Modifier.align(Alignment.CenterHorizontally), Arrangement.spacedBy(4.dp), Alignment.CenterHorizontally) {
            Box(Modifier.clip(CircleShape).clickable(onClickLabel = stringResource(R.string.pick_photo)) { pick.launchExternal(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }) {
                ChildAvatar(child, 112.dp)
            }
            FlowRow {
                TextButton({ pick.launchExternal(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }) { Text(stringResource(R.string.pick_photo)) }
                if (child.photoFile != null) TextButton({ cropping = child.photoFile }) { Text(stringResource(R.string.crop)) }
            }
        }
        Field(child.name, { v -> model.update { it.copy(name = v) } }, stringResource(R.string.field_name), Modifier.testTag("child-name"))
        val age = Ages.at(child.birthDate, LocalDate.now())
        DateField(
            child.birthDate, { d -> model.update { it.copy(birthEpochDay = d.toEpochDay()) } }, stringResource(R.string.field_birth),
            support = age?.let { stringResource(R.string.age_now, context.formatAge(it)) } ?: stringResource(R.string.birth_hint), max = LocalDate.now(),
        )
        Text(stringResource(R.string.field_color), style = MaterialTheme.typography.titleSmall)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            ChildPalette.entries.forEach { p ->
                val label = stringResource(p.label)
                val on = child.color == p.key
                Box(
                    Modifier.size(46.dp).clip(CircleShape).background(p.main).then(if (on) Modifier.border(3.dp, p.deep, CircleShape) else Modifier)
                        .clickable { model.update { it.copy(color = p.key) } }.semantics { contentDescription = label; selected = on },
                    Alignment.Center,
                ) { if (on) Ic(R.drawable.ic_check, tint = p.deep) }
            }
        }
        if (full) {
            Text(stringResource(R.string.field_theme), style = MaterialTheme.typography.titleSmall)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GalleryTheme.entries.forEach { t ->
                    FilterChip(child.galleryTheme == t.name, { model.update { it.copy(galleryTheme = t.name) } }, { Text(stringResource(t.label)) })
                }
            }
            Field(child.interests, { v -> model.update { it.copy(interests = v) } }, stringResource(R.string.field_interests), hint = stringResource(R.string.interests_hint))
            Field(child.about, { v -> model.update { it.copy(about = v) } }, stringResource(R.string.field_about), lines = 3)
        }
    }
    cropping?.let { file -> CropDialog(file, { cropping = null }) { turns, crop -> cropping = null; model.cropPhoto(file, turns, crop) } }
}

@Composable
fun SaveButton(text: String, enabled: Boolean, onClick: () -> Unit) =
    Button(onClick, Modifier.fillMaxWidth(), enabled = enabled, contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp)) { Text(text) }
