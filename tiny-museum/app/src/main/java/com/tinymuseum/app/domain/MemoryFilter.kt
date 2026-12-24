package com.tinymuseum.app.domain

import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryWithMedia
import kotlinx.serialization.Serializable
import java.text.Normalizer
import java.util.Locale

enum class SchoolStage { NONE, NURSERY, KINDERGARTEN, PRIMARY, MIDDLE, HIGH }

fun MemoryWithMedia.ageAt(child: Child?): Age? =
    Ages.at(child?.birthDate, memory.date) ?: memory.manualAge?.takeIf { child?.birthEpochDay == null }?.let { Age(it, 0) }

/**
 * Aile ölçeğinde (binlerce anı) filtreleme bellekte yapılır; böylece SQLite'ın LIKE'ının
 * beceremediği Türkçe büyük/küçük harf (İ/i, I/ı) ve aksansız arama doğru çalışır.
 */
@Serializable
data class MemoryFilter(
    val query: String = "",
    val childId: String? = null,
    val categoryIds: Set<String> = emptySet(),
    val year: Int? = null,
    val month: Int? = null,
    val age: Int? = null,
    val stage: SchoolStage? = null,
    val fromEpochDay: Long? = null,
    val toEpochDay: Long? = null,
    val favoritesOnly: Boolean = false,
) {
    val activeCount: Int
        get() = listOf(childId, year, month, age, stage, fromEpochDay ?: toEpochDay).count { it != null } +
            (if (categoryIds.isNotEmpty()) 1 else 0) + (if (favoritesOnly) 1 else 0)

    fun apply(all: List<MemoryWithMedia>, children: Map<String, Child>, categoryName: (String?) -> String): List<MemoryWithMedia> {
        val words = normalize(query).split(' ').filter { it.isNotBlank() }
        return all.filter { item ->
            val m = item.memory
            (childId == null || m.childId == childId) &&
                (categoryIds.isEmpty() || m.categoryId in categoryIds) &&
                (year == null || m.date.year == year) &&
                (month == null || m.date.monthValue == month) &&
                (stage == null || m.schoolStage == stage.name) &&
                (fromEpochDay == null || m.dateEpochDay >= fromEpochDay) &&
                (toEpochDay == null || m.dateEpochDay <= toEpochDay) &&
                (!favoritesOnly || m.favorite) &&
                (age == null || item.ageAt(children[m.childId])?.years == age) &&
                (words.isEmpty() || searchText(item, children[m.childId], categoryName).let { text -> words.all(text::contains) })
        }
    }

    private fun searchText(item: MemoryWithMedia, child: Child?, categoryName: (String?) -> String): String = with(item.memory) {
        normalize(listOf(title, description, parentNote, childWords, school, child?.name.orEmpty(), categoryName(categoryId), date.year.toString()).joinToString(" "))
    }

    companion object {
        private val marks = Regex("\\p{Mn}+")
        fun normalize(text: String): String =
            Normalizer.normalize(text.lowercase(Locale.forLanguageTag("tr")), Normalizer.Form.NFD).replace(marks, "").replace('ı', 'i')
    }
}
