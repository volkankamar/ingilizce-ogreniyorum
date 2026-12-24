package com.tinymuseum.app

import android.app.Application
import com.tinymuseum.app.backup.BackupManager
import com.tinymuseum.app.book.BookExporter
import com.tinymuseum.app.data.DatabaseSafetyCopy
import com.tinymuseum.app.data.MuseumDatabase
import com.tinymuseum.app.data.MuseumRepository
import com.tinymuseum.app.data.SettingsStore
import com.tinymuseum.app.media.MediaStore
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/** Uygulamanın tek nesneleri. Bu ölçekte bir bağımlılık kütüphanesine gerek yoktur. */
class TinyMuseumApp : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    lateinit var settings: SettingsStore private set
    lateinit var media: MediaStore private set
    lateinit var database: MuseumDatabase private set
    lateinit var repository: MuseumRepository private set
    lateinit var backup: BackupManager private set
    lateinit var books: BookExporter private set

    /** Hazır kategoriler ve profiller oluşana dek ilk ekran bekler. */
    val ready = CompletableDeferred<Unit>()

    override fun onCreate() {
        super.onCreate()
        DatabaseSafetyCopy.beforeOpen(this, BuildConfig.VERSION_CODE)
        settings = SettingsStore(this)
        media = MediaStore(this)
        database = MuseumDatabase.open(this)
        repository = MuseumRepository(database, media)
        backup = BackupManager(this, database, media)
        books = BookExporter(this, media)
        scope.launch {
            repository.seedIfEmpty(BuildConfig.SEED_CHILDREN, settings.value.onboarded)
            ready.complete(Unit)
            media.cleanStaging()
        }
    }
}
