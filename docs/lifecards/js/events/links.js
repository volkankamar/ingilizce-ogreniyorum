// Canlı kaynak olmasa da çalışan, resmi sayfalara giden arama bağlantıları.
const g = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);
const WORDS = {
  tr: { kids: "çocuk etkinlikleri", family: "aile etkinlikleri", concert: "konser", theatre: "tiyatro", cinema: "sinema seansları", festival: "festival", exhibition: "sergi", museum: "müze etkinlikleri", workshop: "atölye", sport: "spor etkinliği", education: "eğitim semineri", nature: "doğa yürüyüşü", free: "ücretsiz etkinlik", municipal: "belediye etkinlikleri", weekend: "hafta sonu etkinlikleri" },
  en: { kids: "kids activities", family: "family events", concert: "concerts", theatre: "theatre", cinema: "cinema showtimes", festival: "festival", exhibition: "exhibitions", museum: "museum events", workshop: "workshops", sport: "sports events", education: "talks and classes", nature: "guided nature walks", free: "free events", municipal: "city council events", weekend: "events this weekend" },
};
export function officialLinks({ city = "", district = "", country = "TR" }, cats, lang) {
  const where = [district, city].filter(Boolean).join(" "), w = WORDS[lang === "en" ? "en" : "tr"];
  const what = cats.length ? cats.map((c) => w[c]).join(" ") : lang === "en" ? "events" : "etkinlikler";
  const out = [{ kind: "search", url: g(`${where} ${what}`.trim()) }];
  if (country === "TR") {
    const tr = cats.length ? cats.map((c) => WORDS.tr[c]).join(" ") : "etkinlik takvimi";
    out.push({ kind: "municipal", url: g(`${where} ${tr} site:bel.tr`) }, { kind: "ministry", url: g(`${where} ${tr} site:ktb.gov.tr`) },
      { kind: "site", name: "Biletix", url: "https://www.biletix.com/" }, { kind: "site", name: "Passo", url: "https://www.passo.com.tr/" }, { kind: "site", name: "Biletinial", url: "https://biletinial.com/" });
  } else out.push({ kind: "site", name: "Ticketmaster", url: "https://www.ticketmaster.com/" }, { kind: "site", name: "Eventbrite", url: "https://www.eventbrite.com/" });
  return out;
}
export const eventSearch = (e) => g(`${e.title} ${e.venue} ${e.city}`);
export const directions = (e) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(e.lat != null && e.lng != null ? `${e.lat},${e.lng}` : [e.venue, e.address, e.city].filter(Boolean).join(", ") || e.place || "")}`;
