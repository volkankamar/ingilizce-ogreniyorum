import { html } from "../html.js";
import { icon } from "../icons.js";
import { t, tx, money } from "../i18n.js";
import { state, saveSettings } from "../store.js";
import { on, render, sheet, closeSheet, toast, go } from "../ui.js";
import { PACKS } from "../templates.js";
import { catOf, isPremium, ownsPack, canAdd, addCard, fromTemplate } from "./parts.js";

const FREE = ["basic", "limited", "search", "planner"], PREM = ["unlimited", "packs", "filters", "themes", "pdf", "noads", "sync"];
export function store() {
  return html`<div class="page-h"><h1>${t("nav.store")}</h1></div><div class="note-bar warn">${icon("info")}<span>${t("store.demo")}</span></div>
  <div class="packs">${PACKS.map((p) => html`<button class="pack" data-act="packOpen" data-v="${p.id}" data-k="pk-${p.id}" style="--c:${p.hue}"><span class="stack"><i></i><i></i><i>${icon(p.icon, "big")}</i></span><strong>${p.name}</strong><span>${tx(p.desc)}</span><span class="pr">${ownsPack(p.id) ? html`${icon("check")}${t("store.owned")}` : html`<b>${money(p.price, "USD")}</b>`}<small>${t("nCards", { n: p.cards.length })}</small></span></button>`)}</div>
  <section class="prem"><div><h2>${icon("crown")}LifeCards Premium</h2><ul>${PREM.map((k) => html`<li>${icon(k === "sync" ? "clock" : "check")}${t("pr." + k)}</li>`)}</ul><button class="btn" data-act="${isPremium() ? "premiumOff" : "premiumOn"}">${t(isPremium() ? "premium.turnOff" : "premium.try")}</button><p class="small">${t("premium.demoNote")}</p></div><div><h2>${t("store.free")}</h2><ul>${FREE.map((k) => html`<li>${icon("check")}${t("fr." + k)}</li>`)}</ul></div></section>`;
}
const packSheet = (p) => sheet(p.name, html`<p>${tx(p.desc)}</p><div class="pv">${p.cards.map((c) => { const k = catOf(c.cat); return html`<article style="--c:${k.hue}"><h3>${icon(k.icon)}${tx(c.title)}</h3>${c.p.map((l, i) => html`<div><b>${t("phase." + i)}</b><ul>${l.map((x) => html`<li>${tx(x)}</li>`)}</ul></div>`)}${c.plans.length ? html`<div><b>${t("plans")}</b><ul>${c.plans.map((x, i) => html`<li>${"ABC"[i]} · ${tx(x)}</li>`)}</ul></div>` : ""}</article>`; })}</div>${ownsPack(p.id) ? html`<button class="btn full" data-act="packAdd" data-v="${p.id}">${icon("plus")}${t("store.addAll", { n: p.cards.length })}</button>` : html`<button class="btn full" data-act="packBuy" data-v="${p.id}">${t("store.get", { m: money(p.price, "USD") })}</button><p class="muted small">${t("store.noPay")}</p>`}`, { wide: true });
const get = (el) => PACKS.find((p) => p.id === el.dataset.v);
on({
  packOpen: (el) => packSheet(get(el)),
  packBuy: async (el) => { await saveSettings({ packs: [...new Set([...state.settings.packs, el.dataset.v])] }); render(); packSheet(get(el)); toast(t("store.got")); },
  packAdd: async (el) => { const p = get(el); if (!canAdd(p.cards.length)) return; for (const c of p.cards) await addCard(fromTemplate(c), false); closeSheet(); go("#/cards"); toast(t("store.added", { n: p.cards.length })); },
  premiumOff: async () => { await saveSettings({ premium: false, theme: ["lavender", "mint"].includes(state.settings.theme) ? state.settings.theme : "lavender" }); render(); },
});
