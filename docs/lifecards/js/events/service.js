// Etkinlik kaynağı bağlantısı. Uygulama tek bir ortak biçim bilir; yeni sağlayıcılar
// sunucudaki worker'a eklenir (lifecards/worker/worker.js), burada değişiklik gerekmez.
import { CONFIG } from "../config.js";
import { state } from "../store.js";
import { safeUrl } from "../html.js";
import { stamp } from "../dates.js";
import { demoEvents } from "./demo.js";

export const eventsUrl = () => state.settings.eventsUrl || CONFIG.eventsUrl;
export const isLiveSource = () => !!eventsUrl();
const num = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const bool = (v) => (typeof v === "boolean" ? v : null);
const txt = (v, n = 300) => (typeof v === "string" ? v.slice(0, n) : "");
const when = (v) => (typeof v === "string" && /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?/.test(v) ? v.slice(0, v[10] === "T" ? 16 : 10) : "");

/** Kaynaktan gelen kaydı doğrular. Bilinmeyen alan null kalır; asla tahmin edilmez. */
export function normalizeEvent(e) {
  const start = when(e?.start);
  if (!start || !e.title) return null;
  return {
    id: txt(String(e.id || `${e.title}-${start}`), 200), provider: txt(e.provider, 80), demo: e.demo === true,
    title: txt(e.title), desc: txt(e.desc, 1500), cats: (Array.isArray(e.cats) ? e.cats : []).filter((c) => typeof c === "string"),
    start, end: when(e.end), allDay: start.length === 10 || e.allDay === true,
    venue: txt(e.venue), address: txt(e.address), city: txt(e.city, 80), lat: num(e.lat), lng: num(e.lng),
    priceMin: num(e.priceMin), priceMax: num(e.priceMax), currency: /^[A-Z]{3}$/.test(e.currency) ? e.currency : "", free: bool(e.free),
    ageMin: num(e.ageMin), ageMax: num(e.ageMax), indoor: bool(e.indoor), family: bool(e.family), municipal: e.municipal === true,
    url: safeUrl(e.url), image: safeUrl(e.image), updatedAt: when(e.updatedAt),
  };
}
let cache = { key: "", at: 0, data: null };
/** Hata kodları: "offline" | "source" */
export async function fetchLive(origin, radius) {
  const u = new URL(eventsUrl(), location.href);
  // Konum yalnızca bu sorguda, ~100 m hassasiyetle yuvarlanarak gönderilir.
  u.searchParams.set("lat", origin.lat.toFixed(3)); u.searchParams.set("lng", origin.lng.toFixed(3));
  u.searchParams.set("radius", radius);
  if (origin.city) u.searchParams.set("city", origin.city);
  if (cache.key === u.href && Date.now() - cache.at < 10 * 6e4) return cache.data;
  if (navigator.onLine === false) throw new Error("offline");
  let j;
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(20000), credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) throw new Error(r.status);
    j = await r.json();
  } catch (e) { console.warn(e); throw new Error("source"); }
  const list = Array.isArray(j) ? j : Array.isArray(j?.events) ? j.events : null;
  if (!list) throw new Error("source");
  const seen = new Set();
  const data = { events: list.map(normalizeEvent).filter((e) => e && !seen.has(e.id) && seen.add(e.id)), warnings: Array.isArray(j.warnings) ? j.warnings.map((w) => txt(w, 120)) : [] };
  cache = { key: u.href, at: Date.now(), data };
  return data;
}
export const fetchDemo = (origin, lang) => ({ events: demoEvents(origin, lang, stamp()).map(normalizeEvent), warnings: [] });
