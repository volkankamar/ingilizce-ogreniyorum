package com.tinymuseum.app.backup

import android.content.Context
import android.net.Uri
import androidx.room.withTransaction
import com.tinymuseum.app.data.Capsule
import com.tinymuseum.app.data.CapsuleMedia
import com.tinymuseum.app.data.Category
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.Memory
import com.tinymuseum.app.data.MemoryMedia
import com.tinymuseum.app.data.MuseumDatabase
import com.tinymuseum.app.data.displayName
import com.tinymuseum.app.domain.MemoryFilter
import com.tinymuseum.app.media.MediaStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.BufferedInputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.time.LocalDate
import java.util.zip.Deflater
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

@Serializable
data class BackupManifest(
    val format: Int = FORMAT,
    val createdAt: Long = 0,
    val children: List<Child> = emptyList(),
    val categories: List<Category> = emptyList(),
    val memories: List<Memory> = emptyList(),
    val memoryMedia: List<MemoryMedia> = emptyList(),
    val capsules: List<Capsule> = emptyList(),
    val capsuleMedia: List<CapsuleMedia> = emptyList(),
) {
    val files: Set<String>
        get() = (children.mapNotNull { it.photoFile } + memoryMedia.flatMap { listOfNotNull(it.file, it.editedFile) } +
            capsuleMedia.flatMap { listOfNotNull(it.file, it.editedFile) }).toSet()

    companion object { const val FORMAT = 1 }
}

enum class RestoreMode { MERGE, REPLACE }

class PasswordRequiredException : IOException("Password required")
class NotABackupException : IOException("Not a Tiny Museum backup")
class NewerBackupException : IOException("Backup was made by a newer app version")

data class BackupResult(val memories: Int, val files: Int, val missingFiles: Int)

typealias Progress = (done: Int, total: Int) -> Unit

class BackupManager(private val context: Context, private val db: MuseumDatabase, private val media: MediaStore) {
    private val dao = db.dao()
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private suspend fun snapshot(): BackupManifest = db.withTransaction {
        val memories = dao.memories()
        val capsules = dao.capsules()
        BackupManifest(
            createdAt = System.currentTimeMillis(),
            children = dao.children(),
            categories = dao.categories(),
            memories = memories.map { it.memory },
            memoryMedia = memories.flatMap { it.media },
            capsules = capsules.map { it.capsule },
            capsuleMedia = capsules.flatMap { it.media },
        )
    }

    // region Yedekleme

    suspend fun backup(target: Uri, password: String?, progress: Progress): BackupResult =
        writeTo(target) { backup(it, password, progress) }

    suspend fun backup(out: OutputStream, password: String?, progress: Progress = { _, _ -> }): BackupResult = withContext(Dispatchers.IO) {
        val manifest = snapshot()
        val sink = if (password.isNullOrEmpty()) out else ChunkedCrypto.encrypt(out, password.toCharArray())
        var missing = 0
        ZipOutputStream(sink.buffered(1 shl 16)).use { zip ->
            zip.setLevel(Deflater.NO_COMPRESSION) // Fotoğraf ve videolar zaten sıkıştırılmıştır.
            zip.putNextEntry(ZipEntry(MANIFEST))
            zip.write(json.encodeToString(BackupManifest.serializer(), manifest).toByteArray())
            zip.closeEntry()
            manifest.files.forEachIndexed { i, name ->
                ensureActive()
                val file = File(media.mediaDir, name)
                if (file.exists()) {
                    zip.putNextEntry(ZipEntry(MEDIA_PREFIX + name))
                    file.inputStream().use { it.copyTo(zip, 1 shl 16) }
                    zip.closeEntry()
                } else missing++
                progress(i + 1, manifest.files.size)
            }
            zip.putNextEntry(ZipEntry(END_MARKER))
            zip.closeEntry()
        }
        BackupResult(manifest.memories.size, manifest.files.size - missing, missing)
    }

    // endregion
    // region Geri yükleme

    fun needsPassword(source: Uri): Boolean = open(source).use { readMagic(it) }

    private fun open(source: Uri): BufferedInputStream =
        (context.contentResolver.openInputStream(source) ?: throw IOException("Cannot open backup")).buffered(1 shl 16)

    private fun readMagic(input: BufferedInputStream): Boolean {
        input.mark(ChunkedCrypto.MAGIC.size)
        val head = ByteArray(ChunkedCrypto.MAGIC.size)
        var n = 0
        while (n < head.size) { val r = input.read(head, n, head.size - n); if (r < 0) break; n += r }
        if (head.contentEquals(ChunkedCrypto.MAGIC)) return true
        input.reset()
        return false
    }

    suspend fun restore(source: Uri, password: String?, mode: RestoreMode, progress: Progress): BackupResult =
        withContext(Dispatchers.IO) { open(source).use { restore(it, password, mode, progress) } }

    /**
     * Önce yedeğin TAMAMI geçici klasöre açılıp doğrulanır; mevcut verilere ancak ondan sonra
     * dokunulur. Bozuk dosya veya yanlış parola mevcut anıları asla etkilemez.
     */
    suspend fun restore(input: InputStream, password: String?, mode: RestoreMode, progress: Progress = { _, _ -> }): BackupResult =
        withContext(Dispatchers.IO) {
            val buffered = input as? BufferedInputStream ?: input.buffered()
            val plain = if (readMagic(buffered)) {
                if (password.isNullOrEmpty()) throw PasswordRequiredException()
                ChunkedCrypto.decrypt(buffered, password.toCharArray())
            } else buffered

            // filesDir altında: media/ ile aynı disk bölümünde olduğundan taşıma anlıktır.
            val temp = File(context.filesDir, "restore").apply { deleteRecursively(); mkdirs() }
            try {
                val manifest = unpack(plain, temp, progress)
                apply(manifest, temp, mode)
            } finally {
                temp.deleteRecursively()
            }
        }

    private suspend fun unpack(input: InputStream, temp: File, progress: Progress): BackupManifest {
        var manifest: BackupManifest? = null
        var total = 0
        var count = 0
        var complete = false
        val zip = ZipInputStream(input)
        while (true) {
            val entry = zip.nextEntry ?: break
            kotlin.coroutines.coroutineContext.ensureActive()
            when {
                entry.name == END_MARKER -> complete = true
                entry.name == MANIFEST -> {
                    manifest = runCatching { json.decodeFromString(BackupManifest.serializer(), zip.readBytes().decodeToString()) }
                        .getOrElse { throw NotABackupException() }
                    if (manifest.format > BackupManifest.FORMAT) throw NewerBackupException()
                    if (!manifest.files.all(SAFE_NAME::matches)) throw NotABackupException()
                    total = manifest.files.size
                }
                entry.name.startsWith(MEDIA_PREFIX) -> {
                    val name = entry.name.removePrefix(MEDIA_PREFIX)
                    // Kötü niyetli "../" yollarının uygulama dosyalarının üzerine yazmasını engeller.
                    if (!SAFE_NAME.matches(name)) throw NotABackupException()
                    File(temp, name).outputStream().use { zip.copyTo(it, 1 shl 16) }
                    progress(++count, total)
                }
            }
        }
        // Şifreli dosyada son parçanın da doğrulanması (kesik dosyanın fark edilmesi) için sonuna dek oku.
        val sink = ByteArray(8192)
        while (input.read(sink) >= 0) Unit
        if (manifest == null) throw NotABackupException()
        if (!complete) throw IOException("Truncated backup") // Yarım inmiş/kopyalanmış dosya
        return manifest
    }

    /**
     * Uygulama yeniden kurulunca aynı çocuğun kimliği değişir. Birleştirirken profil çiftlenmesin diye
     * yedekteki çocuk, telefondaki aynı adlı tek profille eşlenir ve o profilin boş alanları doldurulur.
     */
    private fun matchChildren(m: BackupManifest, local: List<Child>): BackupManifest {
        val localIds = local.mapTo(HashSet()) { it.id }
        val backupIds = m.children.mapTo(HashSet()) { it.id }
        fun key(child: Child) = MemoryFilter.normalize(child.name.trim())
        val localByName = local.filter { it.id !in backupIds }.groupBy(::key)
        val pairs = m.children.filter { it.id !in localIds }.groupBy(::key).mapNotNull { (name, incoming) ->
            val same = localByName[name]
            if (name.isNotEmpty() && incoming.size == 1 && same?.size == 1) incoming[0].id to same[0] else null
        }.toMap()
        if (pairs.isEmpty()) return m
        return m.copy(
            children = m.children.map { old ->
                val mine = pairs[old.id] ?: return@map old
                // Doğum tarihi girilmemiş profil henüz doldurulmamıştır; yedekteki bilgiler olduğu gibi alınır.
                val merged = if (mine.birthEpochDay == null) old.copy(id = mine.id, photoFile = mine.photoFile ?: old.photoFile, sortOrder = mine.sortOrder, updatedAt = mine.updatedAt)
                else mine.copy(photoFile = mine.photoFile ?: old.photoFile, interests = mine.interests.ifBlank { old.interests }, about = mine.about.ifBlank { old.about })
                if (merged == mine) mine else merged.copy(updatedAt = maxOf(System.currentTimeMillis(), mine.updatedAt + 1))
            },
            memories = m.memories.map { pairs[it.childId]?.let { child -> it.copy(childId = child.id) } ?: it },
            capsules = m.capsules.map { pairs[it.childId]?.let { child -> it.copy(childId = child.id) } ?: it },
        )
    }

    private suspend fun apply(backup: BackupManifest, temp: File, mode: RestoreMode): BackupResult {
        val before = snapshot()
        val m = if (mode == RestoreMode.MERGE) matchChildren(backup, before.children) else backup
        val local = if (mode == RestoreMode.MERGE) before else BackupManifest()

        // Birleştirmede iki tarafta da olan kayıtlardan daha yeni olanı kalır.
        fun <T> newer(incoming: List<T>, existing: List<T>, id: (T) -> String, time: (T) -> Long): List<T> {
            val current = existing.associateBy(id)
            return incoming.filter { item -> current[id(item)]?.let { time(it) < time(item) } ?: true }
        }
        val children = newer(m.children, local.children, Child::id, Child::updatedAt)
        val categories = newer(m.categories, local.categories, Category::id, Category::updatedAt)
        val memories = newer(m.memories, local.memories, Memory::id, Memory::updatedAt)
        val capsules = newer(m.capsules, local.capsules, Capsule::id, Capsule::updatedAt)
        val memoryIds = memories.mapTo(HashSet()) { it.id }
        val capsuleIds = capsules.mapTo(HashSet()) { it.id }
        val memoryMedia = m.memoryMedia.filter { it.memoryId in memoryIds }
        val capsuleMedia = m.capsuleMedia.filter { it.capsuleId in capsuleIds }

        val needed = BackupManifest(children = children, memoryMedia = memoryMedia, capsuleMedia = capsuleMedia).files
        var missing = 0
        needed.forEach { name ->
            val staged = File(temp, name)
            val target = File(media.mediaDir, name)
            if (staged.exists()) {
                if (!target.exists() && !staged.renameTo(target)) staged.copyTo(target)
            } else if (!target.exists()) missing++
        }
        db.withTransaction {
            if (mode == RestoreMode.REPLACE) {
                dao.clearChildren() // Anılar ve kapsüller zincirleme silinir.
                dao.clearCategories()
            }
            dao.upsertCategories(categories)
            dao.upsertChildren(children)
            memoryIds.forEach { dao.deleteMediaOf(it) }
            capsuleIds.forEach { dao.deleteCapsuleMediaOf(it) }
            dao.upsertMemories(memories)
            dao.upsertMedia(memoryMedia)
            dao.upsertCapsules(capsules)
            dao.upsertCapsuleMedia(capsuleMedia)
        }
        media.delete(before.files - snapshot().files)
        return BackupResult(memories.size, needed.size - missing, missing)
    }

    // endregion
    // region Klasörlü dışa aktarma

    /** Bilgisayarda Tiny Museum olmadan da gezilebilen klasörler + Excel'de açılabilen liste. */
    suspend fun export(target: Uri, string: (Int) -> String, progress: Progress): BackupResult = writeTo(target) { out ->
        withContext(Dispatchers.IO) {
            val m = snapshot()
            val children = m.children.associateBy { it.id }
            val categories = m.categories.associateBy { it.id }
            val mediaOf = m.memoryMedia.groupBy { it.memoryId }
            var files = 0
            var missing = 0
            ZipOutputStream(out.buffered(1 shl 16)).use { zip ->
                zip.setLevel(Deflater.NO_COMPRESSION)
                val csv = StringBuilder("\uFEFFÇocuk;Tarih;Başlık;Kategori;Açıklama;Ebeveyn notu;Çocuğun sözleri;Okul;Favori;Klasör\r\n")
                val used = HashSet<String>()
                m.memories.sortedWith(compareBy({ it.dateEpochDay }, { it.createdAt })).forEachIndexed { i, memory ->
                    ensureActive()
                    val child = children[memory.childId]?.name.orEmpty()
                    val base = "${safe(child)}/${memory.date.year}/${memory.date} ${safe(memory.title)}".trimEnd(' ', '.')
                    var folder = base
                    var n = 2
                    while (!used.add(folder.lowercase())) folder = "$base (${n++})"
                    csv.append(
                        listOf(
                            child, memory.date.toString(), memory.title,
                            memory.categoryId?.let(categories::get)?.displayName(string).orEmpty(),
                            memory.description, memory.parentNote, memory.childWords, memory.school,
                            if (memory.favorite) "★" else "", folder,
                        ).joinToString(";", postfix = "\r\n", transform = ::csvCell),
                    )
                    mediaOf[memory.id].orEmpty().sortedBy { it.sortOrder }.forEachIndexed { j, item ->
                        listOfNotNull(item.file to "", item.editedFile?.let { it to " (düzenlenmiş)" }).forEach { (name, suffix) ->
                            val file = File(media.mediaDir, name)
                            if (file.exists()) {
                                zip.putNextEntry(ZipEntry("$folder/${j + 1}$suffix.${file.extension}"))
                                file.inputStream().use { it.copyTo(zip, 1 shl 16) }
                                zip.closeEntry()
                                files++
                            } else missing++
                        }
                    }
                    progress(i + 1, m.memories.size)
                }
                zip.putNextEntry(ZipEntry("anilar.csv"))
                zip.write(csv.toString().toByteArray())
                zip.closeEntry()
            }
            BackupResult(m.memories.size, files, missing)
        }
    }

    private fun safe(text: String) = text.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "_").trim().take(60).ifBlank { "_" }.replace(Regex("^\\.+"), "_")

    private fun csvCell(text: String): String {
        // =, +, -, @ ile başlayan metinleri Excel formül sanmasın.
        val value = if (text.firstOrNull() in listOf('=', '+', '-', '@')) "'$text" else text
        return "\"" + value.replace("\"", "\"\"") + "\""
    }

    // endregion

    private suspend fun <T> writeTo(target: Uri, block: suspend (OutputStream) -> T): T = withContext(Dispatchers.IO) {
        val out = context.contentResolver.openOutputStream(target, "wt") ?: throw IOException("Cannot write to $target")
        out.use { block(it) }
    }

    companion object {
        private const val MANIFEST = "manifest.json"
        private const val END_MARKER = "end"
        private const val MEDIA_PREFIX = "media/"
        private val SAFE_NAME = Regex("[A-Za-z0-9_-]+\\.[A-Za-z0-9]{2,5}")
        fun fileName(prefix: String, extension: String) = "$prefix-${LocalDate.now()}.$extension"
    }
}
