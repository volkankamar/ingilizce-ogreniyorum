package com.tinymuseum.app.ui.screens

import android.Manifest
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.BuildConfig
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.backup.BackupManager
import com.tinymuseum.app.backup.BackupResult
import com.tinymuseum.app.backup.NewerBackupException
import com.tinymuseum.app.backup.NotABackupException
import com.tinymuseum.app.backup.RestoreMode
import com.tinymuseum.app.backup.WrongPasswordException
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.CATEGORY_ICONS
import com.tinymuseum.app.data.Category
import com.tinymuseum.app.data.ThemeMode
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.domain.formatBytes
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.reminder.WeeklyReminder
import com.tinymuseum.app.security.Pin
import com.tinymuseum.app.ui.CategoriesRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MuseumViewModel
import com.tinymuseum.app.ui.components.ConfirmDialog
import com.tinymuseum.app.ui.components.Field
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.InfoNote
import com.tinymuseum.app.ui.components.MuseumCard
import com.tinymuseum.app.ui.components.ProgressDialog
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.fieldColors
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.components.launchExternal
import com.tinymuseum.app.ui.lock.biometricAvailable
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.ZoneId

sealed interface TransferState {
    data object Idle : TransferState
    data class Running(val label: Int, val done: Int = 0, val total: Int = 0) : TransferState
    data class AskPassword(val source: Uri) : TransferState
    data class AskMode(val source: Uri, val password: String?) : TransferState
    data class Finished(val message: Int, val result: BackupResult) : TransferState
    data class Failed(val message: Int) : TransferState
}

class SettingsViewModel(private val app: TinyMuseumApp) : ViewModel() {
    private val _transfer = MutableStateFlow<TransferState>(TransferState.Idle)
    val transfer: StateFlow<TransferState> = _transfer.asStateFlow()
    private var job: Job? = null

    /** Dosya seçici açıkken bellekte tutulur, hiçbir yere yazılmaz. */
    var pendingPassword: String? = null

    fun reset() { _transfer.value = TransferState.Idle }
    fun cancel() { job?.cancel(); reset() }

    private fun run(label: Int, block: suspend ((Int, Int) -> Unit) -> TransferState) {
        job = viewModelScope.launch {
            _transfer.value = TransferState.Running(label)
            _transfer.value = try {
                block { done, total -> _transfer.value = TransferState.Running(label, done, total) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w("TinyMuseum", "Transfer failed", e)
                TransferState.Failed(
                    when (e) {
                        is WrongPasswordException -> R.string.error_password
                        is NotABackupException -> R.string.error_not_backup
                        is NewerBackupException -> R.string.error_newer_backup
                        else -> R.string.error_transfer
                    },
                )
            }
        }
    }

    fun backup(target: Uri) = run(R.string.backing_up) { progress ->
        val startedAt = System.currentTimeMillis()
        val result = app.backup.backup(target, pendingPassword, progress)
        pendingPassword = null
        app.settings.update { it.copy(lastBackupAt = startedAt) }
        TransferState.Finished(R.string.backup_done, result)
    }

    fun export(target: Uri, string: (Int) -> String) = run(R.string.exporting) { TransferState.Finished(R.string.export_done, app.backup.export(target, string, it)) }

    fun inspect(source: Uri) = run(R.string.checking) {
        if (withContext(Dispatchers.IO) { app.backup.needsPassword(source) }) TransferState.AskPassword(source) else TransferState.AskMode(source, null)
    }

    fun passwordGiven(source: Uri, password: String) { _transfer.value = TransferState.AskMode(source, password) }

    fun restore(source: Uri, password: String?, mode: RestoreMode) = run(R.string.restoring) { TransferState.Finished(R.string.restore_done, app.backup.restore(source, password, mode, it)) }

    fun setReminder(on: Boolean) {
        app.settings.update { it.copy(weeklyReminder = on) }
        WeeklyReminder.schedule(app, on)
    }
}

@Composable
fun SettingsScreen(model: SettingsViewModel, go: (Any) -> Unit, onLanguage: (String) -> Unit, onBack: () -> Unit) {
    val app = LocalApp.current
    val context = LocalContext.current
    val s by app.settings.flow.collectAsStateWithLifecycle()
    val state by model.transfer.collectAsStateWithLifecycle()
    val size by produceState(0L, state) { value = withContext(Dispatchers.IO) { app.media.storageBytes() } }
    var newPin by rememberSaveable { mutableStateOf(false) }
    var newBackup by rememberSaveable { mutableStateOf(false) }
    val createBackup = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { it?.let(model::backup) }
    val createExport = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { uri -> uri?.let { model.export(it, context::getString) } }
    val openBackup = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { it?.let(model::inspect) }
    val askNotify = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { model.setReminder(it) }

    ScreenScaffold(stringResource(R.string.settings), onBack) { padding ->
        Column(Modifier.padding(padding).fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(18.dp)) {
                Group(R.string.set_data) {
                    val last = if (s.lastBackupAt == 0L) stringResource(R.string.never) else context.formatDate(Instant.ofEpochMilli(s.lastBackupAt).atZone(ZoneId.systemDefault()).toLocalDate())
                    Item(R.drawable.ic_backup, stringResource(R.string.set_backup), stringResource(R.string.last_backup, last)) { newBackup = true }
                    Item(R.drawable.ic_upload, stringResource(R.string.set_restore), stringResource(R.string.set_restore_sub)) { openBackup.launchExternal(arrayOf("*/*")) }
                    Item(R.drawable.ic_download, stringResource(R.string.set_export), stringResource(R.string.set_export_sub)) { createExport.launchExternal(BackupManager.fileName("tiny-museum-klasor", "zip")) }
                    Item(R.drawable.ic_storage, stringResource(R.string.set_storage), formatBytes(size))
                }
                InfoNote(stringResource(R.string.uninstall_warning))
                Group(R.string.set_security) {
                    Item(R.drawable.ic_lock, stringResource(R.string.set_lock), stringResource(if (s.lockEnabled) R.string.set_lock_on else R.string.set_lock_off), {
                        Switch(s.lockEnabled, { on -> if (on) newPin = true else app.settings.update { it.copy(pinHash = null, biometric = false) } })
                    })
                    if (s.lockEnabled) {
                        if (biometricAvailable(context)) Item(R.drawable.ic_fingerprint, stringResource(R.string.set_biometric), null, { Switch(s.biometric, { on -> app.settings.update { it.copy(biometric = on) } }) })
                        Item(R.drawable.ic_edit, stringResource(R.string.set_change_pin)) { newPin = true }
                    }
                }
                Group(R.string.set_look) {
                    Item(R.drawable.ic_dark_mode, stringResource(R.string.set_theme))
                    FlowRow(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 8.dp), Arrangement.spacedBy(8.dp)) {
                        listOf(ThemeMode.SYSTEM to R.string.theme_system, ThemeMode.LIGHT to R.string.theme_light, ThemeMode.DARK to R.string.theme_dark).forEach { (mode, label) ->
                            FilterChip(s.theme == mode, { app.settings.update { it.copy(theme = mode) } }, { Text(stringResource(label)) })
                        }
                    }
                    Item(R.drawable.ic_language, stringResource(R.string.set_language))
                    FlowRow(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 8.dp), Arrangement.spacedBy(8.dp)) {
                        listOf("tr" to "Türkçe", "en" to "English").forEach { (code, label) -> FilterChip(s.language == code, { if (s.language != code) onLanguage(code) }, { Text(label) }) }
                    }
                }
                Group(R.string.set_memories) {
                    Item(R.drawable.ic_notifications, stringResource(R.string.set_reminder), stringResource(R.string.set_reminder_sub), {
                        Switch(s.weeklyReminder, { on -> if (on && Build.VERSION.SDK_INT >= 33) askNotify.launchExternal(Manifest.permission.POST_NOTIFICATIONS) else model.setReminder(on) })
                    })
                    Item(R.drawable.ic_category, stringResource(R.string.set_categories)) { go(CategoriesRoute) }
                }
                InfoNote(stringResource(R.string.privacy_note), icon = R.drawable.ic_shield)
                Text("Tiny Museum ${BuildConfig.VERSION_NAME}", Modifier.align(Alignment.CenterHorizontally), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }

    if (newPin) PinDialog({ newPin = false }) { hash -> app.settings.update { it.copy(pinHash = hash) }; newPin = false }
    if (newBackup) BackupPasswordDialog({ newBackup = false }) { password ->
        newBackup = false
        model.pendingPassword = password
        createBackup.launchExternal(BackupManager.fileName("tiny-museum-yedek", if (password == null) "zip" else "tmbackup"))
    }
    when (val t = state) {
        TransferState.Idle -> Unit
        is TransferState.Running -> ProgressDialog(stringResource(t.label), t.done, t.total, model::cancel)
        is TransferState.AskPassword -> AskPassword(model::reset) { model.passwordGiven(t.source, it) }
        is TransferState.AskMode -> RestoreModeDialog(model::reset) { model.restore(t.source, t.password, it) }
        is TransferState.Failed -> Notice(stringResource(R.string.failed), stringResource(t.message), model::reset)
        is TransferState.Finished -> Notice(
            stringResource(t.message),
            stringResource(R.string.transfer_summary, t.result.memories, t.result.files) + if (t.result.missingFiles > 0) "\n\n" + stringResource(R.string.transfer_missing, t.result.missingFiles) else "",
            model::reset,
        )
    }
}

@Composable
private fun Notice(title: String, text: String, onClose: () -> Unit) = AlertDialog(
    onClose, confirmButton = { TextButton(onClose) { Text(stringResource(R.string.ok)) } },
    title = { Text(title, style = MaterialTheme.typography.headlineSmall) }, text = { Text(text) },
)

@Composable
private fun Group(title: Int, content: @Composable () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    Text(stringResource(title), style = MaterialTheme.typography.titleLarge)
    MuseumCard(Modifier.fillMaxWidth()) { Column(Modifier.padding(vertical = 6.dp)) { content() } }
}

@Composable
private fun Item(icon: Int, title: String, subtitle: String? = null, trailing: (@Composable () -> Unit)? = null, onClick: (() -> Unit)? = null) = Row(
    Modifier.fillMaxWidth().then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier).padding(horizontal = 16.dp, vertical = 12.dp),
    Arrangement.spacedBy(16.dp), Alignment.CenterVertically,
) {
    Ic(icon, tint = MaterialTheme.colorScheme.primary)
    Column(Modifier.weight(1f)) {
        Text(title, style = MaterialTheme.typography.titleSmall)
        subtitle?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
    trailing?.invoke() ?: onClick?.let { Ic(R.drawable.ic_chevron_right, tint = MaterialTheme.colorScheme.outline) }
}

@Composable
private fun PasswordField(value: String, onChange: (String) -> Unit, label: Int, digits: Boolean = false, error: Int? = null) = OutlinedTextField(
    value, onChange, Modifier.fillMaxWidth(), label = { Text(stringResource(label)) }, singleLine = true, visualTransformation = PasswordVisualTransformation(),
    keyboardOptions = KeyboardOptions(keyboardType = if (digits) KeyboardType.NumberPassword else KeyboardType.Password), isError = error != null,
    supportingText = error?.let { { Text(stringResource(it)) } }, colors = fieldColors(), shape = MaterialTheme.shapes.medium,
)

@Composable
private fun PinDialog(onDismiss: () -> Unit, onSet: (String) -> Unit) {
    var a by remember { mutableStateOf("") }
    var b by remember { mutableStateOf("") }
    AlertDialog(
        onDismiss,
        title = { Text(stringResource(R.string.pin_new), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.pin_text))
                PasswordField(a, { a = it.filter(Char::isDigit).take(8) }, R.string.pin_label, true)
                PasswordField(b, { b = it.filter(Char::isDigit).take(8) }, R.string.pin_repeat, true, R.string.pin_mismatch.takeIf { b.length >= a.length && b.isNotEmpty() && a != b })
            }
        },
        confirmButton = { TextButton({ onSet(Pin.hash(a)) }, enabled = a.length >= 4 && a == b) { Text(stringResource(R.string.save)) } },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

@Composable
private fun BackupPasswordDialog(onDismiss: () -> Unit, onContinue: (String?) -> Unit) {
    var a by remember { mutableStateOf("") }
    var b by remember { mutableStateOf("") }
    AlertDialog(
        onDismiss,
        title = { Text(stringResource(R.string.set_backup), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.backup_password_text))
                PasswordField(a, { a = it }, R.string.password_optional, error = R.string.password_short.takeIf { a.length in 1..5 })
                if (a.isNotEmpty()) PasswordField(b, { b = it }, R.string.password_repeat, error = R.string.password_mismatch.takeIf { b.length >= a.length && a != b })
            }
        },
        confirmButton = { TextButton({ onContinue(a.ifEmpty { null }) }, enabled = a.isEmpty() || (a.length >= 6 && a == b)) { Text(stringResource(R.string.continue_)) } },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

@Composable
private fun AskPassword(onDismiss: () -> Unit, onDone: (String) -> Unit) {
    var a by remember { mutableStateOf("") }
    AlertDialog(
        onDismiss,
        title = { Text(stringResource(R.string.password_needed), style = MaterialTheme.typography.headlineSmall) },
        text = { PasswordField(a, { a = it }, R.string.password) },
        confirmButton = { TextButton({ onDone(a) }, enabled = a.isNotEmpty()) { Text(stringResource(R.string.continue_)) } },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

@Composable
private fun RestoreModeDialog(onDismiss: () -> Unit, onPick: (RestoreMode) -> Unit) {
    var sure by remember { mutableStateOf(false) }
    if (sure) ConfirmDialog(stringResource(R.string.replace_title), stringResource(R.string.replace_text), stringResource(R.string.replace), { sure = false }) { onPick(RestoreMode.REPLACE) }
    else AlertDialog(
        onDismiss,
        title = { Text(stringResource(R.string.set_restore), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MuseumCard(Modifier.fillMaxWidth(), { onPick(RestoreMode.MERGE) }) { Column(Modifier.padding(16.dp)) { Text(stringResource(R.string.merge), style = MaterialTheme.typography.titleSmall); Text(stringResource(R.string.merge_text), style = MaterialTheme.typography.bodySmall) } }
                MuseumCard(Modifier.fillMaxWidth(), { sure = true }) { Column(Modifier.padding(16.dp)) { Text(stringResource(R.string.replace), style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.error); Text(stringResource(R.string.replace_text), style = MaterialTheme.typography.bodySmall) } }
            }
        },
        confirmButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

@Composable
fun CategoriesScreen(model: MuseumViewModel, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    var editing by remember { mutableStateOf<Category?>(null) }
    var deleting by remember { mutableStateOf<Category?>(null) }
    val counts = remember(museum.memories) { museum.memories.groupingBy { it.memory.categoryId }.eachCount() }
    ScreenScaffold(
        stringResource(R.string.set_categories), onBack,
        floating = { ExtendedFloatingActionButton({ editing = Category(customName = "", sortOrder = (museum.categories.maxOfOrNull { it.sortOrder } ?: 0) + 1) }) { Ic(R.drawable.ic_add); Text("  " + stringResource(R.string.category_new)) } },
    ) { padding ->
        LazyColumn(Modifier.padding(padding), contentPadding = PaddingValues(ScreenPadding, 8.dp, ScreenPadding, 100.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(museum.categories, key = { it.id }) { c ->
                MuseumCard(Modifier.fillMaxWidth(), { editing = c }) {
                    Row(Modifier.padding(start = 16.dp, top = 6.dp, bottom = 6.dp), Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
                        Ic(c.iconRes(), tint = MaterialTheme.colorScheme.primary)
                        Text(c.displayName(context::getString), Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
                        Text((counts[c.id] ?: 0).toString(), color = MaterialTheme.colorScheme.onSurfaceVariant)
                        // Hazır kategoriler galeri ve kitap bölümlerinde kullanıldığı için silinmez.
                        if (BuiltinCategory.of(c.id) == null) IconButton({ deleting = c }) { Ic(R.drawable.ic_delete, stringResource(R.string.delete)) }
                        else Box(Modifier.size(48.dp), Alignment.Center) { Ic(R.drawable.ic_edit, stringResource(R.string.edit), Modifier.size(20.dp), MaterialTheme.colorScheme.outline) }
                    }
                }
            }
        }
    }
    editing?.let { c -> CategoryDialog(c, c.displayName(context::getString).takeIf { c.customName != "" }.orEmpty(), { editing = null }) { model.saveCategory(it); editing = null } }
    deleting?.let { c -> ConfirmDialog(stringResource(R.string.category_delete, c.displayName(context::getString)), stringResource(R.string.category_delete_text), stringResource(R.string.delete), { deleting = null }) { model.deleteCategory(c.id) } }
}

@Composable
private fun CategoryDialog(category: Category, initialName: String, onDismiss: () -> Unit, onSave: (Category) -> Unit) {
    var name by remember { mutableStateOf(initialName) }
    var icon by remember { mutableStateOf(category.icon) }
    AlertDialog(
        onDismiss,
        title = { Text(stringResource(if (category.customName == "") R.string.category_new else R.string.category_edit), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Field(name, { name = it }, stringResource(R.string.field_name))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    CATEGORY_ICONS.forEach { (key, res) ->
                        Box(Modifier.size(44.dp).clip(CircleShape).background(if (icon == key) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerHighest).clickable(onClickLabel = key) { icon = key }, Alignment.Center) { Ic(res, key) }
                    }
                }
            }
        },
        confirmButton = {
            // Hazır kategorinin adı değişmediyse boş bırakılır ki İngilizceye geçince çevrilmeye devam etsin.
            TextButton({ onSave(category.copy(customName = if (name.trim() == initialName && category.customName == null) null else name.trim(), icon = icon)) }, enabled = name.isNotBlank()) { Text(stringResource(R.string.save)) }
        },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}
