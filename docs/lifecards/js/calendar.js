// Takvime ekleme: .ics dosyası (telefonun kendi takvimi) ve Google Takvim bağlantısı.
import { addDays, stamp, toDate } from "./dates.js";
const c = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const d8 = (s) => s.slice(0, 10).replace(/-/g, "");
const d15 = (s) => d8(s) + "T" + s.slice(11, 16).replace(":", "") + "00";
const plusHours = (s, h) => stamp(new Date(toDate(s).getTime() + h * 36e5));
const span = (e) => {
  if (e.start.length <= 10 || e.allDay) return [d8(e.start), d8(addDays((e.end || e.start).slice(0, 10), 1)), true];
  const end = e.end && e.end.length > 10 && e.end > e.start ? e.end : plusHours(e.start, 2);
  return [d15(e.start), d15(end), false];
};
// RFC 5545: satır en fazla 75 bayt; uzun satırlar bir boşlukla sürdürülür.
const fold = (l) => { const en = new TextEncoder(); let out = "", n = 0; for (const ch of l) { const b = en.encode(ch).length; if (n + b > 73) { out += "\r\n "; n = 1; } out += ch; n += b; } return out; };
/** e: {id,title,start,end,allDay,place,desc,url,alarms:["YYYY-MM-DDTHH:MM"]} */
export function ics(e) {
  const [a, b, day] = span(e), v = day ? ";VALUE=DATE" : "";
  const utc = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const alarms = (e.alarms?.length ? e.alarms.map((x) => `TRIGGER;VALUE=DATE-TIME:${utc(toDate(x))}`) : ["TRIGGER:-PT2H"])
    .flatMap((x) => ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + c(e.title), x, "END:VALARM"]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LifeCards//TR", "BEGIN:VEVENT", `UID:${c(e.id)}@lifecards`, `DTSTAMP:${utc(new Date())}`,
    `DTSTART${v}:${a}`, `DTEND${v}:${b}`, "SUMMARY:" + c(e.title), e.place && "LOCATION:" + c(e.place), e.desc && "DESCRIPTION:" + c(e.desc), e.url && "URL:" + e.url,
    ...alarms, "END:VEVENT", "END:VCALENDAR"].filter(Boolean).map(fold).join("\r\n") + "\r\n";
}
export function googleCal(e) {
  const [a, b] = span(e);
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${a}/${b}`, location: e.place || "", details: [e.desc, e.url].filter(Boolean).join("\n\n") });
}
