package com.tinymuseum.app.book

import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import com.tinymuseum.app.media.MediaStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException

class BookExporter(private val context: Context, private val media: MediaStore) {

    /** Metinlerin ölçülmesi yoğun iş olduğundan arka planda yapılır. */
    suspend fun prepare(localized: Context, spec: BookSpec): BookRenderer =
        withContext(Dispatchers.Default) { BookRenderer(localized, media, spec) }

    /** Kitabı önce geçici dosyaya yazar; yarım kalmış bir PDF kullanıcıya asla verilmez. */
    suspend fun createPdf(renderer: BookRenderer, progress: (Int, Int) -> Unit = { _, _ -> }): File = withContext(Dispatchers.Default) {
        val dir = File(context.cacheDir, "books").apply { deleteRecursively(); mkdirs() }
        val file = File(dir, "book.pdf")
        file.outputStream().buffered().use { out ->
            val pdf = JpegPdfWriter(out, BookRenderer.WIDTH, BookRenderer.HEIGHT)
            renderer.pages.indices.forEach { i ->
                ensureActive()
                val page = renderer.render(i, PRINT_SCALE)
                pdf.addPage(page)
                page.recycle()
                progress(i + 1, renderer.pages.size)
            }
            pdf.finish()
        }
        file
    }

    suspend fun save(file: File, target: Uri) = withContext(Dispatchers.IO) {
        val out = context.contentResolver.openOutputStream(target, "wt") ?: throw IOException("Cannot write PDF")
        out.use { file.inputStream().use { input -> input.copyTo(it) } }
        Unit
    }

    companion object {
        private const val PRINT_SCALE = 300f / 72f

        /** [activity] bir Activity context'i olmalıdır. */
        fun print(activity: Context, file: File, name: String, pageCount: Int) {
            val adapter = object : PrintDocumentAdapter() {
                override fun onLayout(old: PrintAttributes?, new: PrintAttributes, signal: CancellationSignal, callback: LayoutResultCallback, extras: Bundle?) {
                    if (signal.isCanceled) return callback.onLayoutCancelled()
                    callback.onLayoutFinished(
                        PrintDocumentInfo.Builder("$name.pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(pageCount).build(),
                        old != new,
                    )
                }

                override fun onWrite(pages: Array<out PageRange>, destination: ParcelFileDescriptor, signal: CancellationSignal, callback: WriteResultCallback) {
                    try {
                        ParcelFileDescriptor.AutoCloseOutputStream(destination).use { out -> file.inputStream().use { it.copyTo(out) } }
                        callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
                    } catch (e: IOException) {
                        callback.onWriteFailed(e.message)
                    }
                }
            }
            val attributes = PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).setColorMode(PrintAttributes.COLOR_MODE_COLOR).build()
            activity.getSystemService(PrintManager::class.java).print(name, adapter, attributes)
        }
    }
}
