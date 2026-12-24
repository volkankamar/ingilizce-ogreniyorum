// Çevrimdışı çalışma: uygulama dosyaları ilk açılışta cihaza kaydedilir, sonra arka planda güncellenir.
// Yeni dosya eklerseniz FILES listesine yazın (test bunu denetler). Kişisel veriler burada değil, IndexedDB'dedir.
const CACHE = "lifecards-v1";
const FILES = ["./", "manifest.webmanifest", "css/app.css", "data/cities.json",
  "fonts/figtree-latin-wght-normal.woff2", "fonts/figtree-latin-ext-wght-normal.woff2", "fonts/gabarito-latin-wght-normal.woff2", "fonts/gabarito-latin-ext-wght-normal.woff2",
  "icons/logo.svg", "icons/icon-192.png",
  "js/app.js", "js/calendar.js", "js/config.js", "js/dates.js", "js/geo.js", "js/html.js", "js/i18n.js", "js/icons.js", "js/model.js", "js/native.js", "js/pdf.js", "js/store.js", "js/templates.js", "js/ui.js",
  "js/events/demo.js", "js/events/filter.js", "js/events/links.js", "js/events/places.js", "js/events/service.js",
  "js/views/card.js", "js/views/cards.js", "js/views/discover.js", "js/views/home.js", "js/views/parts.js", "js/views/settings.js", "js/views/store.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("lifecards-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return; // etkinlik sorguları önbelleğe alınmaz
  if (u.pathname.endsWith("/events.json")) return;
  const key = e.request.mode === "navigate" ? self.registration.scope : e.request;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request.mode === "navigate" ? e.request : new Request(e.request, { cache: "no-cache" })).then(async (r) => { if (r.ok) await c.put(key, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = self.registration.scope + (e.notification.data || "");
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(async (l) => { const w = l.find((x) => x.url.startsWith(self.registration.scope)); if (!w) return self.clients.openWindow(url); await w.focus(); return w.navigate(url); }));
});
