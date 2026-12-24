package com.tinymuseum.app.media

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import androidx.core.graphics.scale
import androidx.exifinterface.media.ExifInterface
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.newId
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import java.io.File
import java.io.IOException
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import kotlin.math.max
import kotlin.math.roundToInt

/** Henüz kaydedilmemiş (bekleme klasöründeki) ya da kayıtlı bir medya dosyası. */
@Serializable
data class MediaItem(
    val id: String = newId(),
    val kind: MediaKind,
    val file: String,
    val editedFile: String? = null,
    val durationMs: Long = 0,
    val takenEpochDay: Long? = null,
) {
    val displayFile: String get() = editedFile ?: file
}

/**
 * Tüm medya dosyaları uygulamanın özel alanında tutulur; diğer uygulamalar göremez.
 *
 *  - staging/ : seçilmiş ama anısı henüz kaydedilmemiş dosyalar
 *  - media/   : kayıtlı orijinaller (bayt bayt aynı kopya)
 *  - thumbs/  : listeler için küçük önizlemeler; silinse bile yeniden üretilir
 */
class MediaStore(private val context: Context) {
    val mediaDir = File(context.filesDir, "media").apply { mkdirs() }
    private val stagingDir = File(context.filesDir, "staging").apply { mkdirs() }
    private val thumbDir = File(context.filesDir, "thumbs").apply { mkdirs() }

    fun resolve(name: String): File = File(mediaDir, name).takeIf { it.exists() } ?: File(stagingDir, name)

    /** Listeler için küçük görsel; yoksa üretir. Üretilemezse null. */
    suspend fun thumbnail(name: String, kind: MediaKind): File? = withContext(Dispatchers.IO) {
        val thumb = File(thumbDir, "$name.jpg")
        if (thumb.exists()) return@withContext thumb
        val source = resolve(name)
        if (!source.exists()) return@withContext null
        runCatching {
            val bitmap = when (kind) {
                MediaKind.PHOTO -> decode(source, THUMB_SIZE)
                MediaKind.VIDEO -> videoFrame(source)
                MediaKind.AUDIO -> null
            } ?: return@runCatching null
            val tmp = File(thumbDir, "${newId()}.tmp")
            tmp.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 85, it) }
            if (tmp.renameTo(thumb)) thumb else null
        }.getOrNull()
    }

    // region İçe aktarma

    suspend fun import(uri: Uri, kind: MediaKind): MediaItem = withContext(Dispatchers.IO) {
        val name = "${newId()}.${extensionOf(uri, kind)}"
        val target = File(stagingDir, name)
        try {
            val input = context.contentResolver.openInputStream(uri) ?: throw IOException("Cannot open $uri")
            input.use { source -> target.outputStream().use { source.copyTo(it, 1 shl 16); it.fd.sync() } }
            if (target.length() == 0L) throw IOException("Empty file")
            describe(name, kind)
        } catch (e: Exception) {
            target.delete()
            throw e
        }
    }

    private fun extensionOf(uri: Uri, kind: MediaKind): String {
        val mime = context.contentResolver.getType(uri)
        val ext = mime?.let { MimeTypeMap.getSingleton().getExtensionFromMimeType(it) }
            ?: uri.lastPathSegment?.substringAfterLast('.', "")
        return ext?.lowercase()?.takeIf { it.matches(Regex("[a-z0-9]{2,5}")) } ?: defaultExtension(kind)
    }

    private fun defaultExtension(kind: MediaKind) = when (kind) {
        MediaKind.PHOTO -> "jpg"
        MediaKind.VIDEO -> "mp4"
        MediaKind.AUDIO -> "m4a"
    }

    /** Kamera veya ses kaydının yazacağı boş dosya. */
    fun newStagingFile(kind: MediaKind): File = File(stagingDir, "${newId()}.${defaultExtension(kind)}")

    fun shareableUri(file: File): Uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)

    /** Kamera/kayıt bittikten sonra çağrılır; dosya boşsa (iptal) null döner. */
    suspend fun adopt(fileName: String, kind: MediaKind): MediaItem? = withContext(Dispatchers.IO) {
        val file = File(stagingDir, fileName)
        if (!file.exists() || file.length() == 0L) {
            file.delete()
            null
        } else describe(fileName, kind)
    }

    private fun describe(name: String, kind: MediaKind): MediaItem {
        val file = File(stagingDir, name)
        return MediaItem(
            kind = kind,
            file = name,
            durationMs = if (kind == MediaKind.PHOTO) 0 else durationOf(file),
            takenEpochDay = if (kind == MediaKind.PHOTO) takenDate(file)?.toEpochDay() else null,
        )
    }

    private fun takenDate(file: File): LocalDate? = runCatching {
        ExifInterface(file).getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL)?.let {
            LocalDateTime.parse(it, DateTimeFormatter.ofPattern("yyyy:MM:dd HH:mm:ss")).toLocalDate()
        }?.takeIf { it.year >= 1990 && !it.isAfter(LocalDate.now()) }
    }.getOrNull()

    private fun durationOf(file: File): Long = withRetriever(file) {
        it.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()
    } ?: 0

    private fun videoFrame(file: File): Bitmap? = withRetriever(file) { it.getFrameAtTime(0) }?.let { fit(it, THUMB_SIZE) }

    private fun <T> withRetriever(file: File, block: (MediaMetadataRetriever) -> T?): T? = runCatching {
        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(file.path)
            block(retriever)
        } finally {
            retriever.release()
        }
    }.getOrNull()

    // endregion
    // region Kaydetme ve silme

    /** Bekleyen dosyaları kalıcı klasöre taşır. Veritabanı kaydından ÖNCE çağrılmalıdır. */
    suspend fun commit(names: List<String>) = withContext(Dispatchers.IO) {
        names.forEach { name ->
            val staged = File(stagingDir, name)
            val target = File(mediaDir, name)
            if (staged.exists() && !target.exists() && !staged.renameTo(target)) {
                staged.copyTo(target)
                staged.delete()
            }
            if (!target.exists()) throw IOException("Missing media $name")
        }
    }

    /** Veritabanı kaydı silindikten SONRA çağrılmalıdır. */
    suspend fun delete(names: Collection<String>) = withContext(Dispatchers.IO) {
        names.forEach { name ->
            File(mediaDir, name).delete()
            File(stagingDir, name).delete()
            File(thumbDir, "$name.jpg").delete()
        }
    }

    suspend fun discardStaged(names: Collection<String>) = withContext(Dispatchers.IO) {
        names.forEach { File(stagingDir, it).delete() }
    }

    /** Yarım kalmış eklemelerden artan, iki günden eski dosyaları temizler. Kayıtlı medyaya dokunmaz. */
    suspend fun cleanStaging() = withContext(Dispatchers.IO) {
        val limit = System.currentTimeMillis() - 2 * 24 * 3600 * 1000L
        stagingDir.listFiles()?.filter { it.lastModified() < limit }?.forEach { it.delete() }
        Unit
    }

    fun storageBytes(): Long = listOf(mediaDir, thumbDir, stagingDir).sumOf { dir -> dir.listFiles()?.sumOf { it.length() } ?: 0 }

    // endregion
    // region Görsel işleme

    /** Kırpma alanı 0..1 oranlarıyla, döndürme uygulandıktan SONRAKİ görsele göre verilir. Orijinal değişmez. */
    suspend fun edit(name: String, quarterTurns: Int, crop: CropRect): String = withContext(Dispatchers.IO) {
        val source = decode(resolve(name), EDIT_SIZE) ?: throw IOException("Cannot decode $name")
        val rotated = if (quarterTurns % 4 == 0) source else Bitmap.createBitmap(
            source, 0, 0, source.width, source.height, Matrix().apply { postRotate(90f * quarterTurns) }, true,
        )
        val x = (crop.left * rotated.width).roundToInt().coerceIn(0, rotated.width - 1)
        val y = (crop.top * rotated.height).roundToInt().coerceIn(0, rotated.height - 1)
        val w = ((crop.right - crop.left) * rotated.width).roundToInt().coerceIn(1, rotated.width - x)
        val h = ((crop.bottom - crop.top) * rotated.height).roundToInt().coerceIn(1, rotated.height - y)
        val result = Bitmap.createBitmap(rotated, x, y, w, h)
        val target = File(stagingDir, "${newId()}.jpg")
        target.outputStream().use { result.compress(Bitmap.CompressFormat.JPEG, 95, it) }
        target.name
    }

    /** Uzun kenarı en fazla [maxSide] olacak şekilde, EXIF yönü düzeltilmiş görsel. */
    suspend fun load(name: String, maxSide: Int): Bitmap? = withContext(Dispatchers.IO) {
        runCatching { decode(resolve(name), maxSide) }.getOrNull()
    }

    private fun decode(file: File, maxSide: Int): Bitmap? {
        if (Build.VERSION.SDK_INT >= 28) {
            // ImageDecoder yönü kendisi düzeltir; HEIC'te BitmapFactory + EXIF çift döndürmeye yol açar.
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(file)) { decoder, info, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                val scale = maxSide.toFloat() / max(info.size.width, info.size.height)
                if (scale < 1f) decoder.setTargetSize(
                    (info.size.width * scale).roundToInt().coerceAtLeast(1),
                    (info.size.height * scale).roundToInt().coerceAtLeast(1),
                )
            }
        }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        if (bounds.outWidth <= 0) return null
        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val raw = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return null
        val exif = ExifInterface(file)
        val matrix = Matrix().apply {
            if (exif.isFlipped) postScale(-1f, 1f)
            postRotate(exif.rotationDegrees.toFloat())
        }
        val upright = if (matrix.isIdentity) raw else Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, matrix, true)
        return fit(upright, maxSide)
    }

    private fun fit(bitmap: Bitmap, maxSide: Int): Bitmap {
        val scale = maxSide.toFloat() / max(bitmap.width, bitmap.height)
        if (scale >= 1f) return bitmap
        return bitmap.scale((bitmap.width * scale).roundToInt().coerceAtLeast(1), (bitmap.height * scale).roundToInt().coerceAtLeast(1))
    }

    // endregion

    companion object {
        private const val THUMB_SIZE = 720
        private const val EDIT_SIZE = 4096
    }
}

data class CropRect(val left: Float = 0f, val top: Float = 0f, val right: Float = 1f, val bottom: Float = 1f)
