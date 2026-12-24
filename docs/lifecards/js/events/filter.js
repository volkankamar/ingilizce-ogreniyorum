// Etkinlik süzme, sıralama ve hafta sonu planlama. Saf fonksiyonlar.
import { rangeOf, addDays, stamp, toDate } from "../dates.js";

/** İki nokta arası kuş uçuşu mesafe (km). */
export function km(a, b) {
  if (!a || !b || a.lat == null || b.lat == null || a.lng == null || b.lng == null) return null;
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const RADII = [1, 3, 5, 10, 25, 50, 100];
export const AGES = [[0, 3], [4, 6], [7, 9], [10, 12], [13, 17]];
export const CATS = [
  ["kids", "baby", 60], ["family", "users", 25], ["concert", "music", 285], ["theatre", "drama", 350], ["cinema", "clapperboard", 260],
  ["festival", "party-popper", 40], ["exhibition", "frame", 320], ["museum", "landmark", 80], ["workshop", "hammer", 20], ["sport", "trophy", 145],
  ["education", "graduation-cap", 215], ["nature", "trees", 135], ["free", "badge-percent", 165], ["municipal", "building-2", 200], ["weekend", "sun", 95],
];
export const DEFAULT_FILTER = { cats: [], when: "any", from: "", to: "", price: "any", maxBudget: "", ages: [], family: false, place: "any", radius: 25, unknown: false, sort: "near" };

const isWeekend = (e) => {
  const end = (e.end || e.start).slice(0, 10);
  for (let d = e.start.slice(0, 10), i = 0; d <= end && i < 7; d = addDays(d, 1), i++) if ([0, 6].includes(toDate(d).getDay())) return true;
  return false;
};
const inCat = (e, c) => (c === "free" ? e.free === true : c === "municipal" ? !!e.municipal : c === "weekend" ? isWeekend(e) : e.cats.includes(c));
const hasAge = (e) => e.ageMin != null || e.ageMax != null;
export const ageOverlap = (e, [a, b]) => (e.ageMin ?? 0) <= b && (e.ageMax ?? 99) >= a;
const over = (e, now) => (e.end ? e.end < now : e.start.length > 10 && !e.allDay ? stamp(new Date(toDate(e.start).getTime() + 3 * 36e5)) < now : e.start.slice(0, 10) < now.slice(0, 10));

/**
 * @returns {{items: object[], hidden: number}} hidden: yalnızca kaynakta bilgi eksik olduğu için gizlenenler.
 */
export function filterEvents(events, f, origin, now = stamp(), currency = "TRY") {
  const [a, b] = rangeOf(f.when, now.slice(0, 10), f.from, f.to);
  const max = f.maxBudget === "" || f.maxBudget == null ? null : Number(f.maxBudget);
  const items = [];
  let hidden = 0;
  for (const e of events) {
    if (over(e, now)) continue;
    const s = e.start.slice(0, 10), z = (e.end || e.start).slice(0, 10);
    if (z < a || s > b) continue;
    if (f.cats.length && !f.cats.some((c) => inCat(e, c))) continue;
    const d = km(origin, e);
    if (d != null && d > f.radius) continue;
    let missing = false;
    if (f.price !== "any") { if (e.free == null) missing = true; else if (e.free !== (f.price === "free")) continue; }
    if (max != null && e.free !== true) { if (e.priceMin == null || e.currency !== currency) missing = true; else if (e.priceMin > max) continue; }
    if (f.ages.length) { if (!hasAge(e)) missing = true; else if (!f.ages.some((g) => ageOverlap(e, g))) continue; }
    if (f.family) { if (e.family == null && !e.cats.includes("family") && !e.cats.includes("kids")) missing = true; else if (e.family === false) continue; }
    if (f.place !== "any") { if (e.indoor == null) missing = true; else if (e.indoor !== (f.place === "in")) continue; }
    if (missing && !f.unknown) { hidden++; continue; }
    items.push({ ...e, km: d, missing });
  }
  const far = (x) => (x.km == null ? Infinity : x.km);
  items.sort(f.sort === "date" ? (x, y) => x.start.localeCompare(y.start) || far(x) - far(y)
    : (x, y) => (far(x) === far(y) ? x.start.localeCompare(y.start) : far(x) - far(y)));
  return { items, hidden };
}

const SLOTS = { morning: [0, 12], afternoon: [12, 18], evening: [18, 24] };
/** Hafta sonu alternatifleri. o: {adults, kids, ages, budget, radius, interests, slots, place} */
export function planWeekend(events, o, origin, now = stamp(), currency = "TRY") {
  const people = Number(o.adults) + Number(o.kids);
  const { items } = filterEvents(events, { ...DEFAULT_FILTER, when: "weekend", radius: o.radius, place: o.place, unknown: true }, origin, now, currency);
  const max = o.budget === "" || o.budget == null ? null : Number(o.budget);
  const [satDay, sunDay] = rangeOf("weekend", now.slice(0, 10));
  const out = [];
  for (const e of items) {
    const timed = e.start.length > 10 && !e.allDay, h = timed ? Number(e.start.slice(11, 13)) : null;
    const multi = e.end && e.end.slice(0, 10) > e.start.slice(0, 10);
    if (o.slots.length && h != null && !multi && !o.slots.some((s) => h >= SLOTS[s][0] && h < SLOTS[s][1])) continue;
    if (o.kids > 0 && o.ages.length && hasAge(e) && !o.ages.every((g) => ageOverlap(e, g))) continue;
    const cost = e.free === true ? 0 : e.priceMin != null && e.currency === currency ? e.priceMin * people : null;
    if (max != null && cost != null && cost > max) continue;
    const match = o.interests.filter((c) => inCat(e, c)).length;
    const ageOk = o.kids > 0 && o.ages.length > 0 && hasAge(e);
    const score = match * 4 + (ageOk ? 3 : 0) + (o.kids > 0 && (e.cats.includes("kids") || e.cats.includes("family")) ? 2 : 0)
      + (cost === 0 ? 1 : cost == null ? -1 : 0) - (e.km == null ? 1 : (e.km / o.radius) * 2);
    const day = e.start.slice(0, 10) < satDay ? satDay : e.start.slice(0, 10) > sunDay ? sunDay : e.start.slice(0, 10);
    out.push({ ...e, cost, score, match, ageOk, ageUnknown: o.kids > 0 && !hasAge(e), day });
  }
  return out.sort((x, y) => y.score - x.score || (x.km ?? 1e9) - (y.km ?? 1e9));
}
