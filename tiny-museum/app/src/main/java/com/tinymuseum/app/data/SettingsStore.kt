package com.tinymuseum.app.data

import android.content.Context
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class ThemeMode { SYSTEM, LIGHT, DARK }

data class AppSettings(
    val onboarded: Boolean = false,
    val theme: ThemeMode = ThemeMode.SYSTEM,
    val language: String = "tr",
    val pinHash: String? = null,
    val biometric: Boolean = false,
    val weeklyReminder: Boolean = false,
    val lastBackupAt: Long = 0,
) {
    val lockEnabled: Boolean get() = pinHash != null
}

/** Küçük tercihler. Dil, Activity oluşmadan okunması gerektiği için eşzamanlı bir depo seçildi. */
class SettingsStore(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    private val state = MutableStateFlow(read())
    val flow: StateFlow<AppSettings> = state.asStateFlow()
    val value: AppSettings get() = state.value

    private fun read() = AppSettings(
        onboarded = prefs.getBoolean("onboarded", false),
        theme = ThemeMode.entries.find { it.name == prefs.getString("theme", null) } ?: ThemeMode.SYSTEM,
        language = prefs.getString("language", "tr") ?: "tr",
        pinHash = prefs.getString("pinHash", null),
        biometric = prefs.getBoolean("biometric", false),
        weeklyReminder = prefs.getBoolean("weeklyReminder", false),
        lastBackupAt = prefs.getLong("lastBackupAt", 0),
    )

    @Synchronized
    fun update(change: (AppSettings) -> AppSettings) {
        val next = change(state.value)
        // commit: dil değişiminde Activity hemen yeniden oluşur, PIN'in de diske yazıldığı kesin olmalı.
        prefs.edit(commit = true) {
            putBoolean("onboarded", next.onboarded)
            putString("theme", next.theme.name)
            putString("language", next.language)
            putString("pinHash", next.pinHash)
            putBoolean("biometric", next.biometric)
            putBoolean("weeklyReminder", next.weeklyReminder)
            putLong("lastBackupAt", next.lastBackupAt)
        }
        state.value = next
    }

    companion object {
        /** Activity'nin attachBaseContext aşamasında, uygulama nesnesi olmadan okunur. */
        fun languageOf(context: Context): String =
            context.getSharedPreferences("settings", Context.MODE_PRIVATE).getString("language", "tr") ?: "tr"
    }
}
