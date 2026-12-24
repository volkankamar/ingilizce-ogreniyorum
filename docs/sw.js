// İnternetsiz çalışma: tüm dosyalar ilk açılışta cihaza kaydedilir.
// Yeni sürüm yayınlarken VERSION değerini değiştirin.
const VERSION = "ingilizce-v10";
const FILES = ["./", "./index.html", "./data.js", "./scenes.js", "./cartoons.js", "./books.js", "./hardbooks.js", "./exams.js", "./talk.js", "./app.js",
  "./manifest.webmanifest", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ingilizce-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Önce önbellek (hızlı ve internetsiz), arkada güncelle
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.startsWith(self.registration.scope + "lifecards/")) return; // LifeCards ayrı bir uygulamadır
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
