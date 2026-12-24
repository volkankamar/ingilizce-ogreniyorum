// Kart kuralları. Ekrandan bağımsız, saf fonksiyonlar (testleri: lifecards/tests).
import { ymd, stamp, addDays, dayDiff, isYmd } from "./dates.js";
import { safeUrl } from "./html.js";

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const str = (v, max = 5000) => (typeof v === "string" ? v.slice(0, max) : typeof v === "number" ? String(v) : "");
const arr = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (v === "" || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
const isAt = (v) => typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v);
export const task = (text, done = false) => ({ id: uid(), text: str(text, 500), done: !!done });

/** Eksik/bozuk veriyi (ör. yedek dosyası) geçerli bir karta tamamlar. */
export function normalizeCard(c = {}) {
  const tasks = (l) => arr(l).filter((x) => x && x.text).map((x) => ({ id: str(x.id, 40) || uid(), text: str(x.text, 500), done: !!x.done }));
  const plans = arr(c.plans).map((p) => ({ id: str(p?.id, 40) || uid(), title: str(p?.title, 200), note: str(p?.note), tasks: tasks(p?.tasks) }));
  const now = stamp();
  return {
    id: str(c.id, 40) || uid(), cat: str(c.cat, 60) || "goals", title: str(c.title, 200),
    hue: num(c.hue), cover: str(c.cover, 40), photos: arr(c.photos).filter((x) => typeof x === "string"),
    phase: [0, 1, 2].includes(c.phase) ? c.phase : 0,
    phases: [0, 1, 2].map((i) => ({ tasks: tasks(c.phases?.[i]?.tasks) })),
    plans, plan: plans.some((p) => p.id === c.plan) ? c.plan : plans[0]?.id || "",
    date: isYmd(c.date) ? c.date : "", endDate: isYmd(c.endDate) ? c.endDate : "", time: /^\d\d:\d\d$/.test(c.time) ? c.time : "",
    place: str(c.place, 300), repeat: ["daily", "weekly"].includes(c.repeat) ? c.repeat : "", rolled: isYmd(c.rolled) ? c.rolled : "",
    reminders: arr(c.reminders).filter((r) => isAt(r?.at)).map((r) => ({ id: str(r.id, 40) || uid(), at: r.at, fired: !!r.fired })),
    links: arr(c.links).map((l) => ({ id: str(l?.id, 40) || uid(), title: str(l?.title, 200), url: safeUrl(l?.url) })).filter((l) => l.url),
    note: str(c.note, 20000), budget: num(c.budget),
    expenses: arr(c.expenses).map((e) => ({ id: str(e?.id, 40) || uid(), text: str(e?.text, 200), amount: num(e?.amount) || 0 })),
    rating: Math.min(5, Math.max(0, Math.round(num(c.rating) || 0))), best: str(c.best), next: str(c.next), review: str(c.review),
    history: arr(c.history).map((h) => ({ date: isYmd(h?.date) ? h.date : ymd(), title: str(h?.title, 200), rating: Math.min(5, Math.max(0, Math.round(num(h?.rating) || 0))), best: str(h?.best), next: str(h?.next), review: str(h?.review), spent: num(h?.spent) || 0, photos: arr(h?.photos).filter((x) => typeof x === "string") })),
    fav: !!c.fav, archived: !!c.archived, doneAt: isAt(c.doneAt) ? c.doneAt : "",
    event: c.event && typeof c.event === "object" ? { id: str(c.event.id, 200), demo: !!c.event.demo, url: safeUrl(c.event.url), lat: num(c.event.lat), lng: num(c.event.lng) } : null,
    createdAt: isAt(c.createdAt) ? c.createdAt : now, updatedAt: isAt(c.updatedAt) ? c.updatedAt : now,
  };
}

export const activePlan = (c) => c.plans.find((p) => p.id === c.plan) || null;
export const planLetter = (i) => String.fromCharCode(65 + (i % 26));
export const spent = (c) => c.expenses.reduce((s, e) => s + e.amount, 0);

/** Aşama başına ve toplam ilerleme. Etkin planın görevleri 2. aşamaya sayılır; diğer planlarınki sayılmaz. */
export function progress(c) {
  const per = c.phases.map((p, i) => {
    const l = i === 1 ? [...p.tasks, ...(activePlan(c)?.tasks || [])] : p.tasks;
    return { done: l.filter((t) => t.done).length, total: l.length };
  });
  const done = per.reduce((s, p) => s + p.done, 0), total = per.reduce((s, p) => s + p.total, 0);
  return { per, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}
/** Bulunulan aşamaya kadar açık kalan görevler (gelecek aşamalar henüz "tamamlanmamış" sayılmaz). */
export function openTasks(c) {
  return c.phases.flatMap((p, i) => i > c.phase ? [] :
    [...p.tasks, ...(i === 1 ? activePlan(c)?.tasks || [] : [])].filter((t) => !t.done).map((t) => ({ ...t, phase: i })));
}
export const allTasks = (c) => [...c.phases.flatMap((p) => p.tasks), ...c.plans.flatMap((p) => p.tasks)];
export const findTask = (c, id) => allTasks(c).find((t) => t.id === id);
export function removeTask(c, id) {
  for (const l of [...c.phases, ...c.plans]) l.tasks = l.tasks.filter((t) => t.id !== id);
}

export const isLive = (c) => !c.archived && !c.doneAt;
export function occursOn(c, day) {
  if (!isLive(c)) return false;
  if (c.repeat === "daily") return !c.date || day >= c.date;
  if (!c.date) return false;
  if (c.repeat === "weekly") return day >= c.date && dayDiff(c.date, day) % 7 === 0;
  return c.endDate && c.endDate > c.date ? day >= c.date && day <= c.endDate : day === c.date;
}

/** Kartı tamamla: deneyimi anı arşivine ekler. */
export function finish(c, now = stamp()) {
  c.history.unshift({ date: c.date && c.date <= now.slice(0, 10) ? c.date : now.slice(0, 10), title: c.title, rating: c.rating, best: c.best, next: c.next, review: c.review, spent: spent(c), photos: [...c.photos] });
  c.doneAt = now; c.phase = 2;
  return c;
}
/** Kartı yeni bir plan için sıfırla. Anılar (history) ve şablon korunur. */
export function reuse(c, now = stamp()) {
  const hasExperience = c.rating || c.best || c.next || c.review || c.photos.length;
  if (!c.doneAt && hasExperience) finish(c, now);
  allTasks(c).forEach((t) => (t.done = false));
  Object.assign(c, { phase: 0, date: "", endDate: "", time: "", reminders: [], expenses: [], photos: [], rating: 0, best: "", next: "", review: "", doneAt: "", archived: false, plan: c.plans[0]?.id || "" });
  return c;
}
/** Bağımsız kopya: yeni kimlikler, boş geçmiş. */
export function duplicate(c, suffix = "") {
  const n = normalizeCard(JSON.parse(JSON.stringify(c)));
  const at = n.plans.findIndex((p) => p.id === n.plan);
  n.id = uid(); n.title += suffix;
  allTasks(n).forEach((t) => (t.id = uid()));
  n.plans.forEach((p) => (p.id = uid())); n.plan = n.plans[Math.max(0, at)]?.id || "";
  [...n.links, ...n.expenses, ...n.reminders].forEach((x) => (x.id = uid()));
  Object.assign(n, { history: [], doneAt: "", archived: false, fav: false, createdAt: stamp(), updatedAt: stamp() });
  return n;
}
/** Tekrarlayan kartlarda yeni dönem başladıysa işaretleri temizler. Değiştiyse true döner. */
export function roll(c, today) {
  if (!c.repeat || !isLive(c)) return false;
  if (!c.rolled) { c.rolled = today; return true; }
  if (c.rolled >= today) return false;
  let fresh = c.repeat === "daily";
  if (c.repeat === "weekly") {
    const base = c.date || c.rolled;
    let next = base; // bugüne kadar başlayan son haftalık dönem
    if (today >= base) next = addDays(base, Math.floor(dayDiff(base, today) / 7) * 7);
    fresh = next > c.rolled;
  }
  if (!fresh) return false;
  allTasks(c).forEach((t) => (t.done = false));
  c.phase = 0; c.rolled = today;
  return true;
}
export const dueReminders = (cards, now) =>
  cards.filter(isLive).flatMap((c) => c.reminders.filter((r) => !r.fired && r.at <= now).map((r) => ({ card: c, reminder: r })));
export const upcomingReminders = (cards, now) =>
  cards.filter(isLive).flatMap((c) => c.reminders.filter((r) => r.at > now).map((r) => ({ card: c, reminder: r }))).sort((a, b) => a.reminder.at.localeCompare(b.reminder.at));
/** Bir önceki seferden kalan öneri (hazırlık aşamasında gösterilir). */
export const lastLesson = (c) => c.history.find((h) => h.next) || null;
