import { html, safeUrl } from "../html.js";
import { icon } from "../icons.js";
import { t, dateText, money, stars } from "../i18n.js";
import { state, saveCard, deleteCard, cleanPhotos } from "../store.js";
import { on, render, sheet, closeSheet, confirmSheet, toast, go, photo, importPhoto, download, fileName, embedded, $ } from "../ui.js";
import { progress, activePlan, planLetter, spent, findTask, removeTask, task, uid, reuse, duplicate, finish, lastLesson } from "../model.js";
import { stamp } from "../dates.js";
import { catOf, allCats, hueOf, needPremium, canAdd, addCard, toCalendar } from "./parts.js";
import { directions } from "../events/links.js";
import { googleCal } from "../calendar.js";
import { native } from "../native.js";
import { huePick } from "./cards.js";

let cur = null;
const PH = ["notebook-pen", "flag", "star"];
const list = (tasks, where) => html`<ul class="tasks">${tasks.map((x) => html`<li class="task edit"><label><input type="checkbox" data-ch="tDone" data-t="${x.id}" data-k="td-${x.id}" aria-label="${x.text}"><span class="box">${icon("check")}</span></label><input class="tx" value="${x.text}" data-ch="tText" data-t="${x.id}" data-k="tt-${x.id}" aria-label="${t("task")}" maxlength="500"><button class="ib sm" data-act="tDel" data-t="${x.id}" aria-label="${t("delete")}: ${x.text}">${icon("x")}</button></li>`)}</ul>
  <form class="add" data-submit="tAdd" data-where="${where}"><input name="v" placeholder="${t("addTask")}" aria-label="${t("addTask")}" maxlength="500" data-k="add-${where}" autocomplete="off" enterkeyhint="done"><button class="ib" aria-label="${t("add")}">${icon("plus")}</button></form>`;
const photos = (c) => html`<section class="blk"><h2>${icon("image")}${t("photos")}</h2><div class="photos ${c.cat === "vision" ? "board" : ""}">${c.photos.map((id, i) => html`<button data-act="phOpen" data-v="${id}" aria-label="${t("photo")} ${i + 1}">${photo(id)}</button>`)}<label class="ph-add">${icon("plus")}<span>${t("addPhoto")}</span><input type="file" accept="image/*" multiple data-ch="phAdd" data-k="phAdd"></label></div></section>`;

export function card(id) {
  const c = (cur = state.cards.find((x) => x.id === id));
  if (!c) return html`<div class="empty">${icon("layers", "big")}<p>${t("notFound")}</p><a class="btn" href="#/cards">${t("nav.cards")}</a></div>`;
  const k = catOf(c.cat), pr = progress(c), ap = activePlan(c), ph = c.phase, tip = lastLesson(c);
  return html`<div class="cardpage" style="--c:${hueOf(c)}">
  <section class="hero ${c.cover ? "has-img" : ""}">${c.cover ? photo(c.cover, "", "hero-img") : ""}
    <div class="hero-bar"><button class="ib" data-act="back" aria-label="${t("back")}">${icon("chevron-left")}</button><button class="cat" data-act="look" data-k="look">${icon(k.icon)}${k.name}</button><span class="sp"></span><button class="ib fav2" data-act="cFav" data-k="cFav" aria-pressed="${c.fav}" aria-label="${t("fav")}">${icon("heart")}</button><button class="ib" data-act="menu" data-k="menu" aria-label="${t("menu")}">${icon("sliders-horizontal")}</button></div>
    ${c.event?.demo ? html`<span class="demo">DEMO</span>` : ""}
    <textarea id="title" class="title" rows="1" data-grow data-in="cTitle" data-k="title" placeholder="${t("titlePh")}" aria-label="${t("title")}" maxlength="200">${c.title}</textarea>
    <div class="facts"><button data-act="when" data-k="when">${icon("calendar")}${c.date ? dateText(c.date, c.time) + (c.endDate ? " – " + dateText(c.endDate) : "") : c.repeat ? t("repeat." + c.repeat) : t("addDate")}</button><button data-act="when" data-k="when2">${icon("map-pin")}${c.place || t("addPlace")}</button>${c.reminders.some((r) => !r.fired) ? html`<button data-act="when" data-k="when3">${icon("bell")}${c.reminders.filter((r) => !r.fired).length}</button>` : ""}</div>
  </section>
  ${c.archived ? html`<div class="note-bar">${icon("archive")}<span>${t("isArchived")}</span><button class="btn sm" data-act="cArchive">${t("unarchive")}</button></div>` : c.doneAt ? html`<div class="note-bar">${icon("check")}<span>${t("isDone")}</span><button class="btn sm" data-act="cReuse">${icon("rotate-ccw")}${t("reuse")}</button></div>` : ""}
  <div class="phases" role="tablist" aria-label="${t("phases")}">${[0, 1, 2].map((i) => html`<button role="tab" id="ptab-${i}" aria-selected="${i === ph}" aria-controls="ppanel" tabindex="${i === ph ? 0 : -1}" data-act="phase" data-v="${i}" data-k="ph-${i}">${icon(PH[i])}<span>${t("phase." + i)}</span><small>${pr.per[i].total ? `${pr.per[i].done}/${pr.per[i].total}` : ""}</small><i><b style="width:${pr.per[i].total ? (pr.per[i].done / pr.per[i].total) * 100 : 0}%"></b></i></button>`)}</div>
  <div class="cols"><div class="main-col" role="tabpanel" id="ppanel" aria-labelledby="ptab-${ph}">
    ${ph === 0 && tip ? html`<div class="tip big">${icon("lightbulb")}<div><strong>${t("lastTime")}</strong><p>${tip.next}</p></div></div>` : ""}
    <section class="blk"><h2>${icon("check")}${t("todo." + ph)}</h2>${list(c.phases[ph].tasks, ph)}
      ${ph === 1 && ap?.tasks.length ? html`<h3 class="sub">${planLetter(c.plans.indexOf(ap))} · ${ap.title}</h3>${list(ap.tasks, "plan")}` : ""}</section>
    ${ph === 1 ? expenses(c) : ""}
    ${ph === 2 ? html`<section class="blk"><h2>${icon("star")}${t("rate")}</h2><div class="rate" role="radiogroup" aria-label="${t("rate")}">${[1, 2, 3, 4, 5].map((n) => html`<button role="radio" aria-checked="${n === c.rating}" class="${n <= c.rating ? "on" : ""}" data-act="rate" data-v="${n}" data-k="r-${n}" aria-label="${n}/5">${icon("star")}</button>`)}</div>
      ${["best", "review", "next"].map((f) => html`<label class="fld">${t("exp." + f)}<textarea rows="2" data-grow data-in="cField" data-f="${f}" data-k="f-${f}" placeholder="${t("exp." + f + "Ph")}">${c[f]}</textarea></label>`)}</section>` : ""}
    ${ph > 0 || c.photos.length || c.cat === "vision" ? photos(c) : ""}
    <div class="row next">${c.doneAt ? "" : ph < 2 ? html`<button class="btn" data-act="phase" data-v="${ph + 1}">${t("toPhase." + (ph + 1))}${icon("chevron-right")}</button>` : html`<button class="btn" data-act="cFinish">${icon("check")}${t("finish")}</button>`}</div>
  </div><div class="side-col">
    <section class="blk plans"><h2>${icon("shuffle")}${t("plans")}</h2>${c.plans.length ? html`<div class="pl" role="radiogroup" aria-label="${t("plans")}">${c.plans.map((p, i) => html`<div class="${p === ap ? "on" : ""}"><button class="pick" role="radio" aria-checked="${p === ap}" data-act="plan" data-v="${p.id}" data-k="p-${p.id}"><b>${planLetter(i)}</b><span>${p.title || t("untitled")}${p === ap ? html`<small>${t("plan.active")}</small>` : ""}</span></button><button class="ib sm" data-act="planEdit" data-v="${p.id}" aria-label="${t("edit")}: ${p.title}">${icon("pencil")}</button></div>`)}</div>${ap?.note ? html`<p class="pre muted">${ap.note}</p>` : ""}` : html`<p class="muted">${t("plan.hint")}</p>`}<button class="btn soft sm" data-act="planEdit" data-k="planAdd">${icon("plus")}${t("plan.add", { l: planLetter(c.plans.length) })}</button></section>
    <section class="blk"><h2>${icon("notebook-pen")}${t("note")}</h2><textarea class="note" rows="3" data-grow data-in="cField" data-f="note" data-k="note" placeholder="${t("notePh")}" aria-label="${t("note")}">${c.note}</textarea></section>
    <section class="blk"><h2>${icon("link")}${t("links")}</h2>${c.links.length ? html`<ul class="links">${c.links.map((l) => html`<li><a href="${l.url}" target="_blank" rel="noopener noreferrer">${icon("external-link")}<span>${l.title || l.url.replace(/^https?:\/\/(www\.)?/, "")}</span></a><button class="ib sm" data-act="lDel" data-v="${l.id}" aria-label="${t("delete")}: ${l.title || l.url}">${icon("x")}</button></li>`)}</ul>` : ""}<form class="add" data-submit="lAdd"><input name="v" inputmode="url" autocapitalize="off" placeholder="${t("addLink")}" aria-label="${t("addLink")}" data-k="lAdd"><button class="ib" aria-label="${t("add")}">${icon("plus")}</button></form></section>
    ${c.history.length ? html`<section class="blk"><h2>${icon("camera")}${t("tab.memories")}</h2><ul class="hist">${c.history.map((h) => html`<li><strong>${dateText(h.date)}</strong> ${h.rating ? stars(h.rating) : ""}${h.best ? html`<p>${h.best}</p>` : ""}</li>`)}</ul></section>` : ""}
  </div></div></div>`;
}
/** Çizimden sonra: işaret kutuları ve klavye */
export function afterCard(root) { if (cur) for (const b of root.querySelectorAll("[data-ch=tDone]")) b.checked = !!findTask(cur, b.dataset.t)?.done; }

function expenses(c) {
  const s = spent(c), over = c.budget && s > c.budget;
  return html`<section class="blk"><h2>${icon("wallet")}${t("expenses")}</h2><div class="budget"><strong class="${over ? "over" : ""}">${money(s)}</strong><label>/ <input type="number" min="0" step="any" inputmode="decimal" value="${c.budget ?? ""}" placeholder="${t("budget")}" aria-label="${t("budget")}" data-ch="budget" data-k="budget"></label></div>${c.budget ? html`<div class="bar ${over ? "over" : ""}"><b style="width:${Math.min(100, (s / c.budget) * 100)}%"></b></div>` : ""}
  ${c.expenses.length ? html`<ul class="exp">${c.expenses.map((e) => html`<li><span>${e.text}</span><b>${money(e.amount)}</b><button class="ib sm" data-act="eDel" data-v="${e.id}" aria-label="${t("delete")}: ${e.text}">${icon("x")}</button></li>`)}</ul>` : ""}
  <form class="add two" data-submit="eAdd"><input name="v" required placeholder="${t("expName")}" aria-label="${t("expName")}" data-k="eAdd"><input name="a" required type="number" min="0" step="any" inputmode="decimal" placeholder="${t("amount")}" aria-label="${t("amount")}"><button class="ib" aria-label="${t("add")}">${icon("plus")}</button></form></section>`;
}
function whenSheet() {
  const c = cur;
  sheet(t("schedule"), html`<form class="form" data-submit="whenSave"><div class="two"><label>${t("date")}<input type="date" name="date" value="${c.date}"></label><label>${t("time")}<input type="time" name="time" value="${c.time}"></label></div><div class="two"><label>${t("endDate")}<input type="date" name="endDate" value="${c.endDate}"></label><label>${t("repeat")}<select name="repeat">${["", "daily", "weekly"].map((r) => html`<option value="${r}" ${r === c.repeat ? html`selected` : ""}>${t(r ? "repeat." + r : "repeat.none")}</option>`)}</select></label></div><label>${t("place")}<input name="place" value="${c.place}" maxlength="300"></label><button class="btn full">${t("save")}</button></form>
    <h3>${icon("bell")}${t("w.reminders")}</h3>${c.reminders.length ? html`<ul class="exp">${c.reminders.map((r) => html`<li><span class="${r.fired ? "muted" : ""}">${dateText(r.at.slice(0, 10), r.at.slice(11))}</span><button class="ib sm" data-act="rDel" data-v="${r.id}" aria-label="${t("delete")}">${icon("x")}</button></li>`)}</ul>` : ""}<form class="add" data-submit="rAdd"><input type="datetime-local" name="v" required aria-label="${t("addReminder")}" min="${stamp()}"><button class="ib" aria-label="${t("addReminder")}">${icon("plus")}</button></form><p class="muted small">${t(native ? "reminderNoteApp" : "reminderNote")}</p>
    <div class="row wrap">${c.date ? html`<button class="btn soft sm" data-act="cIcs">${icon("calendar-plus")}${t("toCalendar")}</button><a class="btn soft sm" href="${googleCal(calData(c))}" target="_blank" rel="noopener noreferrer">${t("googleCal")}</a>` : ""}${c.place ? html`<a class="btn soft sm" href="${directions(c.event?.lat != null ? c.event : { place: c.place })}" target="_blank" rel="noopener noreferrer">${icon("navigation")}${t("directions")}</a>` : ""}</div>`);
}
const calData = (c) => ({ id: c.id, title: c.title || t("untitled"), start: c.date + (c.time ? "T" + c.time : ""), end: c.endDate, allDay: !c.time, place: c.place, desc: c.note, url: c.links[0]?.url, alarms: c.reminders.filter((r) => !r.fired).map((r) => r.at) });
const item = (act, ic, label, cls = "") => html`<button class="mi ${cls}" data-act="${act}">${icon(ic)}<span>${label}</span></button>`;
function planSheet(p) {
  const i = p ? cur.plans.indexOf(p) : cur.plans.length;
  sheet(t("plan.n", { l: planLetter(i) }), html`<form class="form" data-submit="planSave" data-v="${p?.id || ""}"><label>${t("plan.what")}<input name="title" required maxlength="200" value="${p?.title || ""}" placeholder="${t("plan.ph")}"></label><label>${t("note")}<textarea name="note" rows="2">${p?.note || ""}</textarea></label><label>${t("plan.tasks")}<textarea name="tasks" rows="4" placeholder="${t("plan.tasksPh")}">${(p?.tasks || []).map((x) => x.text).join("\n")}</textarea></label><div class="row end">${p ? html`<button type="button" class="btn ghost" data-act="planDel" data-v="${p.id}">${icon("trash-2")}${t("delete")}</button>` : ""}<button class="btn">${t("save")}</button></div></form>`);
}
const save = async () => { await saveCard(cur); render(); };
let timer = 0, pending = null;
const later = () => { pending = cur; clearTimeout(timer); timer = setTimeout(flush, 300); };
export function flush() { clearTimeout(timer); if (pending) { const c = pending; pending = null; if (state.cards.includes(c)) saveCard(c); } }

on({
  back: () => { flush(); history.length > 1 ? history.back() : go("#/cards"); },
  cTitle: (el) => { cur.title = el.value.replace(/\n/g, " "); later(); }, cField: (el) => { cur[el.dataset.f] = el.value; later(); },
  cFav: async () => { cur.fav = !cur.fav; await save(); },
  phase: async (el) => { cur.phase = Number(el.dataset.v); await save(); if (!el.closest(".phases")) { $(".phases").scrollIntoView({ block: "start", behavior: "smooth" }); $(`#ptab-${cur.phase}`).focus({ preventScroll: true }); } },
  tDone: async (el) => { findTask(cur, el.dataset.t).done = el.checked; await save(); },
  tText: async (el) => { const v = el.value.trim(); if (v) findTask(cur, el.dataset.t).text = v; else removeTask(cur, el.dataset.t); await save(); },
  tDel: async (el) => { const before = JSON.stringify([cur.phases, cur.plans]), c = cur; removeTask(c, el.dataset.t); await save(); toast(t("deleted"), async () => { [c.phases, c.plans] = JSON.parse(before); await saveCard(c); render(); }); },
  tAdd: async (el) => { const v = el.v.value.trim(); if (!v) return; const w = el.dataset.where; (w === "plan" ? activePlan(cur) : cur.phases[w]).tasks.push(task(v)); el.v.value = ""; await save(); },
  lAdd: async (el) => { const u = safeUrl(el.v.value); if (!u || !/\./.test(new URL(u).hostname)) return toast(t("err.link")); cur.links.push({ id: uid(), title: "", url: u }); el.reset(); await save(); },
  lDel: async (el) => { cur.links = cur.links.filter((l) => l.id !== el.dataset.v); await save(); },
  eAdd: async (el) => { const a = Number(el.a.value), v = el.v.value.trim(); if (!v || !(a >= 0)) return; cur.expenses.push({ id: uid(), text: v, amount: a }); el.reset(); await save(); },
  eDel: async (el) => { cur.expenses = cur.expenses.filter((l) => l.id !== el.dataset.v); await save(); },
  budget: async (el) => { cur.budget = el.value === "" ? null : Math.max(0, Number(el.value)); await save(); },
  rate: async (el) => { const n = Number(el.dataset.v); cur.rating = cur.rating === n ? 0 : n; await save(); },
  phAdd: async (el) => { const c = cur; let bad = 0; for (const f of [...el.files]) { try { c.photos.push(await importPhoto(f)); } catch (e) { console.warn(e); bad++; } } if (c.photos.length && !c.cover) c.cover = c.photos[0]; await saveCard(c); render(); if (bad) toast(t("err.photo")); },
  phOpen: (el) => sheet(t("photo"), html`<div class="viewer">${photo(el.dataset.v)}</div><div class="row end"><button class="btn ghost" data-act="phDel" data-v="${el.dataset.v}">${icon("trash-2")}${t("delete")}</button><button class="btn" data-act="phCover" data-v="${el.dataset.v}">${icon("image")}${cur.cover === el.dataset.v ? t("removeCover") : t("setCover")}</button></div>`, { wide: true }),
  phCover: async (el) => { cur.cover = cur.cover === el.dataset.v ? "" : el.dataset.v; closeSheet(); await save(); },
  phDel: async (el) => { const id = el.dataset.v; cur.photos = cur.photos.filter((x) => x !== id); if (cur.cover === id) cur.cover = ""; closeSheet(); await save(); await cleanPhotos(); },
  plan: async (el) => { if (cur.plan === el.dataset.v) return; cur.plan = el.dataset.v; await save(); const i = cur.plans.findIndex((p) => p.id === cur.plan); toast(t("plan.switched", { l: planLetter(i) })); },
  planEdit: (el) => planSheet(cur.plans.find((p) => p.id === el.dataset.v)),
  planSave: async (el) => {
    const title = el.elements.title.value.trim(); if (!title) return;
    let p = cur.plans.find((x) => x.id === el.dataset.v); if (!p) { p = { id: uid(), tasks: [] }; cur.plans.push(p); if (!cur.plan) cur.plan = p.id; }
    const old = [...p.tasks]; // aynı metinli görevlerin işareti korunur
    p.tasks = el.elements.tasks.value.split("\n").map((s) => s.trim()).filter(Boolean).map((s) => { const i = old.findIndex((o) => o.text === s); return i < 0 ? task(s) : old.splice(i, 1)[0]; });
    p.title = title; p.note = el.elements.note.value.trim(); closeSheet(); await save();
  },
  planDel: async (el) => { cur.plans = cur.plans.filter((p) => p.id !== el.dataset.v); if (cur.plan === el.dataset.v) cur.plan = cur.plans[0]?.id || ""; closeSheet(); await save(); },
  when: whenSheet,
  whenSave: async (el) => { const f = el.elements, d = f.date.value, e = f.endDate.value; if (e && (!d || e < d)) return toast(t("err.dates")); if (f.repeat.value !== cur.repeat) cur.rolled = ""; Object.assign(cur, { date: d, time: f.time.value, endDate: e === d ? "" : e, repeat: f.repeat.value, place: f.place.value.trim() }); closeSheet(); await save(); },
  rAdd: async (el) => { const at = el.v.value.slice(0, 16); if (at <= stamp()) return toast(t("err.past")); cur.reminders.push({ id: uid(), at, fired: false }); cur.reminders.sort((a, b) => a.at.localeCompare(b.at)); await save(); whenSheet(); native?.askNotifications(); if (!embedded && "Notification" in window && Notification.permission === "default") Notification.requestPermission(); },
  rDel: async (el) => { cur.reminders = cur.reminders.filter((r) => r.id !== el.dataset.v); await save(); whenSheet(); },
  cIcs: () => toCalendar(calData(cur), fileName(cur.title)),
  menu: () => sheet(cur.title || t("untitled"), html`<div class="menu">${item("look", "palette", t("look"))}${item("cDup", "copy", t("duplicate"))}${item("cReuse", "rotate-ccw", t("reuse"))}${item("cPdf", "file-down", t("pdf"))}${item("cArchive", cur.archived ? "archive-restore" : "archive", cur.archived ? t("unarchive") : t("archive"))}${item("cDel", "trash-2", t("delete"), "danger")}</div>`),
  look: () => sheet(t("look"), html`<span class="lab">${t("color")}</span>${huePick("cHue", hueOf(cur))}<span class="lab">${t("category")}</span><div class="chips wrap">${allCats().map((c) => html`<button class="chip" data-act="cCat" data-v="${c.id}" aria-pressed="${c.id === cur.cat}" style="--c:${c.hue}">${icon(c.icon)}${c.name}</button>`)}</div><label class="btn soft full filebtn">${icon("image")}${t("coverPhoto")}<input type="file" accept="image/*" data-ch="coverAdd"></label>`),
  cHue: async (el) => { cur.hue = Number(el.dataset.v); closeSheet(); await save(); },
  cCat: async (el) => { cur.cat = el.dataset.v; cur.hue = null; closeSheet(); await save(); },
  coverAdd: async (el) => { try { cur.cover = await importPhoto(el.files[0]); } catch { return toast(t("err.photo")); } closeSheet(); await save(); },
  cDup: async () => { if (!canAdd()) return; const n = duplicate(cur, " " + t("copySuffix")); closeSheet(); await addCard(n); toast(t("duplicated")); },
  cReuse: async () => { const c = cur; if (!(await confirmSheet(t("reuse"), t("reuseText"), t("reuse")))) return; flush(); reuse(c); await saveCard(c); render(); scrollTo(0, 0); toast(t("reused")); },
  cFinish: async () => { flush(); finish(cur); await save(); scrollTo(0, 0); toast(t("finished")); },
  cArchive: async () => { cur.archived = !cur.archived; closeSheet(); await save(); toast(cur.archived ? t("archived") : t("unarchived")); },
  cDel: async () => { const c = cur; if (!(await confirmSheet(t("delete"), t("deleteText"), t("delete"), true))) return; pending = null; await deleteCard(c); await cleanPhotos(); location.replace("#/cards"); toast(t("deleted")); },
  cPdf: async () => { if (!needPremium(t("premium.pdf"))) return; closeSheet(); if (embedded) return toast(t("err.embedded")); toast(t("pdfWait")); const { cardPdf } = await import("../pdf.js"); download(fileName(cur.title) + ".pdf", await cardPdf(cur, catOf(cur.cat))); },
});
document.addEventListener("keydown", (e) => { // aşama sekmelerinde ok tuşları
  const el = e.target.closest?.(".phases [role=tab]"); if (!el || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const n = document.getElementById("ptab-" + ((Number(el.dataset.v) + (e.key === "ArrowRight" ? 1 : 2)) % 3)); n.focus(); n.click();
});

