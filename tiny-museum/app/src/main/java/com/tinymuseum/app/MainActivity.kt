package com.tinymuseum.app

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.tinymuseum.app.data.SettingsStore
import com.tinymuseum.app.domain.withLanguage
import com.tinymuseum.app.ui.BookRoute
import com.tinymuseum.app.ui.CapsuleEditRoute
import com.tinymuseum.app.ui.CapsuleRoute
import com.tinymuseum.app.ui.CapsulesRoute
import com.tinymuseum.app.ui.CategoriesRoute
import com.tinymuseum.app.ui.ChildEditRoute
import com.tinymuseum.app.ui.ChildMuseumRoute
import com.tinymuseum.app.ui.CompareRoute
import com.tinymuseum.app.ui.GalleryRoute
import com.tinymuseum.app.ui.HomeRoute
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.MemoriesRoute
import com.tinymuseum.app.ui.MemoryEditRoute
import com.tinymuseum.app.ui.MemoryRoute
import com.tinymuseum.app.ui.MuseumViewModel
import com.tinymuseum.app.ui.SettingsRoute
import com.tinymuseum.app.ui.ViewerRoute
import com.tinymuseum.app.ui.YearsRoute
import com.tinymuseum.app.ui.lock.LockScreen
import com.tinymuseum.app.ui.lock.LockState
import com.tinymuseum.app.ui.screens.BookScreen
import com.tinymuseum.app.ui.screens.BookViewModel
import com.tinymuseum.app.ui.screens.CapsuleEditScreen
import com.tinymuseum.app.ui.screens.CapsuleEditViewModel
import com.tinymuseum.app.ui.screens.CapsuleScreen
import com.tinymuseum.app.ui.screens.CapsulesScreen
import com.tinymuseum.app.ui.screens.CategoriesScreen
import com.tinymuseum.app.ui.screens.ChildEditScreen
import com.tinymuseum.app.ui.screens.ChildEditViewModel
import com.tinymuseum.app.ui.screens.ChildMuseumScreen
import com.tinymuseum.app.ui.screens.CompareScreen
import com.tinymuseum.app.ui.screens.GalleryScreen
import com.tinymuseum.app.ui.screens.HomeScreen
import com.tinymuseum.app.ui.screens.MemoriesScreen
import com.tinymuseum.app.ui.screens.MemoriesViewModel
import com.tinymuseum.app.ui.screens.MemoryEditScreen
import com.tinymuseum.app.ui.screens.MemoryEditViewModel
import com.tinymuseum.app.ui.screens.MemoryScreen
import com.tinymuseum.app.ui.screens.OnboardingScreen
import com.tinymuseum.app.ui.screens.SettingsScreen
import com.tinymuseum.app.ui.screens.SettingsViewModel
import com.tinymuseum.app.ui.screens.ViewerScreen
import com.tinymuseum.app.ui.screens.YearsScreen
import com.tinymuseum.app.ui.theme.MuseumTheme

class MainActivity : FragmentActivity() {
    private val app get() = application as TinyMuseumApp
    private var openMemory by mutableStateOf<String?>(null)

    override fun attachBaseContext(newBase: Context) = super.attachBaseContext(newBase.withLanguage(SettingsStore.languageOf(newBase)))

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) openMemory = intent.getStringExtra(EXTRA_MEMORY_ID)
        setContent { Root() }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        openMemory = intent.getStringExtra(EXTRA_MEMORY_ID)
    }

    override fun onStart() { super.onStart(); lock.onStart() }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) lock.onStop() }

    @Composable
    private fun Root() {
        val settings by app.settings.flow.collectAsStateWithLifecycle()
        val museumModel = viewModel { MuseumViewModel(app) }
        val museum by museumModel.data.collectAsStateWithLifecycle()
        val locked = settings.lockEnabled && lock.locked
        // Kilit yokken durum "açık" tutulur ki kilidi yeni açan kullanıcı hemen dışarıda kalmasın.
        SideEffect {
            if (!settings.lockEnabled) lock.unlock()
            if (settings.lockEnabled) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE) else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }
        // Soğuk açılışta içerik hiç çizilmez; sonradan kilitlenince ekranın durumu korunup üstü örtülür.
        var entered by remember { mutableStateOf(!locked) }
        if (!locked) entered = true

        MuseumTheme(settings.theme) {
            Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
                val data = museum
                if (!entered) LockScreen(this@MainActivity, settings, lock::unlock)
                else if (data != null) CompositionLocalProvider(LocalApp provides app, LocalMuseum provides data) {
                    if (settings.onboarded) Museum(museumModel) else OnboardingScreen { app.settings.update { it.copy(onboarded = true) } }
                }
                if (entered && locked) Dialog({ moveTaskToBack(true) }, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false, dismissOnClickOutside = false)) {
                    LockScreen(this@MainActivity, settings, lock::unlock)
                }
            }
        }
    }

    @Composable
    private fun Museum(museumModel: MuseumViewModel) {
        val nav = rememberNavController()
        val go: (Any) -> Unit = { nav.navigate(it) { launchSingleTop = true } }
        val close: () -> Unit = { if (nav.previousBackStackEntry != null) nav.popBackStack() }
        // Hızlı çift dokunuşta iki ekran birden kapanmasın diye geçiş animasyonu bitmeden geri gidilmez.
        val back: () -> Unit = { if (nav.currentBackStackEntry?.lifecycle?.currentState == Lifecycle.State.RESUMED) close() }
        LaunchedEffect(openMemory) { openMemory?.let { go(MemoryRoute(it)); openMemory = null } }

        NavHost(
            nav, HomeRoute,
            enterTransition = { fadeIn(tween(260)) + slideInHorizontally(tween(300)) { it / 12 } },
            exitTransition = { fadeOut(tween(160)) },
            popEnterTransition = { fadeIn(tween(220)) },
            popExitTransition = { fadeOut(tween(180)) + slideOutHorizontally(tween(240)) { it / 12 } },
        ) {
            composable<HomeRoute> { HomeScreen(go) }
            composable<ChildEditRoute> { entry ->
                val id = entry.toRoute<ChildEditRoute>().id
                ChildEditScreen(
                    viewModel { ChildEditViewModel(app, createSavedStateHandle(), id) }, isNew = id == null,
                    onDelete = id?.let { { nav.popBackStack<HomeRoute>(inclusive = false); museumModel.deleteChild(it); Unit } }, onClose = close, onBack = back,
                )
            }
            composable<ChildMuseumRoute> { ChildMuseumScreen(it.toRoute<ChildMuseumRoute>().id, go, back) }
            composable<GalleryRoute> { entry -> GalleryScreen(entry.toRoute<GalleryRoute>().childId, { child, theme -> museumModel.saveChildTheme(child, theme) }, go, back) }
            composable<MemoriesRoute> { entry ->
                val route = entry.toRoute<MemoriesRoute>()
                MemoriesScreen(route, viewModel { MemoriesViewModel(createSavedStateHandle(), route) }, museumModel, go, back)
            }
            composable<MemoryRoute> { entry -> MemoryScreen(entry.toRoute<MemoryRoute>().id, go, { museumModel.toggleFavorite(it) }, { museumModel.deleteMemories(setOf(it)) }, back) }
            composable<MemoryEditRoute> { entry ->
                val route = entry.toRoute<MemoryEditRoute>()
                MemoryEditScreen(viewModel { MemoryEditViewModel(app, createSavedStateHandle(), route) }, route.id == null, close, back)
            }
            composable<ViewerRoute> { entry -> entry.toRoute<ViewerRoute>().let { ViewerScreen(it.memoryId, it.index, back) } }
            composable<CompareRoute> { CompareScreen(it.toRoute<CompareRoute>().childId, back) }
            composable<YearsRoute> { YearsScreen(it.toRoute<YearsRoute>().childId, go, back) }
            composable<CapsulesRoute> { CapsulesScreen(it.toRoute<CapsulesRoute>().childId, go, back) }
            composable<CapsuleRoute> { entry -> CapsuleScreen(entry.toRoute<CapsuleRoute>().id, go, { museumModel.openCapsule(it) }, { museumModel.deleteCapsule(it) }, back) }
            composable<CapsuleEditRoute> { entry ->
                val route = entry.toRoute<CapsuleEditRoute>()
                CapsuleEditScreen(viewModel { CapsuleEditViewModel(app, createSavedStateHandle(), route) }, close, back)
            }
            composable<BookRoute> { entry ->
                val route = entry.toRoute<BookRoute>()
                val title = stringResource(R.string.book_default_title)
                BookScreen(viewModel { BookViewModel(app, createSavedStateHandle(), route, title) }, back)
            }
            composable<SettingsRoute> {
                SettingsScreen(viewModel { SettingsViewModel(app) }, go, { code -> app.settings.update { it.copy(language = code) }; recreate() }, back)
            }
            composable<CategoriesRoute> { CategoriesScreen(museumModel, back) }
        }
    }

    companion object {
        const val EXTRA_MEMORY_ID = "memoryId"

        /** Süreç yaşadıkça geçerli: uygulama tamamen kapanınca kilit yeniden devreye girer. */
        private val lock = LockState()
        fun expectReturn() = lock.expectReturn()

        @androidx.annotation.VisibleForTesting
        fun lockForTest() = lock.lock()
    }
}
