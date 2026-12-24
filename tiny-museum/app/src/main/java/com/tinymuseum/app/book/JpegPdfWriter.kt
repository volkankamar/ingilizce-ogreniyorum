package com.tinymuseum.app.book

import android.graphics.Bitmap
import java.io.ByteArrayOutputStream
import java.io.OutputStream
import java.util.Locale

/**
 * Her sayfası tek bir JPEG olan, küçük ve standart bir PDF yazıcı.
 *
 * Android'in PdfDocument sınıfı fotoğrafları kayıpsız gömüp hepsini bellekte tutar; çok fotoğraflı
 * bir kitapta bellek taşar ve dosya yüzlerce MB olur. Burada aynı anda tek sayfa bellektedir.
 */
class JpegPdfWriter(private val out: OutputStream, private val pageWidth: Int, private val pageHeight: Int) {
    private val offsets = sortedMapOf<Int, Long>()
    private val pages = mutableListOf<Int>()
    private var position = 0L
    private var nextObject = 3 // 1: Catalog, 2: Pages

    init {
        write("%PDF-1.4\n%")
        write(byteArrayOf(0xE2.toByte(), 0xE3.toByte(), 0xCF.toByte(), 0xD3.toByte()))
        write("\n")
    }

    private fun write(text: String) = write(text.toByteArray(Charsets.ISO_8859_1))
    private fun write(bytes: ByteArray) { out.write(bytes); position += bytes.size }

    private fun obj(number: Int, dictionary: String, stream: ByteArray? = null) {
        offsets[number] = position
        write("$number 0 obj\n$dictionary\n")
        if (stream != null) { write("stream\n"); write(stream); write("\nendstream\n") }
        write("endobj\n")
    }

    fun addPage(bitmap: Bitmap, quality: Int = 88) {
        val jpeg = ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.JPEG, quality, it) }.toByteArray()
        val image = nextObject++
        val content = nextObject++
        val page = nextObject++
        obj(image, "<< /Type /XObject /Subtype /Image /Width ${bitmap.width} /Height ${bitmap.height} /ColorSpace /DeviceRGB " +
            "/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>", jpeg)
        val draw = "q $pageWidth 0 0 $pageHeight 0 0 cm /Im0 Do Q".toByteArray()
        obj(content, "<< /Length ${draw.size} >>", draw)
        obj(page, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 $pageWidth $pageHeight] " +
            "/Resources << /XObject << /Im0 $image 0 R >> >> /Contents $content 0 R >>")
        pages += page
    }

    fun finish() {
        obj(1, "<< /Type /Catalog /Pages 2 0 R >>")
        obj(2, "<< /Type /Pages /Kids [${pages.joinToString(" ") { "$it 0 R" }}] /Count ${pages.size} >>")
        val xref = position
        write("xref\n0 $nextObject\n0000000000 65535 f \n")
        offsets.values.forEach { write(String.format(Locale.ROOT, "%010d 00000 n \n", it)) }
        write("trailer\n<< /Size $nextObject /Root 1 0 R >>\nstartxref\n$xref\n%%EOF\n")
        out.flush()
    }
}
