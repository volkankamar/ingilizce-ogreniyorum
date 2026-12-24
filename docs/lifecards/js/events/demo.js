// ÖRNEK VERİ. Bunlar gerçek etkinlik değildir; hepsinde demo:true vardır ve
// arayüz her birini "DEMO" damgasıyla gösterir. Kurum veya mekân adı bilerek kullanılmaz.
import { addDays, rangeOf } from "../dates.js";

// [id, tr, en, kategoriler, gün, saat, km, yön°, fiyat, yaş, kapalı alan mı, belediye, süre(gün)]   gün: sayı | "sat" | "sun"
const D = [
  ["d1", "Örnek çocuk tiyatrosu", "Sample children's theatre", ["theatre", "kids", "family"], "sat", "14:00", 0.8, 40, 120, [4, 9], true, false],
  ["d2", "Örnek park konseri", "Sample concert in the park", ["concert", "family"], "sat", "20:30", 2.1, 120, 0, null, false, true],
  ["d3", "Örnek seramik atölyesi", "Sample ceramics workshop", ["workshop", "education"], "sun", "11:00", 2.7, 200, 350, [7, 99], true, false],
  ["d4", "Örnek resim sergisi", "Sample painting exhibition", ["exhibition"], 0, "", 3.6, 300, 0, null, true, true, 20],
  ["d5", "Örnek doğa yürüyüşü", "Sample nature walk", ["nature", "sport", "family"], "sun", "09:00", 14, 15, 0, [10, 99], false, true],
  ["d6", "Örnek bebek oyun grubu", "Sample baby playgroup", ["kids"], 1, "10:30", 1.4, 260, 90, [0, 3], true, false],
  ["d7", "Örnek caz gecesi", "Sample jazz night", ["concert"], 2, "21:00", 5.8, 80, 400, [18, 99], true, false],
  ["d8", "Örnek açık hava sineması", "Sample open-air cinema", ["cinema", "family"], "sat", "21:15", 7.5, 160, 150, null, false, false],
  ["d9", "Örnek sokak festivali", "Sample street festival", ["festival", "family"], "sat", "12:00", 9.2, 340, 0, null, false, true, 1],
  ["d10", "Örnek bilim müzesi gezisi", "Sample science museum tour", ["museum", "education", "kids"], "sun", "13:00", 11, 220, 180, [7, 17], true, false],
  ["d11", "Örnek kodlama atölyesi", "Sample coding workshop", ["workshop", "education", "kids"], 5, "15:00", 4.4, 100, 250, [10, 12], true, false],
  ["d12", "Örnek yarı maraton", "Sample half marathon", ["sport"], 9, "08:30", 22, 60, 300, [18, 99], false, true],
  ["d13", "Örnek masal saati", "Sample story hour", ["kids", "education"], 0, "23:00", 0.6, 180, 0, [4, 6], true, true],
  ["d14", "Örnek göl kenarı kampı", "Sample lakeside camp", ["nature"], 12, "10:00", 64, 290, 900, null, false, false, 1],
];
export function demoEvents(o, lang, now) {
  const today = now.slice(0, 10), [a, b] = rangeOf("weekend", today), i = lang === "en" ? 2 : 1;
  return D.map((d) => {
    const day = d[4] === "sat" ? a : d[4] === "sun" ? b : addDays(today, d[4]), rad = (d[7] * Math.PI) / 180, t = d[5] ? "T" + d[5] : "";
    return {
      id: "demo-" + d[0] + "-" + day, demo: true, provider: "Demo", title: d[i], cats: d[3], start: day + t, end: d[12] ? addDays(day, d[12]) + (t && "T23:00") : "",
      desc: lang === "en" ? "This is sample content that shows how an event card works. It is not a real event." : "Bu, etkinlik kartının nasıl çalıştığını gösteren örnek içeriktir. Gerçek bir etkinlik değildir.",
      venue: lang === "en" ? "Sample venue" : "Örnek mekân", city: o.city || "",
      lat: o.lat + (d[6] / 111.2) * Math.cos(rad), lng: o.lng + (d[6] / (111.2 * Math.cos((o.lat * Math.PI) / 180))) * Math.sin(rad),
      free: d[8] === 0, priceMin: d[8] || null, currency: "TRY", ageMin: d[9]?.[0] ?? null, ageMax: d[9] && d[9][1] < 99 ? d[9][1] : null,
      indoor: d[10], municipal: d[11], family: d[3].includes("family") || d[3].includes("kids") || null, updatedAt: today,
    };
  });
}
