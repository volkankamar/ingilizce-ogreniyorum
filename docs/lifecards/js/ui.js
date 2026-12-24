// Ortak arayüz altyapısı: eylem kaydı, yeniden çizim, pencere (sheet), bildirim balonu, dosya indirme.
import { html, raw } from "./html.js";
import { icon } from "./icons.js";
import { t } from "./i18n.js";
import { native, nativeSave } from "./native.js";
import { addPhoto, getPhoto } from "./store.js";

/** data-act (tıklama), data-ch (değişiklik), data-in (yazarken), data-submit (form) → fonksiyon */
export const actions = {};
export const on = (map) => Object.assign(actions, map);
export const $ = (s, r = document) => r.querySelector(s);
export const embedded = window.self !== window.top; // önizleme çerçevesi: indirme/konum kapalı

let renderer = () => {};
export const setRenderer = (f) => (renderer = f);
/** Ekranı yeniden çizer; odak ve imleç yerini korur (data-k ile eşlenir). */
export function render() {
  const a = document.activeElement, k = a?.dataset?.k, inSheet = !!a?.closest?.("dialog");
  let sel = null; try { sel = a?.selectionStart; } catch { /* bazı input türleri desteklemez */ }
  // Yarım kalmış "ekle" alanları yeniden çizimde silinmesin
  const typed = [...document.querySelectorAll("main form.add")].map((f) => [f.dataset.submit, f.dataset.where, [...f.elements].map((e) => e.value)]);
  const same = $("main").dataset.at === location.hash;
  renderer();
  if (same) for (const f of document.querySelectorAll("main form.add")) typed.find((x) => x[0] === f.dataset.submit && x[1] === f.dataset.where)?.[2].forEach((v, i) => { if (v && f.elements[i].tagName === "INPUT") f.elements[i].value = v; });
  if (!k) return;
  const n = $(`${inSheet ? "dialog" : "main"} [data-k="${CSS.escape(k)}"]`);
  if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); try { if (sel != null) n.setSelectionRange(sel, sel); } catch { /* yok say */ } }
}
export const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

for (const [ev, attr] of [["click", "act"], ["change", "ch"], ["input", "in"], ["submit", "submit"]])
  document.addEventListener(ev, (e) => {
    const el = e.target.closest?.(`[data-${attr}]`);
    if (!el || el.disabled) return;
    if (ev === "submit") e.preventDefault();
    const f = actions[el.dataset[attr]];
    if (!f) return console.error("Eylem yok:", el.dataset[attr]);
    Promise.resolve().then(() => f(el, e)).catch((err) => { console.error(err); toast(t("err.generic")); });
  });

export function toast(msg, undo) {
  const box = $("#toasts"), el = document.createElement("div");
  el.className = "toast"; el.textContent = msg;
  if (undo) { const b = document.createElement("button"); b.textContent = t("undo"); b.onclick = () => { el.remove(); undo(); }; el.append(b); }
  box.replaceChildren(el);
  // Açık dialog her şeyin üstünde durduğu için balonu popover katmanına taşı
  try { box.hidePopover(); } catch { /* kapalı */ } try { box.showPopover(); } catch { /* desteklenmiyor */ }
  setTimeout(() => el.remove(), undo ? 7000 : 4200);
}

let resolver = null, lastFocus = null;
export function sheet(title, body, { wide = false } = {}) {
  const d = $("#sheet");
  if (!d.open) lastFocus = document.activeElement?.dataset?.k;
  d.className = wide ? "wide" : "";
  d.innerHTML = html`<div class="sheet-in"><header><h2 id="sheet-t">${title}</h2><button class="ib" data-act="closeSheet" aria-label="${t("close")}">${icon("x")}</button></header><div class="sheet-body">${body}</div></div>`.s;
  if (!d.open) d.showModal();
  hydrate(d);
}
export const sheetOpen = () => $("#sheet").open;
export function closeSheet(v) {
  const d = $("#sheet"); if (d.open) d.close();
  const r = resolver; resolver = null; r?.(v);
  if (lastFocus) $(`main [data-k="${CSS.escape(lastFocus)}"]`)?.focus({ preventScroll: true });
}
export function initSheet() {
  const d = $("#sheet");
  d.addEventListener("click", (e) => { if (e.target === d) closeSheet(false); });
  d.addEventListener("cancel", (e) => { if (e.target === d) { e.preventDefault(); closeSheet(false); } });
}
export function confirmSheet(title, text, yes, danger = false) {
  sheet(title, html`<p>${text}</p><div class="row end"><button class="btn ghost" data-act="closeSheet">${t("cancel")}</button><button class="btn ${danger ? "danger" : ""}" data-act="confirmYes">${yes}</button></div>`);
  return new Promise((r) => (resolver = r));
}
on({ closeSheet: () => closeSheet(false), confirmYes: () => closeSheet(true) });

export function download(name, data, type) {
  if (embedded) return toast(t("err.embedded"));
  if (native) return nativeSave(name, data instanceof Blob ? data : new Blob([data], { type }));
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: u, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3e4);
}
export const fileName = (s) => (s.normalize("NFKD").replace(/ı/g, "i").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "lifecard").slice(0, 60).toLowerCase();

/** Seçilen fotoğrafı küçültüp cihaza kaydeder. */
export async function importPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await addPhoto(c.toDataURL("image/jpeg", 0.82));
  } finally { URL.revokeObjectURL(url); }
}
const photoCache = new Map();
export const photo = (id, alt = "", cls = "") => raw(html`<img class="${cls}" data-photo="${id}" alt="${alt}">`.s);
export function hydrate(root) {
  for (const el of root.querySelectorAll("img[data-photo]")) {
    const id = el.dataset.photo; el.removeAttribute("data-photo");
    if (photoCache.has(id)) { el.src = photoCache.get(id); continue; }
    getPhoto(id).then((d) => { if (!d) return el.remove(); if (photoCache.size > 40) photoCache.delete(photoCache.keys().next().value); photoCache.set(id, d); el.src = d; }).catch(() => el.remove());
  }
  for (const el of root.querySelectorAll("img[data-remote]")) el.onerror = () => el.remove();
  for (const el of root.querySelectorAll("textarea[data-grow]")) grow(el);
}
export function grow(el) { el.style.height = "auto"; el.style.height = el.scrollHeight + 2 + "px"; }
document.addEventListener("input", (e) => { if (e.target.matches?.("textarea[data-grow]")) grow(e.target); });
