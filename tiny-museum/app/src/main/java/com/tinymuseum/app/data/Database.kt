package com.tinymuseum.app.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface MuseumDao {
    @Query("SELECT * FROM children ORDER BY sortOrder, name")
    fun observeChildren(): Flow<List<Child>>

    @Query("SELECT * FROM children ORDER BY sortOrder, name")
    suspend fun children(): List<Child>

    @Upsert suspend fun upsertChildren(items: List<Child>)

    @Query("DELETE FROM children WHERE id = :id")
    suspend fun deleteChild(id: String)

    @Query("SELECT * FROM categories ORDER BY sortOrder, customName")
    fun observeCategories(): Flow<List<Category>>

    @Query("SELECT * FROM categories ORDER BY sortOrder, customName")
    suspend fun categories(): List<Category>

    @Upsert suspend fun upsertCategories(items: List<Category>)

    @Query("DELETE FROM categories WHERE id = :id")
    suspend fun deleteCategory(id: String)

    @Transaction
    @Query("SELECT * FROM memories ORDER BY dateEpochDay DESC, createdAt DESC")
    fun observeMemories(): Flow<List<MemoryWithMedia>>

    @Transaction
    @Query("SELECT * FROM memories ORDER BY dateEpochDay DESC, createdAt DESC")
    suspend fun memories(): List<MemoryWithMedia>

    @Transaction
    @Query("SELECT * FROM memories WHERE id = :id")
    suspend fun memory(id: String): MemoryWithMedia?

    @Upsert suspend fun upsertMemories(items: List<Memory>)

    @Upsert suspend fun upsertMedia(items: List<MemoryMedia>)

    @Query("DELETE FROM memory_media WHERE memoryId = :memoryId")
    suspend fun deleteMediaOf(memoryId: String)

    @Query("DELETE FROM memories WHERE id IN (:ids)")
    suspend fun deleteMemories(ids: List<String>)

    @Query("UPDATE memories SET favorite = :favorite, updatedAt = :now WHERE id IN (:ids)")
    suspend fun setFavorite(ids: List<String>, favorite: Boolean, now: Long)

    @Query("UPDATE memories SET categoryId = :categoryId, updatedAt = :now WHERE id IN (:ids)")
    suspend fun moveToCategory(ids: List<String>, categoryId: String?, now: Long)

    @Transaction
    @Query("SELECT * FROM capsules ORDER BY openEpochDay")
    fun observeCapsules(): Flow<List<CapsuleWithMedia>>

    @Transaction
    @Query("SELECT * FROM capsules ORDER BY openEpochDay")
    suspend fun capsules(): List<CapsuleWithMedia>

    @Upsert suspend fun upsertCapsules(items: List<Capsule>)

    @Upsert suspend fun upsertCapsuleMedia(items: List<CapsuleMedia>)

    @Query("DELETE FROM capsule_media WHERE capsuleId = :capsuleId")
    suspend fun deleteCapsuleMediaOf(capsuleId: String)

    @Query("DELETE FROM capsules WHERE id = :id")
    suspend fun deleteCapsule(id: String)

    @Query("DELETE FROM children")
    suspend fun clearChildren()

    @Query("DELETE FROM categories")
    suspend fun clearCategories()

    @Transaction
    suspend fun saveMemory(memory: Memory, media: List<MemoryMedia>) {
        upsertMemories(listOf(memory))
        deleteMediaOf(memory.id)
        upsertMedia(media)
    }

    @Transaction
    suspend fun saveCapsule(capsule: Capsule, media: List<CapsuleMedia>) {
        upsertCapsules(listOf(capsule))
        deleteCapsuleMediaOf(capsule.id)
        upsertCapsuleMedia(media)
    }
}

@Database(
    entities = [Child::class, Category::class, Memory::class, MemoryMedia::class, Capsule::class, CapsuleMedia::class],
    version = 1,
    exportSchema = true,
)
abstract class MuseumDatabase : RoomDatabase() {
    abstract fun dao(): MuseumDao

    companion object {
        const val NAME = "tiny_museum.db"

        /**
         * fallbackToDestructiveMigration BİLEREK yok: geçişi unutulmuş bir sürüm
         * anıları silmek yerine açılmayı reddeder.
         */
        fun open(context: Context): MuseumDatabase =
            Room.databaseBuilder(context, MuseumDatabase::class.java, NAME)
                .addMigrations(*MIGRATIONS)
                .build()
    }
}
