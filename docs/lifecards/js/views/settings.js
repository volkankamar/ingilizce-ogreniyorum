import { html, safeUrl } from "../html.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { state, saveSettings, exportBackup, readBackup, restore, wipe } from "../store.js";
import { on, render, sheet, closeSheet, confirmSheet, toast, download, embedded, go } from "../ui.js";
import { CONFIG } from "../config.js";
import { ymd } from "../dates.js";
import { seg, isPremium, needPremium } from "./parts.js";
import { native } from "../native.js";
import { forget } from "../geo.js";

export const THEMES = [["lavender", 290], ["mint", 170], ["sky", 235], ["peach", 45], ["rose", 0], ["sand", 85]];
let install = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); install = e; if (location.hash.startsWith("#/settings")) render(); });
addEventListener("appinstalled", () => { install = null; });
const standalone = () => native || matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function settings() {
  const s = state.settings;
  return html`<div class="page-h"><h1>${t("nav.settings")}</h1></div>${state.persistent ? "" : html`<div class="note-bar warn">${icon("info")}<span>${t("err.storage")}</span></div>`}<div class="set">
  <section class="blk form"><h2>${icon("palette")}${t("set.look")}</h2><span class="lab">${t("set.lang")}</span>${seg("setLang", [["tr", "Türkçe"], ["en", "English"]], s.lang)}<span class="lab">${t("set.mode")}</span>${seg("setMode", [["auto", t("mode.auto")], ["light", t("mode.light")], ["dark", t("mode.dark")]], s.mode)}<span class="lab">${t("set.theme")}</span><div class="hues big">${THEMES.map(([n, h], i) => html`<button data-act="setTheme" data-v="${n}" data-k="th-${n}" style="--c:${h}" aria-pressed="${n === s.theme}" aria-label="${t("th." + n)}">${i > 1 && !isPremium() ? icon("crown") : ""}</button>`)}</div></section>
  <section class="blk form"><h2>${icon("users")}${t("set.you")}</h2><label>${t("set.name")}<input value="${s.name}" maxlength="40" data-ch="setName" data-k="setName" autocomplete="given-name"></label><label>${t("set.currency")}<select data-ch="setCur" data-k="setCur">${["TRY", "EUR", "USD", "GBP", "CHF", "AZN"].map((c) => html`<option ${c === s.currency ? html`selected` : ""}>${c}</option>`)}</select></label><button class="btn soft" data-act="customHome" data-k="customHome">${icon("sliders-horizontal")}${t("set.home")}</button></section>
  <section class="blk form"><h2>${icon("layers")}${t("set.cats")}</h2>${state.cats.length ? html`<div class="chips wrap">${state.cats.map((c) => html`<button class="chip" data-act="catEdit" data-v="${c.id}" style="--c:${c.hue}">${icon(c.icon)}${c.name}${icon("pencil")}</button>`)}</div>` : html`<p class="muted">${t("set.noCats")}</p>`}<button class="btn soft" data-act="catNew" data-k="catNew">${icon("plus")}${t("cat.new")}</button></section>
  <section class="blk form"><h2>${icon("download")}${t("set.backup")}</h2><p class="muted">${t("set.backupText")}</p><button class="btn soft" data-act="bkOpen" data-k="bkOpen">${icon("download")}${t("set.export")}</button><label class="btn soft filebtn">${icon("upload")}${t("set.import")}<input type="file" accept=".json,application/json" data-ch="bkFile"></label></section>
  <section class="blk form"><h2>${icon("ticket")}${t("set.source")}</h2><p class="muted">${t("set.sourceText")}</p><form class="form" data-submit="srcSave"><label>${t("set.sourceUrl")}<input name="v" inputmode="url" autocapitalize="off" value="${s.eventsUrl}" placeholder="${CONFIG.eventsUrl || "https://….workers.dev/events"}"></label><button class="btn soft">${t("save")}</button></form></section>
  <section class="blk form"><h2>${icon("house")}${t("set.install")}</h2>${standalone() ? html`<p class="muted">${t("set.installed")}</p>` : install ? html`<button class="btn" data-act="instGo">${icon("download")}${t("set.installBtn")}</button>` : html`<p class="muted">${t(ios ? "set.installIos" : "set.installOther")}</p>`}</section>
  <section class="blk form"><h2>${icon("lock")}${t("set.privacy")}</h2><p class="muted">${t("set.privacyText")}</p>${s.place ? html`<button class="btn soft" data-act="locForget">${icon("map-pin")}${t("set.forget")}</button>` : ""}<button class="btn ghost danger" data-act="wipe">${icon("trash-2")}${t("set.wipe")}</button><p class="muted small">LifeCards ${CONFIG.version} · Lucide · Figtree · Gabarito · GeoNames (CC BY 4.0) · OpenStreetMap</p></section></div>`;
}
let file = "";
const passForm = (act, text, btn, req) => html`<form class="form" data-submit="${act}"><p>${text}</p><label>${t("password")}<input type="password" name="p" autocomplete="off" ${req ? html`required` : ""}></label><button class="btn full">${btn}</button></form>`;
async function doRestore(pass) {
  let o;
  try { o = await readBackup(file, pass); } catch (e) {
    if (e.message === "password") { if (pass) toast(t("err.password")); return sheet(t("set.import"), passForm("bkPass", t("set.needPass"), t("continue"), true)); }
    return toast(t("err.backup"));
  }
  if (await confirmSheet(t("set.import"), t("set.importText", { n: o.cards.length }), t("continue"))) { const n = await restore(o); file = ""; go("#/cards"); render(); toast(t("set.imported", { n })); }
}
on({
  setLang: async (el) => { await saveSettings({ lang: el.dataset.v }); render(); }, setMode: async (el) => { await saveSettings({ mode: el.dataset.v }); render(); },
  setTheme: async (el) => { if (!["lavender", "mint"].includes(el.dataset.v) && !needPremium(t("premium.themes"))) return; await saveSettings({ theme: el.dataset.v }); render(); },
  setName: async (el) => { await saveSettings({ name: el.value.trim() }); toast(t("saved")); }, setCur: async (el) => { await saveSettings({ currency: el.value }); toast(t("saved")); },
  bkOpen: () => sheet(t("set.export"), passForm("bkSave", t("set.exportText"), t("set.export"))),
  bkSave: async (el) => { if (embedded) return toast(t("err.embedded")); download(`lifecards-${ymd()}.json`, await exportBackup(el.p.value), "application/json"); closeSheet(); },
  bkFile: async (el) => { file = await el.files[0].text(); el.value = ""; await doRestore(""); }, bkPass: (el) => doRestore(el.p.value),
  srcSave: async (el) => { const v = el.v.value.trim(), u = v ? safeUrl(v) : ""; if (v && !u) return toast(t("err.link")); await saveSettings({ eventsUrl: u }); toast(t("saved")); },
  instGo: async () => { await install.prompt(); install = null; render(); }, locForget: async () => { await forget(); toast(t("saved")); render(); },
  wipe: async () => { if (!(await confirmSheet(t("set.wipe"), t("set.wipeText"), t("set.wipe"), true))) return; const { lang, mode } = state.settings; await wipe(); await saveSettings({ lang, mode }); go("#/"); render(); },
});
