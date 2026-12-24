// Uygulamanın girişi: yönlendirme, tema, hatırlatmalar, çevrimdışı destek.
import { html } from "./html.js";
import { icon } from "./icons.js";
import { t } from "./i18n.js";
import { init, state, saveCard, saveSettings, onSaveError } from "./store.js";
import { $, setRenderer, render, initSheet, closeSheet, sheetOpen, hydrate, toast, embedded } from "./ui.js";
import { roll, dueReminders, upcomingReminders } from "./model.js";
import { native, syncReminders, nativeBars } from "./native.js";
import { ymd, stamp } from "./dates.js";
import { home } from "./views/home.js";
import { cards, newCard } from "./views/cards.js";
import { card, afterCard, flush } from "./views/card.js";
import { discover } from "./views/discover.js";
import { store } from "./views/store.js";
import { settings, THEMES } from "./views/settings.js";

const NAV = [["", "sun", "nav.home"], ["cards", "layers", "nav.cards"], ["new", "plus", "newCard"], ["discover", "compass", "nav.discover"], ["store", "store", "nav.store"], ["settings", "settings", "nav.settings"]];
const views = { "": home, cards, new: newCard, card, discover, store, settings };
const route = () => { const [, v = "", a] = location.hash.split("/"); return [views[v] ? v : "", a && decodeURIComponent(a)]; };

const dark = matchMedia("(prefers-color-scheme: dark)");
function theme() {
  const s = state.settings, r = document.documentElement, d = s.mode === "dark" || (s.mode === "auto" && dark.matches);
  r.dataset.mode = d ? "dark" : "light"; r.lang = s.lang; r.style.setProperty("--h", THEMES.find((x) => x[0] === s.theme)?.[1] ?? 290);
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.body).backgroundColor;
  nativeBars(d);
}
const sync = () => syncReminders(upcomingReminders(state.cards, stamp()).map(({ card: c, reminder: r }) => ({ id: r.id, at: r.at, title: c.title || t("untitled"), body: t("reminderBody"), url: "#/card/" + c.id })));
// Telefonun geri tuşu: önce açık pencereyi kapatır
window.lifecardsBack = () => { if (!sheetOpen()) return false; closeSheet(false); return true; };
window.lifecardsSaved = (ok) => toast(t(ok ? "saved" : "err.save"));
function draw() {
  theme();
  const [v, a] = route(), act = v === "card" ? "cards" : v;
  $("#nav").innerHTML = html`<a class="logo" href="#/" aria-label="LifeCards"><img src="icons/logo.svg" alt="" width="36" height="36"><span>LifeCards</span></a>${NAV.map(([id, ic, l]) => html`<a class="n-${id || "home"}" href="#/${id}" ${id === act ? html`aria-current="page"` : ""}>${icon(ic)}<span>${t(l)}</span></a>`)}`.s;
  $("#nav").setAttribute("aria-label", t("nav"));
  $("#skip").textContent = t("skip");
  const m = $("main"); m.innerHTML = views[v](a).s; m.dataset.view = v || "home"; m.dataset.at = location.hash;
  sync(); hydrate(m); if (v === "card") afterCard(m);
  for (const s of m.querySelectorAll(".seg,.chips:not(.wrap),.tabs")) { const on = s.querySelector("[aria-pressed=true],[aria-current]"); if (on && on.offsetLeft + on.offsetWidth > s.clientWidth) s.scrollLeft = on.offsetLeft - 40; }
  document.title = (v === "card" ? state.cards.find((c) => c.id === a)?.title || "LifeCards" : t(NAV.find((n) => n[0] === v)?.[2] || "nav.home")) + " · LifeCards";
}
setRenderer(() => { // yatay kaydırma konumlarını yeniden çizimde koru
  const pos = [...document.querySelectorAll("main .chips,main .rail,main .seg,main .tabs")].map((e) => e.scrollLeft);
  draw(); [...document.querySelectorAll("main .chips,main .rail,main .seg,main .tabs")].forEach((e, i) => { if (pos[i]) e.scrollLeft = pos[i]; });
});
const scrolls = new Map(); let last = "";
function navigate() {
  flush(); if (sheetOpen()) closeSheet(false);
  const back = scrolls.get(location.hash); scrolls.set(last, scrollY); last = location.hash;
  const apply = () => { draw(); scrollTo(0, route()[0] === "card" ? 0 : back || 0); };
  document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches ? document.startViewTransition(apply) : apply();
  $("main").focus({ preventScroll: true });
}

async function tick() {
  const today = ymd(), now = stamp();
  let ch = false;
  for (const c of state.cards) if (roll(c, today)) { await saveCard(c); ch = true; }
  for (const { card: c, reminder: r } of dueReminders(state.cards, now)) {
    r.fired = true; await saveCard(c); ch = true;
    const title = c.title || t("untitled"); toast("🔔 " + title);
    if (!embedded && "Notification" in window && Notification.permission === "granted") {
      const o = { body: t("reminderBody"), icon: "icons/icon-192.png", tag: r.id, data: "#/card/" + c.id };
      const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
      try { reg ? await reg.showNotification(title, o) : new Notification(title, o); } catch (e) { console.warn(e); }
    }
  }
  sync();
  const busy = document.activeElement?.matches?.("input,textarea,select");
  if (ch && !busy && !sheetOpen()) render();
}

async function start() {
  if (!CSS.supports("color", "oklch(0.5 0.1 20)")) { $("#boot").textContent = "Tarayıcı sürümü eski. Google Play'den \"Android System WebView\" ve Chrome'u güncelleyin. / Please update your browser."; return; }
  await init();
  if (!state.settings.lang) state.settings.lang = (navigator.language || "tr").startsWith("tr") ? "tr" : "en";
  onSaveError((e) => toast(t(e?.name === "QuotaExceededError" ? "err.quota" : "err.save")));
  $("#skip").onclick = () => $("main").focus();
  initSheet(); last = location.hash; draw();
  $("#boot")?.remove();
  addEventListener("hashchange", navigate);
  addEventListener("pagehide", flush); dark.addEventListener("change", theme);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { flush(); sync(); } else tick(); });
  const net = () => { $("#offline").hidden = navigator.onLine; $("#offline").textContent = t("offlineBar"); }; addEventListener("online", net); addEventListener("offline", net); net();
  tick(); setInterval(tick, 20000);
  if ("serviceWorker" in navigator && !embedded && !native && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch((e) => console.warn(e));
  if (!state.settings.onboarded) saveSettings({ onboarded: true });
}
start().catch((e) => { console.error(e); const b = $("#boot"); if (b) b.textContent = "LifeCards açılamadı. Sayfayı yenileyin. / Could not start, please reload."; });
