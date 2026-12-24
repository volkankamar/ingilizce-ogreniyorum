package com.tinymuseum.app

import android.graphics.BitmapFactory
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import androidx.test.core.app.ApplicationProvider
import com.tinymuseum.app.backup.ChunkedCrypto
import com.tinymuseum.app.backup.NotABackupException
import com.tinymuseum.app.backup.PasswordRequiredException
import com.tinymuseum.app.backup.RestoreMode
import com.tinymuseum.app.backup.WrongPasswordException
import com.tinymuseum.app.data.BuiltinCategory
import com.tinymuseum.app.data.Capsule
import com.tinymuseum.app.data.Category
import com.tinymuseum.app.data.Child
import com.tinymuseum.app.data.DatabaseSafetyCopy
import com.tinymuseum.app.data.MediaKind
import com.tinymuseum.app.data.MuseumDatabase
import com.tinymuseum.app.data.MuseumRepository
import com.tinymuseum.app.data.SettingsStore
import com.tinymuseum.app.data.toItem
import com.tinymuseum.app.media.CropRect
import com.tinymuseum.app.media.MediaStore
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.time.LocalDate
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34])
class StorageTest {
    private val app = ApplicationProvider.getApplicationContext<TinyMuseumApp>()
    private val repo get() = app.repository
    private val today = LocalDate.now()

    @Before fun ready() = runBlocking { app.ready.await() }

    private fun backup(password: String? = null) = runBlocking { ByteArrayOutputStream().also { app.backup.backup(it, password) }.toByteArray() }
    private fun restore(data: ByteArray, password: String?, mode: RestoreMode) = runBlocking { app.backup.restore(ByteArrayInputStream(data), password, mode) }
    private fun mediaFiles() = app.media.mediaDir.list()!!.toSet()

    @Test fun firstRunSeedsProfilesWithoutBirthDates() = runBlocking {
        val children = repo.allChildren()
        assertEquals(BuildConfig.SEED_CHILDREN.split(',').size, children.size)
        assertTrue(children.all { it.birthEpochDay == null })
        assertEquals(BuiltinCategory.entries.size, repo.allCategories().size)
    }

    @Test fun originalIsStoredByteForByteAndSurvivesRestart() = runBlocking {
        val source = TestData.drawing(app, 1, exifDate = "2022:04:05 10:00:00")
        val item = TestData.import(app, source)
        assertEquals(LocalDate.of(2022, 4, 5).toEpochDay(), item.takenEpochDay)
        val memory = TestData.add(app, repo.allChildren()[0].id, "Kalıcı", today)
        repo.saveMemory(memory, listOf(item))
        app.database.close()

        // Uygulamanın yeniden başlaması: aynı dosyalarla sıfırdan nesneler.
        val db = MuseumDatabase.open(app)
        val media = MediaStore(app)
        val loaded = MuseumRepository(db, media).memory(memory.id)!!
        assertEquals("Kalıcı", loaded.memory.title)
        assertArrayEquals(source.readBytes(), media.resolve(loaded.media.single().file).readBytes())
        assertTrue(media.thumbnail(loaded.media.single().file, MediaKind.PHOTO)!!.length() > 0)
        db.close()
    }

    @Test fun removingPhotoOrMemoryDeletesFiles() = runBlocking {
        val memory = TestData.add(app, repo.allChildren()[0].id, "İki foto", today, photos = 2)
        val media = repo.memory(memory.id)!!.media
        assertEquals(2, mediaFiles().size)
        repo.saveMemory(memory, listOf(media[1].toItem()))
        assertEquals(setOf(media[1].file), mediaFiles())
        repo.deleteMemories(listOf(memory.id))
        assertTrue(mediaFiles().isEmpty())
        assertNull(repo.memory(memory.id))
    }

    @Test fun editingUpdatesAndKeepsMemory() = runBlocking {
        val memory = TestData.add(app, repo.allChildren()[0].id, "Eski", today)
        val item = repo.memory(memory.id)!!
        repo.saveMemory(item.memory.copy(title = "Yeni", categoryId = "crafts", favorite = true), item.media.map { it.toItem() })
        val after = repo.memory(memory.id)!!
        assertEquals("Yeni", after.memory.title)
        assertEquals(item.media.single().file, after.media.single().file)
        repo.moveToCategory(listOf(memory.id), "sports")
        repo.setFavorite(listOf(memory.id), false)
        assertEquals("sports" to false, repo.memory(memory.id)!!.memory.let { it.categoryId to it.favorite })
    }

    @Test fun deletingCategoryKeepsMemories() = runBlocking {
        repo.saveCategory(Category(id = "mine", customName = "Lego"))
        val memory = TestData.add(app, repo.allChildren()[0].id, "Kule", today, "mine", photos = 0)
        repo.deleteCategory("mine")
        assertNull(repo.memory(memory.id)!!.memory.categoryId)
    }

    @Test fun deletingChildRemovesEverythingOfThatChildOnly() = runBlocking {
        val (a, b) = repo.allChildren()
        TestData.add(app, a.id, "A", today)
        val kept = TestData.add(app, b.id, "B", today)
        repo.saveCapsule(Capsule(childId = a.id, title = "K", openEpochDay = 0), listOf(TestData.import(app, TestData.drawing(app, 9))))
        repo.deleteChild(a.id)
        assertEquals(listOf(kept.id), repo.allMemories().map { it.memory.id })
        assertTrue(repo.allCapsules().isEmpty())
        assertEquals(1, mediaFiles().size)
    }

    @Test fun exifOrientationAndCropAreApplied() = runBlocking {
        val item = TestData.import(app, TestData.drawing(app, 2, 1200, 900, orientation = ExifInterface.ORIENTATION_ROTATE_90))
        val upright = app.media.load(item.file, 600)!!
        assertEquals(450 to 600, upright.width to upright.height)
        val edited = app.media.edit(item.file, 1, CropRect(0f, 0f, 0.5f, 1f))
        val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }.also { BitmapFactory.decodeFile(app.media.resolve(edited).path, it) }
        assertEquals(600 to 900, size.outWidth to size.outHeight)
    }

    @Test fun backupRoundTrip() {
        runBlocking { TestData.fill(app); repo.saveCapsule(Capsule(childId = repo.allChildren()[0].id, title = "18 yaş", message = "Sevgili kızım", openEpochDay = today.plusYears(10).toEpochDay()), emptyList()) }
        val before = runBlocking { Triple(repo.allChildren(), repo.allMemories(), repo.allCapsules()) }
        val contents = mediaFiles().associateWith { File(app.media.mediaDir, it).readBytes().contentHashCode() }
        for (password in listOf(null, "gizli-parola")) {
            val data = backup(password)
            if (password != null) assertFalse(String(data, Charsets.ISO_8859_1).contains("manifest.json"))
            runBlocking { before.first.forEach { repo.deleteChild(it.id) } }
            assertTrue(mediaFiles().isEmpty())
            restore(data, password, RestoreMode.REPLACE)
            assertEquals(before, runBlocking { Triple(repo.allChildren(), repo.allMemories(), repo.allCapsules()) })
            assertEquals(contents, mediaFiles().associateWith { File(app.media.mediaDir, it).readBytes().contentHashCode() })
        }
    }

    @Test fun mergeKeepsNewerAndAddsMissing() = runBlocking {
        val child = repo.allChildren()[0].id
        val edited = TestData.add(app, child, "Eski başlık", today)
        val deleted = TestData.add(app, child, "Sonradan silinen", today)
        val data = backup()
        Thread.sleep(5)
        repo.saveMemory(edited.copy(title = "Yeni başlık"), repo.memory(edited.id)!!.media.map { it.toItem() })
        repo.deleteMemories(listOf(deleted.id))
        val added = TestData.add(app, child, "Yedekten sonra", today)
        restore(data, null, RestoreMode.MERGE)
        assertEquals(
            mapOf(edited.id to "Yeni başlık", deleted.id to "Sonradan silinen", added.id to "Yedekten sonra"),
            repo.allMemories().associate { it.memory.id to it.memory.title },
        )
        repo.allMemories().forEach { m -> m.media.forEach { assertTrue(File(app.media.mediaDir, it.file).exists()) } }
    }

    @Test fun mergeAfterReinstallDoesNotDuplicateChildren() = runBlocking {
        val filled = repo.allChildren().map { it.copy(birthEpochDay = today.minusYears(6).toEpochDay(), about = "Tanıtım") }
        filled.forEach { repo.saveChild(it) }
        val old = TestData.add(app, filled[0].id, "Eski anı", today)
        val data = backup()
        // Yeniden kurulum: aynı adlar, yeni kimlikler, boş bilgiler.
        app.database.dao().clearChildren()
        filled.forEach { repo.saveChild(Child(name = it.name, color = it.color, sortOrder = it.sortOrder)) }
        val fresh = repo.allChildren()
        val added = TestData.add(app, fresh[0].id, "Kurulumdan sonra", today)
        repeat(2) { // Aynı yedeği ikinci kez yüklemek de bir şeyi çoğaltmamalı.
            restore(data, null, RestoreMode.MERGE)
            assertEquals(fresh.map { it.id to it.name }, repo.allChildren().map { it.id to it.name })
            assertTrue(repo.allChildren().all { it.birthEpochDay == filled[0].birthEpochDay && it.about == "Tanıtım" })
            assertEquals(mapOf(old.id to fresh[0].id, added.id to fresh[0].id), repo.allMemories().associate { it.memory.id to it.memory.childId })
        }
    }

    @Test fun badBackupsNeverTouchExistingData() {
        runBlocking { TestData.add(app, repo.allChildren()[0].id, "Değerli", today) }
        val before = runBlocking { repo.allMemories() } to mediaFiles()
        val plain = backup()
        val sealed = backup("gizli-parola")
        val evil = ByteArrayOutputStream().also { out ->
            ZipOutputStream(out).use { it.putNextEntry(ZipEntry("manifest.json")); it.write("{}".toByteArray()); it.closeEntry(); it.putNextEntry(ZipEntry("media/../../evil.txt")); it.write(1); it.closeEntry() }
        }.toByteArray()
        assertThrows(WrongPasswordException::class.java) { restore(sealed, "yanlis", RestoreMode.REPLACE) }
        assertThrows(PasswordRequiredException::class.java) { restore(sealed, null, RestoreMode.REPLACE) }
        assertThrows(NotABackupException::class.java) { restore("merhaba".toByteArray(), null, RestoreMode.REPLACE) }
        assertThrows(NotABackupException::class.java) { restore(evil, null, RestoreMode.REPLACE) }
        for (keep in listOf(0.3, 0.9, 0.999)) {
            // Son binde birlik kısım yalnızca ZIP dizinidir; şifresiz yedekte anılar o olmadan da tamdır.
            if (keep < 0.99) assertThrows(IOException::class.java) { restore(plain.copyOf((plain.size * keep).toInt()), null, RestoreMode.REPLACE) }
            assertThrows(IOException::class.java) { restore(sealed.copyOf((sealed.size * keep).toInt()), "gizli-parola", RestoreMode.REPLACE) }
        }
        val flipped = sealed.copyOf().also { it[it.size / 2] = (it[it.size / 2] + 1).toByte() }
        assertThrows(IOException::class.java) { restore(flipped, "gizli-parola", RestoreMode.REPLACE) }
        assertEquals(before, runBlocking { repo.allMemories() } to mediaFiles())
        assertFalse(File(app.filesDir.parentFile, "evil.txt").exists())
    }

    @Test fun cryptoHandlesChunkBoundaries() {
        for (size in listOf(0, 1, (1 shl 20) - 1, 1 shl 20, (1 shl 20) + 1, 3 shl 20)) {
            val data = ByteArray(size) { (it * 31).toByte() }
            val out = ByteArrayOutputStream()
            ChunkedCrypto.encrypt(out, "parola".toCharArray()).use { it.write(data) }
            val input = ByteArrayInputStream(out.toByteArray()).apply { skip(ChunkedCrypto.MAGIC.size.toLong()) }
            assertArrayEquals(data, ChunkedCrypto.decrypt(input, "parola".toCharArray()).readBytes())
        }
    }

    @Test fun exportCreatesReadableFolders() = runBlocking {
        val child = repo.allChildren()[0]
        TestData.add(app, child.id, "Ev / bahçe?", LocalDate.of(2024, 5, 1), photos = 2)
        TestData.add(app, child.id, "Ev / bahçe?", LocalDate.of(2024, 5, 1)) { it.copy(description = "=1+1; \"tırnak\"") }
        val target = File(app.cacheDir, "export.zip")
        app.backup.export(Uri.fromFile(target), app::getString) { _, _ -> }
        val entries = ZipInputStream(target.inputStream()).use { zip -> generateSequence { zip.nextEntry }.associate { it.name to zip.readBytes() } }
        val folder = "${child.name}/2024/2024-05-01 Ev _ bahçe_"
        assertEquals(setOf("$folder/1.jpg", "$folder/2.jpg", "$folder (2)/1.jpg", "anilar.csv"), entries.keys)
        assertTrue(entries["anilar.csv"]!!.decodeToString().contains("\"'=1+1; \"\"tırnak\"\"\""))
    }

    @Test fun databaseIsCopiedBeforeAnUpdate() {
        val dir = File(app.filesDir, "db-safety")
        runBlocking { TestData.add(app, repo.allChildren()[0].id, "Güncelleme öncesi", today, photos = 0) }
        assertFalse(dir.exists())
        DatabaseSafetyCopy.beforeOpen(app, BuildConfig.VERSION_CODE + 1)
        assertTrue(File(dir, "%06d/${MuseumDatabase.NAME}".format(BuildConfig.VERSION_CODE)).length() > 0)
    }

    @Test fun settingsArePersisted() {
        app.settings.update { it.copy(language = "en", onboarded = true, weeklyReminder = true, pinHash = "x") }
        assertEquals(app.settings.value, SettingsStore(app).value)
        assertEquals("en", SettingsStore.languageOf(app))
    }

    @Test fun observersSeeChanges() = runBlocking {
        TestData.add(app, repo.allChildren()[0].id, "Akış", today, photos = 0)
        assertNotNull(repo.memories.first().find { it.memory.title == "Akış" })
    }

}
