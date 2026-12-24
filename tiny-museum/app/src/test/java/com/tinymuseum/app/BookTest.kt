package com.tinymuseum.app

import android.graphics.BitmapFactory
import androidx.test.core.app.ApplicationProvider
import com.tinymuseum.app.book.BookPage
import com.tinymuseum.app.book.BookSpec
import com.tinymuseum.app.book.BookTemplate
import com.tinymuseum.app.domain.withLanguage
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDate

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34])
class BookTest {
    private val app = ApplicationProvider.getApplicationContext<TinyMuseumApp>()
    private val text = app.withLanguage("tr")

    private fun spec(template: BookTemplate, message: String = "Seninle geçen her gün bir hediye.") = runBlocking {
        val child = app.repository.allChildren()[0]
        val items = app.repository.allMemories().filter { it.memory.childId == child.id }
        BookSpec(child, "Anı Kitabım", "2025", template, message, items.first { it.photos.isNotEmpty() }.photos[0].displayFile, items)
    }

    @Test fun createsValidPdfForEveryTemplate() = runBlocking {
        app.ready.await()
        TestData.fill(app)
        for (template in BookTemplate.entries) {
            val renderer = app.books.prepare(text, spec(template))
            val file = app.books.createPdf(renderer)
            val raw = file.readBytes()
            val body = String(raw, Charsets.ISO_8859_1)
            assertTrue(body.startsWith("%PDF-1.4"))
            assertTrue(body.endsWith("%%EOF\n"))
            assertTrue(body.contains("/Count ${renderer.pages.size} "))
            // xref tablosu gerçekten nesnelerin konumunu göstermeli.
            val xref = body.substringAfterLast("startxref\n").substringBefore("\n").toInt()
            assertTrue(body.startsWith("xref\n", xref))
            body.substring(xref).lines().drop(3).takeWhile { it.endsWith(" n ") }.forEachIndexed { i, line ->
                assertTrue(body.startsWith("${i + 1} 0 obj", line.take(10).toInt()))
            }
            val jpeg = body.indexOf("stream\n") + 7
            assertNotNull(BitmapFactory.decodeByteArray(raw, jpeg, raw.size - jpeg))
            System.getProperty("screenshots")?.let { file.copyTo(File(it, "book-$template.pdf").apply { parentFile?.mkdirs() }, true) }
        }
    }

    @Test fun longStoriesContinueOnFollowingPagesWithoutLosingText() = runBlocking {
        app.ready.await()
        val child = app.repository.allChildren()[0]
        val words = (1..1500).joinToString(" ") { "kelime$it" }
        TestData.add(app, child.id, "Uzun hikâye", LocalDate.now()) { it.copy(description = words) }
        val pages = app.books.prepare(text, spec(BookTemplate.CLASSIC, message = words)).pages
        fun all(texts: List<CharSequence>) = Regex("kelime\\d+").findAll(texts.joinToString(" ")).map { it.value }.toList()
        val expected = (1..1500).map { "kelime$it" }
        assertEquals(expected, all(pages.filterIsInstance<BookPage.Message>().map { it.text.text }))
        assertEquals(expected, all(pages.mapNotNull { (it as? BookPage.Photos)?.text?.text ?: (it as? BookPage.TextOnly)?.text?.text }))
    }
}
