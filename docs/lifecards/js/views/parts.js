// Ekranlar arasında paylaşılan parçalar ve kart işlemleri.
import { html } from "../html.js";
import { icon } from "../icons.js";
import { t, tx, dateText, money } from "../i18n.js";
import { state, saveCard } from "../store.js";
import { CATEGORIES, PACKS } from "../templates.js";
import { CONFIG } from "../config.js";
import { normalizeCard, progress, activePlan, planLetter, task, uid } from "../model.js";
import { stamp, toDate } from "../dates.js";
import { sheet, photo, toast, go, on, render, closeSheet, download } from "../ui.js";
import { native, nativeCalendar } from "../native.js";
import { ics } from "../calendar.js";
import { saveSettings } from "../store.js";

export function catOf(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  if (c) return { ...c, name: tx(c.name) };
  return state.cats.find((x) => x.id === id) || { id, icon: "layers", hue: 285, name: t("cat.other") };
}
export const allCats = () => [...CATEGORIES.map((c) => catOf(c.id)), ...state.cats];
export const hueOf = (c) => c.hue ?? catOf(c.cat).hue;
export const isPremium = () => state.settings.premium;
export const ownsPack = (id) => isPremium() || state.settings.packs.includes(id);

/** Premium gerektiren özellik: yoksa tanıtım penceresi açar ve false döner. */
export function needPremium(why) {
  if (isPremium()) return true;
  sheet(t("premium"), html`<div class="premium-pop"><span class="blob">${icon("crown")}</span><p>${why}</p><p class="muted">${t("premium.demoNote")}</p><button class="btn full" data-act="premiumOn">${t("premium.try")}</button></div>`);
  return false;
}
on({ premiumOn: async () => { await saveSettings({ premium: true }); closeSheet(); toast(t("premium.on")); render(); } });

export function canAdd(n = 1) {
  if (isPremium() || state.cards.filter((c) => !c.archived).length + n <= CONFIG.free.cards) return true;
  return needPremium(t("premium.limit", { n: CONFIG.free.cards }));
}
/** Kategori veya paket şablonundan kart üretir (kaydetmez). */
export function fromTemplate(tpl, extra = {}) {
  const c = normalizeCard({ cat: tpl.cat || tpl.id, title: tx(tpl.title), repeat: tpl.repeat || "", phases: (tpl.p || [[], [], []]).map((l) => ({ tasks: l.map((x) => task(tx(x))) })),
    plans: (tpl.plans || []).map((x) => ({ id: uid(), title: tx(x) })) });
  return Object.assign(c, extra);
}
export async function addCard(c, open = true) {
  await saveCard(c); navigator.storage?.persist?.().catch?.(() => {});
  if (open) go("#/card/" + c.id);
}
export const packTemplates = () => PACKS.filter((p) => ownsPack(p.id)).flatMap((p) => p.cards.map((c, i) => ({ ...c, key: p.id + ":" + i })));

export const strip = (c) => {
  const p = progress(c);
  return html`<span class="strip" role="img" aria-label="${t("progress", { n: p.pct })}">${p.per.map((x, i) => html`<i class="${i === c.phase && !c.doneAt ? "now" : ""}"><b style="width:${x.total ? (x.done / x.total) * 100 : 0}%"></b></i>`)}</span>`;
};
export function cardTile(c) {
  const k = catOf(c.cat), i = c.plans.findIndex((p) => p === activePlan(c)), p = progress(c);
  return html`<article class="lc" style="--c:${hueOf(c)}">
    <a href="#/card/${c.id}" data-k="c-${c.id}">
      ${c.cover ? photo(c.cover, "", "lc-img") : ""}
      <span class="lc-top">${icon(k.icon, "big")}${i > 0 ? html`<span class="stamp" title="${t("plan.active")}">${planLetter(i)}</span>` : ""}${c.event?.demo ? html`<span class="demo">DEMO</span>` : ""}</span>
      <strong>${c.title || t("untitled")}</strong>
      <span class="lc-meta">${c.doneAt ? html`${icon("check")}${t("done")}` : c.repeat ? html`${icon("repeat")}${t("repeat." + c.repeat)}` : c.date ? html`${icon("calendar")}${dateText(c.date, c.time)}` : k.name}</span>
      <span class="lc-foot">${strip(c)}<small>${p.done}/${p.total}</small></span>
    </a>
    <button class="fav" data-act="favCard" data-id="${c.id}" aria-pressed="${c.fav}" aria-label="${t("fav")}">${icon("heart")}</button>
  </article>`;
}
on({ favCard: async (el) => { const c = state.cards.find((x) => x.id === el.dataset.id); c.fav = !c.fav; await saveCard(c); render(); } });

export const empty = (ic, text, btn) => html`<div class="empty">${icon(ic, "big")}<p>${text}</p>${btn || ""}</div>`;
export const seg = (name, opts, val, attr = "act") => html`<div class="seg" role="group">${opts.map(([v, l]) => html`<button type="button" data-${attr}="${name}" data-v="${v}" data-k="${name}-${v}" aria-pressed="${String(v) === String(val)}">${l}</button>`)}</div>`;
export const chip = (name, v, label, active, extra = "") => html`<button type="button" class="chip" data-act="${name}" data-v="${v}" data-k="${name}-${v}" aria-pressed="${active}" style="${extra}">${label}</button>`;
export const kmText = (k) => (k == null ? t("ev.noDist") : k < 10 ? `${k.toFixed(1).replace(".", t("dec"))} km` : `${Math.round(k)} km`);
export const priceText = (e) => e.free === true ? t("ev.free") : e.priceMin != null ? money(e.priceMin, e.currency) + (e.priceMax > e.priceMin ? " – " + money(e.priceMax, e.currency) : "") : e.free === false ? t("ev.paid") : t("ev.noPrice");
export const ageText = (e) => e.ageMin == null && e.ageMax == null ? t("ev.noAge") : e.ageMax == null ? (e.ageMin ? `${e.ageMin}+` : t("ev.allAges")) : `${e.ageMin ?? 0}–${e.ageMax}`;
export const eventWhen = (e) => dateText(e.start.slice(0, 10), e.allDay ? "" : e.start.slice(11, 16)) + (e.end && e.end.slice(0, 10) > e.start.slice(0, 10) ? " – " + dateText(e.end.slice(0, 10)) : "");

/** Etkinlikten düzenlenebilir LifeCard. */
export function eventCard(e) {
  const c = fromTemplate(CATEGORIES.find((x) => x.id === "event"));
  const now = stamp(), start = e.start.slice(0, 10) < now.slice(0, 10) ? now.slice(0, 10) : e.start.slice(0, 10);
  if (e.free === true) c.phases[0].tasks[0].text = t("ev.taskFree");
  const day = toDate(e.start); day.setDate(day.getDate() - 1); if (e.allDay || e.start.length <= 10) day.setHours(10);
  Object.assign(c, { title: e.title, date: start, endDate: e.end && e.end.slice(0, 10) > start ? e.end.slice(0, 10) : "", time: e.allDay ? "" : e.start.slice(11, 16), place: [e.venue, e.address, e.city].filter(Boolean).join(", "),
    note: [e.demo ? t("ev.demoNote") : "", e.desc].filter(Boolean).join("\n\n"), links: e.url ? [{ id: uid(), title: t("ev.official"), url: e.url }] : [],
    reminders: stamp(day) > now ? [{ id: uid(), at: stamp(day), fired: false }] : [], event: { id: e.id, demo: e.demo, url: e.url, lat: e.lat, lng: e.lng } });
  return normalizeCard(c);
}

/** Android uygulamasında takvimi açar, tarayıcıda .ics indirir. */
export function toCalendar(e, name) {
  if (native && nativeCalendar(e)) return;
  download(name + ".ics", ics(e), "text/calendar");
}
