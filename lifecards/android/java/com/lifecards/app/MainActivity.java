package com.lifecards.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.util.Base64;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** LifeCards'ı cihazın içinden açar. Dosyalar APK'nın içindedir; internet yalnızca etkinlik aramasında kullanılır. */
public class MainActivity extends Activity {
    // Android'in uygulama içi dosyalar için ayırdığı, internette var olmayan güvenli adres
    private static final String HOST = "appassets.androidplatform.net", BASE = "https://" + HOST + "/";
    private static final int FILE = 1, SAVE = 2, GEO = 3, NOTIFY = 4;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        String[][] t = {{"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"json", "application/json"}, {"svg", "image/svg+xml"}, {"png", "image/png"}, {"woff2", "font/woff2"}, {"webmanifest", "application/manifest+json"}};
        for (String[] x : t) TYPES.put(x[0], x[1]);
    }
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private GeolocationPermissions.Callback geo;
    private String geoOrigin;
    private byte[] pending;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Yalnızca DEBUG=1 ile derlenen deneme sürümünde açılır
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), "LifeCardsNative");
        setContentView(web);
        web.loadUrl(BASE + hash(getIntent()));
    }

    private String hash(Intent i) {
        String h = i == null ? null : i.getStringExtra("hash");
        return h != null && h.matches("#/card/[A-Za-z0-9]+") ? h : "";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String h = hash(i);
        if (!h.isEmpty()) js("location.hash=" + JSONObject.quote(h));
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private boolean open(Intent i) {
        try { startActivity(i); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
            if (p.isEmpty()) p = "index.html";
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            try {
                String type = TYPES.get(p.substring(p.lastIndexOf('.') + 1));
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, "utf-8", 200, "OK", h, getAssets().open(p));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) open(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
            return true; // dış sayfalar asla uygulamanın içinde açılmaz
        }
        @Override
        public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { recreate(); return true; }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picker != null) picker.onReceiveValue(null);
            picker = cb;
            String[] a = p.getAcceptTypes();
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(a.length > 0 && a[0].startsWith("image/") ? "image/*" : "*/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, FILE); } catch (ActivityNotFoundException e) { picker = null; return false; }
            return true;
        }
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (!BASE.startsWith(origin)) { cb.invoke(origin, false, false); return; }
            if (located()) { cb.invoke(origin, true, false); return; }
            geo = cb; geoOrigin = origin;
            requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, GEO);
        }
    }

    private boolean located() { return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED; }

    @Override
    public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == GEO && geo != null) { geo.invoke(geoOrigin, located(), false); geo = null; }
    }

    @Override
    protected void onActivityResult(int code, int res, Intent d) {
        if (code == FILE && picker != null) {
            Uri[] out = null;
            if (res == RESULT_OK && d != null) {
                ClipData c = d.getClipData();
                if (c != null) { out = new Uri[c.getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = c.getItemAt(i).getUri(); }
                else if (d.getData() != null) out = new Uri[]{d.getData()};
            }
            picker.onReceiveValue(out); picker = null;
        } else if (code == SAVE && pending != null) {
            byte[] data = pending; pending = null;
            if (res != RESULT_OK || d == null || d.getData() == null) return;
            Uri to = d.getData();
            new Thread(() -> {
                boolean ok = false;
                try (OutputStream o = getContentResolver().openOutputStream(to, "w")) { o.write(data); ok = true; } catch (Exception e) { android.util.Log.w("LifeCards", e); }
                js("window.lifecardsSaved&&window.lifecardsSaved(" + ok + ")");
            }).start();
        }
    }

    /** Sayfadan çağrılır. Yalnızca APK içindeki sayfa yüklendiği için dış siteler erişemez. */
    private class Bridge {
        @JavascriptInterface
        public void save(String name, String type, String base64) {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                pending = data;
                try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE); }
                catch (ActivityNotFoundException e) { pending = null; js("window.lifecardsSaved&&window.lifecardsSaved(false)"); }
            });
        }
        @JavascriptInterface
        public boolean calendar(String title, String place, String desc, double from, double to, boolean allDay) {
            return open(new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.Events.TITLE, title).putExtra(CalendarContract.Events.EVENT_LOCATION, place).putExtra(CalendarContract.Events.DESCRIPTION, desc)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) from).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, (long) to).putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, allDay));
        }
        @JavascriptInterface
        public void reminders(String json) { Reminders.set(getApplicationContext(), json); }
        @JavascriptInterface
        public void askNotifications() {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY));
        }
        @JavascriptInterface
        public void bars(int top, int bottom, boolean dark) {
            runOnUiThread(() -> {
                getWindow().setStatusBarColor(Build.VERSION.SDK_INT >= 23 ? top : Color.BLACK);
                int f = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) { getWindow().setNavigationBarColor(bottom); if (!dark) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; }
                getWindow().getDecorView().setSystemUiVisibility(f);
            });
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.lifecardsBack&&window.lifecardsBack())", v -> {
            if ("true".equals(v)) return;
            if (web.canGoBack()) web.goBack(); else super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        setContentView(new View(this)); // WebView, pencereden ayrılmadan yok edilmemeli
        web.destroy();
        super.onDestroy();
    }
}
