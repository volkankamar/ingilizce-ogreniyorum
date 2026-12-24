import { html } from "../html.js";
import { icon, iconNames } from "../icons.js";
import { t, dateText, stars } from "../i18n.js";
import { state, saveCats } from "../store.js";
import { on, render, sheet, closeSheet, photo, $ } from "../ui.js";
import { normalizeCard, uid } from "../model.js";
import { CATEGORIES } from "../templates.js";
import { CONFIG } from "../config.js";
import { cardTile, empty, allCats, catOf, chip, canAdd, addCard, fromTemplate, packTemplates, needPremium, isPremium, hueOf } from "./parts.js";

let q = "", cat = "", sort = "new";
const TABS = ["active", "fav", "done", "memories", "archive"];
export function cards(tab = "active") {
  if (!TABS.includes(tab)) tab = "active";
  const tabs = html`<nav class="tabs" aria-label="${t("nav.cards")}">${TABS.map((x) => html`<a href="#/cards/${x}" ${x === tab ? html`aria-current="page"` : ""}>${t("tab." + x)}</a>`)}</nav>`;
  const top = html`<div class="page-h"><h1>${t("nav.cards")}</h1><a class="btn" href="#/new">${icon("plus")}<span>${t("newCard")}</span></a></div>${tabs}`;
  if (tab === "memories") return html`${top}${memories()}`;
  const pool = state.cards.filter((c) => tab === "archive" ? c.archived : !c.archived && (tab === "fav" ? c.fav : tab === "done" ? c.doneAt : !c.doneAt));
  const used = [...new Set(pool.map((c) => c.cat))].map(catOf);
  if (cat && !used.some((c) => c.id === cat)) cat = "";
  return html`${top}<div class="tools"><label class="search">${icon("search")}<input type="search" data-in="cardSearch" data-k="q" value="${q}" placeholder="${t("search")}" aria-label="${t("search")}"></label>
    <select data-ch="cardSort" data-k="sort" aria-label="${t("sort")}">${["new", "date", "az"].map((s) => html`<option value="${s}" ${s === sort ? html`selected` : ""}>${t("sort." + s)}</option>`)}</select></div>
    ${used.length > 1 ? html`<div class="chips">${chip("cardCat", "", t("all"), !cat)}${used.map((c) => chip("cardCat", c.id, html`${icon(c.icon)}${c.name}`, cat === c.id, `--c:${c.hue}`))}</div>` : ""}
    <div id="grid">${grid(pool, tab)}</div>`;
}
function grid(pool, tab) {
  const s = q.trim().toLocaleLowerCase(state.settings.lang);
  const l = pool.filter((c) => (!cat || c.cat === cat) && (!s || [c.title, c.note, c.place, catOf(c.cat).name, ...c.phases.flatMap((p) => p.tasks.map((x) => x.text))].join(" ").toLocaleLowerCase(state.settings.lang).includes(s)));
  l.sort(sort === "az" ? (a, b) => a.title.localeCompare(b.title, state.settings.lang) : sort === "date" ? (a, b) => (a.date || "9").localeCompare(b.date || "9") : (a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return l.length ? html`<div class="grid">${l.map(cardTile)}</div>` : empty(tab === "archive" ? "archive" : tab === "fav" ? "heart" : "layers", s || cat ? t("noMatch") : t("empty." + tab), tab === "active" && !s ? html`<a class="btn soft" href="#/new">${icon("plus")}${t("newCard")}</a>` : "");
}
function memories() {
  const l = state.cards.flatMap((c) => c.history.map((h) => ({ c, h }))).sort((a, b) => b.h.date.localeCompare(a.h.date));
  if (!l.length) return empty("camera", t("empty.memories"));
  return html`<div class="mems">${l.map(({ c, h }) => html`<article class="mem" style="--c:${hueOf(c)}">${h.photos.length ? html`<div class="mem-ph">${h.photos.slice(0, 4).map((p) => photo(p, h.title))}</div>` : ""}<div><small>${dateText(h.date)} · ${catOf(c.cat).name}</small><h3><a href="#/card/${c.id}">${h.title || t("untitled")}</a></h3>${h.rating ? stars(h.rating) : ""}${h.best ? html`<p>${h.best}</p>` : ""}${h.review ? html`<p class="muted">${h.review}</p>` : ""}${h.next ? html`<p class="tip">${icon("lightbulb")}${h.next}</p>` : ""}</div></article>`)}</div>`;
}

export function newCard() {
  const packs = packTemplates();
  return html`<div class="page-h"><h1>${t("newCard")}</h1></div><p class="lead">${t("new.hint")}</p>
    <div class="grid small"><button class="tile blank" data-act="quickNew" data-v="" data-k="n-blank">${icon("plus", "big")}<strong>${t("new.blank")}</strong></button>
    ${allCats().map((c) => html`<button class="tile" data-act="quickNew" data-v="${c.id}" data-k="n-${c.id}" style="--c:${c.hue}">${icon(c.icon, "big")}<strong>${c.name}</strong></button>`)}
    <button class="tile dashed" data-act="catNew" data-k="catNew">${icon("sliders-horizontal", "big")}<strong>${t("cat.new")}</strong></button></div>
    ${packs.length ? html`<h2 class="sec">${t("new.packs")}</h2><div class="grid small">${packs.map((p) => { const k = catOf(p.cat); return html`<button class="tile" data-act="packCard" data-v="${p.key}" style="--c:${k.hue}">${icon(k.icon, "big")}<strong>${p.title[state.settings.lang === "en" ? 1 : 0]}</strong></button>`; })}</div>` : ""}`;
}

// ── Kullanıcının kendi kategorileri ──
const CAT_ICONS = ["star", "heart", "coffee", "camera", "book", "paw-print", "car", "utensils", "flower-2", "gamepad-2", "music", "lightbulb", "trees", "gift", "target", "layers"].filter((x) => iconNames.includes(x));
export const HUES = [350, 20, 45, 80, 130, 165, 200, 235, 265, 290, 320];
let draft = null;
export const huePick = (act, val) => html`<div class="hues" role="group" aria-label="${t("color")}">${HUES.map((h) => html`<button type="button" data-act="${act}" data-v="${h}" style="--c:${h}" aria-pressed="${h === val}" aria-label="${t("color")} ${h}"></button>`)}</div>`;
export function catSheet(c) {
  draft = c ? { ...c } : draft && !draft.id ? draft : { id: "", name: "", icon: "star", hue: 200 };
  sheet(draft.id ? t("cat.edit") : t("cat.new"), html`<form data-submit="catSave" class="form"><label>${t("cat.name")}<input name="name" required maxlength="40" value="${draft.name}" data-in="catName" data-k="catName"></label><span class="lab">${t("icon")}</span><div class="icons">${CAT_ICONS.map((i) => html`<button type="button" data-act="catIcon" data-v="${i}" aria-label="${i}" aria-pressed="${i === draft.icon}" style="--c:${draft.hue}">${icon(i)}</button>`)}</div><span class="lab">${t("color")}</span>${huePick("catHue", draft.hue)}<div class="row end">${draft.id ? html`<button type="button" class="btn ghost" data-act="catDel">${icon("trash-2")}${t("delete")}</button>` : ""}<button class="btn">${t("save")}</button></div></form>`);
}
const redraw = () => catSheet(draft.id ? draft : null);
on({
  cardSearch: (el) => { q = el.value; render(); },
  cardSort: (el) => { sort = el.value; render(); }, cardCat: (el) => { cat = el.dataset.v; render(); },
  quickNew: async (el) => {
    if (!canAdd()) return;
    const id = el.dataset.v, tpl = CATEGORIES.find((x) => x.id === id);
    await addCard(tpl ? fromTemplate(tpl) : normalizeCard({ cat: id || "goals", title: "" }));
    if (!tpl) $("#title")?.focus();
  },
  packCard: async (el) => { const p = packTemplates().find((x) => x.key === el.dataset.v); if (p && canAdd()) await addCard(fromTemplate(p)); },
  catNew: () => { if (!isPremium() && state.cats.length >= CONFIG.free.customCategories) return needPremium(t("premium.cats", { n: CONFIG.free.customCategories })); draft = null; catSheet(); },
  catEdit: (el) => catSheet(state.cats.find((c) => c.id === el.dataset.v)),
  catName: (el) => { draft.name = el.value; }, catIcon: (el) => { draft.icon = el.dataset.v; redraw(); }, catHue: (el) => { draft.hue = Number(el.dataset.v); redraw(); },
  catSave: async () => { draft.name = draft.name.trim(); if (!draft.name) return; const i = state.cats.findIndex((c) => c.id === draft.id); if (i < 0) state.cats.push({ ...draft, id: "u" + uid() }); else state.cats[i] = { ...draft }; draft = null; await saveCats(); closeSheet(); render(); },
  catDel: async () => { state.cats = state.cats.filter((c) => c.id !== draft.id); draft = null; await saveCats(); closeSheet(); render(); },
});
