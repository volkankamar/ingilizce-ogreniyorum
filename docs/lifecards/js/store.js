// Cihazdaki veri deposu (IndexedDB). Hiçbir kişisel veri sunucuya gönderilmez.
import { normalizeCard, uid } from "./model.js";
import { stamp } from "./dates.js";
import { safeUrl } from "./html.js";

export const DEFAULTS = {
  lang: "", mode: "auto", theme: "lavender", name: "", currency: "TRY", premium: false, packs: [], onboarded: false,
  home: ["today", "cards", "events", "discover", "reminders", "favs", "tasks", "create"], homeOff: [],
  place: null, eventsUrl: "", osmOk: false,
};
export const state = { cards: [], cats: [], favEvents: [], settings: { ...DEFAULTS }, persistent: true };

let db = null;
const mem = { cards: new Map(), photos: new Map(), kv: new Map() };
const wrap = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function open() {
  return new Promise((ok, no) => {
    const r = indexedDB.open("lifecards", 1);
    r.onupgradeneeded = () => ["cards", "photos", "kv"].forEach((s) => r.result.createObjectStore(s));
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("blocked"));
  });
}
const put = async (s, k, v) => {
  if (!db) return void mem[s].set(k, v);
  const tx = db.transaction(s, "readwrite");
  tx.objectStore(s).put(v, k);
  await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error || new Error("abort")); });
};
const del = async (s, k) => (db ? wrap(db.transaction(s, "readwrite").objectStore(s).delete(k)) : void mem[s].delete(k));
const get = async (s, k) => (db ? wrap(db.transaction(s).objectStore(s).get(k)) : mem[s].get(k));
const all = async (s) => (db ? wrap(db.transaction(s).objectStore(s).getAll()) : [...mem[s].values()]);
const keys = async (s) => (db ? wrap(db.transaction(s).objectStore(s).getAllKeys()) : [...mem[s].keys()]);

let onError = () => {};
export const onSaveError = (f) => (onError = f);
const guard = (p) => p.catch((e) => { console.error(e); onError(e); throw e; });

export async function init() {
  try { db = await open(); } catch (e) { console.warn("IndexedDB yok, bellek kullanılıyor", e); state.persistent = false; }
  state.cards = (await all("cards")).map(normalizeCard);
  Object.assign(state.settings, await get("kv", "settings"));
  state.cats = (await get("kv", "cats")) || [];
  state.favEvents = (await get("kv", "favEvents")) || [];
}
const plain = (o) => JSON.parse(JSON.stringify(o));
export function saveCard(c) {
  c.updatedAt = stamp();
  if (!state.cards.includes(c)) state.cards.push(c);
  return guard(put("cards", c.id, plain(c))).catch(() => {});
}
export async function deleteCard(c) {
  state.cards = state.cards.filter((x) => x !== c);
  await guard(del("cards", c.id)).catch(() => {});
}
export const saveSettings = (patch = {}) => { Object.assign(state.settings, patch); return guard(put("kv", "settings", plain(state.settings))).catch(() => {}); };
export const saveCats = () => guard(put("kv", "cats", plain(state.cats))).catch(() => {});
export const saveFavEvents = () => guard(put("kv", "favEvents", plain(state.favEvents))).catch(() => {});
export const getPhoto = (id) => get("photos", id);
export async function addPhoto(dataUrl) { const id = uid(); await guard(put("photos", id, dataUrl)); return id; }

const usedPhotos = () => new Set(state.cards.flatMap((c) => [c.cover, ...c.photos, ...c.history.flatMap((h) => h.photos)]).filter(Boolean));
/** Artık hiçbir kartın kullanmadığı fotoğrafları siler. */
export async function cleanPhotos() {
  const used = usedPhotos();
  for (const k of await keys("photos")) if (!used.has(k)) await del("photos", k);
}

// ── Yedekleme ────────────────────────────────────────────────
const b64 = (buf) => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFrom(pass, salt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function exportBackup(pass = "") {
  const photos = {};
  for (const id of usedPhotos()) { const p = await getPhoto(id); if (p) photos[id] = p; }
  const { premium, packs, ...settings } = state.settings;
  const body = JSON.stringify({ app: "lifecards", v: 1, at: stamp(), cards: state.cards, cats: state.cats, favEvents: state.favEvents, settings, photos });
  if (!pass) return body;
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(pass, salt), new TextEncoder().encode(body));
  return JSON.stringify({ app: "lifecards", v: 1, enc: true, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
/** Hata kodları: "format" | "password" */
export async function readBackup(text, pass = "") {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error("format"); }
  if (o?.app !== "lifecards") throw new Error("format");
  if (o.enc) {
    if (!pass) throw new Error("password");
    try {
      const d = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, await keyFrom(pass, unb64(o.salt)), unb64(o.data));
      o = JSON.parse(new TextDecoder().decode(d));
    } catch { throw new Error("password"); }
  }
  if (!Array.isArray(o.cards)) throw new Error("format");
  return o;
}
export const cleanCat = (c) => ({ id: String(c?.id || uid()).slice(0, 60), name: String(c?.name || "?").slice(0, 60), icon: String(c?.icon || "layers").slice(0, 40), hue: Number(c?.hue) || 0 });
/** Yedeği mevcut verilerle birleştirir; aynı kimlikli kartlarda yedekteki sürüm geçerli olur. */
export async function restore(o) {
  for (const [id, p] of Object.entries(o.photos || {}))
    if (typeof p === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)) await guard(put("photos", id, p));
  for (const c of o.cards.map(normalizeCard)) {
    state.cards = state.cards.filter((x) => x.id !== c.id);
    state.cards.push(c);
    await guard(put("cards", c.id, plain(c)));
  }
  for (const c of (Array.isArray(o.cats) ? o.cats : []).map(cleanCat)) if (!state.cats.some((x) => x.id === c.id)) state.cats.push(c);
  for (const e of Array.isArray(o.favEvents) ? o.favEvents : []) if (e?.id && !state.favEvents.some((x) => x.id === e.id)) state.favEvents.push({ ...e, url: safeUrl(e.url), image: safeUrl(e.image) });
  const s = o.settings || {}, keep = {};
  if (["tr", "en"].includes(s.lang)) keep.lang = s.lang;
  if (["auto", "light", "dark"].includes(s.mode)) keep.mode = s.mode;
  if (typeof s.name === "string") keep.name = s.name.slice(0, 60);
  if (/^[A-Z]{3}$/.test(s.currency)) keep.currency = s.currency;
  for (const k of ["home", "homeOff"]) if (Array.isArray(s[k])) keep[k] = s[k].filter((x) => DEFAULTS.home.includes(x));
  if (keep.home) keep.home = [...new Set([...keep.home, ...DEFAULTS.home])];
  await saveCats(); await saveFavEvents(); await saveSettings(keep);
  return o.cards.length;
}
export async function wipe() {
  for (const s of ["cards", "photos", "kv"]) for (const k of await keys(s)) await del(s, k);
  Object.assign(state, { cards: [], cats: [], favEvents: [], settings: { ...DEFAULTS, home: [...DEFAULTS.home], homeOff: [] } });
}
