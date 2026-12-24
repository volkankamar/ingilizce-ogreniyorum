package com.tinymuseum.app.book

import android.text.StaticLayout
import androidx.annotation.StringRes
import com.tinymuseum.app.R
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryMedia
import com.tinymuseum.app.data.MemoryWithMedia

enum class BookTemplate(@param:StringRes val label: Int, @param:StringRes val description: Int) {
    CLASSIC(R.string.book_classic, R.string.book_classic_desc),
    MODERN(R.string.book_modern, R.string.book_modern_desc),
    PASTEL(R.string.book_pastel, R.string.book_pastel_desc),
}

data class BookSpec(
    val child: Child,
    val title: String,
    val period: String,
    val template: BookTemplate,
    val message: String,
    val coverPhoto: String?,
    val memories: List<MemoryWithMedia>,
    val includeParentNotes: Boolean = true,
)

/** Metni sayfalara önceden bölünmüş kitap sayfaları. */
sealed interface BookPage {
    data object Cover : BookPage
    data class Message(val heading: String, val text: StaticLayout) : BookPage
    data class Photos(val section: String, val photos: List<MemoryMedia>, val text: StaticLayout?, val photoHeight: Float) : BookPage
    data class TextOnly(val section: String, val text: StaticLayout) : BookPage
    data class Quotes(val section: String, val quotes: List<StaticLayout>) : BookPage
    data object Closing : BookPage
}
