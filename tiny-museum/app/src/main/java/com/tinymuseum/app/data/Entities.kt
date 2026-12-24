package com.tinymuseum.app.data

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Relation
import kotlinx.serialization.Serializable
import java.time.LocalDate
import java.util.UUID

/*
 * Kimlikler rastgele UUID'dir: böylece bir yedek, mevcut verilerle çakışmadan birleştirilebilir.
 * Bu sınıflar yedek dosyasının JSON biçimini de belirler. Yeni alan eklerken MUTLAKA varsayılan
 * değer verin ki eski yedekler okunabilsin; veritabanı için de Migrations.kt'ye geçiş ekleyin.
 */

fun newId(): String = UUID.randomUUID().toString()

@Serializable
@Entity(tableName = "children")
data class Child(
    @PrimaryKey val id: String = newId(),
    val name: String,
    val birthEpochDay: Long? = null,
    val photoFile: String? = null,
    val color: String = "lilac",
    val interests: String = "",
    val about: String = "",
    val galleryTheme: String = "MODERN",
    val sortOrder: Int = 0,
    val updatedAt: Long = System.currentTimeMillis(),
) {
    val birthDate: LocalDate? get() = birthEpochDay?.let(LocalDate::ofEpochDay)
}

@Serializable
@Entity(tableName = "categories")
data class Category(
    @PrimaryKey val id: String = newId(),
    /** Hazır kategorilerde boştur; adı dil dosyasından gelir. Kullanıcı değiştirirse dolar. */
    val customName: String? = null,
    val icon: String = "folder",
    val sortOrder: Int = 1000,
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "memories",
    foreignKeys = [
        ForeignKey(Child::class, ["id"], ["childId"], onDelete = ForeignKey.CASCADE),
        ForeignKey(Category::class, ["id"], ["categoryId"], onDelete = ForeignKey.SET_NULL),
    ],
    indices = [Index("childId"), Index("categoryId"), Index("dateEpochDay")],
)
data class Memory(
    @PrimaryKey val id: String = newId(),
    val childId: String,
    val categoryId: String? = null,
    val title: String,
    val dateEpochDay: Long,
    /** Yalnızca doğum tarihi bilinmiyorsa kullanılır; aksi hâlde yaş tarihten hesaplanır. */
    val manualAge: Int? = null,
    val description: String = "",
    val parentNote: String = "",
    val childWords: String = "",
    val school: String = "",
    val schoolStage: String = "NONE",
    val favorite: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
) {
    val date: LocalDate get() = LocalDate.ofEpochDay(dateEpochDay)
}

enum class MediaKind { PHOTO, VIDEO, AUDIO }

@Serializable
@Entity(
    tableName = "memory_media",
    foreignKeys = [ForeignKey(Memory::class, ["id"], ["memoryId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("memoryId")],
)
data class MemoryMedia(
    @PrimaryKey val id: String = newId(),
    val memoryId: String,
    val kind: MediaKind,
    /** Orijinal dosya: hiçbir zaman yeniden sıkıştırılmaz veya değiştirilmez. */
    val file: String,
    /** Kırpılmış/döndürülmüş kopya (varsa gösterimde bu kullanılır). */
    val editedFile: String? = null,
    val durationMs: Long = 0,
    val sortOrder: Int = 0,
) {
    val displayFile: String get() = editedFile ?: file
}

@Serializable
@Entity(
    tableName = "capsules",
    foreignKeys = [ForeignKey(Child::class, ["id"], ["childId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("childId")],
)
data class Capsule(
    @PrimaryKey val id: String = newId(),
    val childId: String,
    val title: String,
    val sender: String = "",
    val message: String = "",
    val createdEpochDay: Long = LocalDate.now().toEpochDay(),
    val openEpochDay: Long,
    val opened: Boolean = false,
    val updatedAt: Long = System.currentTimeMillis(),
) {
    fun isLocked(today: LocalDate = LocalDate.now()) = today.toEpochDay() < openEpochDay
}

@Serializable
@Entity(
    tableName = "capsule_media",
    foreignKeys = [ForeignKey(Capsule::class, ["id"], ["capsuleId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("capsuleId")],
)
data class CapsuleMedia(
    @PrimaryKey val id: String = newId(),
    val capsuleId: String,
    val kind: MediaKind,
    val file: String,
    val editedFile: String? = null,
    val durationMs: Long = 0,
    val sortOrder: Int = 0,
) {
    val displayFile: String get() = editedFile ?: file
}

data class MemoryWithMedia(
    @Embedded val memory: Memory,
    @Relation(parentColumn = "id", entityColumn = "memoryId") private val rawMedia: List<MemoryMedia>,
) {
    val media: List<MemoryMedia> get() = rawMedia.sortedBy { it.sortOrder }
    val photos: List<MemoryMedia> get() = media.filter { it.kind == MediaKind.PHOTO }

    /** Kapak: önce fotoğraf, yoksa videonun önizleme karesi. */
    val cover: MemoryMedia? get() = photos.firstOrNull() ?: media.firstOrNull { it.kind == MediaKind.VIDEO }
}

data class CapsuleWithMedia(
    @Embedded val capsule: Capsule,
    @Relation(parentColumn = "id", entityColumn = "capsuleId") private val rawMedia: List<CapsuleMedia>,
) {
    val media: List<CapsuleMedia> get() = rawMedia.sortedBy { it.sortOrder }
}
