package com.tinymuseum.app.domain

import android.content.Context
import android.content.res.Configuration
import com.tinymuseum.app.R
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.MemoryWithMedia
import com.tinymuseum.app.data.SettingsStore
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Uygulama dili telefonun dilinden bağımsızdır (varsayılan Türkçe). */
fun Context.withLanguage(language: String): Context {
    val config = Configuration(resources.configuration).apply { setLocale(Locale.forLanguageTag(language)) }
    return createConfigurationContext(config)
}

/** Bildirim gibi ekran dışı metinler için. */
fun Context.localized(): Context = withLanguage(SettingsStore.languageOf(this))

private val Context.locale: Locale get() = resources.configuration.locales[0]

fun Context.formatDate(date: LocalDate): String = date.format(DateTimeFormatter.ofPattern("d MMMM yyyy", locale))
fun Context.formatShortDate(date: LocalDate): String = date.format(DateTimeFormatter.ofPattern("d MMM yyyy", locale))
fun Context.monthName(month: Int): String =
    LocalDate.of(2024, month, 1).format(DateTimeFormatter.ofPattern("LLLL", locale)).replaceFirstChar { it.titlecase(locale) }

fun Context.formatAge(age: Age, short: Boolean = false): String = when {
    age.years == 0 -> resources.getQuantityString(R.plurals.age_months, age.months, age.months)
    short || age.months == 0 -> resources.getQuantityString(R.plurals.age_years, age.years, age.years)
    else -> getString(
        R.string.age_years_months,
        resources.getQuantityString(R.plurals.span_years, age.years, age.years).let { if (locale.language == "tr") resources.getQuantityString(R.plurals.age_years, age.years, age.years) else it },
        resources.getQuantityString(R.plurals.span_months, age.months, age.months),
    )
}

fun Context.ageText(item: MemoryWithMedia, child: Child?): String? = item.ageAt(child)?.let { formatAge(it) }

fun Context.pastLabel(past: PastMemory): String = when {
    past.yearsAgo == 0 -> getString(R.string.past_random)
    past.daysOff == 0 -> resources.getQuantityString(R.plurals.past_today, past.yearsAgo, past.yearsAgo)
    else -> resources.getQuantityString(R.plurals.past_around, past.yearsAgo, past.yearsAgo)
}

fun Context.stageName(stage: SchoolStage): String = getString(
    when (stage) {
        SchoolStage.NONE -> R.string.stage_none
        SchoolStage.NURSERY -> R.string.stage_nursery
        SchoolStage.KINDERGARTEN -> R.string.stage_kindergarten
        SchoolStage.PRIMARY -> R.string.stage_primary
        SchoolStage.MIDDLE -> R.string.stage_middle
        SchoolStage.HIGH -> R.string.stage_high
    },
)

fun formatBytes(bytes: Long): String = when {
    bytes >= 1L shl 30 -> String.format(Locale.US, "%.1f GB", bytes / (1L shl 30).toDouble())
    bytes >= 1L shl 20 -> String.format(Locale.US, "%.0f MB", bytes / (1L shl 20).toDouble())
    else -> "${bytes / 1024} KB"
}
