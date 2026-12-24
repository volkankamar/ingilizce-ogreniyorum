// Çalıştırma:  node --test lifecards/tests/unit.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
const APP = new URL("../../docs/lifecards/", import.meta.url);
const m = await import(new URL("js/model.js", APP)), d = await import(new URL("js/dates.js", APP)), F = await import(new URL("js/events/filter.js", APP));
const { html, safeUrl } = await import(new URL("js/html.js", APP)), { ics } = await import(new URL("js/calendar.js", APP)), { demoEvents } = await import(new URL("js/events/demo.js", APP));
const { STRINGS } = await import(new URL("js/i18n.js", APP)), S = await import(new URL("js/store.js", APP)), T = await import(new URL("js/templates.js", APP));
const { normalizeEvent } = await import(new URL("js/events/service.js", APP)), { parsePlaces } = await import(new URL("js/events/places.js", APP));
const W = await import("../worker/worker.js");

const make = () => m.normalizeCard({ title: "Piknik", date: "2026-05-02", phases: [{ tasks: [{ text: "a", done: true }, { text: "b" }] }, { tasks: [{ text: "c" }] }, { tasks: [] }], plans: [{ id: "A", title: "Park", tasks: [{ text: "örtü", done: true }] }, { id: "B", title: "Müze", tasks: [{ text: "bilet" }] }], plan: "A", next: "Şapka al", rating: 4 });

test("plan değişince ilerleme etkin plana göre hesaplanır", () => {
  const c = make(); assert.deepEqual(m.progress(c), { per: [{ done: 1, total: 2 }, { done: 1, total: 2 }, { done: 0, total: 0 }], done: 2, total: 4, pct: 50 });
  c.plan = "B"; assert.equal(m.progress(c).done, 1); assert.equal(m.activePlan(c).title, "Müze");
});
test("açık görevler gelecekteki aşamaları içermez", () => { const c = make(); assert.deepEqual(m.openTasks(c).map((x) => x.text), ["b"]); c.phase = 1; assert.deepEqual(m.openTasks(c).map((x) => x.text), ["b", "c"]); });
test("tekrar kullanım: deneyim arşive gider, kart temizlenir, tamamlanmışsa ikinci kez yazılmaz", () => {
  const c = make(); m.reuse(c, "2026-05-03T10:00");
  assert.equal(c.history.length, 1); assert.equal(c.history[0].next, "Şapka al"); assert.equal(c.history[0].date, "2026-05-02"); assert.equal(m.progress(c).done, 0); assert.equal(c.date, ""); assert.equal(m.lastLesson(c).next, "Şapka al");
  c.rating = 5; m.finish(c, "2026-06-01T10:00"); m.reuse(c); assert.equal(c.history.length, 2); assert.equal(c.doneAt, "");
});
test("çoğaltılan kart bağımsızdır", () => { const c = make(); c.plan = "B"; const n = m.duplicate(c, " (kopya)"); assert.notEqual(n.id, c.id); assert.equal(m.activePlan(n).title, "Müze"); n.phases[0].tasks[1].done = true; assert.equal(c.phases[0].tasks[1].done, false); const ids = new Set(m.allTasks(c).map((x) => x.id)); assert.ok(m.allTasks(n).every((x) => !ids.has(x.id))); });
test("tarih: çok günlü, günlük ve haftalık", () => {
  const c = make(); c.endDate = "2026-05-04"; assert.ok(m.occursOn(c, "2026-05-03")); assert.ok(!m.occursOn(c, "2026-05-05"));
  c.repeat = "weekly"; assert.ok(m.occursOn(c, "2026-05-16")); assert.ok(!m.occursOn(c, "2026-05-15")); c.repeat = "daily"; assert.ok(m.occursOn(c, "2027-01-01"));
});
test("günlük ve haftalık kart yeni dönemde sıfırlanır", () => {
  const c = make(); c.repeat = "daily"; assert.ok(m.roll(c, "2026-05-02")); assert.equal(m.progress(c).done, 2); assert.ok(!m.roll(c, "2026-05-02")); assert.ok(m.roll(c, "2026-05-03")); assert.equal(m.progress(c).done, 0);
  const w = make(); w.repeat = "weekly"; m.roll(w, "2026-05-02"); assert.ok(!m.roll(w, "2026-05-08")); assert.ok(m.roll(w, "2026-05-10")); assert.equal(m.progress(w).done, 0);
});
test("hatırlatma yalnızca zamanı gelince ve bir kez", () => { const c = make(); c.reminders = [{ id: "r", at: "2026-05-01T09:00", fired: false }]; assert.equal(m.dueReminders([c], "2026-05-01T08:59").length, 0); assert.equal(m.dueReminders([c], "2026-05-01T09:00").length, 1); c.reminders[0].fired = true; assert.equal(m.dueReminders([c], "2026-05-01T09:01").length, 0); });
test("tarih aralıkları (2026-12-24 perşembe, 27 pazar)", () => {
  assert.deepEqual(d.rangeOf("week", "2026-12-24"), ["2026-12-24", "2026-12-27"]); assert.deepEqual(d.rangeOf("weekend", "2026-12-24"), ["2026-12-26", "2026-12-27"]);
  assert.deepEqual(d.rangeOf("weekend", "2026-12-27"), ["2026-12-27", "2026-12-27"]); assert.deepEqual(d.rangeOf("month", "2026-12-24"), ["2026-12-24", "2026-12-31"]); assert.deepEqual(d.rangeOf("tomorrow", "2026-12-31"), ["2027-01-01", "2027-01-01"]);
});
const O = { lat: 41, lng: 29 }, NOW = "2026-12-24T10:00";
const ev = (o) => normalizeEvent({ id: o.id || "x", title: "E", start: "2026-12-26T14:00", lat: 41, lng: 29, cats: [], ...o });
const run = (l, f) => F.filterEvents(l, { ...F.DEFAULT_FILTER, ...f }, O, NOW);
test("etkinlikler yakından uzağa sıralanır, yarıçap dışı elenir", () => {
  const r = run([ev({ id: "far", lat: 41.15 }), ev({ id: "near", lat: 41.01 }), ev({ id: "out", lat: 42 }), ev({ id: "unknown", lat: null, lng: null })], {});
  assert.deepEqual(r.items.map((e) => e.id), ["near", "far", "unknown"]); assert.ok(Math.abs(F.km(O, { lat: 42, lng: 29 }) - 111.2) < 0.3);
});
test("bilinmeyen fiyat ve yaş tahmin edilmez; gizlenir ve sayılır", () => {
  const l = [ev({ id: "free", free: true }), ev({ id: "paid", free: false, priceMin: 100, currency: "TRY" }), ev({ id: "?" })];
  assert.deepEqual(run(l, { price: "free" }).items.map((e) => e.id), ["free"]); assert.equal(run(l, { price: "free" }).hidden, 1); assert.equal(run(l, { price: "free", unknown: true }).items.length, 2);
  assert.deepEqual(run(l, { maxBudget: "50" }).items.map((e) => e.id), ["free"]);
  const a = [ev({ id: "4-6", ageMin: 4, ageMax: 6 }), ev({ id: "18+", ageMin: 18 }), ev({ id: "?" })]; const r = run(a, { ages: [[4, 6]] }); assert.deepEqual(r.items.map((e) => e.id), ["4-6"]); assert.equal(r.hidden, 1);
});
test("geçmiş etkinlik görünmez, süren sergi görünür", () => { assert.equal(run([ev({ start: "2026-12-24T05:00" })], {}).items.length, 0); assert.equal(run([ev({ start: "2026-12-01", end: "2026-12-30" })], { when: "today" }).items.length, 1); });
test("hafta sonu planı bütçe, yaş ve saate uyar", () => {
  const o = { adults: 2, kids: 1, ages: [[4, 6]], budget: "300", radius: 25, interests: ["theatre"], slots: ["afternoon"], place: "any" };
  const l = [ev({ id: "ok", cats: ["theatre"], priceMin: 90, currency: "TRY", free: false, ageMin: 4, ageMax: 9 }), ev({ id: "pahalı", priceMin: 150, currency: "TRY", free: false }), ev({ id: "18", ageMin: 18 }), ev({ id: "gece", start: "2026-12-26T21:00" }), ev({ id: "hafta içi", start: "2026-12-29T14:00" }), ev({ id: "bilinmiyor" })];
  const r = F.planWeekend(l, o, O, NOW); assert.deepEqual(r.map((e) => e.id), ["ok", "bilinmiyor"]); assert.equal(r[0].cost, 270); assert.equal(r[1].cost, null);
});
test("demo etkinliklerin tamamı demo işaretli ve bağlantısızdır", () => { for (const l of ["tr", "en"]) { const x = demoEvents(O, l, NOW).map(normalizeEvent); assert.ok(x.length > 10); assert.ok(x.every((e) => e && e.demo && !e.url)); } });
test("güvenlik: HTML kaçışı ve bağlantı denetimi", () => {
  assert.equal(html`<b title="${'"><script>'}">${["<i>", html`<u>${"&"}</u>`]}</b>`.s, '<b title="&quot;&gt;&lt;script&gt;">&lt;i&gt;<u>&amp;</u></b>');
  for (const u of ["javascript:alert(1)", " JaVaScript:alert(1)", "data:text/html,x", "file:///etc"]) assert.equal(safeUrl(u), ""); assert.equal(safeUrl("ornek.com/a"), "https://ornek.com/a");
});
test("yedek: şifreli gidiş-dönüş, yanlış parola, bozuk dosya", async () => {
  S.state.cards = [make()]; const x = await S.exportBackup("gizli"); assert.ok(!x.includes("Piknik")); assert.equal((await S.readBackup(x, "gizli")).cards[0].title, "Piknik");
  await assert.rejects(S.readBackup(x, "yanlış"), /password/); await assert.rejects(S.readBackup(x), /password/); await assert.rejects(S.readBackup("{}"), /format/); await assert.rejects(S.readBackup("x"), /format/);
  const p = await S.exportBackup(); S.state.cards = []; assert.equal(await S.restore(await S.readBackup(p)), 1); assert.equal(S.state.cards[0].title, "Piknik"); assert.equal(await S.restore(JSON.parse(p)), 1); assert.equal(S.state.cards.length, 1);
});
test("takvim dosyası geçerli", () => { const x = ics({ id: "1", title: "Çocuk, tiyatro; " + "ş".repeat(80), start: "2026-12-26T23:00", desc: "a\nb" }); assert.match(x, /DTSTART:20261226T230000/); assert.match(x, /DTEND:20261227T010000/); assert.match(x, /DESCRIPTION:a\\nb/); assert.ok(x.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)); assert.match(ics({ id: "1", title: "t", start: "2026-12-26" }), /DTEND;VALUE=DATE:20261227/); });
test("OpenStreetMap sonuçları mesafeye göre sıralanır", () => { const r = parsePlaces({ elements: [{ type: "way", id: 1, center: { lat: 41.1, lon: 29 }, tags: { name: "B" } }, { type: "node", id: 2, lat: 41.01, lon: 29, tags: { name: "A", website: "javascript:x" } }, { type: "node", id: 3 }] }, O); assert.deepEqual(r.map((p) => p.title), ["A", "B"]); assert.equal(r[0].url, ""); });
test("worker: eşleme, tek kaynak hatası, izin denetimi", async () => {
  assert.equal(W.geohash(57.64911, 10.40744, 11), "u4pruydqqvj");
  const [t] = W.mapTicketmaster({ _embedded: { events: [{ id: "1", name: "Konser", url: "https://x.y", dates: { start: { localDate: "2099-01-02", localTime: "20:00:00" } }, classifications: [{ segment: { name: "Music" }, family: false }], _embedded: { venues: [{ name: "V", city: { name: "İstanbul" }, location: { latitude: "41.0", longitude: "29.0" } }] } }] } });
  assert.equal(t.start, "2099-01-02T20:00"); assert.deepEqual(t.cats, ["concert"]); assert.equal(t.free, null); assert.equal(t.ageMin, null); assert.ok(normalizeEvent(t));
  const [z] = W.mapIzmir([{ Id: 5, Adi: "Çocuk Oyunu", Tur: "TİYATRO", EtkinlikBaslamaTarihi: "2099-01-02T14:00:00", EtkinlikBitisTarihi: "2099-01-02T16:00:00", UcretsizMi: true }]); assert.deepEqual(z.cats, ["kids", "theatre"]); assert.equal(z.free, true); assert.equal(z.lat, null);
  const r = await W.collect({ lat: 1, lng: 1 }, {}, [{ id: "a", name: "A", enabled: () => true, load: async () => [t] }, { id: "b", name: "B", enabled: () => true, load: async () => { throw new Error("x"); } }]); assert.equal(r.events.length, 1); assert.deepEqual(r.warnings, ["B"]);
  const call = (q, o) => W.default.fetch(new Request("https://w/" + q, { headers: o ? { Origin: o } : {} }), { ALLOWED_ORIGINS: "https://site" });
  assert.equal((await call("events?lat=1&lng=1", "https://evil")).status, 403); assert.equal((await call("events?lat=abc")).status, 400); const g = await call("events?lat=1&lng=1", "https://site"); assert.equal(g.status, 200); assert.equal(g.headers.get("Access-Control-Allow-Origin"), "https://site");
});
test("içerik eksiksiz: 18 kategori, 10 paket, iki dil", () => {
  assert.equal(T.CATEGORIES.length, 18); assert.equal(T.PACKS.length, 10);
  const walk = (x) => { if (Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === "string")) assert.ok(x[0] && x[1]); else if (x && typeof x === "object") Object.values(x).forEach(walk); }; walk([T.CATEGORIES, T.PACKS]);
  for (const [k, v] of Object.entries(STRINGS)) { assert.equal(v.length, 2, k); assert.deepEqual((v[0].match(/\{\w+\}/g) || []).sort(), (v[1].match(/\{\w+\}/g) || []).sort(), k); }
});
const files = (dir) => readdirSync(new URL(dir, APP)).flatMap((f) => (statSync(new URL(dir + f, APP)).isDirectory() ? files(dir + f + "/") : [dir + f]));
test("kod tutarlı: çeviri anahtarları, düğme eylemleri, çevrimdışı dosya listesi", () => {
  const js = files("js/"), src = js.map((f) => readFileSync(fileURLToPath(new URL(f, APP)), "utf8")).join("\n");
  for (const [, k] of src.matchAll(/\bt\("([\w.]+)"[,)]/g)) assert.ok(STRINGS[k], "çeviri yok: " + k);
  const defined = new Set([...src.matchAll(/(?:^|[\s{,(])(\w+): (?:async )?(?:\(|\w+Sheet\b|el =>)/gm)].map((x) => x[1])); for (const x of ["filterSheet", "whenSheet", "customSheet"]) assert.ok(src.includes(x));
  for (const [, , k] of src.matchAll(/data-(act|ch|in|submit)="(\w+)"/g)) assert.ok(defined.has(k), "eylem yok: " + k);
  const sw = readFileSync(fileURLToPath(new URL("sw.js", APP)), "utf8"); for (const f of [...js, ...files("fonts/"), ...files("css/"), ...files("data/").filter((f) => !f.endsWith("events.json"))]) assert.ok(sw.includes(`"${f}"`), "sw.js listesinde yok: " + f);
});
