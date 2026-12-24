package com.tinymuseum.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.Memory
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.data.toItem
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.SchoolStage
import com.tinymuseum.app.domain.formatAge
import com.tinymuseum.app.domain.stageName
import com.tinymuseum.app.media.MediaItem
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MediaDraftViewModel
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.categoryName
import com.tinymuseum.app.ui.components.ChildAvatar
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.DateField
import com.tinymuseum.app.ui.components.ErrorSnackbar
import com.tinymuseum.app.ui.components.Field
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MediaEditor
import com.tinymuseum.app.ui.components.PickerField
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.formWidth
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate

class MemoryEditViewModel(app: TinyMuseumApp, handle: SavedStateHandle, route: MemoryEditRoute) : MediaDraftViewModel(app, handle) {
    private val _draft = MutableStateFlow(handle.get<String>("draft")?.let { json.decodeFromString(Memory.serializer(), it) })
    val draft: StateFlow<Memory?> = _draft.asStateFlow()

    /** Kullanıcı tarihi elle seçmediyse, ilk fotoğrafın çekim tarihi önerilir. */
    private var dateTouched: Boolean
        get() = handle["dateTouched"] ?: false
        set(value) { handle["dateTouched"] = value }

    init {
        if (_draft.value == null) viewModelScope.launch {
            val existing = route.id?.let { app.repository.memory(it) }
            if (existing != null) {
                dateTouched = true
                setMedia(existing.media.map { it.toItem() })
                store(existing.memory)
            } else {
                val children = app.repository.allChildren()
                // Tek çocuk varsa ya da müzesinden gelindiyse seçili gelir; yoksa kullanıcı seçer.
                val childId = route.childId ?: children.singleOrNull()?.id ?: ""
                store(Memory(childId = childId, categoryId = route.categoryId ?: BuiltinCategory.DRAWINGS.id, title = "", dateEpochDay = LocalDate.now().toEpochDay()))
            }
        }
    }

    private fun store(memory: Memory) {
        _draft.value = memory
        handle["draft"] = json.encodeToString(Memory.serializer(), memory)
    }

    fun update(change: (Memory) -> Memory) { store(change(_draft.value ?: return)); dirty = true }

    fun setDate(date: LocalDate) { dateTouched = true; update { it.copy(dateEpochDay = date.toEpochDay()) } }

    override fun onAdded(item: MediaItem) {
        val taken = item.takenEpochDay ?: return
        if (!dateTouched) { dateTouched = true; update { it.copy(dateEpochDay = taken) } }
    }

    fun save(onDone: () -> Unit) = saveOnce {
        val memory = _draft.value ?: return@saveOnce
        app.repository.saveMemory(memory.copy(title = memory.title.trim()), media.value)
        finishStaging()
        onDone()
    }
}

@Composable
fun MemoryEditScreen(model: MemoryEditViewModel, isNew: Boolean, onClose: () -> Unit, onBack: () -> Unit = onClose) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val draft by model.draft.collectAsStateWithLifecycle()
    val busy by model.busy.collectAsStateWithLifecycle()
    val error by model.error.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var confirmLeave by remember { mutableStateOf(false) }
    val leave = { if (model.dirty) confirmLeave = true else onBack() }
    BackHandler(onBack = leave)
    ErrorSnackbar(snackbar, error, model::clearError)
    val ready = busy == 0 && draft?.let { it.title.isNotBlank() && it.childId.isNotEmpty() } == true

    ScreenScaffold(
        stringResource(if (isNew) R.string.memory_new else R.string.memory_edit), leave, snackbar = snackbar, backIcon = R.drawable.ic_close,
        actions = { TextButton({ model.save(onClose) }, Modifier.testTag("save"), enabled = ready) { Text(stringResource(R.string.save)) } },
    ) { padding ->
        val memory = draft ?: return@ScreenScaffold
        val child = museum.childById[memory.childId]
        var more by rememberSaveable { mutableStateOf(!isNew) }
        var categoryMenu by remember { mutableStateOf(false) }
        Column(Modifier.padding(padding).imePadding().fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(16.dp)) {
                MediaEditor(model)

                Field(memory.title, { v -> model.update { it.copy(title = v) } }, stringResource(R.string.field_title), Modifier.testTag("title"), hint = stringResource(R.string.title_hint))

                if (museum.children.size > 1) {
                    Text(stringResource(R.string.field_child), style = MaterialTheme.typography.titleSmall)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        museum.children.forEach { c ->
                            FilterChip(memory.childId == c.id, { model.update { it.copy(childId = c.id) } }, { Text(c.name) }, leadingIcon = { ChildAvatar(c, 24.dp) })
                        }
                    }
                }

                val date = LocalDate.ofEpochDay(memory.dateEpochDay)
                val age = Ages.at(child?.birthDate, date)
                DateField(
                    date, model::setDate, stringResource(R.string.field_date),
                    support = when {
                        age != null -> stringResource(R.string.age_then, context.formatAge(age))
                        child?.birthDate != null -> stringResource(R.string.before_birth)
                        else -> null
                    },
                )
                if (child != null && child.birthEpochDay == null) Field(
                    memory.manualAge?.toString().orEmpty(), { v -> model.update { it.copy(manualAge = v.filter(Char::isDigit).take(2).toIntOrNull()) } },
                    stringResource(R.string.field_manual_age), hint = stringResource(R.string.manual_age_hint), keyboard = KeyboardOptions(keyboardType = KeyboardType.Number),
                )

                androidx.compose.foundation.layout.Box {
                    PickerField(categoryName(memory.categoryId), stringResource(R.string.field_category), museum.categoryById[memory.categoryId]?.iconRes() ?: R.drawable.ic_folder) { categoryMenu = true }
                    DropdownMenu(categoryMenu, { categoryMenu = false }) {
                        museum.categories.forEach { c ->
                            DropdownMenuItem({ Text(c.displayName(context::getString)) }, { categoryMenu = false; model.update { it.copy(categoryId = c.id) } }, leadingIcon = { Ic(c.iconRes()) })
                        }
                    }
                }

                Field(memory.description, { v -> model.update { it.copy(description = v) } }, stringResource(R.string.field_story), lines = 3)

                if (!more) TextButton({ more = true }, Modifier.align(Alignment.CenterHorizontally)) {
                    Ic(R.drawable.ic_add, modifier = Modifier.size(18.dp)); Text("  " + stringResource(R.string.more_fields))
                } else {
                    Field(memory.childWords, { v -> model.update { it.copy(childWords = v) } }, stringResource(R.string.field_child_words), lines = 2)
                    Field(memory.parentNote, { v -> model.update { it.copy(parentNote = v) } }, stringResource(R.string.field_parent_note), lines = 3)
                    Text(stringResource(R.string.field_stage), style = MaterialTheme.typography.titleSmall)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        SchoolStage.entries.forEach { s -> FilterChip(memory.schoolStage == s.name, { model.update { it.copy(schoolStage = s.name) } }, { Text(context.stageName(s)) }) }
                    }
                    Field(memory.school, { v -> model.update { it.copy(school = v) } }, stringResource(R.string.field_school), hint = stringResource(R.string.school_hint))
                }
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.add_favorite), Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
                    Switch(memory.favorite, { v -> model.update { it.copy(favorite = v) } })
                }
                SaveButton(stringResource(R.string.save), ready) { model.save(onClose) }
                if (memory.childId.isEmpty()) Text(stringResource(R.string.pick_child_hint), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
    if (confirmLeave) ConfirmDialog(stringResource(R.string.discard_title), stringResource(R.string.discard_text), stringResource(R.string.discard), { confirmLeave = false }, onConfirm = onClose)
}
