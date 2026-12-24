// Yakındaki gerçek mekânlar (OpenStreetMap / Overpass). Anahtar gerekmez.
// Yalnızca kullanıcı düğmeye bastığında çalışır ve sonuç oturum boyunca saklanır.
import { CONFIG } from "../config.js";
import { km } from "./filter.js";
import { safeUrl } from "../html.js";

export const KINDS = {
  museum: { icon: "landmark", hue: 80, q: ['["tourism"="museum"]'] },
  theatre: { icon: "drama", hue: 350, q: ['["amenity"="theatre"]'] },
  cinema: { icon: "clapperboard", hue: 260, q: ['["amenity"="cinema"]'] },
  gallery: { icon: "frame", hue: 320, q: ['["tourism"="gallery"]', '["amenity"="arts_centre"]'] },
  playground: { icon: "baby", hue: 60, q: ['["leisure"="playground"]'] },
  park: { icon: "trees", hue: 140, q: ['["leisure"="park"]["name"]'] },
  zoo: { icon: "paw-print", hue: 110, q: ['["tourism"~"^(zoo|aquarium|theme_park)$"]'] },
  library: { icon: "book", hue: 215, q: ['["amenity"="library"]'] },
};
const cache = new Map();
export async function findPlaces(kind, origin, radius) {
  const r = Math.min(radius, kind === "park" || kind === "playground" ? 10 : 50) * 1000;
  const at = `${r},${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}`, key = kind + at;
  if (cache.has(key)) return cache.get(key);
  if (navigator.onLine === false) throw new Error("offline");
  const q = `[out:json][timeout:20];(${KINDS[kind].q.map((s) => `nwr${s}(around:${at});`).join("")});out center tags 150;`;
  let j;
  try {
    const res = await fetch(CONFIG.overpassUrl, { method: "POST", body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(25000), credentials: "omit" });
    if (!res.ok) throw new Error(res.status);
    j = await res.json();
  } catch (e) { console.warn(e); throw new Error("source"); }
  const list = parsePlaces(j, origin);
  cache.set(key, list);
  return list;
}
export function parsePlaces(j, origin) {
  return (j.elements || []).map((e) => {
    const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    return { id: `osm-${e.type}-${e.id}`, title: t.name || "", lat, lng, km: km(origin, { lat, lng }),
      address: [t["addr:street"], t["addr:housenumber"], t["addr:district"] || t["addr:city"]].filter(Boolean).join(" "),
      hours: t.opening_hours || "", fee: t.fee === "no" ? "free" : t.fee === "yes" ? "paid" : "", url: safeUrl(t.website || t["contact:website"]),
      osm: `https://www.openstreetmap.org/${e.type}/${e.id}` };
  }).filter((p) => p.km != null).sort((a, b) => a.km - b.km);
}
