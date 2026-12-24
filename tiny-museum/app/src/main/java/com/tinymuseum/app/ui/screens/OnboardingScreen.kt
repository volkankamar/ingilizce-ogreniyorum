package com.tinymuseum.app.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.tinymuseum.app.R
import com.tinymuseum.app.ui.LocalApp
import com.tinymuseum.app.ui.LocalMuseum
import com.tinymuseum.app.ui.components.InfoNote
import com.tinymuseum.app.ui.components.formWidth
import com.tinymuseum.app.ui.components.quoteStyle

/** İlk açılış: hoş geldin + her çocuk için profil. Doğum tarihi istenir ama zorunlu değildir. */
@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    val app = LocalApp.current
    // Kaydettikçe liste yenilense de sıra değişmesin diye ilk kimlikler saklanır.
    val ids = rememberSaveable { ArrayList<String>() }
    if (ids.isEmpty()) ids.addAll(LocalMuseum.current.children.map { it.id })
    var step by rememberSaveable { mutableIntStateOf(0) }
    val next: () -> Unit = { if (step >= ids.size) onDone() else step++ }

    Surface(color = MaterialTheme.colorScheme.background) {
        Box(Modifier.fillMaxSize().safeDrawingPadding().imePadding(), Alignment.Center) {
            Column(Modifier.verticalScroll(rememberScrollState()).padding(24.dp).formWidth(), Arrangement.spacedBy(18.dp), Alignment.CenterHorizontally) {
                if (step == 0) {
                    Image(painterResource(R.drawable.logo), null, Modifier.size(150.dp))
                    Text("Tiny Museum", style = MaterialTheme.typography.displayLarge)
                    Text(stringResource(R.string.slogan), style = quoteStyle(), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(stringResource(R.string.welcome_text), textAlign = TextAlign.Center, modifier = Modifier.padding(top = 12.dp))
                    InfoNote(stringResource(R.string.welcome_privacy), icon = R.drawable.ic_shield)
                    SaveButton(stringResource(R.string.start), true, next)
                } else {
                    val id = ids[step - 1]
                    val model = viewModel(key = "onboarding-$id") { ChildEditViewModel(app, createSavedStateHandle(), id) }
                    val draft by model.draft.collectAsStateWithLifecycle()
                    val busy by model.busy.collectAsStateWithLifecycle()
                    Text(stringResource(R.string.onboarding_step, step, ids.size), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    draft?.let { child ->
                        Text(stringResource(R.string.onboarding_title, child.name), style = MaterialTheme.typography.headlineLarge, textAlign = TextAlign.Center)
                        ChildForm(child, model, Modifier.fillMaxWidth(), full = false)
                        SaveButton(stringResource(R.string.save_continue), busy == 0 && child.name.isNotBlank()) { model.save(next) }
                        if (child.birthEpochDay == null) TextButton(next) { Text(stringResource(R.string.later)) }
                    }
                }
            }
        }
    }
}
