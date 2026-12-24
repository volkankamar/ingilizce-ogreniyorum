package com.tinymuseum.app.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SelectableDates
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil3.compose.AsyncImage
import com.tinymuseum.app.R
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.data.iconRes
import com.tinymuseum.app.domain.ageText
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.theme.childTint
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

val ScreenPadding = 20.dp

@Composable
fun Ic(@DrawableRes id: Int, description: String? = null, modifier: Modifier = Modifier, tint: Color = androidx.compose.material3.LocalContentColor.current) =
    Icon(painterResource(id), description, modifier, tint)

@Composable
fun ScreenScaffold(
    title: String,
    onBack: (() -> Unit)?,
    actions: @Composable RowScope.() -> Unit = {},
    snackbar: SnackbarHostState? = null,
    bottomBar: @Composable () -> Unit = {},
    floating: @Composable () -> Unit = {},
    backIcon: Int = R.drawable.ic_arrow_back,
    content: @Composable (PaddingValues) -> Unit,
) = Scaffold(
    topBar = {
        CenterAlignedTopAppBar(
            title = { Text(title, style = MaterialTheme.typography.headlineSmall, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            navigationIcon = { onBack?.let { IconButton(it) { Ic(backIcon, stringResource(R.string.back)) } } },
            actions = actions,
            colors = TopAppBarDefaults.topAppBarColors(
                containerColor = MaterialTheme.colorScheme.background, scrolledContainerColor = MaterialTheme.colorScheme.background,
            ),
        )
    },
    bottomBar = bottomBar,
    floatingActionButton = floating,
    snackbarHost = { snackbar?.let { SnackbarHost(it) } },
    content = content,
)

/** Uzun formlarda tablet/yatay ekranda satırların aşırı uzamasını önler. */
fun Modifier.formWidth() = fillMaxWidth().widthIn(max = 640.dp)

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, action: String? = null, onAction: () -> Unit = {}) = Row(
    modifier.fillMaxWidth().padding(horizontal = ScreenPadding), verticalAlignment = Alignment.CenterVertically,
) {
    Text(text, Modifier.weight(1f).semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
    if (action != null) TextButton(onAction, contentPadding = PaddingValues(horizontal = 8.dp)) { Text(action) }
}

@Composable
fun MuseumCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    color: Color = MaterialTheme.colorScheme.surfaceContainerLow,
    shape: Shape = MaterialTheme.shapes.large,
    content: @Composable () -> Unit,
) {
    val base = modifier.shadow(5.dp, shape, ambientColor = Color(0x33402A14), spotColor = Color(0x40402A14))
    if (onClick != null) Surface(onClick, base, shape = shape, color = color, content = content)
    else Surface(base, shape = shape, color = color, content = content)
}

/** Küçük önizleme; dosya üretilirken yer tutucu simge gösterir. */
@Composable
fun MediaThumb(file: String?, kind: MediaKind, modifier: Modifier = Modifier, placeholder: Int = R.drawable.ic_image, description: String? = null, scale: ContentScale = ContentScale.Crop) {
    val store = LocalApp.current.media
    val thumb by produceState<File?>(null, file) { value = file?.let { store.thumbnail(it, kind) } }
    Box(modifier.background(MaterialTheme.colorScheme.surfaceVariant), Alignment.Center) {
        if (thumb == null) Ic(placeholder, modifier = Modifier.size(30.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f))
        else AsyncImage(thumb, description, Modifier.fillMaxSize(), contentScale = scale)
        if (kind == MediaKind.VIDEO && thumb != null) Box(Modifier.size(38.dp).background(Color(0x80000000), CircleShape), Alignment.Center) {
            Ic(R.drawable.ic_play_arrow, tint = Color.White)
        }
    }
}

@Composable
fun ChildAvatar(child: Child, size: Dp, modifier: Modifier = Modifier) {
    val tint = childTint(child.color)
    val shape = CircleShape
    Box(
        modifier.size(size).clip(shape).background(Brush.linearGradient(listOf(tint.main, tint.accent))).border(2.dp, MaterialTheme.colorScheme.surfaceContainerLow, shape),
        Alignment.Center,
    ) {
        if (child.photoFile != null) MediaThumb(child.photoFile, MediaKind.PHOTO, Modifier.fillMaxSize(), R.drawable.ic_person)
        else Text(child.name.take(1), style = MaterialTheme.typography.displaySmall.copy(fontSize = MaterialTheme.typography.displaySmall.fontSize * (size / 76.dp)), color = tint.strong)
    }
}

/** Liste ve ızgaralarda kullanılan anı kartı. */
@Composable
fun MemoryCard(
    item: MemoryWithMedia,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    selected: Boolean? = null,
    onLongClick: (() -> Unit)? = null,
    showChild: Boolean = true,
) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val child = museum.childById[item.memory.childId]
    val shape = MaterialTheme.shapes.medium
    val haptic = androidx.compose.ui.platform.LocalHapticFeedback.current
    Column(
        modifier
            .shadow(4.dp, shape, ambientColor = Color(0x33402A14), spotColor = Color(0x40402A14))
            .clip(shape)
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .then(if (selected == true) Modifier.border(3.dp, MaterialTheme.colorScheme.primary, shape) else Modifier)
            .combinedClickable(
                onClick = onClick,
                onLongClick = onLongClick?.let { { haptic.performHapticFeedback(androidx.compose.ui.hapticfeedback.HapticFeedbackType.LongPress); it() } },
            ),
    ) {
        Box {
            MemoryCover(item, Modifier.fillMaxWidth().aspectRatio(1.08f))
            if (item.memory.favorite) Ic(
                R.drawable.ic_favorite_fill, stringResource(R.string.favorite),
                Modifier.align(Alignment.TopEnd).padding(8.dp).size(26.dp).background(Color(0xCCFFFFFF), CircleShape).padding(5.dp), Color(0xFFA23B32),
            )
            if (selected != null) Box(
                Modifier.align(Alignment.TopStart).padding(8.dp).size(26.dp)
                    .background(if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface.copy(alpha = 0.85f), CircleShape)
                    .border(2.dp, MaterialTheme.colorScheme.primary, CircleShape),
                Alignment.Center,
            ) { if (selected) Ic(R.drawable.ic_check, modifier = Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onPrimary) }
        }
        Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
            Text(item.memory.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                listOfNotNull(child?.name.takeIf { showChild }, context.ageText(item, child) ?: context.formatDate(item.memory.date)).joinToString(" · "),
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

/** Fotoğraf yoksa çocuğun sözünü ya da kategori simgesini gösteren kapak. */
@Composable
fun MemoryCover(item: MemoryWithMedia, modifier: Modifier = Modifier) {
    val museum = LocalMuseum.current
    val category = museum.categoryById[item.memory.categoryId]
    val cover = item.cover
    if (cover != null) MediaThumb(cover.displayFile, cover.kind, modifier, category?.iconRes() ?: R.drawable.ic_image)
    else {
        val tint = childTint(museum.childById[item.memory.childId]?.color)
        Box(modifier.background(Brush.linearGradient(listOf(tint.soft, tint.accent))).padding(14.dp), Alignment.Center) {
            val words = item.memory.childWords.ifBlank { item.memory.description }
            if (words.isBlank()) Ic(category?.iconRes() ?: R.drawable.ic_folder, modifier = Modifier.size(44.dp), tint = tint.strong)
            else Text("“$words”", style = quoteStyle(), color = tint.strong, textAlign = TextAlign.Center, maxLines = 4, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
fun quoteStyle(): TextStyle = MaterialTheme.typography.titleLarge.copy(
    fontStyle = androidx.compose.ui.text.font.FontStyle.Italic, fontWeight = androidx.compose.ui.text.font.FontWeight.Medium,
)

@Composable
fun EmptyState(icon: Int, title: String, text: String, modifier: Modifier = Modifier, action: @Composable () -> Unit = {}) = Column(
    modifier.fillMaxWidth().padding(32.dp), Arrangement.spacedBy(10.dp), Alignment.CenterHorizontally,
) {
    Box(Modifier.size(84.dp).background(MaterialTheme.colorScheme.surfaceContainerHigh, CircleShape), Alignment.Center) {
        Ic(icon, modifier = Modifier.size(38.dp), tint = MaterialTheme.colorScheme.primary)
    }
    Text(title, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
    Text(text, Modifier.widthIn(max = 380.dp), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
    Spacer(Modifier.height(4.dp))
    action()
}

@Composable
fun ConfirmDialog(title: String, text: String, confirm: String, onDismiss: () -> Unit, destructive: Boolean = true, onConfirm: () -> Unit) = AlertDialog(
    onDismissRequest = onDismiss,
    title = { Text(title, style = MaterialTheme.typography.headlineSmall) },
    text = { Text(text) },
    confirmButton = {
        TextButton({ onDismiss(); onConfirm() }, colors = ButtonDefaults.textButtonColors(contentColor = if (destructive) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary)) { Text(confirm) }
    },
    dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
)

/** Uzun işlem sırasında dokunmayı engelleyen ilerleme penceresi. */
@Composable
fun ProgressDialog(text: String, done: Int = 0, total: Int = 0, onCancel: (() -> Unit)? = null) = Dialog(
    onDismissRequest = {}, properties = DialogProperties(dismissOnBackPress = false, dismissOnClickOutside = false),
) {
    Surface(shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.surfaceContainer) {
        Column(Modifier.padding(28.dp).widthIn(min = 220.dp), Arrangement.spacedBy(18.dp), Alignment.CenterHorizontally) {
            if (total > 0) LinearProgressIndicator({ done.toFloat() / total }, Modifier.fillMaxWidth()) else CircularProgressIndicator()
            Text(if (total > 0) "$text  $done/$total" else text, textAlign = TextAlign.Center)
            onCancel?.let { TextButton(it) { Text(stringResource(R.string.cancel)) } }
        }
    }
}

@Composable
fun Field(
    value: String, onChange: (String) -> Unit, label: String, modifier: Modifier = Modifier,
    lines: Int = 1, hint: String? = null, error: String? = null,
    keyboard: androidx.compose.foundation.text.KeyboardOptions = androidx.compose.foundation.text.KeyboardOptions(capitalization = androidx.compose.ui.text.input.KeyboardCapitalization.Sentences),
) = OutlinedTextField(
    value, onChange, modifier.fillMaxWidth(), label = { Text(label) }, minLines = lines, singleLine = lines == 1,
    placeholder = hint?.let { { Text(it) } }, isError = error != null, supportingText = error?.let { { Text(it) } },
    shape = MaterialTheme.shapes.medium, keyboardOptions = keyboard, colors = fieldColors(),
)

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainerLow, focusedContainerColor = MaterialTheme.colorScheme.surfaceContainerLow,
    disabledContainerColor = MaterialTheme.colorScheme.surfaceContainerLow, unfocusedBorderColor = MaterialTheme.colorScheme.outlineVariant,
    disabledBorderColor = MaterialTheme.colorScheme.outlineVariant, disabledTextColor = MaterialTheme.colorScheme.onSurface,
    disabledLabelColor = MaterialTheme.colorScheme.onSurfaceVariant, disabledTrailingIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
    disabledSupportingTextColor = MaterialTheme.colorScheme.onSurfaceVariant,
)

/** Dokununca [onClick] çalışan, metin alanı görünümlü seçici. */
@Composable
fun PickerField(value: String, label: String, icon: Int, modifier: Modifier = Modifier, support: String? = null, onClick: () -> Unit) =
    Box(modifier.fillMaxWidth()) {
        OutlinedTextField(
            value, {}, Modifier.fillMaxWidth(), enabled = false, label = { Text(label) }, trailingIcon = { Ic(icon) },
            supportingText = support?.let { { Text(it) } }, shape = MaterialTheme.shapes.medium, singleLine = true, colors = fieldColors(),
        )
        Box(Modifier.matchParentSize().clip(MaterialTheme.shapes.medium).clickable(role = Role.Button, onClickLabel = label, onClick = onClick))
    }

@Composable
fun DateField(date: LocalDate?, onChange: (LocalDate) -> Unit, label: String, modifier: Modifier = Modifier, support: String? = null, min: LocalDate? = null, max: LocalDate? = null) {
    var open by rememberSaveable { mutableStateOf(false) }
    val context = LocalContext.current
    PickerField(date?.let(context::formatDate).orEmpty(), label, R.drawable.ic_calendar_month, modifier, support) { open = true }
    if (open) DateDialog(date, min, max, { open = false }, onChange)
}

@Composable
fun DateDialog(initial: LocalDate?, min: LocalDate? = null, max: LocalDate? = null, onDismiss: () -> Unit, onPick: (LocalDate) -> Unit) {
    fun LocalDate.millis() = atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
    fun Long.date() = Instant.ofEpochMilli(this).atZone(ZoneOffset.UTC).toLocalDate()
    val state = rememberDatePickerState(
        initialSelectedDateMillis = initial?.millis(),
        initialDisplayedMonthMillis = (initial ?: min?.takeIf { it.isAfter(LocalDate.now()) } ?: LocalDate.now()).millis(),
        yearRange = (min?.year ?: 1950)..(max?.year ?: 2100),
        selectableDates = remember(min, max) {
            object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long) = utcTimeMillis.date().let { (min == null || it >= min) && (max == null || it <= max) }
            }
        },
    )
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton({ state.selectedDateMillis?.let { onPick(it.date()) }; onDismiss() }, enabled = state.selectedDateMillis != null) { Text(stringResource(R.string.ok)) } },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    ) { DatePicker(state) }
}

@Composable
fun ErrorSnackbar(host: SnackbarHostState, error: Int?, onShown: () -> Unit) {
    val message = error?.let { stringResource(it) }
    LaunchedEffect(message) { if (message != null) { host.showSnackbar(message); onShown() } }
}

@Composable
fun InfoNote(text: String, modifier: Modifier = Modifier, icon: Int = R.drawable.ic_info) = Row(
    modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceContainerHigh, RoundedCornerShape(14.dp)).padding(14.dp),
    verticalAlignment = Alignment.Top,
) {
    Ic(icon, modifier = Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
    Spacer(Modifier.width(10.dp))
    Text(text, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
}
