package com.tinymuseum.app

import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.Memory
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.domain.Age
import com.tinymuseum.app.domain.Ages
import com.tinymuseum.app.domain.MemoryFilter
import com.tinymuseum.app.domain.OnThisDay
import com.tinymuseum.app.domain.SchoolStage
import com.tinymuseum.app.reminder.WeeklyReminder
import com.tinymuseum.app.security.Pin
import com.tinymuseum.app.ui.lock.LockState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime

class DomainTest {
    private val child = Child(id = "c", name = "Işıl", birthEpochDay = LocalDate.of(2018, 5, 10).toEpochDay())

    private fun memory(id: String, date: String, title: String = id, category: String? = "drawings", change: (Memory) -> Memory = { it }) =
        MemoryWithMedia(change(Memory(id = id, childId = "c", categoryId = category, title = title, dateEpochDay = LocalDate.parse(date).toEpochDay())), emptyList())

    @Test fun ageIsCalculatedFromBirthDate() {
        assertEquals(Age(5, 0), Ages.at(child.birthDate, LocalDate.of(2023, 5, 10)))
        assertEquals(Age(4, 11), Ages.at(child.birthDate, LocalDate.of(2023, 5, 9)))
        assertNull(Ages.at(child.birthDate, LocalDate.of(2018, 5, 9)))
        assertNull(Ages.at(null, LocalDate.of(2023, 5, 9)))
        assertEquals(LocalDate.of(2038, 2, 28), Ages.birthday(LocalDate.of(2020, 2, 29), 18))
    }

    private fun MemoryFilter.ids(all: List<MemoryWithMedia>) = apply(all, mapOf("c" to child)) { if (it == "drawings") "Çizdiğim resimler" else "Diğer" }.map { it.memory.id }

    @Test fun searchHandlesTurkishLetters() {
        val all = listOf(memory("a", "2023-01-01", "İLK IŞIK Çizimi"), memory("b", "2023-01-01", "Deniz kabuğu"))
        listOf("ilk", "ışık", "isik", "ÇİZİM", "cizim ilk", "Işıl IŞIK").forEach { assertTrue(it, "a" in MemoryFilter(query = it).ids(all)) }
        assertEquals(listOf("b"), MemoryFilter(query = "KABUĞU").ids(all))
        assertEquals(listOf("a", "b"), MemoryFilter(query = "çizdiğim").ids(all))
        assertEquals(emptyList<String>(), MemoryFilter(query = "ilk kabuğu").ids(all))
    }

    @Test fun filtersCombine() {
        val all = listOf(
            memory("five", "2023-06-01"), memory("four", "2022-06-01") { it.copy(favorite = true) },
            memory("sport", "2023-06-02", category = "sports") { it.copy(schoolStage = SchoolStage.PRIMARY.name) },
        )
        assertEquals(listOf("five"), MemoryFilter(age = 5, categoryIds = setOf("drawings")).ids(all))
        assertEquals(listOf("four"), MemoryFilter(favoritesOnly = true).ids(all))
        assertEquals(listOf("sport"), MemoryFilter(stage = SchoolStage.PRIMARY).ids(all))
        assertEquals(listOf("four"), MemoryFilter(year = 2022, month = 6).ids(all))
        assertEquals(listOf("sport"), MemoryFilter(fromEpochDay = LocalDate.of(2023, 6, 2).toEpochDay()).ids(all))
        assertEquals(emptyList<String>(), MemoryFilter(childId = "x").ids(all))
    }

    @Test fun onThisDayFindsAnniversaries() {
        val all = listOf(memory("exact", "2024-03-15"), memory("near", "2023-03-18"), memory("far", "2023-08-01"), memory("today", "2026-03-15"))
        val found = OnThisDay.anniversaries(all, LocalDate.of(2026, 3, 15))
        assertEquals(listOf("exact" to 2, "near" to 3), found.map { it.item.memory.id to it.yearsAgo })
    }

    @Test fun onThisDayCrossesNewYear() {
        val found = OnThisDay.anniversaries(listOf(memory("nye", "2024-12-31")), LocalDate.of(2026, 1, 2))
        assertEquals(1, found.single().yearsAgo)
        assertEquals(1, OnThisDay.anniversaries(listOf(memory("ny", "2025-01-02")), LocalDate.of(2025, 12, 30)).single().yearsAgo)
        assertTrue(OnThisDay.anniversaries(listOf(memory("new", "2025-12-31")), LocalDate.of(2026, 1, 2)).isEmpty())
    }

    @Test fun fallsBackToOldMemory() {
        val pick = OnThisDay.pick(listOf(memory("old", "2025-06-01"), memory("fresh", "2026-01-01")), LocalDate.of(2026, 1, 10)).single()
        assertEquals("old", pick.item.memory.id)
        assertEquals(0, pick.yearsAgo)
        assertTrue(OnThisDay.pick(emptyList(), LocalDate.now()).isEmpty())
    }

    @Test fun pinIsHashedAndVerified() {
        val hash = Pin.hash("1234")
        assertFalse("1234" in hash)
        assertTrue(Pin.verify("1234", hash))
        assertFalse(Pin.verify("1235", hash))
        assertFalse(Pin.verify("1234", "bozuk"))
    }

    @Test fun lockEngagesAfterGracePeriod() {
        val lock = LockState().apply { unlock() }
        lock.onStop(1_000); lock.onStart(1_000 + LockState.GRACE_MS - 1); assertFalse(lock.locked)
        lock.onStop(1_000); lock.onStart(1_001 + LockState.GRACE_MS); assertTrue(lock.locked)
        lock.unlock(); lock.expectReturn()
        lock.onStop(1_000); lock.onStart(1_000 + 5 * 60_000); assertFalse(lock.locked)
        lock.onStop(1_000); lock.onStart(1_000 + 5 * 60_000); assertTrue(lock.locked)
    }

    @Test fun reminderTargetsSundayEvening() {
        val wednesday = LocalDateTime.of(2026, 3, 11, 10, 0)
        assertEquals(LocalDateTime.of(2026, 3, 15, 19, 0), wednesday + WeeklyReminder.untilNext(wednesday))
        val sundayNight = LocalDateTime.of(2026, 3, 15, 20, 0)
        assertEquals(LocalDateTime.of(2026, 3, 22, 19, 0), sundayNight + WeeklyReminder.untilNext(sundayNight))
    }
}
