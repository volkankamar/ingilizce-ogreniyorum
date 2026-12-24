import { html } from "../html.js";
import { icon } from "../icons.js";
import { t, dateText, dayNames, greeting } from "../i18n.js";
import { state, saveCard, saveSettings, DEFAULTS } from "../store.js";
import { on, render, sheet } from "../ui.js";
import { occursOn, openTasks, isLive, findTask, upcomingReminders } from "../model.js";
import { ymd, stamp, addDays, toDate } from "../dates.js";
import { CATEGORIES } from "../templates.js";
import { cardTile, empty, hueOf, catOf } from "./parts.js";

let day = "";
const recent = (l) => [...l].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
const head = (id, title, link, label) => html`<header class="wh"><h2 id="w-${id}">${title}</h2>${link ? html`<a href="${link}">${label || t("all")}${icon("chevron-right")}</a>` : ""}</header>`;
const taskRow = (c, x) => html`<li class="task"><label><input type="checkbox" data-ch="homeTask" data-id="${c.id}" data-t="${x.id}" data-k="ht-${x.id}"><span class="box" style="--c:${hueOf(c)}">${icon("check")}</span><span>${x.text}</span></label><a class="from" href="#/card/${c.id}">${c.title || t("untitled")}</a></li>`;

/** İlk açılış: dokunulabilir kart destesi */
const deck = () => html`<div class="deck">${["travel", "weekend", "family", "event", "vision"].map((id, i) => { const k = catOf(id); return html`<button class="dk" data-act="quickNew" data-v="${id}" style="--c:${k.hue};--i:${i - 2}">${icon(k.icon, "big")}<strong>${k.name}</strong><span class="strip"><i class="now"><b style="width:${[70, 30, 100, 50, 20][i]}%"></b></i><i><b></b></i><i><b></b></i></span></button>`; })}</div>`;

const widgets = {
  today() {
    const now = ymd(); if (!day || day < now) day = now;
    const list = state.cards.filter((c) => occursOn(c, day)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    const days = Array.from({ length: 7 }, (_, i) => addDays(now, i));
    return html`${head("today", day === now ? t("w.today") : dateText(day))}
      <div class="week" role="group" aria-label="${t("pickDay")}">${days.map((d) => { const n = state.cards.filter((c) => occursOn(c, d)); return html`<button data-act="homeDay" data-v="${d}" data-k="d-${d}" aria-pressed="${d === day}" aria-label="${dateText(d)}, ${t("nCards", { n: n.length })}"><small>${dayNames()[toDate(d).getDay()]}</small><b>${toDate(d).getDate()}</b><span class="dots">${n.slice(0, 3).map((c) => html`<i style="--c:${hueOf(c)}"></i>`)}</span></button>`; })}</div>
      ${list.length ? html`<div class="agenda">${list.map((c) => html`<section class="ag" style="--c:${hueOf(c)}"><a class="ag-h" href="#/card/${c.id}">${icon(catOf(c.cat).icon)}<strong>${c.title || t("untitled")}</strong><span>${c.time || (c.repeat ? t("repeat." + c.repeat) : t("allDay"))}</span></a>${c.place ? html`<p class="ag-p">${icon("map-pin")}${c.place}</p>` : ""}<ul>${openTasks(c).slice(0, 4).map((x) => taskRow(c, x))}</ul></section>`)}</div>`
        : empty("sun", t("home.free"), html`<a class="btn soft" href="#/new">${icon("plus")}${t("newCard")}</a>`)}`;
  },
  cards() {
    const l = recent(state.cards.filter(isLive)).slice(0, 8);
    return html`${head("cards", t("w.cards"), "#/cards")}${l.length ? html`<div class="rail">${l.map(cardTile)}</div>` : empty("layers", t("home.noCards"))}`;
  },
  events() {
    const now = ymd(), l = state.cards.filter((c) => isLive(c) && c.date && (c.endDate || c.date) >= now && ["event", "travel", "special", "weekend"].includes(c.cat)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
    return html`${head("events", t("w.events"))}${l.length ? html`<ul class="lines">${l.map((c) => html`<li><a href="#/card/${c.id}"><span class="datebox" style="--c:${hueOf(c)}"><b>${toDate(c.date).getDate()}</b><small>${dayNames()[toDate(c.date).getDay()]}</small></span><span><strong>${c.title}</strong><small>${dateText(c.date, c.time)}${c.event?.demo ? " · DEMO" : ""}</small></span></a></li>`)}</ul>` : empty("ticket", t("home.noEvents"))}`;
  },
  discover: () => html`<a class="disc" href="#/discover"><span class="rings">${icon("map-pin", "big")}</span><span><h2 id="w-discover">${t("w.discover")}</h2><span>${t("home.discover")}</span></span>${icon("chevron-right")}</a>`,
  reminders() {
    const l = upcomingReminders(state.cards, stamp()).slice(0, 5);
    return html`${head("reminders", t("w.reminders"))}${l.length ? html`<ul class="lines">${l.map(({ card: c, reminder: r }) => html`<li><a href="#/card/${c.id}"><span class="ic" style="--c:${hueOf(c)}">${icon("bell")}</span><span><strong>${c.title || t("untitled")}</strong><small>${dateText(r.at.slice(0, 10), r.at.slice(11))}</small></span></a></li>`)}</ul>` : empty("bell", t("home.noReminders"))}`;
  },
  favs() {
    const l = recent(state.cards.filter((c) => c.fav && !c.archived));
    return html`${head("favs", t("w.favs"), l.length ? "#/cards/fav" : "")}${l.length ? html`<div class="rail">${l.slice(0, 8).map(cardTile)}</div>` : empty("heart", t("home.noFavs"))}`;
  },
  tasks() {
    const l = state.cards.filter(isLive).sort((a, b) => (a.date || "9").localeCompare(b.date || "9")).flatMap((c) => openTasks(c).map((x) => [c, x]));
    return html`${head("tasks", t("w.tasks"))}${l.length ? html`<ul class="tasks">${l.slice(0, 7).map(([c, x]) => taskRow(c, x))}</ul>${l.length > 7 ? html`<p class="muted">${t("more", { n: l.length - 7 })}</p>` : ""}` : empty("check", t("home.noTasks"))}`;
  },
  create: () => html`${head("create", t("w.create"), "#/new")}<div class="quick">${CATEGORIES.slice(0, 7).map((c) => { const k = catOf(c.id); return html`<button data-act="quickNew" data-v="${c.id}" style="--c:${k.hue}">${icon(k.icon)}<span>${k.name}</span></button>`; })}<a href="#/new">${icon("plus")}<span>${t("all")}</span></a></div>`,
};
const WIDE = { today: 1, cards: 1, favs: 1 };

export function home() {
  const s = state.settings, order = s.home.filter((w) => widgets[w] && !s.homeOff.includes(w));
  const top = html`<div class="page-h"><div><p class="muted">${dateText(ymd())}</p><h1>${greeting()}${s.name ? ", " + s.name : ""}</h1></div><button class="btn soft" data-act="customHome" data-k="customHome">${icon("sliders-horizontal")}<span>${t("customize")}</span></button></div>`;
  if (!state.cards.length) return html`<section class="welcome"><div><h1>${t("slogan")}</h1><p>${t("welcome")}</p><div class="row"><a class="btn" href="#/new">${icon("plus")}${t("firstCard")}</a><a class="btn soft" href="#/discover">${icon("map-pin")}${t("w.discover")}</a></div></div>${deck()}</section><div class="home">${["create", "discover"].map((w) => html`<section class="w" aria-labelledby="w-${w}">${widgets[w]()}</section>`)}</div>`;
  return html`${top}<div class="home">${order.map((w) => html`<section class="w w-${w} ${WIDE[w] ? "wide" : ""}" aria-labelledby="w-${w}">${widgets[w]()}</section>`)}</div>${order.length ? "" : empty("sliders-horizontal", t("home.allHidden"))}`;
}
function customSheet() {
  const s = state.settings;
  sheet(t("customize"), html`<p class="muted">${t("customizeHint")}</p><ul class="sort">${s.home.map((w, i) => html`<li><label class="switch"><input type="checkbox" data-ch="homeToggle" data-v="${w}" data-k="hw-${w}" ${s.homeOff.includes(w) ? "" : html`checked`}><i></i><span>${t("w." + w)}</span></label><button class="ib" data-act="homeMove" data-v="${w}" data-d="-1" ${i ? "" : html`disabled`} aria-label="${t("up")}: ${t("w." + w)}">${icon("chevron-up")}</button><button class="ib" data-act="homeMove" data-v="${w}" data-d="1" ${i < s.home.length - 1 ? "" : html`disabled`} aria-label="${t("down")}: ${t("w." + w)}">${icon("chevron-down")}</button></li>`)}</ul><button class="btn ghost" data-act="homeReset">${icon("rotate-ccw")}${t("resetDefault")}</button>`);
}
on({
  homeDay: (el) => { day = el.dataset.v; render(); },
  homeTask: async (el) => { const c = state.cards.find((x) => x.id === el.dataset.id), x = findTask(c, el.dataset.t); x.done = el.checked; await saveCard(c); setTimeout(render, 350); },
  customHome: customSheet,
  homeToggle: async (el) => { const o = new Set(state.settings.homeOff); el.checked ? o.delete(el.dataset.v) : o.add(el.dataset.v); await saveSettings({ homeOff: [...o] }); render(); },
  homeMove: async (el) => { const h = [...state.settings.home], i = h.indexOf(el.dataset.v), j = i + Number(el.dataset.d); [h[i], h[j]] = [h[j], h[i]]; await saveSettings({ home: h }); render(); customSheet(); document.querySelector(`#sheet [data-act=homeMove][data-v="${el.dataset.v}"][data-d="${el.dataset.d}"]:not(:disabled)`)?.focus(); },
  homeReset: async () => { await saveSettings({ home: [...DEFAULTS.home], homeOff: [] }); render(); customSheet(); },
});
