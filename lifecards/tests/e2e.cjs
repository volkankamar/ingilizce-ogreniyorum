// Tarayıcı denemesi (Playwright gerekir):  node lifecards/tests/e2e.cjs [ekran görüntüsü klasörü]
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "../../docs"), SHOTS = process.argv[2];
// Bağımsız gruplar aynı anda çalışır: A kartlar, B keşfet, C mağaza/yedek/çevrimdışı/ekran boyutları, D Android köprüsü
const GROUP = process.argv[3];
if (!GROUP) {
  const { spawn } = require("child_process");
  Promise.all(["A", "B", "C", "D"].map((g) => new Promise((ok) => { let o = ""; const c = spawn(process.execPath, [__filename, SHOTS || "", g]); c.stdout.on("data", (d) => (o += d)); c.stderr.on("data", (d) => (o += d)); c.on("close", (x) => { console.log(`── ${g}\n${o}`); ok(x); }); }))).then((r) => { process.exitCode = r.some(Boolean) ? 1 : 0; });
} else {
let group = "*";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (p.endsWith("/")) p += "index.html"; if (!p.startsWith(ROOT)) return r.writeHead(403).end(); fs.readFile(p, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "text/plain" }).end(d))); });
(async () => {
  await new Promise((r) => server.listen(0, r));
  const URL_ = `http://localhost:${server.address().port}/lifecards/`, b = await chromium.launch(), errors = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", geolocation: { latitude: 40.99, longitude: 29.03 }, permissions: [], hasTouch: true, acceptDownloads: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push("pageerror " + e)); p.on("console", (m) => m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|503/.test(m.text()) && errors.push(m.text()));
  const step = async (n, f) => { if (group !== "*" && group !== GROUP) return; try { await f(); console.log("✔", n); } catch (e) { console.log("✘", n, "\n", e.message.slice(0, 900)); process.exitCode = 1; if (SHOTS) await p.screenshot({ path: `${SHOTS}/FAIL-${GROUP}.png` }); } };
  const shot = async (n) => SHOTS && (await p.waitForTimeout(450), await p.screenshot({ path: `${SHOTS}/${n}.png` }));
  const act = (a, r = "main") => p.locator(`${r} [data-act="${a}"]`);
  const fits = async (n) => { const x = await p.evaluate(() => { const w = innerWidth, n = document.querySelector("#nav"); if (n.scrollWidth > n.clientWidth || [...n.children].some((e) => e.getBoundingClientRect().right > w + 1)) return "alt menü"; if (document.documentElement.scrollWidth <= w) return ""; return [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 4).map((e) => e.tagName + "." + e.className).join(" | ") || "taşma"; }); assert.equal(x, "", n + " yatay taşıyor: " + x); };
  const nav = async (h) => { await p.evaluate((x) => (location.hash = x), h); await p.waitForTimeout(400); };

  if (GROUP === "D") await ctx.addInitScript(() => { window.calls = []; window.LifeCardsNative = Object.fromEntries(["save", "calendar", "reminders", "askNotifications", "bars"].map((k) => [k, (...a) => { window.calls.push([k, ...a]); return true; }])); });
  await step("ilk açılış", async () => { await p.goto(URL_); await p.waitForSelector(".welcome"); assert.equal(await p.locator(".dk").count(), 5); await shot("01-welcome"); await fits("karşılama"); });
  group = "A";
  await step("seyahat kartı oluştur, düzenle, görev işaretle", async () => {
    await nav("#/new"); assert.ok((await p.locator(".tile").count()) >= 20); await shot("02-new"); await p.locator('[data-k="n-travel"]').click(); await p.waitForSelector("#title");
    await p.fill("#title", "Kapadokya gezisi <b>"); await p.locator(".add input").first().fill("Balon turu ayır"); await p.keyboard.press("Enter"); await p.waitForTimeout(150); assert.equal(await p.locator(".task.edit").count(), 5);
    assert.equal(await p.evaluate(() => document.activeElement.dataset.k), "add-0"); await p.locator(".task.edit label").first().click(); await p.waitForTimeout(150); assert.ok(await p.locator("[data-ch=tDone]").first().isChecked());
  });
  await step("tarih, yer, hatırlatma", async () => {
    await act("when").first().click(); const today = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    await p.fill("#sheet [name=date]", today); await p.fill("#sheet [name=place]", "Göreme"); await p.locator("#sheet [data-submit=whenSave] .btn").click(); await p.waitForTimeout(200);
    await act("when").first().click(); await p.fill("#sheet [name=v]", "2099-01-01T09:00"); await p.locator("#sheet [data-submit=rAdd] button").click(); await p.waitForTimeout(200); assert.equal(await p.locator("#sheet [data-act=rDel]").count(), 1);
    const [dl] = await Promise.all([p.waitForEvent("download"), act("cIcs", "#sheet").click()]); assert.match(dl.suggestedFilename(), /\.ics$/); await shot("03-schedule"); await act("closeSheet", "#sheet").first().click();
  });
  await step("B planına tek dokunuşla geç, C planı ekle", async () => {
    await act("plan").nth(1).click(); await p.waitForTimeout(150); assert.equal(await act("plan").nth(1).getAttribute("aria-checked"), "true");
    await p.locator('[data-k="planAdd"]').click(); await p.fill("#sheet [name=title]", "Evde film"); await p.fill("#sheet [name=tasks]", "Mısır patlat\nFilm seç"); await p.locator("#sheet .btn").last().click(); await p.waitForTimeout(200); assert.equal(await act("plan").count(), 3);
    await shot("04-card"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/04b-card-full.png`, fullPage: true }); await fits("kart");
  });
  await step("not ve bağlantı; geçersiz bağlantı reddedilir", async () => { await p.fill(".note", "Pasaportu unutma"); const l = p.locator("[data-submit=lAdd] input"); await l.fill("javascript:alert(1)"); await p.keyboard.press("Enter"); await p.waitForTimeout(150); assert.equal(await p.locator(".links li").count(), 0); await l.fill("ornek.com"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); assert.equal(await p.locator(".links li").count(), 1); });
  await step("gerçekleştirme: harcama ve fotoğraf", async () => {
    await p.locator("#ptab-1").click(); await p.waitForTimeout(200); await p.fill("[data-ch=budget]", "1000"); await p.fill("[data-submit=eAdd] [name=v]", "Müze bileti"); await p.fill("[data-submit=eAdd] [name=a]", "250"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); assert.match(await p.locator(".budget strong").textContent(), /250/);
    await p.setInputFiles("[data-ch=phAdd]", path.join(ROOT, "lifecards/icons/icon-512.png")); await p.waitForSelector(".photos img[src^=data]"); assert.ok(await p.locator(".hero-img").count()); await shot("05-live");
  });
  await step("PDF: premium penceresi, sonra indirme", async () => {
    await act("menu").click(); await act("cPdf", "#sheet").click(); await p.waitForTimeout(100); await act("premiumOn", "#sheet").click(); await p.waitForTimeout(200); await act("menu").click(); const [dl] = await Promise.all([p.waitForEvent("download"), act("cPdf", "#sheet").click()]); const f = await dl.path(), d = fs.readFileSync(f); assert.equal(d.subarray(0, 5).toString(), "%PDF-"); if (SHOTS) fs.copyFileSync(f, SHOTS + "/card.pdf");
  });
  await step("deneyim, tamamlama, sıfırlama; anı ve öneri kalır", async () => {
    await p.locator("#ptab-2").click(); await p.waitForTimeout(150); await act("rate").nth(3).click(); await p.fill("[data-f=best]", "Gün doğumu"); await p.fill("[data-f=next]", "Kalın mont al"); await shot("06-remember"); await act("cFinish").click(); await p.waitForTimeout(250); await act("cReuse").click(); await act("confirmYes", "#sheet").click(); await p.waitForTimeout(300);
    assert.match(await p.locator(".tip.big").textContent(), /Kalın mont al/); assert.equal(await p.locator("[data-ch=tDone]:checked").count(), 0); await nav("#/cards/memories"); assert.match(await p.locator(".mem").textContent(), /Gün doğumu/); await shot("07-memories");
  });
  await step("yenileyince veriler duruyor, HTML kaçışlı", async () => { await p.reload(); await nav("#/cards"); assert.match(await p.locator(".lc").first().textContent(), /Kapadokya gezisi <b>/); });
  await step("çoğalt, arşivle, ara, sil", async () => {
    await p.locator(".lc a").first().click(); await p.waitForTimeout(400); await act("menu").click(); await act("cDup", "#sheet").click(); await p.waitForTimeout(500); assert.match(await p.locator("#title").inputValue(), /kopya/); await act("menu").click(); await act("cArchive", "#sheet").click(); await p.waitForTimeout(200); await nav("#/cards/archive"); assert.equal(await p.locator(".lc").count(), 1);
    await p.locator(".lc a").click(); await p.waitForTimeout(400); await act("menu").click(); await act("cDel", "#sheet").click(); await act("confirmYes", "#sheet").click(); await p.waitForTimeout(500); await p.locator("[data-in=cardSearch]").type("balon"); await p.waitForTimeout(100); assert.equal(await p.locator(".lc").count(), 1); assert.equal(await p.locator("[data-in=cardSearch]").inputValue(), "balon"); await p.fill("[data-in=cardSearch]", "zzz"); await p.waitForTimeout(100); assert.equal(await p.locator(".lc").count(), 0); await p.fill("[data-in=cardSearch]", "");
  });
  await step("kendi kategorim", async () => { await nav("#/new"); await act("catNew").click(); await p.fill("#sheet [name=name]", "Evcil dostum"); await act("catIcon", "#sheet").nth(5).click(); await p.waitForTimeout(100); assert.equal(await p.locator("#sheet [name=name]").inputValue(), "Evcil dostum"); await p.locator("#sheet .btn").last().click(); await p.waitForTimeout(200); assert.match(await p.locator("main").textContent(), /Evcil dostum/); });
  group = "B";
  await step("konum reddi → şehir ve ilçe; demo etkinlikler işaretli", async () => {
    await nav("#/discover"); await shot("08-locate"); await p.locator("main [data-act=locGps]").click(); await p.waitForSelector("#sheet[open] select"); await p.selectOption("[data-v=city]", "İstanbul"); await p.waitForTimeout(150); await p.selectOption("[data-v=district]", "Kadıköy"); await p.waitForTimeout(150); await p.locator("[data-submit=locSave] .btn").click(); await p.waitForSelector(".ev");
    const n = await p.locator(".ev").count(); assert.ok(n > 3); assert.equal(await p.locator(".ev .demo").count(), n); await shot("09-discover"); await fits("keşfet"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/09b-full.png`, fullPage: true });
    const kms = await p.locator(".ev .tags b:first-child").allTextContents(), v = kms.map((x) => parseFloat(x.replace(",", "."))); assert.deepEqual(v, [...v].sort((a, b) => a - b));
  });
  await step("mesafe, kategori ve filtreler", async () => {
    const n = await p.locator(".ev").count(); await p.locator('[data-k="fRad-3"]').click(); await p.waitForTimeout(150); assert.ok((await p.locator(".ev").count()) < n); await p.locator('[data-k="fRad-100"]').click(); await p.waitForTimeout(150); await p.locator('[data-k="fCat-concert"]').click(); await p.waitForTimeout(150); assert.ok((await p.locator(".ev").count()) >= 1); await act("fClear").first().click();
    await act("fOpen").click(); await p.locator("#sheet [data-act=fAge]").nth(1).click(); await p.waitForTimeout(150); await shot("10-filters"); await act("closeSheet", "#sheet").last().click(); await p.waitForTimeout(100); assert.match(await p.locator("main").textContent(), /gizlendi/); await act("fClear").first().click();
  });
  await step("etkinlik → kart", async () => { await p.locator(".ev-b").first().click(); await p.waitForSelector("#sheet .evd"); await shot("11-event"); assert.equal(await p.locator("#sheet .evd").getByText("Resmi sayfa").count(), 0); await act("evPlan", "#sheet").click(); await p.waitForTimeout(600); assert.match(await p.locator("main").innerHTML(), /Biletleri al|Kayıt gerekiyor/); await shot("12-eventcard"); });
  await step("hafta sonu planlayıcısı A/B/C kartı üretir", async () => { await nav("#/discover/weekend"); await p.locator('[data-k="ws-kids"]').click(); await p.waitForTimeout(100); await p.locator("[data-act=wAge]").nth(1).click(); await p.waitForTimeout(100); await shot("13-weekend"); await fits("hafta sonu"); await act("wGo").click(); await p.waitForTimeout(200); const n = await p.locator(".wk-o.on").count(); assert.ok(n >= 1); await shot("14-weekend-results"); await act("wCard").click(); await p.waitForTimeout(600); assert.equal(await act("plan").count(), n); });
  await step("mekânlar: önce onay, sonra gerçek sorgu biçimi", async () => {
    let body = ""; await p.route("https://overpass-api.de/**", (r) => { body = decodeURIComponent(r.request().postData()); return r.fulfill({ json: { elements: [{ type: "node", id: 1, lat: 40.995, lon: 29.03, tags: { name: "Müze A" } }] }, headers: { "Access-Control-Allow-Origin": "*" } }); });
    await nav("#/discover/places"); await p.locator('[data-k="plKind-museum"]').click(); assert.equal(body, ""); await act("plOk", "#sheet").click(); await p.waitForSelector(".pls li"); assert.match(body, /tourism"="museum"\]\(around:\d+,/); await shot("15-places");
  });
  await step("canlı kaynak: gerçek liste demo içermez; hata anlaşılır", async () => {
    let fail = false; await p.route("https://events.example.com/**", (r) => fail ? r.fulfill({ status: 503 }) : r.fulfill({ json: { events: [{ id: "1", title: "Canlı <img src=x onerror=alert(1)>", start: "2099-01-01T20:00", lat: 40.99, lng: 29.03, free: true, cats: ["concert"], provider: "Test" }].map((e) => ({ ...e, start: new Date(Date.now() + 36e5 * 2).toISOString().slice(0, 16) })) }, headers: { "Access-Control-Allow-Origin": "*" } }));
    await nav("#/settings"); await p.fill("[data-submit=srcSave] input", "https://events.example.com/events"); await p.locator("[data-submit=srcSave] .btn").click(); await nav("#/discover"); await p.waitForSelector(".ev"); assert.equal(await p.locator(".ev").count(), 1); assert.equal(await p.locator(".ev .demo").count(), 0); assert.match(await p.locator(".ev strong").textContent(), /<img/);
    fail = true; await p.locator('[data-k="fRad-5"]').click(); await p.waitForSelector("[role=alert]"); assert.equal(await p.locator(".ev").count(), 0); fail = false; await act("evRetry").click(); await p.waitForSelector(".ev"); await nav("#/settings"); await p.fill("[data-submit=srcSave] input", ""); await p.locator("[data-submit=srcSave] .btn").click();
  });
  group = "C";
  await step("mağaza önizleme ve demo alma", async () => { await nav("#/store"); if (await act("premiumOff").count()) await act("premiumOff").click(); await p.waitForTimeout(100); await shot("16-store"); await fits("mağaza"); await act("packOpen").nth(3).click(); await shot("17-pack"); await act("packBuy", "#sheet").click(); await p.waitForTimeout(100); await act("packAdd", "#sheet").click(); await p.waitForTimeout(500); assert.match(await p.locator("main").textContent(), /Düğün bütçesi/); });
  await step("ana ekran ve özelleştirme", async () => { await nav("#/"); await shot("18-home"); await fits("ana ekran"); if (SHOTS) await p.screenshot({ path: `${SHOTS}/18b-home-full.png`, fullPage: true }); const n = await p.locator(".w").count(); await act("customHome").click(); await p.locator("#sheet .switch").nth(1).click(); await p.waitForTimeout(100); await act("closeSheet", "#sheet").first().click(); assert.equal(await p.locator(".w").count(), n - 1); });
  await step("yedek al, her şeyi sil, geri yükle", async () => {
    await nav("#/cards"); const n = await p.locator(".lc").count(); await nav("#/settings"); await shot("19-settings"); await fits("ayarlar"); await act("bkOpen").click(); await p.fill("#sheet [name=p]", "1234"); const [dl] = await Promise.all([p.waitForEvent("download"), p.locator("#sheet .btn").click()]); const f = await dl.path(); await act("wipe").click(); await act("confirmYes", "#sheet").click(); await p.waitForSelector(".welcome");
    await nav("#/settings"); await p.setInputFiles("[data-ch=bkFile]", f); await p.waitForSelector("#sheet [name=p]"); await p.fill("#sheet [name=p]", "1234"); await p.locator("#sheet .btn").click(); await act("confirmYes", "#sheet").click(); await p.waitForTimeout(700); assert.equal(await p.locator(".lc").count(), n);
  });
  await step("çevrimdışı açılır ve kart kaydeder", async () => { await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(700); await ctx.setOffline(true); await p.goto(URL_); await p.waitForSelector(".home"); await nav("#/new"); await p.locator('[data-k="n-hobby"]').click(); await p.waitForSelector("#title"); await p.fill("#title", "Çevrimdışı kart"); await p.waitForTimeout(500); await p.reload(); await nav("#/cards"); assert.match(await p.locator("main").textContent(), /Çevrimdışı kart/); await ctx.setOffline(false); });
  await step("hatırlatma zamanı gelince uyarır", async () => { await p.evaluate(async () => { const s = await import("./js/store.js"); const c = s.state.cards[0]; c.doneAt = ""; c.archived = false; c.reminders = [{ id: "z", at: "2020-01-01T00:00", fired: false }]; await s.saveCard(c); }); await p.reload(); await p.waitForSelector(".toast"); });
  await step("İngilizce, koyu tema, 320/768/1280 px", async () => {
    await nav("#/settings"); await p.locator('[data-k="setLang-en"]').click(); await p.locator('[data-k="setMode-dark"]').click();
    for (const w of [320, 768, 1280]) { await p.setViewportSize({ width: w, height: w === 320 ? 640 : 900 }); for (const h of ["", "cards", "new", "discover", "discover/weekend", "store", "settings"]) { await nav("#/" + h); await fits(`${w} ${h}`); if (h === "" || (w === 1280 && ["discover", "store", "cards"].includes(h))) await shot(`20-en-dark-${w}-${h}`); } await nav("#/cards"); await p.locator(".lc a").first().click(); await p.waitForTimeout(500); await fits(w + " kart"); await shot(`21-card-${w}`); }
  });
  group = "D";
  await step("Android: hatırlatma telefona kurulur, silinince kalkar", async () => {
    const last = (k) => p.evaluate((x) => window.calls.filter((c) => c[0] === x).pop(), k);
    assert.ok((await last("bars")).slice(1, 3).every(Number.isInteger)); await nav("#/new"); await p.locator('[data-k="n-kids"]').click(); await p.waitForSelector("#title"); await p.fill("#title", "Park"); await act("when").first().click(); await p.fill("#sheet [name=date]", "2099-01-05"); await p.fill("#sheet [name=endDate]", "2099-01-06"); await p.locator("#sheet [data-submit=whenSave] .btn").click(); await p.waitForTimeout(200); await act("when").first().click(); await p.fill("#sheet [name=v]", "2099-01-01T09:00"); await p.locator("#sheet [data-submit=rAdd] button").click(); await p.waitForTimeout(250);
    const r = JSON.parse((await last("reminders"))[1]); assert.equal(r.length, 1); assert.equal(r[0].title, "Park"); assert.equal(r[0].at, "2099-01-01T09:00"); assert.match(r[0].url, /^#\/card\/[A-Za-z0-9]+$/); assert.ok(await last("askNotifications"));
    await act("cIcs", "#sheet").click(); await p.waitForTimeout(100); const c = await last("calendar"); assert.equal(c[6], true); assert.equal(c[4], Date.UTC(2099, 0, 5)); assert.equal(c[5], Date.UTC(2099, 0, 7)); await act("rDel", "#sheet").click(); await p.waitForTimeout(250); assert.equal((await last("reminders"))[1], "[]");
    assert.equal(await p.evaluate(() => window.lifecardsBack()), true); assert.equal(await p.locator("#sheet[open]").count(), 0); assert.equal(await p.evaluate(() => window.lifecardsBack()), false);
  });
  await step("Android: PDF ve yedek köprüden kaydedilir", async () => {
    const saved = () => p.evaluate(() => window.calls.filter((c) => c[0] === "save").pop()); await act("menu").click(); await act("cPdf", "#sheet").click(); await act("premiumOn", "#sheet").click(); await p.waitForTimeout(200); await act("menu").click(); await act("cPdf", "#sheet").click(); await p.waitForFunction(() => window.calls.some((c) => c[0] === "save")); const f = await saved(); assert.equal(f[2], "application/pdf"); assert.equal(Buffer.from(f[3], "base64").subarray(0, 5).toString(), "%PDF-");
    await nav("#/settings"); await act("bkOpen").click(); await p.locator("#sheet .btn").click(); await p.waitForTimeout(400); const b2 = await saved(); assert.equal(b2[2], "application/json"); assert.equal(JSON.parse(Buffer.from(b2[3], "base64").toString()).cards[0].title, "Park"); assert.equal(await p.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length)), 0);
  });
  group = "*";
  await step("konsolda hata yok", async () => assert.deepEqual(errors, []));
  await b.close(); server.close();
})();
}
