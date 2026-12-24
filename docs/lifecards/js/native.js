// Android uygulamasının köprüsü. Tarayıcıda "native" null olur ve hiçbir şey değişmez.
import { toDate } from "./dates.js";
export const native = window.LifeCardsNative || null;

export async function nativeSave(name, blob) {
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  native.save(name, blob.type.split(";")[0] || "application/octet-stream", url.slice(url.indexOf(",") + 1));
}
/** Telefonun takvim uygulamasını doldurulmuş olarak açar. */
export function nativeCalendar(e) {
  const allDay = e.start.length <= 10 || e.allDay, a = toDate(allDay ? e.start.slice(0, 10) : e.start);
  let from = a.getTime(), to = from + 2 * 36e5;
  if (allDay) { // takvim tüm gün kayıtlarını UTC gece yarısı ile bekler; bitiş günü hariçtir
    const z = toDate((e.end || e.start).slice(0, 10)), utc = (d, n = 0) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + n);
    from = utc(a); to = utc(z, 1);
  } else if (e.end && e.end.length > 10 && e.end > e.start) to = toDate(e.end).getTime();
  return native.calendar(e.title, e.place || "", [e.desc, e.url].filter(Boolean).join("\n\n"), from, to, allDay);
}
let sent = "";
/** Bekleyen hatırlatmaları telefona kurar; uygulama kapalıyken de çalar. */
export function syncReminders(list) {
  if (!native) return;
  const json = JSON.stringify(list);
  if (json !== sent) { sent = json; native.reminders(json); }
}
const rgb = (css) => { const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d"); g.fillStyle = css; g.fillRect(0, 0, 1, 1); const [r, gr, b] = g.getImageData(0, 0, 1, 1).data; return (255 << 24) | (r << 16) | (gr << 8) | b; };
export function nativeBars(dark) {
  if (native) native.bars(rgb(getComputedStyle(document.body).backgroundColor), rgb(getComputedStyle(document.querySelector("#nav")).backgroundColor), dark);
}
