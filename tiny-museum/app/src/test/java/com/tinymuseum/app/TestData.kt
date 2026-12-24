package com.tinymuseum.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import com.tinymuseum.app.data.Memory
import com.tinymuseum.app.data.MuseumRepository
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.media.MediaItem
import java.io.File
import java.time.LocalDate
import kotlin.random.Random

/** Testler ve ekran görüntüleri için çocuk çizimi benzeri görseller. */
object TestData {
    fun drawing(context: Context, seed: Int, w: Int = 1200, h: Int = 900, exifDate: String? = null, orientation: Int? = null): File {
        val r = Random(seed)
        val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bitmap)
        val sky = listOf("#CFE8F5", "#FCE8C8", "#E6DDF3", "#DDEFD9", "#FBDDDD")
        c.drawColor(Color.parseColor(sky[seed % sky.size]))
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        fun crayon(color: String, width: Float) = p.apply { this.color = Color.parseColor(color); style = Paint.Style.STROKE; strokeWidth = width; strokeCap = Paint.Cap.ROUND }
        listOf("#E4572E", "#F3A712", "#F6D743", "#6DA34D", "#3E8EC4", "#8661C1").forEachIndexed { i, col ->
            c.drawArc(RectF(w * 0.12f + i * 24, h * 0.22f + i * 24, w * 0.88f - i * 24, h * 1.25f - i * 24), 180f, 180f, false, crayon(col, 24f))
        }
        p.style = Paint.Style.FILL; p.color = Color.parseColor("#F9C22E"); c.drawCircle(w * 0.86f, h * 0.16f, h * 0.09f, p)
        repeat(9) { a -> val t = Math.toRadians(a * 40.0); c.drawLine(w * 0.86f + (h * 0.11 * Math.cos(t)).toFloat(), h * 0.16f + (h * 0.11 * Math.sin(t)).toFloat(), w * 0.86f + (h * 0.15 * Math.cos(t)).toFloat(), h * 0.16f + (h * 0.15 * Math.sin(t)).toFloat(), crayon("#F9C22E", 9f)) }
        p.style = Paint.Style.FILL; p.color = Color.parseColor("#8CBF6A"); c.drawRect(0f, h * 0.8f, w.toFloat(), h.toFloat(), p)
        val x = w * (0.3f + r.nextFloat() * 0.15f)
        p.color = Color.parseColor("#E9B872"); c.drawRect(x, h * 0.52f, x + w * 0.22f, h * 0.82f, p)
        p.color = Color.parseColor("#C8553D"); c.drawPath(Path().apply { moveTo(x - 30, h * 0.52f); lineTo(x + w * 0.11f, h * 0.34f); lineTo(x + w * 0.22f + 30, h * 0.52f); close() }, p)
        p.color = Color.parseColor("#7A4E2D"); c.drawRect(x + w * 0.08f, h * 0.65f, x + w * 0.14f, h * 0.82f, p)
        repeat(6) { val fx = r.nextFloat() * w; val fy = h * (0.84f + r.nextFloat() * 0.1f); p.style = Paint.Style.FILL; p.color = Color.HSVToColor(floatArrayOf(r.nextFloat() * 360, 0.55f, 0.9f)); c.drawCircle(fx, fy, 16f, p) }
        val file = File(context.cacheDir, "drawing-$seed-$w-$h-$orientation.jpg")
        file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 92, it) }
        if (exifDate != null || orientation != null) ExifInterface(file).apply {
            exifDate?.let { setAttribute(ExifInterface.TAG_DATETIME_ORIGINAL, it) }
            orientation?.let { setAttribute(ExifInterface.TAG_ORIENTATION, it.toString()) }
            saveAttributes()
        }
        return file
    }

    suspend fun import(app: TinyMuseumApp, file: File): MediaItem = app.media.import(Uri.fromFile(file), MediaKind.PHOTO)

    suspend fun add(app: TinyMuseumApp, childId: String, title: String, date: LocalDate, category: String = "drawings", photos: Int = 1, seed: Int = title.hashCode().and(0xff), change: (Memory) -> Memory = { it }): Memory {
        val portrait = seed % 3 == 0
        val media = (0 until photos).map { import(app, drawing(app, seed + it, if (portrait) 900 else 1200, if (portrait) 1200 else 900)) }
        val memory = change(Memory(childId = childId, categoryId = category, title = title, dateEpochDay = date.toEpochDay()))
        app.repository.saveMemory(memory, media)
        return memory
    }

    /** Dolu bir müze: iki çocuk, birkaç yıl, farklı kategoriler. */
    suspend fun fill(app: TinyMuseumApp) {
        val repo: MuseumRepository = app.repository
        val (a, b) = repo.allChildren()
        repo.saveChild(a.copy(name = "Ela", birthEpochDay = LocalDate.now().minusYears(8).minusMonths(3).toEpochDay(), about = "Renkleri ve gökkuşaklarını çok seviyor.", interests = "Resim, dans, kitaplar"))
        repo.saveChild(b.copy(name = "Can Deniz", birthEpochDay = LocalDate.now().minusYears(5).minusMonths(7).toEpochDay()))
        val today = LocalDate.now()
        add(app, a.id, "Gökkuşağının altındaki evimiz", today.minusYears(1), seed = 1) { it.copy(description = "Bu evde hepimiz varız ama saklambaç oynadığımız için görünmüyoruz.", childWords = "Anne, biz evin arkasındayız!", parentNote = "Bu resmi mutfak masasında, yağmurlu bir günde yaptın. Bitirince hemen duvara asmamızı istedin.", favorite = true, school = "Papatya Anaokulu", schoolStage = "KINDERGARTEN") }
        add(app, a.id, "Bahar bahçesi", today.minusYears(3).minusDays(40), seed = 3) { it.copy(schoolStage = "KINDERGARTEN") }
        add(app, a.id, "Güneşli gün", today.minusMonths(2), seed = 5) { it.copy(favorite = true) }
        add(app, a.id, "Okul sergisi", today.minusMonths(5), "school", photos = 3, seed = 7) { it.copy(description = "İlk okul sergisi.", schoolStage = "PRIMARY") }
        add(app, a.id, "Yüzme madalyası", today.minusMonths(8), "medals", seed = 9)
        add(app, a.id, "Bulutlar", today.minusDays(20), "funny", photos = 0) { it.copy(childWords = "Bulutlar gökyüzünün yastığı mı?") }
        add(app, b.id, "Dinozor ormanı", today.minusDays(12), seed = 4)
        add(app, b.id, "İlk basketbol maçı", today.minusDays(50), "sports", seed = 6)
    }
}
