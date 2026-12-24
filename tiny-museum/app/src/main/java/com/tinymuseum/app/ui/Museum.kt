package com.tinymuseum.app.ui

import android.net.Uri
import android.util.Log
import androidx.compose.ui.res.stringResource
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.tinymuseum.app.R
import com.tinymuseum.app.TinyMuseumApp
import com.tinymuseum.app.data.CapsuleWithMedia
import com.tinymuseum.app.data.Category
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.media.CropRect
import com.tinymuseum.app.media.MediaItem
import com.tinymuseum.app.media.VoiceRecorder
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.Json

/** Ekranların okuduğu, her değişiklikte yenilenen anlık görüntü. */
data class MuseumData(
    val children: List<Child>,
    val categories: List<Category>,
    val memories: List<MemoryWithMedia>,
    val capsules: List<CapsuleWithMedia>,
) {
    val childById = children.associateBy { it.id }
    val categoryById = categories.associateBy { it.id }
    val memoryById = memories.associateBy { it.memory.id }
    fun memoriesOf(childId: String) = memories.filter { it.memory.childId == childId }
}

val LocalMuseum = compositionLocalOf<MuseumData> { error("MuseumData yok") }
val LocalApp = staticCompositionLocalOf<TinyMuseumApp> { error("App yok") }

@Composable
@ReadOnlyComposable
fun categoryName(id: String?): String {
    val context = LocalContext.current
    return LocalMuseum.current.categoryById[id]?.displayName(context::getString) ?: stringResource(R.string.uncategorized)
}

class MuseumViewModel(private val app: TinyMuseumApp) : ViewModel() {
    private val repo = app.repository

    val data: StateFlow<MuseumData?> = flow {
        app.ready.await()
        emitAll(combine(repo.children, repo.categories, repo.memories, repo.capsules, ::MuseumData).map { it as MuseumData? })
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun toggleFavorite(item: MemoryWithMedia) = viewModelScope.launch { repo.setFavorite(listOf(item.memory.id), !item.memory.favorite) }
    fun setFavorite(ids: Set<String>, value: Boolean) = viewModelScope.launch { repo.setFavorite(ids, value) }
    fun move(ids: Set<String>, categoryId: String?) = viewModelScope.launch { repo.moveToCategory(ids, categoryId) }

    /** Dosya silme yarıda kesilmesin diye uygulama kapsamında çalışır. */
    fun deleteMemories(ids: Set<String>) = app.scope.launch { repo.deleteMemories(ids) }
    fun deleteCapsule(item: CapsuleWithMedia) = app.scope.launch { repo.deleteCapsule(item) }
    fun deleteChild(id: String) = app.scope.launch { repo.deleteChild(id) }
    fun openCapsule(item: CapsuleWithMedia) = viewModelScope.launch { if (!item.capsule.opened) repo.markCapsuleOpened(item.capsule) }
    fun saveCategory(category: Category) = viewModelScope.launch { repo.saveCategory(category) }
    fun deleteCategory(id: String) = viewModelScope.launch { repo.deleteCategory(id) }
    fun saveChildTheme(child: Child, theme: String) = viewModelScope.launch { repo.saveChild(child.copy(galleryTheme = theme)) }
}

/**
 * Fotoğraf/video/ses eklenebilen formların (anı, kapsül, profil) ortak mantığı.
 *
 * Taslak SavedStateHandle'da tutulur: kamera açıkken Android belleği boşaltmak için uygulamayı
 * kapatsa bile geri dönüldüğünde yazılanlar ve çekilen fotoğraf kaybolmaz.
 */
abstract class MediaDraftViewModel(protected val app: TinyMuseumApp, protected val handle: SavedStateHandle) : ViewModel() {
    protected val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val serializer = ListSerializer(MediaItem.serializer())
    private val recorder = VoiceRecorder(app)

    private val _media = MutableStateFlow(handle.get<String>("media")?.let { json.decodeFromString(serializer, it) } ?: emptyList())
    val media: StateFlow<List<MediaItem>> = _media.asStateFlow()

    private val _busy = MutableStateFlow(0)
    val busy: StateFlow<Int> = _busy.asStateFlow()

    private val _error = MutableStateFlow<Int?>(null)
    val error: StateFlow<Int?> = _error.asStateFlow()
    fun clearError() { _error.value = null }
    protected fun fail(message: Int) { _error.value = message }

    private val _recording = MutableStateFlow(false)
    val recording: StateFlow<Boolean> = _recording.asStateFlow()

    /** Bu formda oluşmuş ama henüz kaydedilmemiş dosyalar; vazgeçilirse silinir. */
    private var staged: Set<String>
        get() = handle.get<ArrayList<String>>("staged")?.toSet() ?: emptySet()
        set(value) { handle["staged"] = ArrayList(value) }

    var dirty: Boolean
        get() = handle["dirty"] ?: false
        protected set(value) { handle["dirty"] = value }

    protected fun setMedia(items: List<MediaItem>) {
        _media.value = items
        handle["media"] = json.encodeToString(serializer, items)
    }

    private fun track(item: MediaItem) { staged = staged + listOfNotNull(item.file, item.editedFile) }

    protected open fun onAdded(item: MediaItem) {}

    private fun add(item: MediaItem) {
        track(item)
        setMedia(_media.value + item)
        dirty = true
        onAdded(item)
    }

    private var saving = false

    /** Kaydet'e art arda basılırsa ikinci kez kaydetmez ve ekranı iki kez kapatmaz. */
    protected fun saveOnce(block: suspend () -> Unit) {
        if (saving) return
        saving = true
        work(R.string.error_save) {
            try {
                block()
            } catch (e: Exception) {
                saving = false
                throw e
            }
        }
    }

    protected fun work(errorMessage: Int, block: suspend () -> Unit) = viewModelScope.launch {
        _busy.update { it + 1 }
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.w("TinyMuseum", "Media operation failed", e)
            _error.value = errorMessage
        } finally {
            _busy.update { it - 1 }
        }
    }

    fun import(uris: List<Uri>, kind: MediaKind? = null) = work(R.string.error_import) {
        uris.forEach { uri ->
            val type = kind ?: if (app.contentResolver.getType(uri)?.startsWith("video/") == true) MediaKind.VIDEO else MediaKind.PHOTO
            add(app.media.import(uri, type))
        }
    }

    fun beginCapture(kind: MediaKind): Uri {
        val file = app.media.newStagingFile(kind)
        handle["capture"] = file.name
        handle["captureKind"] = kind.name
        staged = staged + file.name
        return app.media.shareableUri(file)
    }

    /** Bazı kamera uygulamaları başarılı çekimde bile "iptal" döndürür; bu yüzden dosyanın kendisine bakılır. */
    fun endCapture() {
        val name = handle.remove<String>("capture") ?: return
        val kind = MediaKind.valueOf(handle["captureKind"] ?: MediaKind.PHOTO.name)
        work(R.string.error_import) { app.media.adopt(name, kind)?.let(::add) }
    }

    fun startRecording() {
        val file = app.media.newStagingFile(MediaKind.AUDIO)
        runCatching { recorder.start(file) }
            .onSuccess { _recording.value = true; staged = staged + file.name }
            .onFailure { fail(R.string.error_recording) }
    }

    fun stopRecording(keep: Boolean = true) {
        if (!recorder.isRecording) return
        val file = recorder.stop()
        _recording.value = false
        when {
            file == null -> if (keep) fail(R.string.error_recording)
            keep -> work(R.string.error_recording) { app.media.adopt(file.name, MediaKind.AUDIO)?.let(::add) }
            else -> file.delete()
        }
    }

    fun remove(item: MediaItem) { setMedia(_media.value - item); dirty = true }

    fun makeCover(item: MediaItem) { setMedia(listOf(item) + (_media.value - item)); dirty = true }

    fun edit(item: MediaItem, turns: Int, crop: CropRect) = work(R.string.error_edit) {
        val untouched = turns % 4 == 0 && crop == CropRect()
        val next = item.copy(editedFile = if (untouched) null else app.media.edit(item.file, turns, crop))
        track(next)
        setMedia(_media.value.map { if (it.id == item.id) next else it })
        dirty = true
    }

    /** Kayıttan sonra: artık kullanılmayan bekleyen dosyaları atar. */
    protected suspend fun finishStaging() {
        app.media.discardStaged(staged)
        staged = emptySet()
        dirty = false
    }

    override fun onCleared() {
        recorder.stop()?.delete()
        val leftovers = staged
        if (leftovers.isNotEmpty()) app.scope.launch { app.media.discardStaged(leftovers) }
    }
}
