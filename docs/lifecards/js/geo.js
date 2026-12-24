// Konum: yalnızca kullanıcı isteyince, tek seferlik. Arka planda izleme (watchPosition) yoktur.
// Cihaz konumu diske yazılmaz; yalnızca açık oturumda bellekte durur.
import { state, saveSettings } from "./store.js";
import { km } from "./events/filter.js";

let gps = null, cities = null;
export async function loadCities() {
  if (!cities) { const r = await fetch("./data/cities.json"); if (!r.ok) throw new Error("cities"); cities = await r.json(); }
  return cities;
}
export const place = () => gps || state.settings.place;
function nearest(p) {
  let best = null;
  for (const [country, list] of Object.entries(cities || {})) for (const [name, lat, lng, ds] of list) {
    const d = km(p, { lat, lng });
    if (!best || d < best.d) best = { d, city: name, district: "", country };
    for (const [dn, a, b] of ds || []) { const x = km(p, { lat: a, lng: b }); if (x < best.d) best = { d: x, city: name, district: dn, country }; }
  }
  return best;
}
/** Hata kodları: "denied" | "unavailable" */
export async function locate() {
  if (!navigator.geolocation) throw new Error("unavailable");
  const pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, (e) => no(new Error(e.code === 1 ? "denied" : "unavailable")), { timeout: 12000, maximumAge: 3e5 }));
  const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
  await loadCities().catch(() => {});
  const n = nearest(p);
  gps = { ...p, gps: true, city: n?.city || "", district: n?.district || "", country: n?.country || "TR" };
  return gps;
}
export async function choose(country, city, district = "") {
  const c = (await loadCities())[country]?.find((x) => x[0] === city);
  if (!c) return null;
  const d = c[3]?.find((x) => x[0] === district) || c;
  gps = null;
  const p = { country, city, district: d === c ? "" : district, lat: d[1], lng: d[2] };
  await saveSettings({ place: p });
  return p;
}
export const forget = () => { gps = null; return saveSettings({ place: null }); };
