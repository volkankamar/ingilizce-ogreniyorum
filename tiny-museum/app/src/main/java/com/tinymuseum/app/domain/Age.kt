package com.tinymuseum.app.domain

import java.time.LocalDate
import java.time.Period

data class Age(val years: Int, val months: Int)

object Ages {
    /** Tarih doğumdan önceyse null döner. */
    fun at(birth: LocalDate?, date: LocalDate): Age? {
        if (birth == null || date.isBefore(birth)) return null
        val p = Period.between(birth, date)
        return Age(p.years, p.months)
    }

    /** [years]. yaş günü; 29 Şubat doğumlular için artık olmayan yılda 28 Şubat'a düşer. */
    fun birthday(birth: LocalDate, years: Int): LocalDate = birth.plusYears(years.toLong())
}
