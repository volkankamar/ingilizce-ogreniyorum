import { html } from "../html.js";
import { icon } from "../icons.js";
import { t, dateText, money, countryName } from "../i18n.js";
import { state, saveFavEvents, saveSettings } from "../store.js";
import { on, render, sheet, closeSheet, toast, download, fileName, embedded } from "../ui.js";
import { filterEvents, planWeekend, RADII, AGES, CATS, DEFAULT_FILTER } from "../events/filter.js";
import { fetchLive, fetchDemo, isLiveSource } from "../events/service.js";
import { officialLinks, eventSearch, directions } from "../events/links.js";
import { findPlaces, KINDS } from "../events/places.js";
import { locate, choose, place, loadCities } from "../geo.js";
import { ics, googleCal } from "../calendar.js";
import { normalizeCard, uid, task } from "../model.js";
import { chip, seg, empty, kmText, priceText, ageText, eventWhen, eventCard, addCard, canAdd, needPremium, isPremium, fromTemplate } from "./parts.js";
import { CATEGORIES } from "../templates.js";

const f = { ...DEFAULT_FILTER, cats: [], ages: [] };
let demoOn = true, res = { key: "", status: "idle", data: null }, picker = null, shown = 20;
const lang = () => state.settings.lang, cur = () => state.settings.currency;
const cat = (id) => CATS.find((c) => c[0] === id) || ["", "ticket", 350];
const demo = () => fetchDemo(place(), lang()).events;

/** Gerekirse canlı kaynağı sorgular; sonuç gelince ekran yenilenir. */
function load(force) {
  const p = place(); if (!p || !isLiveSource()) return;
  const key = [p.lat.toFixed(3), p.lng.toFixed(3), f.radius].join();
  if (!force && res.key === key) return;
  res = { key, status: "loading", data: null };
  fetchLive(p, f.radius).then((d) => { if (res.key === key) { res = { key, status: "ok", data: d }; render(); } }, (e) => { if (res.key === key) { res = { key, status: e.message, data: null }; render(); } });
}
const events = () => (isLiveSource() ? res.data?.events || [] : demoOn ? demo() : []);

const TABS = [["", "disc.events", "ticket"], ["places", "disc.places", "landmark"], ["weekend", "disc.weekend", "sun"], ["saved", "disc.saved", "heart"]];
export function discover(tab = "") {
  const p = place();
  const top = html`<div class="page-h"><h1>${t("nav.discover")}</h1>${p ? html`<button class="btn soft" data-act="locOpen" data-k="loc">${icon("map-pin")}<span>${[p.district, p.city].filter(Boolean).join(", ") || t("myLocation")}</span></button>` : ""}</div>
    <nav class="tabs" aria-label="${t("nav.discover")}">${TABS.map(([v, l]) => html`<a href="#/discover${v && "/" + v}" ${v === tab ? html`aria-current="page"` : ""}>${t(l)}</a>`)}</nav>`;
  if (tab === "saved") return html`${top}${state.favEvents.length ? html`<div class="evs">${state.favEvents.map(eventTile)}</div>` : empty("heart", t("disc.noSaved"))}`;
  if (!p) return html`${top}<section class="locate"><span class="rings xl">${icon("map-pin", "big")}</span><h2>${t("loc.title")}</h2><p>${t("loc.privacy")}</p><button class="btn" data-act="locGps">${icon("navigation")}${t("loc.gps")}</button><button class="btn soft" data-act="locOpen" data-k="loc2">${t("loc.pick")}</button></section>`;
  return html`${top}${tab === "places" ? places() : tab === "weekend" ? weekend() : list()}`;
}
const sourceBar = () => {
  if (isLiveSource()) {
    if (res.status === "loading") return html`<div class="note-bar" role="status"><span class="spin"></span><span>${t("ev.loading")}</span></div>`;
    if (res.status === "ok") return res.data.warnings.length ? html`<div class="note-bar warn">${icon("info")}<span>${t("ev.partial")} ${res.data.warnings.join(" · ")}</span></div>` : "";
    return html`<div class="note-bar warn" role="alert">${icon(res.status === "offline" ? "wifi-off" : "info")}<span>${t(res.status === "offline" ? "err.offline" : "err.source")}</span><button class="btn sm" data-act="evRetry">${t("retry")}</button></div>`;
  }
  return html`<div class="note-bar warn">${icon("info")}<span>${t(demoOn ? "ev.noSourceDemo" : "ev.noSource")}</span><button class="btn sm" data-act="demoToggle" data-k="demoToggle">${t(demoOn ? "ev.hideDemo" : "ev.showDemo")}</button></div>`;
};
function links(cats) {
  const p = place();
  return html`<section class="blk off"><h2>${icon("external-link")}${t("off.title")}</h2><p class="muted">${t("off.text")}</p><div class="chips wrap">${officialLinks(p, cats, lang()).map((l) => html`<a class="chip" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.name || t("off." + l.kind)}</a>`)}</div></section>`;
}
const advanced = () => (f.price !== "any") + (f.maxBudget !== "") + f.ages.length + f.family + (f.place !== "any") + (f.when === "custom") + f.unknown;
function list() {
  load();
  const { items, hidden } = filterEvents(events(), f, place(), undefined, cur()), n = advanced();
  return html`${sourceBar()}
    <div class="chips">${["today", "tomorrow", "week", "weekend", "month"].map((w) => chip("fWhen", w, t("when." + w), f.when === w))}</div>
    <div class="chips cats">${CATS.map(([id, ic, h]) => chip("fCat", id, html`${icon(ic)}${t("ec." + id)}`, f.cats.includes(id), `--c:${h}`))}</div>
    <div class="radius"><span>${t("distance")}</span>${seg("fRad", RADII.map((r) => [r, r]), f.radius)}<span>km</span></div>
    <div class="tools"><button class="btn soft" data-act="fOpen" data-k="fOpen">${icon("sliders-horizontal")}${t("filters")}${n ? html`<b class="cnt">${n}</b>` : ""}</button>${n || f.cats.length ? html`<button class="btn ghost" data-act="fClear">${t("clear")}</button>` : ""}<span class="sp"></span><select data-ch="fSort" data-k="fSort" aria-label="${t("sort")}">${["near", "date"].map((s) => html`<option value="${s}" ${s === f.sort ? html`selected` : ""}>${t("sort." + s)}</option>`)}</select></div>
    ${hidden ? html`<p class="muted">${t("ev.hidden", { n: hidden })} <button class="lnk" data-act="fUnknown">${t("ev.showHidden")}</button></p>` : ""}
    ${items.length ? html`<p class="muted" role="status">${t("ev.count", { n: items.length })}</p><div class="evs">${items.slice(0, shown).map(eventTile)}</div>${items.length > shown ? html`<button class="btn soft full" data-act="evMore">${t("showMore")}</button>` : ""}` : res.status === "loading" ? "" : !isLiveSource() && !demoOn ? "" : empty("search", t("ev.none"), html`<button class="btn soft" data-act="fClear">${t("clear")}</button>`)}
    ${links(f.cats)}`;
}
const isFav = (e) => state.favEvents.some((x) => x.id === e.id);
function eventTile(e) {
  const [, ic, h] = cat(e.cats[0]);
  return html`<article class="ev" style="--c:${h}"><button class="ev-b" data-act="evOpen" data-v="${e.id}" data-k="ev-${e.id}"><span class="ev-img">${icon(ic, "big")}${e.image ? html`<img src="${e.image}" alt="" loading="lazy" referrerpolicy="no-referrer" data-remote>` : ""}${e.demo ? html`<span class="demo">DEMO</span>` : ""}</span>
    <span class="ev-t"><strong>${e.title}</strong><span>${icon("calendar")}${eventWhen(e)}</span><span>${icon("map-pin")}${[e.venue, e.city].filter(Boolean).join(", ") || t("ev.noPlace")}</span><span class="tags">${e.km !== undefined ? html`<b>${kmText(e.km)}</b>` : ""}<b>${priceText(e)}</b><b>${icon("baby")}${ageText(e)}</b></span></span></button>
    <button class="fav" data-act="evFav" data-v="${e.id}" aria-pressed="${isFav(e)}" aria-label="${t("fav")}: ${e.title}">${icon("heart")}</button></article>`;
}
const find = (id) => { const p = place(); const all = p ? filterEvents(events(), { ...DEFAULT_FILTER, when: "any", radius: 2e4, unknown: true }, p, undefined, cur()).items : []; return all.find((e) => e.id === id) || state.favEvents.find((e) => e.id === id); };
const calE = (e) => ({ ...e, place: [e.venue, e.address, e.city].filter(Boolean).join(", "), title: (e.demo ? "[DEMO] " : "") + e.title });
function eventSheet(e) {
  const [, ic, h] = cat(e.cats[0]), row = (i, l, v) => html`<li>${icon(i)}<span><small>${l}</small>${v}</span></li>`;
  sheet(e.title, html`<div class="evd" style="--c:${h}"><span class="ev-img">${icon(ic, "big")}${e.image ? html`<img src="${e.image}" alt="" referrerpolicy="no-referrer" data-remote>` : ""}${e.demo ? html`<span class="demo">DEMO</span>` : ""}</span>
    ${e.demo ? html`<p class="note-bar warn">${icon("info")}<span>${t("ev.demoNote")}</span></p>` : ""}
    <ul class="info">${row("calendar", t("date"), eventWhen(e))}${row("map-pin", t("place"), [e.venue, e.address, e.city].filter(Boolean).join(", ") || t("ev.noPlace"))}${e.km !== undefined ? row("navigation", t("distance"), kmText(e.km)) : ""}${row("ticket", t("ev.price"), priceText(e))}${row("baby", t("ev.age"), ageText(e))}${e.indoor != null ? row(e.indoor ? "building-2" : "trees", t("ev.space"), t(e.indoor ? "in" : "out")) : ""}${row("clock", t("ev.updated"), e.updatedAt ? dateText(e.updatedAt.slice(0, 10), e.updatedAt.slice(11, 16)) : t("ev.unknown"))}${row("info", t("ev.source"), e.provider || t("ev.unknown"))}</ul>
    ${e.desc ? html`<p class="pre">${e.desc}</p>` : ""}
    <button class="btn full" data-act="evPlan" data-v="${e.id}">${icon("plus")}${t("ev.toCard")}</button>
    <div class="row wrap">${e.url ? html`<a class="btn soft sm" href="${e.url}" target="_blank" rel="noopener noreferrer">${icon("external-link")}${t("ev.official")}</a>` : e.demo ? "" : html`<a class="btn soft sm" href="${eventSearch(e)}" target="_blank" rel="noopener noreferrer">${icon("search")}${t("ev.search")}</a>`}${e.demo ? "" : html`<a class="btn soft sm" href="${directions(e)}" target="_blank" rel="noopener noreferrer">${icon("navigation")}${t("directions")}</a>`}<button class="btn soft sm" data-act="evIcs" data-v="${e.id}">${icon("calendar-plus")}${t("toCalendar")}</button><a class="btn soft sm" href="${googleCal(calE(e))}" target="_blank" rel="noopener noreferrer">${t("googleCal")}</a><button class="btn soft sm" data-act="evFav" data-v="${e.id}" data-s="1" aria-pressed="${isFav(e)}">${icon("heart")}${t(isFav(e) ? "unfav" : "fav")}</button></div></div>`);
}
function filterSheet() {
  sheet(t("filters"), html`<div class="form"><span class="lab">${t("ev.price")}</span>${seg("fPrice", [["any", t("any")], ["free", t("ev.free")], ["paid", t("ev.paid")]], f.price)}
    <span class="lab">${t("ages")}</span><div class="chips wrap">${AGES.map((a, i) => chip("fAge", i, `${a[0]}–${a[1]}`, f.ages.some((x) => x[0] === a[0])))}</div><p class="muted small">${t("agesNote")}</p>
    <label class="switch"><input type="checkbox" data-ch="fFamily" data-k="fFamily" ${f.family ? html`checked` : ""}><i></i><span>${t("familyOk")}</span></label>
    <span class="lab">${t("ev.space")}${isPremium() ? "" : html` ${icon("crown")}`}</span>${seg("fPlace", [["any", t("any")], ["out", t("out")], ["in", t("in")]], f.place)}
    <label><span class="cr">${t("maxBudget")} (${cur()})${isPremium() ? "" : icon("crown")}</span><input type="number" min="0" inputmode="numeric" value="${f.maxBudget}" data-ch="fBudget" data-k="fBudget"></label>
    <span class="lab">${t("when.custom")}${isPremium() ? "" : html` ${icon("crown")}`}</span><div class="two"><label>${t("from")}<input type="date" value="${f.from}" data-ch="fDate" data-v="from" data-k="fFrom"></label><label>${t("to")}<input type="date" value="${f.to}" data-ch="fDate" data-v="to" data-k="fTo"></label></div>
    <label class="switch"><input type="checkbox" data-ch="fUnknown" data-k="fUnk" ${f.unknown ? html`checked` : ""}><i></i><span>${t("ev.includeUnknown")}</span></label><button class="btn full" data-act="closeSheet">${t("showResults")}</button></div>`);
}

// ── Mekânlar (OpenStreetMap) ──
let pl = { kind: "", status: "", items: [], key: "" };
function places() {
  return html`<p class="lead">${t("pl.text")}</p><div class="chips cats">${Object.entries(KINDS).map(([k, v]) => chip("plKind", k, html`${icon(v.icon)}${t("pk." + k)}`, pl.kind === k, `--c:${v.hue}`))}</div>
    <div class="radius"><span>${t("distance")}</span>${seg("fRad", RADII.map((r) => [r, r]), f.radius)}<span>km</span></div>
    ${pl.status === "loading" ? html`<div class="note-bar" role="status"><span class="spin"></span><span>${t("ev.loading")}</span></div>` : pl.status === "ok" ? (pl.items.length ? html`<ul class="lines pls">${pl.items.slice(0, 60).map((p) => html`<li><span class="ic" style="--c:${KINDS[pl.kind].hue}">${icon(KINDS[pl.kind].icon)}</span><span><strong>${p.title || t("pk." + pl.kind)}</strong><small>${[kmText(p.km), p.address, p.fee && t("ev." + p.fee), p.hours].filter(Boolean).join(" · ")}</small></span><span class="acts"><a class="ib" href="${directions(p)}" target="_blank" rel="noopener noreferrer" aria-label="${t("directions")}: ${p.title}">${icon("navigation")}</a>${p.url ? html`<a class="ib" href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="${t("website")}: ${p.title}">${icon("external-link")}</a>` : ""}<button class="ib" data-act="plAdd" data-v="${p.id}" aria-label="${t("ev.toCard")}: ${p.title}">${icon("plus")}</button></span></li>`)}</ul>` : empty("search", t("pl.none"))) : pl.status ? html`<div class="note-bar warn" role="alert">${icon("info")}<span>${t(pl.status === "offline" ? "err.offline" : "err.places")}</span><button class="btn sm" data-act="plKind" data-v="${pl.kind}">${t("retry")}</button></div>` : empty("landmark", t("pl.pick"))}
    <p class="muted small">${t("pl.credit")} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>`;
}
async function loadPlaces(kind) {
  if (!state.settings.osmOk) return sheet(t("pl.askTitle"), html`<p>${t("pl.ask")}</p><div class="row end"><button class="btn ghost" data-act="closeSheet">${t("cancel")}</button><button class="btn" data-act="plOk" data-v="${kind}">${t("continue")}</button></div>`);
  const key = kind + f.radius + place().lat + place().lng; pl = { kind, status: "loading", items: [], key }; render();
  try { const items = await findPlaces(kind, place(), f.radius); if (pl.key === key) pl = { kind, status: "ok", items, key }; } catch (e) { if (pl.key === key) pl = { kind, status: e.message, items: [], key }; }
  render();
}

// ── Hafta sonu planlayıcısı ──
const w = { adults: 2, kids: 0, ages: [], budget: "", radius: 25, interests: [], slots: [], place: "any" };
let wOut = null, picks = [];
const step = (k, l, min) => html`<div class="step"><span>${l}</span><button class="ib" data-act="wStep" data-v="${k}" data-d="-1" ${w[k] <= min ? html`disabled` : ""} aria-label="${l} −">−</button><b aria-live="polite">${w[k]}</b><button class="ib" data-act="wStep" data-v="${k}" data-d="1" data-k="ws-${k}" aria-label="${l} +">+</button></div>`;
function weekend() {
  load();
  if (wOut) return weekendResults();
  return html`${sourceBar()}<div class="blk form wk"><h2>${icon("sun")}${t("wk.title")}</h2><div class="two">${step("adults", t("wk.adults"), 1)}${step("kids", t("wk.kids"), 0)}</div>
    ${w.kids ? html`<span class="lab">${t("wk.ages")}</span><div class="chips wrap">${AGES.map((a, i) => chip("wAge", i, `${a[0]}–${a[1]}`, w.ages.some((x) => x[0] === a[0])))}</div>` : ""}
    <label>${t("wk.budget")} (${cur()})<input type="number" min="0" inputmode="numeric" value="${w.budget}" placeholder="${t("wk.noLimit")}" data-ch="wBudget" data-k="wBudget"></label>
    <span class="lab">${t("wk.radius")}</span>${seg("wRad", RADII.map((r) => [r, r + " km"]), w.radius)}
    <span class="lab">${t("wk.interests")}</span><div class="chips wrap">${CATS.filter((c) => c[0] !== "weekend").map(([id, ic, h]) => chip("wInt", id, html`${icon(ic)}${t("ec." + id)}`, w.interests.includes(id), `--c:${h}`))}</div>
    <span class="lab">${t("wk.slots")}</span><div class="chips wrap">${["morning", "afternoon", "evening"].map((s) => chip("wSlot", s, t("slot." + s), w.slots.includes(s)))}</div>
    <span class="lab">${t("ev.space")}</span>${seg("wPlace", [["any", t("any")], ["out", t("out")], ["in", t("in")]], w.place)}
    <button class="btn full" data-act="wGo">${icon("sparkles")}${t("wk.go")}</button></div>${isLiveSource() ? "" : links(w.interests)}`;
}
function weekendResults() {
  if (isLiveSource() && res.status === "loading") return sourceBar();
  wOut = planWeekend(events(), w, place(), undefined, cur());
  picks = picks.filter((id) => wOut.some((e) => e.id === id));
  return html`<button class="btn ghost" data-act="wBack">${icon("chevron-left")}${t("wk.edit")}</button>${sourceBar()}
    ${wOut.length ? html`<p class="lead">${t("wk.pick")}</p><div class="evs">${wOut.slice(0, 12).map((e) => { const i = picks.indexOf(e.id); return html`<div class="wk-o ${i >= 0 ? "on" : ""}">${eventTile(e)}<div class="wk-m"><span>${e.cost == null ? t("wk.costUnknown") : t("wk.cost", { m: money(e.cost) })}${e.ageUnknown ? " · " + t("wk.ageUnknown") : ""}</span><button class="btn sm ${i >= 0 ? "" : "soft"}" data-act="wPick" data-v="${e.id}" data-k="wp-${e.id}" aria-pressed="${i >= 0}">${i >= 0 ? t("plan.n", { l: "ABC"[i] }) : t("wk.choose")}</button></div></div>`; })}</div>
      <div class="sticky"><button class="btn full" data-act="wCard" ${picks.length ? "" : html`disabled`}>${icon("plus")}${t("wk.make", { n: picks.length })}</button></div>${links(w.interests)}` : html`${empty("sun", t("wk.none"), html`<button class="btn soft" data-act="wIdeas">${icon("lightbulb")}${t("wk.home")}</button>`)}${links(w.interests)}`}`;
}

// ── Konum penceresi ──
async function locSheet() {
  let c; try { c = await loadCities(); } catch { return toast(t("err.offline")); }
  const s = place(); picker ||= { country: s?.country || (lang() === "en" && !s ? "GB" : "TR"), city: s?.city || "", district: s?.district || "" };
  const cities = c[picker.country] || [], ds = cities.find((x) => x[0] === picker.city)?.[3] || [];
  const opt = (v, l, on) => html`<option value="${v}" ${on ? html`selected` : ""}>${l}</option>`;
  const countries = Object.keys(c).map((k) => [k, countryName(k)]).sort((a, b) => a[1].localeCompare(b[1], lang()));
  sheet(t("loc.title"), html`${embedded ? "" : html`<button class="btn full" data-act="locGps">${icon("navigation")}${t("loc.gps")}</button>`}<p class="muted small">${t("loc.privacy")}</p><form class="form" data-submit="locSave"><label>${t("country")}<select data-ch="locC" data-v="country" data-k="lcC">${countries.map(([k, n]) => opt(k, n, k === picker.country))}</select></label><label>${t("city")}<select data-ch="locC" data-v="city" data-k="lcI" required>${opt("", t("choose"), !picker.city)}${cities.map((x) => opt(x[0], x[0], x[0] === picker.city))}</select></label>${ds.length ? html`<label>${t("district")}<select data-ch="locC" data-v="district" data-k="lcD">${opt("", t("allCity"), !picker.district)}${ds.map((x) => opt(x[0], x[0], x[0] === picker.district))}</select></label>` : ""}<button class="btn full" ${picker.city ? "" : html`disabled`}>${t("save")}</button></form>`);
}
const flip = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
const flipAge = (l, i) => (l.some((a) => a[0] === AGES[i][0]) ? l.filter((a) => a[0] !== AGES[i][0]) : [...l, AGES[i]]);
const refilter = (sh) => { shown = 20; render(); if (sh) { const k = document.activeElement?.dataset?.k; filterSheet(); if (k) document.querySelector(`#sheet [data-k="${CSS.escape(k)}"]`)?.focus(); } };
const locDone = () => { picker = null; res = { key: "", status: "idle", data: null }; pl = { kind: "", status: "", items: [], key: "" }; wOut = null; closeSheet(); render(); };
on({
  locOpen: () => { picker = null; return locSheet(); },
  locC: async (el) => { const k = el.dataset.v; picker[k] = el.value; if (k === "country") picker.city = ""; if (k !== "district") picker.district = ""; await locSheet(); document.querySelector(`#sheet [data-k="${el.dataset.k}"]`)?.focus(); },
  locSave: async () => { if (await choose(picker.country, picker.city, picker.district)) locDone(); },
  locGps: async (el) => { el.disabled = true; el.classList.add("busy"); try { await locate(); locDone(); } catch (e) { toast(t(e.message === "denied" ? "err.denied" : "err.gps")); await locSheet(); } finally { el.disabled = false; el.classList.remove("busy"); } },
  evRetry: () => { load(true); render(); }, demoToggle: () => { demoOn = !demoOn; wOut = null; render(); }, evMore: () => { shown += 20; render(); },
  fWhen: (el) => { f.when = f.when === el.dataset.v ? "any" : el.dataset.v; refilter(); }, fCat: (el) => { f.cats = flip(f.cats, el.dataset.v); refilter(); }, fSort: (el) => { f.sort = el.value; refilter(); },
  fRad: (el) => { f.radius = Number(el.dataset.v); if (location.hash.endsWith("places") && pl.kind) return loadPlaces(pl.kind); refilter(); },
  fOpen: filterSheet, fPrice: (el) => { f.price = el.dataset.v; refilter(1); }, fAge: (el) => { f.ages = flipAge(f.ages, el.dataset.v); refilter(1); }, fFamily: (el) => { f.family = el.checked; refilter(1); },
  fUnknown: (el) => { f.unknown = el.type === "checkbox" ? el.checked : true; refilter(el.type === "checkbox"); },
  fPlace: (el) => { if (el.dataset.v !== "any" && !needPremium(t("premium.filters"))) return; f.place = el.dataset.v; refilter(1); },
  fBudget: (el) => { if (el.value !== "" && !needPremium(t("premium.filters"))) return; f.maxBudget = el.value; refilter(1); },
  fDate: (el) => { if (el.value && !needPremium(t("premium.filters"))) return; f[el.dataset.v] = el.value; f.when = f.from || f.to ? "custom" : "any"; refilter(1); },
  fClear: () => { Object.assign(f, DEFAULT_FILTER, { cats: [], ages: [], radius: f.radius, sort: f.sort }); refilter(); },
  evOpen: (el) => { const e = find(el.dataset.v); if (e) eventSheet(e); },
  evFav: async (el) => { const e = find(el.dataset.v); if (!e) return; if (isFav(e)) state.favEvents = state.favEvents.filter((x) => x.id !== e.id); else { const { km, missing, ...clean } = e; state.favEvents.push(clean); } await saveFavEvents(); render(); if (el.dataset.s) eventSheet(e); },
  evIcs: (el) => { const e = find(el.dataset.v); download(fileName(e.title) + ".ics", ics(calE(e)), "text/calendar"); },
  evPlan: async (el) => { const e = find(el.dataset.v); if (!canAdd()) return; closeSheet(); await addCard(eventCard(e)); toast(t("ev.added")); },
  plOk: async (el) => { await saveSettings({ osmOk: true }); closeSheet(); await loadPlaces(el.dataset.v); }, plKind: (el) => loadPlaces(el.dataset.v),
  plAdd: async (el) => { const p = pl.items.find((x) => x.id === el.dataset.v); if (!canAdd()) return; const c = fromTemplate(CATEGORIES.find((x) => x.id === "weekend")); Object.assign(c, { title: p.title || t("pk." + pl.kind), place: p.address || p.title, links: [{ id: uid(), title: p.url ? t("website") : "OpenStreetMap", url: p.url || p.osm }], event: { id: p.id, demo: false, url: "", lat: p.lat, lng: p.lng } }); await addCard(normalizeCard(c)); },
  wStep: (el) => { const k = el.dataset.v; w[k] = Math.min(12, Math.max(k === "adults" ? 1 : 0, w[k] + Number(el.dataset.d))); if (!w.kids) w.ages = []; render(); },
  wAge: (el) => { w.ages = flipAge(w.ages, el.dataset.v); render(); }, wBudget: (el) => { w.budget = el.value; }, wRad: (el) => { w.radius = Number(el.dataset.v); render(); },
  wInt: (el) => { w.interests = flip(w.interests, el.dataset.v); render(); }, wSlot: (el) => { w.slots = flip(w.slots, el.dataset.v); render(); }, wPlace: (el) => { w.place = el.dataset.v; render(); },
  wGo: () => { f.radius = w.radius; load(); picks = []; wOut = planWeekend(events(), w, place(), undefined, cur()); picks = wOut.slice(0, 3).map((e) => e.id); render(); scrollTo(0, 0); },
  wBack: () => { wOut = null; render(); },
  wPick: (el) => { const v = el.dataset.v; if (!picks.includes(v) && picks.length > 2) return toast(t("wk.max")); picks = flip(picks, v); render(); },
  wCard: async () => {
    if (!canAdd()) return;
    const sel = picks.map((id) => wOut.find((e) => e.id === id)), c = fromTemplate(CATEGORIES.find((x) => x.id === "weekend"));
    c.plans = sel.map((e) => ({ id: uid(), title: (e.demo ? "[DEMO] " : "") + e.title, note: [eventWhen(e), [e.venue, e.address, e.city].filter(Boolean).join(", "), priceText(e), e.url].filter(Boolean).join("\n"), tasks: [task(t(e.free ? "ev.taskFree" : "wk.taskTicket"))] }));
    Object.assign(c, { plan: c.plans[0].id, date: sel[0].day, budget: w.budget === "" ? null : Number(w.budget), links: sel.filter((e) => e.url).map((e) => ({ id: uid(), title: e.title, url: e.url })), event: sel.some((e) => e.demo) ? { id: "", demo: true } : null });
    wOut = null; await addCard(normalizeCard(c)); toast(t("wk.made"));
  },
  wIdeas: async () => { if (!canAdd()) return; await addCard(fromTemplate(CATEGORIES.find((x) => x.id === "weekend"))); },
});
