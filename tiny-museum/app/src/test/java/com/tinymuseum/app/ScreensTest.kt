package com.tinymuseum.app

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.swipeLeft
import androidx.compose.ui.test.swipeUp
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import com.tinymuseum.app.data.Capsule
import com.tinymuseum.app.data.ThemeMode
import com.tinymuseum.app.security.Pin
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDate

/** Gerçek MainActivity üzerinde uçtan uca akışlar. -Dscreenshots=klasör verilirse ekran görüntüsü de alır. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "tr-w411dp-h891dp-xhdpi")
class ScreensTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val app = ApplicationProvider.getApplicationContext<TinyMuseumApp>()
    private var scenario: ActivityScenario<MainActivity>? = null

    private fun start(filled: Boolean = true, theme: ThemeMode = ThemeMode.LIGHT) {
        runBlocking {
            app.ready.await()
            if (filled) {
                TestData.fill(app)
                app.repository.saveCapsule(Capsule(childId = app.repository.allChildren()[0].id, title = "18. yaş günün için", sender = "Annen ve baban", message = "Gizli mesaj", openEpochDay = LocalDate.now().plusYears(9).toEpochDay()), emptyList())
            }
        }
        app.settings.update { it.copy(onboarded = filled, theme = theme) }
        scenario = ActivityScenario.launch(MainActivity::class.java)
    }

    @After fun close() { scenario?.close() }

    /** Simgeli düğmelerin metni boşlukla başladığı için kırpılarak karşılaştırılır. */
    private fun nodes(text: String) = compose.onAllNodes(SemanticsMatcher("Metin = $text") { n -> n.config.getOrNull(SemanticsProperties.Text).orEmpty().any { it.text.trim() == text } })
    private fun node(text: String) = nodes(text).onFirst()
    private fun wait(text: String) = until { nodes(text).fetchSemanticsNodes().isNotEmpty() }
    private fun until(condition: () -> Boolean) = try {
        compose.waitUntil(8_000) { compose.waitForIdle(); condition() }
    } catch (e: Throwable) {
        shot("hata-${Throwable().stackTrace.first { it.methodName in javaClass.methods.map { m -> m.name } }.methodName}") // Hata anındaki ekran
        throw e
    }
    private fun tap(text: String): SemanticsNodeInteraction { wait(text); return node(text).also { runCatching { it.performScrollTo() } }.performClick() }
    private fun back() { compose.waitForIdle(); compose.onNodeWithContentDescription("Geri").performClick(); compose.waitForIdle() }

    private fun shot(name: String) {
        val dir = System.getProperty("screenshots") ?: return
        repeat(12) { Thread.sleep(60); compose.waitForIdle() } // Görsellerin arka planda yüklenmesi
        val root = compose.onAllNodes(isRoot()).let { it[it.fetchSemanticsNodes().size - 1] }
        val file = File(dir, "$name.png").apply { parentFile?.mkdirs() }
        val view = (root.fetchSemanticsNode().root as ViewRootForTest).view.rootView
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        compose.runOnUiThread { view.draw(Canvas(bitmap)) }
        file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun onboardingThenQuickMemoryThenEditAndDelete() {
        start(filled = false)
        val names = BuildConfig.SEED_CHILDREN.split(',').map { it.substringBefore(':') }
        wait("Başlayalım"); shot("01-karsilama")
        tap("Başlayalım")
        names.forEach { name ->
            wait("$name için müzeyi hazırlayalım")
            if (name == names[0]) shot("02-profil")
            node("Daha sonra doldururum").performScrollTo().performClick()
        }
        tap("Yeni anı ekle")
        compose.onNodeWithTag("save").assertIsNotEnabled()
        shot("03-yeni-ani")
        compose.onNodeWithTag("title").performScrollTo().performTextInput("İlk adım")
        compose.onNodeWithTag("save").assertIsNotEnabled() // İki çocuk var; kimin anısı olduğu seçilmeli.
        nodes(names[1]).onFirst().performScrollTo().performClick()
        compose.onNodeWithTag("save").assertIsEnabled().performClick()
        wait("Tiny Museum")
        val saved = runBlocking { app.repository.allMemories().single() }
        assertEquals("İlk adım", saved.memory.title)
        assertEquals(LocalDate.now(), saved.memory.date)

        compose.onNode(hasScrollToNodeAction() and androidx.compose.ui.test.hasAnyDescendant(hasText("Tiny Museum"))).performScrollToNode(hasText("Son eklenen anılar"))
        tap("İlk adım")
        compose.waitForIdle(); compose.onNodeWithContentDescription("Düzenle").performClick()
        compose.onNodeWithTag("title").performScrollTo().performTextInput("Sevinçli ")
        compose.onNodeWithTag("save").performClick()
        until { runBlocking { app.repository.allMemories().single().memory.title.contains("Sevinçli") } }
        compose.waitForIdle(); compose.onNodeWithContentDescription("Diğer").performClick()
        tap("Sil")
        wait("Bu anı silinsin mi?"); shot("04-silme-onayi")
        nodes("Sil").let { it[it.fetchSemanticsNodes().size - 1] }.performClick()
        until { runBlocking { app.repository.allMemories().isEmpty() } }
    }

    private fun tour(prefix: String) {
        wait("Tiny Museum"); shot("$prefix-ana-ekran")
        tap("Müze galerisi"); wait("Hoş geldiniz"); shot("$prefix-galeri-giris")
        compose.onAllNodes(isRoot()).onFirst().performTouchInput { swipeLeft() }
        compose.waitForIdle(); shot("$prefix-galeri-eser")
        back()
        tap("Zaman yolculuğu"); wait(LocalDate.now().year.toString()); shot("$prefix-zaman"); back()
        tap("Ela"); wait("Galeriye gir"); shot("$prefix-cocuk-muzesi")
        tap("Gelişimi karşılaştır"); compose.waitForIdle(); shot("$prefix-karsilastirma"); back(); back()
        compose.onNodeWithContentDescription("Ayarlar").performClick(); wait("Uygulama kilidi"); shot("$prefix-ayarlar"); back()
    }

    @Test fun tourLight() { start(); tour("10-acik") }
    @Test fun tourDark() { start(theme = ThemeMode.DARK); tour("20-koyu") }

    @Test fun detailCapsuleAndBook() {
        start()
        tap("Gökkuşağının altındaki evimiz"); wait("Ebeveyn notu"); shot("30-ani-detay"); back()
        // Satır ilk açılışta "Anı ekle" düğmesinin altında kalabilir; kullanıcı gibi listeyi kaydır.
        compose.onAllNodes(isRoot()).onFirst().performTouchInput { swipeUp(startY = height * 0.7f, endY = height * 0.35f) }
        tap("Zaman kapsülü"); tap("18. yaş günün için")
        compose.waitForIdle()
        assertTrue(nodes("Gizli mesaj").fetchSemanticsNodes().isEmpty()) // Kilitliyken içerik görünmez.
        shot("31-kapsul"); back(); back()
        tap("Yıllık koleksiyonlar"); compose.waitForIdle(); shot("32-yillar"); back()
        tap("Anı kitabı oluştur"); wait("Klasik Müze"); shot("33-kitap")
        node("Kitabı önizle").performScrollTo().performClick()
        wait("PDF kaydet"); shot("34-kitap-onizleme")
    }

    @Test fun galleryThemes() {
        start()
        tap("Müze galerisi"); wait("Hoş geldiniz")
        for (theme in listOf("MODERN", "CLASSIC", "MINIMAL", "PASTEL", "YEARLY")) {
            runBlocking { app.repository.allChildren()[0].let { app.repository.saveChild(it.copy(galleryTheme = theme)) } }
            compose.waitForIdle()
            compose.onAllNodes(isRoot()).onFirst().performTouchInput { swipeLeft() }
            compose.waitForIdle()
            if (theme == "YEARLY") { compose.onAllNodes(isRoot()).onFirst().performTouchInput { swipeLeft() }; compose.waitForIdle() }
            shot("40-tema-$theme")
        }
    }

    @Test fun multiSelectDeletesOnlySelectedAfterConfirmation() {
        start()
        val total = runBlocking { app.repository.allMemories().size }
        tap("Zaman yolculuğu"); wait("Dinozor ormanı")
        nodes("Dinozor ormanı").onFirst().performTouchInput { longClick() }
        tap("Bulutlar"); wait("2 seçildi"); shot("35-coklu-secim")
        node("Sil").performClick()
        wait("2 anı silinsin mi?")
        assertEquals(total, runBlocking { app.repository.allMemories().size })
        nodes("Sil").let { it[it.fetchSemanticsNodes().size - 1] }.performClick()
        until { runBlocking { app.repository.allMemories().size } == total - 2 }
    }

    @Test fun lockHidesContentUntilCorrectPin() {
        app.settings.update { it.copy(pinHash = Pin.hash("2468")) }
        // Kilit durumu süreç boyunca yaşar; testte yeni açılmış uygulama gibi kilitli başlat.
        MainActivity.lockForTest()
        start()
        wait("PIN girin"); shot("36-kilit")
        assertTrue(nodes("Son eklenen anılar").fetchSemanticsNodes().isEmpty())
        assertTrue(nodes("Müze galerisi").fetchSemanticsNodes().isEmpty())
        "1111".forEach { nodes(it.toString()).onFirst().performClick() }
        tap("Kilidi aç"); wait("PIN yanlış, tekrar deneyin")
        "2468".forEach { nodes(it.toString()).onFirst().performClick() }
        tap("Kilidi aç"); wait("Müze galerisi")
        node("Tiny Museum").assertIsDisplayed()
    }

    @Test fun englishLanguage() {
        app.settings.update { it.copy(language = "en") }
        start()
        wait("Museum gallery"); shot("50-english")
    }
}
