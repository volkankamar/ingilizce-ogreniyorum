// Tüm tarihler yerel saatte "YYYY-MM-DD" ve "YYYY-MM-DDTHH:MM" metni olarak tutulur.
const p2 = (n) => String(n).padStart(2, "0");
export const ymd = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const stamp = (d = new Date()) => `${ymd(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const toDate = (s) => {
  const [d, t = "00:00"] = s.split("T");
  const [y, m, g] = d.split("-").map(Number), [h, i] = t.split(":").map(Number);
  return new Date(y, m - 1, g, h || 0, i || 0);
};
export const addDays = (s, n) => { const d = toDate(s.slice(0, 10)); d.setDate(d.getDate() + n); return ymd(d); };
export const dayDiff = (a, b) => Math.round((toDate(b.slice(0, 10)) - toDate(a.slice(0, 10))) / 864e5);
export const isYmd = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s);

/** Hazır tarih filtresi → [ilk gün, son gün] (ikisi de dahil). Haftanın ilk günü pazartesi. */
export function rangeOf(when, today, from, to) {
  const dow = (toDate(today).getDay() + 6) % 7; // Pzt=0 … Paz=6
  switch (when) {
    case "today": return [today, today];
    case "tomorrow": return [addDays(today, 1), addDays(today, 1)];
    case "week": return [today, addDays(today, 6 - dow)];
    case "weekend": return dow === 6 ? [today, today] : [addDays(today, Math.max(0, 5 - dow)), addDays(today, 6 - dow)];
    case "month": { const d = toDate(today); return [today, ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; }
    case "custom": { const a = from || today, b = to || "9999-12-31"; return a <= b ? [a, b] : [b, a]; }
    default: return [today, "9999-12-31"];
  }
}
