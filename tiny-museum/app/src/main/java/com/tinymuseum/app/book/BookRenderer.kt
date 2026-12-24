package com.tinymuseum.app.book

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.StaticLayout
import android.text.TextPaint
import android.text.style.AbsoluteSizeSpan
import android.text.style.ForegroundColorSpan
import android.text.style.MetricAffectingSpan
import androidx.compose.ui.graphics.toArgb
import androidx.core.content.res.ResourcesCompat
import androidx.core.graphics.ColorUtils
import androidx.core.graphics.createBitmap
import androidx.core.graphics.withTranslation
import com.tinymuseum.app.R
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MemoryMedia
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.domain.ageText
import com.tinymuseum.app.domain.formatDate
import com.tinymuseum.app.media.MediaStore
import com.tinymuseum.app.ui.theme.ChildPalette
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * A4 sayfaları nokta (1/72 inç) biriminde çizer. Aynı çizim hem ekrandaki önizleme hem de
 * 300 dpi baskı için kullanıldığından önizleme ile PDF birebir aynıdır.
 *
 * @param text seçili dile göre ayarlanmış context
 */
class BookRenderer(private val text: Context, private val media: MediaStore, private val spec: BookSpec) {
    private val template = spec.template
    private val palette = ChildPalette.of(spec.child.color)

    private val serifBold = font(R.font.cormorant_bold)
    private val serif = font(R.font.cormorant_medium)
    private val serifItalic = font(R.font.cormorant_italic)
    private val sans = font(R.font.figtree_regular)
    private val sansBold = font(R.font.figtree_semibold)
    private fun font(id: Int): Typeface = ResourcesCompat.getFont(text, id) ?: Typeface.DEFAULT

    private val ink = Color.parseColor("#2B241D")
    private val muted = Color.parseColor("#756857")
    private val deep = palette.deep.toArgb()
    private val main = palette.main.toArgb()
    private val accent = palette.accent.toArgb()
    private val soft = palette.soft.toArgb()
    private val wood = Color.parseColor("#8A6242")
    private val gold = Color.parseColor("#B8975A")
    private val headingColor = if (template == BookTemplate.CLASSIC) Color.parseColor("#5A3D27") else deep

    val pages: List<BookPage> = plan()

    // region Sayfa planı

    private fun plan(): List<BookPage> = buildList {
        add(BookPage.Cover)
        if (spec.message.isNotBlank()) {
            var rest: CharSequence? = styled { append(spec.message.trim(), serif, 17f, ink) }
            var first = true
            while (rest != null) {
                val (layout, next) = fit(rest, BODY_WIDTH, if (first) 520f else 620f, 1.35f)
                add(BookPage.Message(if (first) text.getString(R.string.book_message_heading) else "", layout))
                rest = next
                first = false
            }
        }
        val quoteOnly = spec.memories.filter { it.cover == null && it.memory.categoryId == BuiltinCategory.FUNNY.id }
        val quotes = spec.memories.sortedBy { it.memory.dateEpochDay }.mapNotNull(::quote)
        val sections = (spec.memories - quoteOnly.toSet()).groupBy(::sectionOf)
        SECTIONS.forEach { section ->
            sections[section].orEmpty().sortedBy { it.memory.dateEpochDay }.forEach { addMemory(text.getString(section), it) }
        }
        val page = mutableListOf<StaticLayout>()
        var height = 0f
        quotes.forEach { q ->
            if (page.isNotEmpty() && height + q.points + QUOTE_GAP > 640f) {
                add(BookPage.Quotes(text.getString(R.string.book_quotes), page.toList()))
                page.clear(); height = 0f
            }
            page += q
            height += q.points + QUOTE_GAP
        }
        if (page.isNotEmpty()) add(BookPage.Quotes(text.getString(R.string.book_quotes), page.toList()))
        add(BookPage.Closing)
    }

    private fun MutableList<BookPage>.addMemory(section: String, item: MemoryWithMedia) {
        val visuals = item.media.filter { it.kind != MediaKind.AUDIO }
        val body = memoryText(item)
        if (visuals.isEmpty()) {
            addText(section, body)
            return
        }
        val first = visuals.take(PHOTOS_PER_PAGE)
        val full = layout(body, BODY_WIDTH)
        val photoHeight = (CONTENT_HEIGHT - 24f - full.points).coerceIn(330f, 520f)
        val (fitted, rest) = fit(body, BODY_WIDTH, CONTENT_HEIGHT - 24f - photoHeight)
        add(BookPage.Photos(section, first, fitted, photoHeight))
        if (rest != null) addText(section, rest)
        visuals.drop(PHOTOS_PER_PAGE).chunked(PHOTOS_PER_PAGE).forEach { add(BookPage.Photos(section, it, null, CONTENT_HEIGHT)) }
    }

    private fun MutableList<BookPage>.addText(section: String, body: CharSequence) {
        var rest: CharSequence? = body
        while (rest != null) {
            val (layout, next) = fit(rest, BODY_WIDTH, CONTENT_HEIGHT)
            add(BookPage.TextOnly(section, layout))
            rest = next
        }
    }

    private fun sectionOf(item: MemoryWithMedia): Int = when (item.memory.categoryId) {
        in BuiltinCategory.ARTWORK -> R.string.book_section_art
        in BuiltinCategory.PRIZES -> R.string.book_section_prizes
        BuiltinCategory.SCHOOL.id, BuiltinCategory.TEACHERS.id -> R.string.book_section_school
        else -> R.string.book_section_memories
    }

    private fun meta(item: MemoryWithMedia): String =
        listOfNotNull(text.formatDate(item.memory.date), text.ageText(item, spec.child)).joinToString("  ·  ")

    private fun memoryText(item: MemoryWithMedia) = styled {
        val m = item.memory
        append(m.title.trim(), if (template == BookTemplate.MODERN) sansBold else serifBold, if (template == BookTemplate.MODERN) 20f else 27f, headingColor)
        append("\n" + meta(item), sans, 10.5f, muted)
        if (m.school.isNotBlank()) append("  ·  " + m.school.trim(), sans, 10.5f, muted)
        if (m.childWords.isNotBlank()) append("\n\n“${m.childWords.trim()}”", serifItalic, 17f, deep)
        if (m.description.isNotBlank()) append("\n\n" + m.description.trim(), sans, 12f, ink)
        if (spec.includeParentNotes && m.parentNote.isNotBlank()) {
            append("\n\n" + text.getString(R.string.field_parent_note), sansBold, 10.5f, deep)
            append("\n" + m.parentNote.trim(), serif, 15.5f, ink)
        }
        val extras = listOfNotNull(
            R.string.book_has_audio.takeIf { item.media.any { it.kind == MediaKind.AUDIO } },
            R.string.book_has_video.takeIf { item.media.any { it.kind == MediaKind.VIDEO } },
        )
        if (extras.isNotEmpty()) append("\n\n" + extras.joinToString(" ") { text.getString(it) }, sans, 9.5f, muted)
    }

    private fun quote(item: MemoryWithMedia): StaticLayout? {
        val m = item.memory
        val funny = m.categoryId == BuiltinCategory.FUNNY.id
        val words = m.childWords.ifBlank { if (funny && item.cover == null) m.description.ifBlank { m.title } else "" }.trim()
        if (words.isEmpty()) return null
        // Fotoğraflı anılarda söz zaten kendi sayfasında; burada yalnızca "Komik Sözlerim" toplanır.
        if (!funny) return null
        return fit(styled {
            append("“$words”", serifItalic, 21f, deep)
            append("\n" + meta(item), sans, 10.5f, muted)
        }, BODY_WIDTH - 40, 560f).first
    }

    // endregion
    // region Metin

    private class FontSpan(private val face: Typeface) : MetricAffectingSpan() {
        override fun updateDrawState(tp: TextPaint) { tp.typeface = face; tp.fontFeatureSettings = "lnum" }
        override fun updateMeasureState(tp: TextPaint) { tp.typeface = face; tp.fontFeatureSettings = "lnum" }
    }

    private fun styled(block: SpannableStringBuilder.() -> Unit) = SpannableStringBuilder().apply(block)

    /** Punto değerleri x[TEXT_SCALE] tutulur: yazı ölçüleri tam sayıya yuvarlandığında hassasiyet kaybolmaz. */
    private fun SpannableStringBuilder.append(value: String, face: Typeface, size: Float, color: Int) {
        val start = length
        append(value)
        setSpan(FontSpan(face), start, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        setSpan(AbsoluteSizeSpan((size * TEXT_SCALE).roundToInt()), start, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        setSpan(ForegroundColorSpan(color), start, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }

    private val centered get() = template != BookTemplate.MODERN

    private fun layout(value: CharSequence, width: Int, spacing: Float = 1.15f, center: Boolean = centered): StaticLayout {
        val paint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { textSize = 12f * TEXT_SCALE; typeface = sans }
        return StaticLayout.Builder.obtain(value, 0, value.length, paint, width * TEXT_SCALE)
            .setAlignment(if (center) Layout.Alignment.ALIGN_CENTER else Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(0f, spacing)
            .setIncludePad(false)
            .build()
    }

    private val StaticLayout.points: Float get() = height / TEXT_SCALE.toFloat()

    /** Sığan satırları döndürür; sığmayan metin bir sonraki sayfa için kalır. */
    private fun fit(value: CharSequence, width: Int, maxHeight: Float, spacing: Float = 1.15f): Pair<StaticLayout, CharSequence?> {
        val all = layout(value, width, spacing)
        if (all.height <= maxHeight * TEXT_SCALE) return all to null
        var lines = 0
        while (lines < all.lineCount && all.getLineBottom(lines) <= maxHeight * TEXT_SCALE) lines++
        val cut = all.getLineEnd(max(lines, 1) - 1)
        val rest = value.subSequence(cut, value.length)
        val start = rest.indexOfFirst { !it.isWhitespace() }
        return layout(value.subSequence(0, cut).trimEnd(), width, spacing) to (if (start < 0) null else rest.subSequence(start, rest.length))
    }

    private fun Canvas.text(layout: StaticLayout, x: Float, y: Float) = withTranslation(x, y) {
        scale(1f / TEXT_SCALE, 1f / TEXT_SCALE)
        layout.draw(this)
    }

    private fun Canvas.line(value: String, face: Typeface, size: Float, color: Int, x: Float, y: Float, align: Paint.Align = Paint.Align.CENTER, spacing: Float = 0f, maxWidth: Float = 480f) {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
            typeface = face; textSize = size; this.color = color; textAlign = align; letterSpacing = spacing; fontFeatureSettings = "lnum"
        }
        paint.measureText(value).let { if (it > maxWidth) paint.textSize = size * maxWidth / it }
        drawText(value, x, y, paint)
    }

    // endregion
    // region Çizim

    suspend fun render(index: Int, scale: Float): Bitmap {
        val bitmap = createBitmap((WIDTH * scale).roundToInt(), (HEIGHT * scale).roundToInt())
        val canvas = Canvas(bitmap)
        canvas.scale(bitmap.width / WIDTH.toFloat(), bitmap.height / HEIGHT.toFloat())
        when (val page = pages[index]) {
            BookPage.Cover -> cover(canvas, scale)
            BookPage.Closing -> closing(canvas)
            is BookPage.Message -> {
                background(canvas)
                var y = 120f
                if (page.heading.isNotEmpty()) {
                    canvas.line(page.heading, serifBold, 32f, headingColor, WIDTH / 2f, 150f)
                    ornament(canvas, WIDTH / 2f, 174f)
                    y = 210f
                }
                canvas.text(page.text, MARGIN, y)
                footer(canvas, index)
            }
            is BookPage.Photos -> {
                background(canvas)
                header(canvas, page.section)
                photos(canvas, page.photos, RectF(MARGIN, CONTENT_TOP, WIDTH - MARGIN, CONTENT_TOP + page.photoHeight), scale)
                page.text?.let { canvas.text(it, MARGIN, CONTENT_TOP + page.photoHeight + 24f) }
                footer(canvas, index)
            }
            is BookPage.TextOnly -> {
                background(canvas)
                header(canvas, page.section)
                val y = CONTENT_TOP + if (page.text.points < 400) (CONTENT_HEIGHT - page.text.points) / 3 else 0f
                canvas.text(page.text, MARGIN, y)
                footer(canvas, index)
            }
            is BookPage.Quotes -> {
                background(canvas)
                header(canvas, page.section)
                val total = page.quotes.sumOf { it.points.toDouble() }.toFloat() + QUOTE_GAP * (page.quotes.size - 1)
                var y = CONTENT_TOP + (CONTENT_HEIGHT - total).coerceAtLeast(0f) / 2
                page.quotes.forEachIndexed { i, q ->
                    canvas.text(q, MARGIN + 20, y)
                    y += q.points
                    if (i < page.quotes.lastIndex) ornament(canvas, WIDTH / 2f, y + QUOTE_GAP / 2)
                    y += QUOTE_GAP
                }
                footer(canvas, index)
            }
        }
        return bitmap
    }

    private fun fill(color: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
    private fun stroke(color: Int, width: Float) = fill(color).apply { style = Paint.Style.STROKE; strokeWidth = width }

    private fun background(c: Canvas) {
        when (template) {
            BookTemplate.CLASSIC -> {
                c.drawColor(Color.parseColor("#FBF6EC"))
                c.drawRect(24f, 24f, WIDTH - 24f, HEIGHT - 24f, stroke(gold, 1.2f))
                c.drawRect(29f, 29f, WIDTH - 29f, HEIGHT - 29f, stroke(gold, 0.5f))
            }
            BookTemplate.MODERN -> {
                c.drawColor(Color.WHITE)
                c.drawRect(0f, 0f, 10f, HEIGHT.toFloat(), fill(main))
            }
            BookTemplate.PASTEL -> {
                c.drawColor(ColorUtils.blendARGB(soft, Color.WHITE, 0.45f))
                c.drawCircle(WIDTH - 10f, 20f, 105f, fill(ColorUtils.setAlphaComponent(accent, 110)))
                c.drawCircle(10f, HEIGHT - 10f, 130f, fill(ColorUtils.setAlphaComponent(main, 80)))
            }
        }
    }

    private fun header(c: Canvas, section: String) {
        val label = section.uppercase(text.resources.configuration.locales[0])
        if (centered) c.line(label, sansBold, 9f, muted, WIDTH / 2f, 54f, spacing = 0.18f)
        else c.line(label, sansBold, 9f, deep, MARGIN, 54f, Paint.Align.LEFT, 0.18f)
    }

    private fun footer(c: Canvas, index: Int) {
        val label = "${spec.child.name}  ·  ${index + 1}"
        if (centered) c.line(label, sans, 9f, muted, WIDTH / 2f, HEIGHT - 42f)
        else c.line(label, sans, 9f, muted, WIDTH - MARGIN, HEIGHT - 42f, Paint.Align.RIGHT)
    }

    private fun ornament(c: Canvas, x: Float, y: Float) {
        val color = if (template == BookTemplate.CLASSIC) gold else main
        c.drawLine(x - 46, y, x - 9, y, stroke(color, 0.9f))
        c.drawLine(x + 9, y, x + 46, y, stroke(color, 0.9f))
        c.drawPath(Path().apply { moveTo(x, y - 4); lineTo(x + 4, y); lineTo(x, y + 4); lineTo(x - 4, y); close() }, fill(color))
    }

    private suspend fun photos(c: Canvas, items: List<MemoryMedia>, area: RectF, scale: Float) {
        val gap = 16f
        val halfW = (area.width() - gap) / 2
        val halfH = (area.height() - gap) / 2
        val cells = when (items.size) {
            1 -> listOf(area)
            2 -> listOf(RectF(area.left, area.top, area.left + halfW, area.bottom), RectF(area.left + halfW + gap, area.top, area.right, area.bottom))
            3 -> listOf(
                RectF(area.left, area.top, area.right, area.top + halfH),
                RectF(area.left, area.top + halfH + gap, area.left + halfW, area.bottom),
                RectF(area.left + halfW + gap, area.top + halfH + gap, area.right, area.bottom),
            )
            else -> listOf(
                RectF(area.left, area.top, area.left + halfW, area.top + halfH), RectF(area.left + halfW + gap, area.top, area.right, area.top + halfH),
                RectF(area.left, area.top + halfH + gap, area.left + halfW, area.bottom), RectF(area.left + halfW + gap, area.top + halfH + gap, area.right, area.bottom),
            )
        }
        items.zip(cells).forEach { (item, cell) -> framed(c, item.displayFile, item.kind, cell, scale) }
    }

    /** Görseli kırpmadan, çerçevesiyle birlikte hücrenin ortasına yerleştirir. */
    private suspend fun framed(c: Canvas, file: String, kind: MediaKind, cell: RectF, scale: Float) {
        val border = when (template) {
            BookTemplate.CLASSIC -> min(cell.width(), cell.height()) * 0.075f
            BookTemplate.MODERN -> 1f
            BookTemplate.PASTEL -> min(cell.width(), cell.height()) * 0.035f
        }
        val target = (max(cell.width(), cell.height()) * scale).roundToInt()
        val image = when (kind) {
            MediaKind.PHOTO -> media.load(file, target)
            else -> media.thumbnail(file, kind)?.let { android.graphics.BitmapFactory.decodeFile(it.path) }
        } ?: return
        val k = min((cell.width() - 2 * border) / image.width, (cell.height() - 2 * border) / image.height)
        val w = image.width * k
        val h = image.height * k
        val photo = RectF(cell.centerX() - w / 2, cell.centerY() - h / 2, cell.centerX() + w / 2, cell.centerY() + h / 2)
        val outer = RectF(photo).apply { inset(-border, -border) }
        shadow(c, outer, if (template == BookTemplate.PASTEL) 12f else 1f)
        when (template) {
            BookTemplate.CLASSIC -> {
                woodFrame(c, outer, border * 0.5f)
                c.drawRect(RectF(photo).apply { inset(-border * 0.5f, -border * 0.5f) }, fill(Color.parseColor("#FFFDF8")))
                c.drawRect(photo, stroke(Color.parseColor("#D9CDB8"), 0.8f))
            }
            BookTemplate.MODERN -> c.drawRect(outer, fill(Color.parseColor("#1F1F1F")))
            BookTemplate.PASTEL -> c.drawRoundRect(outer, 12f, 12f, fill(Color.WHITE))
        }
        c.drawBitmap(image, null, photo, Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
        image.recycle()
    }

    private fun shadow(c: Canvas, r: RectF, radius: Float) {
        for (i in 6 downTo 1) {
            val o = RectF(r).apply { inset(-i * 0.9f, -i * 0.9f); offset(0f, 3.5f) }
            c.drawRoundRect(o, radius + i, radius + i, fill(Color.argb(9, 40, 28, 16)))
        }
    }

    /** Köşeleri gönyeli birleşen, ışığı sol üstten alan ahşap çerçeve. */
    private fun woodFrame(c: Canvas, r: RectF, t: Float) {
        fun side(color: Int, vararg p: Float) = c.drawPath(
            Path().apply { moveTo(p[0], p[1]); for (i in 2 until p.size step 2) lineTo(p[i], p[i + 1]); close() }, fill(color),
        )
        side(ColorUtils.blendARGB(wood, Color.WHITE, 0.18f), r.left, r.top, r.right, r.top, r.right - t, r.top + t, r.left + t, r.top + t)
        side(ColorUtils.blendARGB(wood, Color.WHITE, 0.06f), r.left, r.top, r.left + t, r.top + t, r.left + t, r.bottom - t, r.left, r.bottom)
        side(ColorUtils.blendARGB(wood, Color.BLACK, 0.12f), r.right, r.top, r.right, r.bottom, r.right - t, r.bottom - t, r.right - t, r.top + t)
        side(ColorUtils.blendARGB(wood, Color.BLACK, 0.2f), r.left, r.bottom, r.left + t, r.bottom - t, r.right - t, r.bottom - t, r.right, r.bottom)
        c.drawRect(RectF(r).apply { inset(t * 0.3f, t * 0.3f) }, stroke(ColorUtils.setAlphaComponent(Color.BLACK, 40), t * 0.08f))
        c.drawRect(RectF(r).apply { inset(t * 0.92f, t * 0.92f) }, stroke(gold, t * 0.14f))
    }

    private suspend fun cover(c: Canvas, scale: Float) {
        val cx = WIDTH / 2f
        when (template) {
            BookTemplate.CLASSIC -> {
                c.drawColor(ColorUtils.blendARGB(deep, Color.BLACK, 0.25f))
                val frame = RectF(30f, 30f, WIDTH - 30f, HEIGHT - 30f)
                c.drawRect(frame, stroke(gold, 2f))
                c.drawRect(RectF(frame).apply { inset(7f, 7f) }, stroke(gold, 0.7f))
                val cream = Color.parseColor("#F6EBD6")
                spec.coverPhoto?.let { framed(c, it, MediaKind.PHOTO, RectF(105f, 95f, WIDTH - 105f, 480f), scale) }
                c.line(spec.child.name, serifBold, 54f, cream, cx, 565f, maxWidth = 440f)
                ornament(c, cx, 592f)
                c.line(spec.title, serifItalic, 25f, cream, cx, 630f, maxWidth = 440f)
                c.line(spec.period, serif, 22f, gold, cx, 668f, maxWidth = 440f)
                c.line("TINY MUSEUM", sansBold, 9f, gold, cx, HEIGHT - 62f, spacing = 0.3f)
            }
            BookTemplate.MODERN -> {
                c.drawColor(Color.WHITE)
                val area = RectF(0f, 0f, WIDTH.toFloat(), 540f)
                c.drawRect(area, fill(main))
                spec.coverPhoto?.let { file ->
                    media.load(file, (800 * scale).roundToInt())?.let { image ->
                        val k = max(area.width() / image.width, area.height() / image.height)
                        val w = (area.width() / k).roundToInt().coerceAtMost(image.width)
                        val h = (area.height() / k).roundToInt().coerceAtMost(image.height)
                        val src = Rect((image.width - w) / 2, (image.height - h) / 2, (image.width + w) / 2, (image.height + h) / 2)
                        c.drawBitmap(image, src, area, Paint(Paint.FILTER_BITMAP_FLAG))
                    }
                }
                c.line(spec.child.name, sansBold, 44f, ink, MARGIN, 625f, Paint.Align.LEFT)
                c.line(spec.title, sans, 18f, muted, MARGIN, 658f, Paint.Align.LEFT)
                c.drawRect(MARGIN, 684f, MARGIN + 56, 688f, fill(deep))
                c.line(spec.period, sansBold, 18f, deep, MARGIN, 722f, Paint.Align.LEFT)
                c.line("TINY MUSEUM", sansBold, 8.5f, muted, WIDTH - MARGIN, HEIGHT - 42f, Paint.Align.RIGHT, 0.3f)
            }
            BookTemplate.PASTEL -> {
                c.drawRect(0f, 0f, WIDTH.toFloat(), HEIGHT.toFloat(), Paint().apply {
                    shader = LinearGradient(0f, 0f, 0f, HEIGHT.toFloat(), ColorUtils.blendARGB(main, Color.WHITE, 0.35f), ColorUtils.blendARGB(accent, Color.WHITE, 0.45f), Shader.TileMode.CLAMP)
                })
                c.drawCircle(70f, 90f, 130f, fill(ColorUtils.setAlphaComponent(Color.WHITE, 70)))
                c.drawCircle(WIDTH - 40f, HEIGHT - 120f, 170f, fill(ColorUtils.setAlphaComponent(Color.WHITE, 70)))
                spec.coverPhoto?.let { framed(c, it, MediaKind.PHOTO, RectF(85f, 90f, WIDTH - 85f, 500f), scale) }
                c.line(spec.child.name, serifBold, 58f, deep, cx, 590f, maxWidth = 460f)
                c.line(spec.title, serifItalic, 26f, ink, cx, 628f, maxWidth = 460f)
                val pill = RectF(cx - 75, 656f, cx + 75, 692f)
                c.drawRoundRect(pill, 18f, 18f, fill(Color.WHITE))
                c.line(spec.period, sansBold, 15f, deep, cx, 679.5f, maxWidth = 130f)
                c.line("TINY MUSEUM", sansBold, 9f, deep, cx, HEIGHT - 48f, spacing = 0.3f)
            }
        }
    }

    private fun closing(c: Canvas) {
        background(c)
        val cx = WIDTH / 2f
        c.line(text.getString(R.string.slogan), serifItalic, 27f, headingColor, cx, 400f)
        ornament(c, cx, 428f)
        c.line("Tiny Museum", serifBold, 19f, muted, cx, 462f)
    }

    // endregion

    companion object {
        const val WIDTH = 595
        const val HEIGHT = 842
        private const val TEXT_SCALE = 4
        private const val MARGIN = 58f
        private const val BODY_WIDTH = (WIDTH - 2 * 58)
        private const val CONTENT_TOP = 76f
        private const val CONTENT_HEIGHT = 700f
        private const val QUOTE_GAP = 44f
        private const val PHOTOS_PER_PAGE = 4
        private val SECTIONS = listOf(R.string.book_section_art, R.string.book_section_school, R.string.book_section_prizes, R.string.book_section_memories)
    }
}
