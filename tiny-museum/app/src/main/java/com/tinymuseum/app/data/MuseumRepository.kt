package com.tinymuseum.app.data

import com.tinymuseum.app.media.MediaItem
import com.tinymuseum.app.media.MediaStore
import kotlinx.coroutines.flow.Flow

class MuseumRepository(private val db: MuseumDatabase, val media: MediaStore) {
    private val dao = db.dao()

    val children: Flow<List<Child>> = dao.observeChildren()
    val categories: Flow<List<Category>> = dao.observeCategories()
    val memories: Flow<List<MemoryWithMedia>> = dao.observeMemories()
    val capsules: Flow<List<CapsuleWithMedia>> = dao.observeCapsules()

    /** İlk açılışta hazır kategoriler ve profiller. Doğum tarihleri bilerek boş bırakılır. */
    suspend fun seedIfEmpty(seedChildren: String, onboarded: Boolean) {
        if (dao.categories().isEmpty()) dao.upsertCategories(BuiltinCategory.entries.map { it.toEntity() })
        if (!onboarded && dao.children().isEmpty()) {
            dao.upsertChildren(
                seedChildren.split(',').filter { it.isNotBlank() }.mapIndexed { i, entry ->
                    Child(
                        id = "seed-${i + 1}",
                        name = entry.substringBefore(':').trim(),
                        color = entry.substringAfter(':', "lilac").trim(),
                        galleryTheme = if (i == 0) "PASTEL" else "CLASSIC",
                        sortOrder = i,
                    )
                },
            )
        }
    }

    // region Çocuklar

    suspend fun allChildren() = dao.children()

    suspend fun saveChild(child: Child) {
        val old = dao.children().find { it.id == child.id }
        child.photoFile?.let { media.commit(listOf(it)) }
        val order = old?.sortOrder ?: ((dao.children().maxOfOrNull { it.sortOrder } ?: -1) + 1)
        dao.upsertChildren(listOf(child.copy(sortOrder = order, updatedAt = System.currentTimeMillis())))
        old?.photoFile?.takeIf { it != child.photoFile }?.let { media.delete(listOf(it)) }
    }

    /** Çocuğu, tüm anıları ve kapsülleriyle birlikte siler. */
    suspend fun deleteChild(id: String) {
        val files = dao.memories().filter { it.memory.childId == id }.flatMap { m -> m.media.flatMap { listOfNotNull(it.file, it.editedFile) } } +
            dao.capsules().filter { it.capsule.childId == id }.flatMap { c -> c.media.flatMap { listOfNotNull(it.file, it.editedFile) } } +
            listOfNotNull(dao.children().find { it.id == id }?.photoFile)
        dao.deleteChild(id)
        media.delete(files)
    }

    // endregion
    // region Anılar

    suspend fun allMemories() = dao.memories()
    suspend fun memory(id: String) = dao.memory(id)

    suspend fun saveMemory(memory: Memory, items: List<MediaItem>) {
        val before = dao.memory(memory.id)?.media.orEmpty().flatMap { listOfNotNull(it.file, it.editedFile) }
        val after = items.flatMap { listOfNotNull(it.file, it.editedFile) }
        media.commit(after)
        dao.saveMemory(
            memory.copy(updatedAt = System.currentTimeMillis()),
            items.mapIndexed { i, it -> MemoryMedia(it.id, memory.id, it.kind, it.file, it.editedFile, it.durationMs, i) },
        )
        media.delete(before - after.toSet())
    }

    suspend fun deleteMemories(ids: Collection<String>) {
        val set = ids.toSet()
        val files = dao.memories().filter { it.memory.id in set }.flatMap { m -> m.media.flatMap { listOfNotNull(it.file, it.editedFile) } }
        set.chunked(SQL_LIMIT).forEach { dao.deleteMemories(it) }
        media.delete(files)
    }

    suspend fun setFavorite(ids: Collection<String>, favorite: Boolean) =
        ids.chunked(SQL_LIMIT).forEach { dao.setFavorite(it, favorite, System.currentTimeMillis()) }

    suspend fun moveToCategory(ids: Collection<String>, categoryId: String?) =
        ids.chunked(SQL_LIMIT).forEach { dao.moveToCategory(it, categoryId, System.currentTimeMillis()) }

    // endregion
    // region Kategoriler

    suspend fun allCategories() = dao.categories()
    suspend fun saveCategory(category: Category) = dao.upsertCategories(listOf(category.copy(updatedAt = System.currentTimeMillis())))

    /** Kategori silinince içindeki anılar silinmez, "Kategorisiz" kalır. */
    suspend fun deleteCategory(id: String) = dao.deleteCategory(id)

    // endregion
    // region Kapsüller

    suspend fun allCapsules() = dao.capsules()
    suspend fun saveCapsule(capsule: Capsule, items: List<MediaItem>) {
        val before = dao.capsules().find { it.capsule.id == capsule.id }?.media.orEmpty().flatMap { listOfNotNull(it.file, it.editedFile) }
        val after = items.flatMap { listOfNotNull(it.file, it.editedFile) }
        media.commit(after)
        dao.saveCapsule(
            capsule.copy(updatedAt = System.currentTimeMillis()),
            items.mapIndexed { i, it -> CapsuleMedia(it.id, capsule.id, it.kind, it.file, it.editedFile, it.durationMs, i) },
        )
        media.delete(before - after.toSet())
    }

    suspend fun markCapsuleOpened(capsule: Capsule) = dao.upsertCapsules(listOf(capsule.copy(opened = true)))

    suspend fun deleteCapsule(item: CapsuleWithMedia) {
        dao.deleteCapsule(item.capsule.id)
        media.delete(item.media.flatMap { listOfNotNull(it.file, it.editedFile) })
    }

    // endregion

    companion object {
        private const val SQL_LIMIT = 500
    }
}

fun MemoryMedia.toItem() = MediaItem(id, kind, file, editedFile, durationMs)
fun CapsuleMedia.toItem() = MediaItem(id, kind, file, editedFile, durationMs)
