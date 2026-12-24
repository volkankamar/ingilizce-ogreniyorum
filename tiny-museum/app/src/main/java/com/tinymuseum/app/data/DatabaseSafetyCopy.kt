package com.tinymuseum.app.data

import android.content.Context
import android.util.Log
import androidx.core.content.edit
import java.io.File

/**
 * Uygulama yeni bir sürüme güncellendiğinde, veritabanı açılıp dönüştürülmeden ÖNCE bir
 * kopyasını alır (son 3 sürüm saklanır). Bir güncelleme hatalı çıkarsa kayıtlar kurtarılabilir.
 */
object DatabaseSafetyCopy {
    private const val KEEP = 3

    fun beforeOpen(context: Context, versionCode: Int) {
        val prefs = context.getSharedPreferences("safety", Context.MODE_PRIVATE)
        val last = prefs.getInt("version", 0)
        if (last == versionCode) return
        try {
            val db = context.getDatabasePath(MuseumDatabase.NAME)
            if (last != 0 && db.exists()) {
                val root = File(context.filesDir, "db-safety")
                val target = File(root, "%06d".format(last)).apply { mkdirs() }
                listOf("", "-wal", "-shm").map { File(db.path + it) }.filter { it.exists() }
                    .forEach { it.copyTo(File(target, it.name), overwrite = true) }
                root.listFiles()?.sortedByDescending { it.name }?.drop(KEEP)?.forEach { it.deleteRecursively() }
            }
            prefs.edit { putInt("version", versionCode) }
        } catch (e: Exception) {
            // Kopya alınamaması (örn. depolama dolu) uygulamanın açılmasını engellememeli.
            Log.w("TinyMuseum", "Safety copy failed", e)
        }
    }
}
