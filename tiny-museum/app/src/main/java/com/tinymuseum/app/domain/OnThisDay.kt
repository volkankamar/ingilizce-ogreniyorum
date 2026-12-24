package com.tinymuseum.app.domain

import com.tinymuseum.app.data.MemoryWithMedia
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.abs

/** [yearsAgo] 0 ise yıldönümü değil, geçmişten rastgele seçilmiş bir anıdır. */
data class PastMemory(val item: MemoryWithMedia, val yearsAgo: Int, val daysOff: Int)

object OnThisDay {
    private const val WINDOW_DAYS = 7

    /** Önce tam yıldönümleri, sonra ±7 gün içindekiler; en yakın olan başta. */
    fun anniversaries(all: List<MemoryWithMedia>, today: LocalDate): List<PastMemory> =
        all.mapNotNull { item ->
            val date = item.memory.date
            // Yıl sınırında (31 Aralık - 1 Ocak) doğru sonuç için en yakın yıldönümü denenir.
            (today.year - date.year - 1..today.year - date.year + 1)
                .filter { it >= 1 }
                .map { years -> years to ChronoUnit.DAYS.between(today, date.plusYears(years.toLong())).toInt() }
                .minByOrNull { abs(it.second) }
                ?.takeIf { abs(it.second) <= WINDOW_DAYS }
                ?.let { (years, off) -> PastMemory(item, years, off) }
        }.sortedWith(compareBy({ abs(it.daysOff) }, { it.yearsAgo }))

    /** Yıldönümü yoksa en az 30 günlük anılardan, gün boyunca sabit kalan bir seçim yapar. */
    fun pick(all: List<MemoryWithMedia>, today: LocalDate): List<PastMemory> =
        anniversaries(all, today).ifEmpty {
            val old = all.filter { it.memory.date.isBefore(today.minusDays(30)) }.sortedBy { it.memory.id }
            if (old.isEmpty()) emptyList()
            else listOf(PastMemory(old[Math.floorMod(today.toEpochDay() * 31, old.size.toLong()).toInt()], 0, 0))
        }
}
