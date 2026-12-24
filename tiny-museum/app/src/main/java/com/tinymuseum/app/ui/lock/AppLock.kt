package com.tinymuseum.app.ui.lock

import android.content.Context
import android.os.SystemClock
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.tinymuseum.app.MainActivity
import com.tinymuseum.app.R
import com.tinymuseum.app.data.AppSettings
import com.tinymuseum.app.security.Pin
import com.tinymuseum.app.ui.components.Ic
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Uygulama arka plana geçtikten ne kadar sonra yeniden kilitleneceğine karar verir. */
class LockState {
    var locked by mutableStateOf(true)
        private set
    private var stoppedAt = 0L
    private var expectingReturn = false

    fun unlock() { locked = false }
    fun lock() { locked = true }

    /** Kamera, dosya seçici gibi bizim açtığımız ekranlar için daha uzun süre tanınır. */
    fun expectReturn() { expectingReturn = true }

    fun onStop(now: Long = SystemClock.elapsedRealtime()) { stoppedAt = now }

    fun onStart(now: Long = SystemClock.elapsedRealtime()) {
        if (stoppedAt == 0L) return
        val allowed = if (expectingReturn) EXTERNAL_GRACE_MS else GRACE_MS
        if (now - stoppedAt > allowed) locked = true
        stoppedAt = 0L
        expectingReturn = false
    }

    companion object {
        const val GRACE_MS = 30_000L
        const val EXTERNAL_GRACE_MS = 10 * 60_000L
    }
}

fun biometricAvailable(context: Context): Boolean = BiometricManager.from(context).canAuthenticate(BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS

private fun askBiometric(activity: MainActivity, title: String, cancel: String, onSuccess: () -> Unit) {
    val prompt = BiometricPrompt(activity, ContextCompat.getMainExecutor(activity), object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onSuccess()
    })
    prompt.authenticate(BiometricPrompt.PromptInfo.Builder().setTitle(title).setNegativeButtonText(cancel).setAllowedAuthenticators(BIOMETRIC_WEAK).build())
}

private const val MAX_TRIES = 5
private const val WAIT_SECONDS = 30

@Composable
fun LockScreen(activity: MainActivity, settings: AppSettings, onUnlock: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var pin by remember { mutableStateOf("") }
    var wrong by remember { mutableStateOf(false) }
    var checking by remember { mutableStateOf(false) }
    var tries by rememberSaveable { mutableIntStateOf(0) }
    var blockedUntil by rememberSaveable { mutableLongStateOf(0L) }
    var wait by remember { mutableIntStateOf(0) }
    val biometric = settings.biometric && biometricAvailable(context)
    val title = stringResource(R.string.lock_title)
    val usePin = stringResource(R.string.lock_use_pin)
    val showBiometric = { askBiometric(activity, title, usePin, onUnlock) }

    LaunchedEffect(Unit) { if (biometric) showBiometric() }
    LaunchedEffect(blockedUntil) {
        while (true) {
            wait = ((blockedUntil - SystemClock.elapsedRealtime() + 999) / 1000).toInt().coerceIn(0, WAIT_SECONDS)
            if (wait == 0) break
            delay(250)
        }
    }
    fun submit() {
        val hash = settings.pinHash ?: return onUnlock()
        checking = true
        scope.launch {
            val ok = withContext(Dispatchers.Default) { Pin.verify(pin, hash) }
            checking = false
            if (ok) onUnlock() else {
                pin = ""; wrong = true; tries++
                if (tries % MAX_TRIES == 0) blockedUntil = SystemClock.elapsedRealtime() + WAIT_SECONDS * 1000L
            }
        }
    }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp), Arrangement.spacedBy(18.dp, Alignment.CenterVertically), Alignment.CenterHorizontally) {
            Image(painterResource(R.drawable.logo), null, Modifier.size(104.dp))
            Text("Tiny Museum", style = MaterialTheme.typography.displaySmall)
            Text(
                when { wait > 0 -> stringResource(R.string.lock_wait, wait); wrong -> stringResource(R.string.lock_wrong); else -> stringResource(R.string.lock_enter) },
                color = if (wrong) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Row(Modifier.padding(vertical = 6.dp), Arrangement.spacedBy(12.dp)) {
                repeat(maxOf(4, pin.length)) { i ->
                    Box(Modifier.size(15.dp).border(1.5.dp, MaterialTheme.colorScheme.primary, CircleShape).then(if (i < pin.length) Modifier.background(MaterialTheme.colorScheme.primary, CircleShape) else Modifier))
                }
            }
            val enabled = wait == 0 && !checking
            listOf("123", "456", "789").forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) { row.forEach { d -> Key(enabled, { if (pin.length < 8) { pin += d; wrong = false } }) { Text(d.toString(), style = MaterialTheme.typography.headlineMedium) } } }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                if (biometric) Key(true, showBiometric) { Ic(R.drawable.ic_fingerprint, stringResource(R.string.set_biometric)) } else Box(Modifier.size(70.dp))
                Key(enabled, { if (pin.length < 8) { pin += "0"; wrong = false } }) { Text("0", style = MaterialTheme.typography.headlineMedium) }
                Key(enabled && pin.isNotEmpty(), { pin = pin.dropLast(1) }) { Ic(R.drawable.ic_backspace, stringResource(R.string.delete)) }
            }
            TextButton(::submit, enabled = enabled && pin.length >= 4) { Text(stringResource(R.string.unlock), style = MaterialTheme.typography.titleMedium) }
        }
    }
}

@Composable
private fun Key(enabled: Boolean, onClick: () -> Unit, content: @Composable () -> Unit) =
    Surface(onClick, Modifier.size(70.dp), enabled = enabled, shape = CircleShape, color = MaterialTheme.colorScheme.surfaceContainerHigh) { Box(contentAlignment = Alignment.Center) { content() } }
