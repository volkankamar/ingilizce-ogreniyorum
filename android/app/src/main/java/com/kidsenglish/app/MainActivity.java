package com.kidsenglish.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import org.json.JSONArray;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private Locale currentLocale = null;
    private SpeechRecognizer sr;
    private String pendingLang = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#6C5CE7"));
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "AndroidTTS");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(Locale.US);
                currentLocale = Locale.US;
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    r = tts.setLanguage(Locale.UK);
                    currentLocale = Locale.UK;
                }
                ttsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) { notifyDone(); }
                    @Override public void onError(String id) { notifyDone(); }
                    @Override public void onRangeStart(String id, int start, int end, int frame) {
                        runOnUiThread(() -> web.evaluateJavascript("window.__ttsWord && window.__ttsWord(" + start + "," + end + ")", null));
                    }
                });
            }
        });
    }

    private void notifyDone() {
        runOnUiThread(() -> web.evaluateJavascript("window.__ttsDone && window.__ttsDone()", null));
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    // ---------- Konuşma tanıma ----------
    private void startListening(String lang) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            pendingLang = lang;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { js("window.__sttError && window.__sttError('unavailable')"); return; }
        if (tts != null) tts.stop();
        if (sr == null) {
            sr = SpeechRecognizer.createSpeechRecognizer(this);
            sr.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle b) { js("window.__sttState && window.__sttState('listening')"); }
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float v) {}
                @Override public void onBufferReceived(byte[] b) {}
                @Override public void onEndOfSpeech() { js("window.__sttState && window.__sttState('processing')"); }
                @Override public void onError(int e) { js("window.__sttError && window.__sttError('" + e + "')"); }
                @Override public void onResults(Bundle b) {
                    ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    JSONArray a = new JSONArray();
                    if (r != null) for (String x : r) a.put(x);
                    js("window.__sttResult && window.__sttResult(" + a.toString() + ")");
                }
                @Override public void onPartialResults(Bundle b) {}
                @Override public void onEvent(int t, Bundle b) {}
            });
        }
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        sr.startListening(i);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == 7) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED && pendingLang != null) startListening(pendingLang);
            else js("window.__sttError && window.__sttError('permission')");
            pendingLang = null;
        }
    }

    class Bridge {
        @JavascriptInterface
        public boolean sttAvailable() { return SpeechRecognizer.isRecognitionAvailable(MainActivity.this); }
        @JavascriptInterface
        public void listen(String lang) { runOnUiThread(() -> startListening(lang == null || lang.isEmpty() ? "en-US" : lang)); }
        @JavascriptInterface
        public void stopListen() { runOnUiThread(() -> { if (sr != null) sr.cancel(); }); }

        @JavascriptInterface
        public void speak(String text, float rate) {
            speak2(text, rate, 1.0f, "en-US");
        }
        @JavascriptInterface
        public void speak2(String text, float rate, float pitch, String lang) {
            if (tts == null) return;
            Locale loc = Locale.forLanguageTag(lang == null || lang.isEmpty() ? "en-US" : lang);
            if (!loc.equals(currentLocale)) {
                int r = tts.setLanguage(loc);
                if ((r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) && lang.startsWith("en")) {
                    r = tts.setLanguage(Locale.UK);
                }
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    // dil yoksa yine de bitti sinyali ver ki animasyon dursun kalmasın
                    currentLocale = null;
                    notifyDone();
                    return;
                }
                currentLocale = loc;
            }
            tts.setSpeechRate(rate);
            tts.setPitch(pitch);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u" + System.nanoTime());
        }
        @JavascriptInterface
        public boolean hasLang(String lang) {
            if (tts == null) return false;
            return tts.isLanguageAvailable(Locale.forLanguageTag(lang)) >= TextToSpeech.LANG_AVAILABLE;
        }
        @JavascriptInterface
        public void stop() { if (tts != null) tts.stop(); }
        @JavascriptInterface
        public boolean isReady() { return ttsReady; }
        @JavascriptInterface
        public void installVoice() {
            try {
                Intent i = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignored) {}
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? window.goBack() : false", v -> {
            if (!"true".equals(v)) MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        if (sr != null) sr.destroy();
        super.onDestroy();
    }
}
