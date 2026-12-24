package com.tinymuseum.app.ui.screens

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.book.BookExporter
import com.tinymuseum.app.book.BookRenderer
import com.tinymuseum.app.book.BookSpec
import com.tinymuseum.app.book.BookTemplate
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MuseumData
import com.tinymuseum.app.ui.components.EmptyState
import com.tinymuseum.app.ui.components.ErrorSnackbar
import com.tinymuseum.app.ui.components.Field
import com.tinymuseum.app.ui.components.Ic
import com.tinymuseum.app.ui.components.MediaThumb
import com.tinymuseum.app.ui.components.ProgressDialog
import com.tinymuseum.app.ui.components.ScreenPadding
import com.tinymuseum.app.ui.components.ScreenScaffold
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.components.launchExternal
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File

@Serializable
data class BookDraft(
    val childId: String,
    val year: Int?,
    val title: String,
    val message: String = "",
    val template: BookTemplate = BookTemplate.CLASSIC,
    val coverPhoto: String? = null,
    val parentNotes: Boolean = true,
    val favoritesOnly: Boolean = false,
)

class BookViewModel(private val app: TinyMuseumApp, private val handle: SavedStateHandle, private val route: BookRoute, defaultTitle: String) : ViewModel() {
    private val _draft = MutableStateFlow(
        handle.get<String>("draft")?.let { Json.decodeFromString(BookDraft.serializer(), it) } ?: BookDraft(route.childId.orEmpty(), route.year, defaultTitle),
    )
    val draft: StateFlow<BookDraft> = _draft.asStateFlow()

    private val _preview = MutableStateFlow<BookRenderer?>(null)
    val preview: StateFlow<BookRenderer?> = _preview.asStateFlow()
    private val _progress = MutableStateFlow<Pair<Int, Int>?>(null)
    val progress: StateFlow<Pair<Int, Int>?> = _progress.asStateFlow()
    private val _message = MutableStateFlow<Int?>(null)
    val message: StateFlow<Int?> = _message.asStateFlow()
    fun clearMessage() { _message.value = null }
    private var job: Job? = null

    fun update(change: (BookDraft) -> BookDraft) {
        _draft.value = change(_draft.value)
        handle["draft"] = Json.encodeToString(BookDraft.serializer(), _draft.value)
    }

    val fromSelection: Boolean get() = route.memoryIds.isNotEmpty()

    fun memories(museum: MuseumData, d: BookDraft = draft.value): List<MemoryWithMedia> {
        val ids = route.memoryIds.toSet()
        return museum.memories.filter { it.memory.childId == d.childId }.filter {
            if (fromSelection) it.memory.id in ids
            else (d.year == null || it.memory.date.year == d.year) && (!d.favoritesOnly || it.memory.favorite)
        }
    }

    fun openPreview(context: Context, museum: MuseumData) {
        val d = draft.value
        val child = museum.childById[d.childId] ?: return
        val items = memories(museum, d)
        val years = items.map { it.memory.date.year }
        val period = d.year?.toString() ?: if (years.isEmpty()) "" else listOf(years.min(), years.max()).distinct().joinToString(" – ")
        val cover = d.coverPhoto?.takeIf { c -> items.any { m -> m.photos.any { it.displayFile == c } } } ?: defaultCover(items)
        viewModelScope.launch { _preview.value = app.books.prepare(context, BookSpec(child, d.title.trim(), period, d.template, d.message, cover, items, d.parentNotes)) }
    }

    fun closePreview() { _preview.value = null }

    /** PDF'i üretip [then]'e verir; iptal edilebilir. */
    private fun produce(success: Int?, then: suspend (File, BookRenderer) -> Unit) {
        val renderer = _preview.value ?: return
        if (job?.isActive == true) return
        job = viewModelScope.launch {
            try {
                _progress.value = 0 to renderer.pages.size
                val file = app.books.createPdf(renderer) { done, total -> _progress.value = done to total }
                then(file, renderer)
                _message.value = success
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w("TinyMuseum", "Book export failed", e)
                _message.value = R.string.error_book
            } finally {
                _progress.value = null
            }
        }
    }

    fun save(target: Uri) = produce(R.string.book_saved) { file, _ -> app.books.save(file, target) }
    fun print(activity: Context, name: String) = produce(null) { file, renderer -> withContext(Dispatchers.Main) { BookExporter.print(activity, file, name, renderer.pages.size) } }
    fun cancel() { job?.cancel() }

    companion object {
        fun defaultCover(items: List<MemoryWithMedia>): String? =
            (items.firstOrNull { it.memory.favorite && it.photos.isNotEmpty() } ?: items.firstOrNull { it.photos.isNotEmpty() })?.photos?.first()?.displayFile
    }
}

@Composable
fun BookScreen(model: BookViewModel, onBack: () -> Unit) {
    val preview by model.preview.collectAsStateWithLifecycle()
    val renderer = preview
    if (renderer == null) BookSetup(model, onBack) else BookPreview(model, renderer)
}

@Composable
private fun BookSetup(model: BookViewModel, onBack: () -> Unit) {
    val museum = LocalMuseum.current
    val context = LocalContext.current
    val d by model.draft.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { if (d.childId.isEmpty()) museum.children.firstOrNull()?.let { c -> model.update { it.copy(childId = c.id) } } }
    val items = remember(museum, d) { model.memories(museum, d) }
    val years = remember(museum, d.childId) { museum.memoriesOf(d.childId).map { it.memory.date.year }.distinct() }
    val photos = remember(items) { items.flatMap { it.photos }.map { it.displayFile } }
    val cover = d.coverPhoto?.takeIf { it in photos } ?: BookViewModel.defaultCover(items)

    ScreenScaffold(stringResource(R.string.room_book), onBack) { padding ->
        Column(Modifier.padding(padding).imePadding().fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.formWidth(), Arrangement.spacedBy(16.dp)) {
                if (!model.fromSelection) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        museum.children.forEach { c -> FilterChip(d.childId == c.id, { model.update { it.copy(childId = c.id, year = null, coverPhoto = null) } }, { Text(c.name) }) }
                    }
                    Text(stringResource(R.string.book_period), style = MaterialTheme.typography.titleSmall)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(d.year == null, { model.update { it.copy(year = null) } }, { Text(stringResource(R.string.all_years)) })
                        years.forEach { y -> FilterChip(d.year == y, { model.update { it.copy(year = y) } }, { Text(y.toString()) }) }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(stringResource(R.string.only_favorites), Modifier.weight(1f))
                        Switch(d.favoritesOnly, { v -> model.update { it.copy(favoritesOnly = v) } })
                    }
                }
                Text(pluralStringResource(R.plurals.book_count, items.size, items.size), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                if (items.isEmpty()) EmptyState(R.drawable.ic_auto_stories, stringResource(R.string.empty_list_title), stringResource(R.string.empty_book_text))

                Text(stringResource(R.string.book_template), style = MaterialTheme.typography.titleSmall)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    BookTemplate.entries.forEach { t -> TemplateCard(t, d, cover, museum, Modifier.weight(1f)) { model.update { it.copy(template = t) } } }
                }
                Text(stringResource(d.template.description), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Field(d.title, { v -> model.update { it.copy(title = v) } }, stringResource(R.string.book_title))
                if (photos.size > 1) {
                    Text(stringResource(R.string.book_cover), style = MaterialTheme.typography.titleSmall)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(photos, key = { it }) { p ->
                            MediaThumb(p, MediaKind.PHOTO, Modifier.size(84.dp).clip(MaterialTheme.shapes.small).then(if (p == cover) Modifier.border(3.dp, MaterialTheme.colorScheme.primary, MaterialTheme.shapes.small) else Modifier).clickable { model.update { it.copy(coverPhoto = p) } })
                        }
                    }
                }
                Field(d.message, { v -> model.update { it.copy(message = v) } }, stringResource(R.string.book_message), lines = 4)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.book_parent_notes), Modifier.weight(1f))
                    Switch(d.parentNotes, { v -> model.update { it.copy(parentNotes = v) } })
                }
                SaveButton(stringResource(R.string.book_preview), items.isNotEmpty()) { model.openPreview(context, museum) }
            }
        }
    }
}

/** Gerçek kapağın küçük önizlemesi: kitapla aynı çizici kullanılır. */
@Composable
private fun TemplateCard(t: BookTemplate, d: BookDraft, cover: String?, museum: MuseumData, modifier: Modifier, onClick: () -> Unit) {
    val context = LocalContext.current
    val app = LocalApp.current
    val child = museum.childById[d.childId]
    val image by produceState<Bitmap?>(null, t, d.childId, cover, child, d.year) {
        value = child?.let { runCatching { app.books.prepare(context, BookSpec(it, d.title, d.year?.toString().orEmpty(), t, "", cover, emptyList())).let { r -> withContext(Dispatchers.Default) { r.render(0, 0.6f) } } }.getOrNull() }
    }
    Column(
        modifier.clip(MaterialTheme.shapes.medium).clickable(onClick = onClick).background(if (d.template == t) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer).padding(8.dp),
        Arrangement.spacedBy(6.dp), Alignment.CenterHorizontally,
    ) {
        Box(Modifier.fillMaxWidth().aspectRatio(PAGE_RATIO).shadow(3.dp, RectangleShape).background(MaterialTheme.colorScheme.surfaceVariant)) { image?.let { Image(it.asImageBitmap(), null, Modifier.fillMaxSize()) } }
        Text(stringResource(t.label), style = MaterialTheme.typography.labelMedium, maxLines = 1)
    }
}

private const val PAGE_RATIO = BookRenderer.WIDTH / BookRenderer.HEIGHT.toFloat()

@Composable
private fun BookPreview(model: BookViewModel, renderer: BookRenderer) {
    val context = LocalContext.current
    val d by model.draft.collectAsStateWithLifecycle()
    val progress by model.progress.collectAsStateWithLifecycle()
    val message by model.message.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    val name = "${LocalMuseum.current.childById[d.childId]?.name.orEmpty()} - ${d.title}".replace(Regex("[\\\\/:*?\"<>|]"), " ").trim()
    val save = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")) { it?.let(model::save) }
    val pager = rememberPagerState { renderer.pages.size }
    ErrorSnackbar(snackbar, message, model::clearMessage)
    androidx.activity.compose.BackHandler { model.closePreview() }

    ScreenScaffold(
        stringResource(R.string.book_page, pager.currentPage + 1, renderer.pages.size), model::closePreview, snackbar = snackbar,
        bottomBar = {
            Row(Modifier.navigationBarsPadding().fillMaxWidth().padding(ScreenPadding), Arrangement.spacedBy(12.dp)) {
                OutlinedButton({ model.print(context, name) }, Modifier.weight(1f)) { Ic(R.drawable.ic_print); Text("  " + stringResource(R.string.print)) }
                Button({ save.launchExternal("$name.pdf") }, Modifier.weight(1f)) { Ic(R.drawable.ic_save); Text("  " + stringResource(R.string.save_pdf)) }
            }
        },
    ) { padding ->
        HorizontalPager(pager, Modifier.padding(padding).fillMaxSize(), contentPadding = PaddingValues(horizontal = 28.dp), pageSpacing = 14.dp) { i ->
            val image by produceState<Bitmap?>(null, renderer, i) { value = withContext(Dispatchers.Default) { runCatching { renderer.render(i, 1.7f) }.getOrNull() } }
            Box(Modifier.fillMaxSize(), Alignment.Center) {
                Box(Modifier.aspectRatio(PAGE_RATIO).shadow(8.dp).background(MaterialTheme.colorScheme.surfaceVariant), Alignment.Center) {
                    image?.let { Image(it.asImageBitmap(), stringResource(R.string.book_page, i + 1, renderer.pages.size), Modifier.fillMaxSize()) } ?: CircularProgressIndicator()
                }
            }
        }
    }
    progress?.let { (done, total) -> ProgressDialog(stringResource(R.string.book_creating), done, total, model::cancel) }
}
