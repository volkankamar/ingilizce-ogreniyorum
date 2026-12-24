// LifeCards etkinlik sunucusu (Cloudflare Worker). API anahtarları burada, gizli değişken olarak durur.
// GET /events?lat=..&lng=..&radius=25&city=İzmir  →  { events:[...], sources:[...], warnings:[...] }
//
// Yeni kaynak eklemek: PROVIDERS listesine { id, name, enabled, load } nesnesi ekleyin.
// load, LifeCards ortak biçiminde etkinlik döndürür. KAYNAĞIN BELİRTMEDİĞİ BİLGİYİ TAHMİN ETMEYİN: null bırakın.

const p2 = (n) => String(n).padStart(2, "0");
const iso = (d) => d.toISOString().replace(/\.\d+/, "");
const num = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const text = (h) => String(h || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();

async function getJson(url, init) {
  const r = await fetch(url, { ...init, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9000), cf: { cacheTtl: 900, cacheEverything: true } });
  if (!r.ok) throw new Error("HTTP " + r.status); // adres anahtar içerebilir: hataya eklemeyin
  return r.json();
}
export function geohash(lat, lng, n = 7) {
  const B = "0123456789bcdefghjkmnpqrstuvwxyz"; let a = [-90, 90], o = [-180, 180], s = "", bit = 0, c = 0, even = true;
  while (s.length < n) {
    const r = even ? o : a, v = even ? lng : lat, m = (r[0] + r[1]) / 2;
    c = c * 2 + (v >= m ? 1 : 0); r[v >= m ? 0 : 1] = m; even = !even;
    if (++bit === 5) { s += B[c]; bit = 0; c = 0; }
  }
  return s;
}

// ── Ticketmaster Discovery API (anahtar: TICKETMASTER_KEY) ──
export function mapTicketmaster(j) {
  const kinds = [[/children|family|kids/i, "kids"], [/theatre|theater|musical|drama|comedy/i, "theatre"], [/festival/i, "festival"], [/museum|exhibit/i, "exhibition"], [/film/i, "cinema"], [/lecture|seminar/i, "education"]];
  return (j?._embedded?.events || []).map((e) => {
    const v = e._embedded?.venues?.[0] || {}, c = e.classifications?.[0] || {}, pr = e.priceRanges?.[0], s = e.dates?.start || {}, z = e.dates?.end || {};
    const seg = c.segment?.name || "", all = [seg, c.genre?.name, c.subGenre?.name, c.type?.name, c.subType?.name].join(" ");
    const cats = [...new Set([seg === "Music" && "concert", seg === "Sports" && "sport", seg === "Film" && "cinema", ...kinds.map(([r, k]) => r.test(all) && k), c.family === true && "family"].filter(Boolean))];
    const img = [...(e.images || [])].filter((i) => i.width >= 600).sort((a, b) => a.width - b.width)[0] || e.images?.[0];
    return {
      id: "tm-" + e.id, provider: "Ticketmaster", title: e.name, desc: text(e.info || e.pleaseNote), cats,
      start: s.localDate ? s.localDate + (s.localTime && !s.timeTBA ? "T" + s.localTime.slice(0, 5) : "") : "", end: z.localDate ? z.localDate + (z.localTime ? "T" + z.localTime.slice(0, 5) : "") : "", allDay: !s.localTime,
      venue: v.name || "", address: v.address?.line1 || "", city: v.city?.name || "", lat: num(v.location?.latitude), lng: num(v.location?.longitude),
      priceMin: num(pr?.min), priceMax: num(pr?.max), currency: pr?.currency || "", free: pr ? pr.max === 0 : null,
      ageMin: null, ageMax: null, indoor: null, family: c.family === true ? true : null, municipal: false, url: e.url || "", image: img?.url || "", updatedAt: "",
    };
  });
}
const ticketmaster = {
  id: "ticketmaster", name: "Ticketmaster", enabled: (env) => !!env.TICKETMASTER_KEY,
  async load(q, env) {
    const now = new Date();
    const p = new URLSearchParams({ apikey: env.TICKETMASTER_KEY, geoPoint: geohash(q.lat, q.lng), radius: String(Math.ceil(q.radius)), unit: "km", size: "150", sort: "distance,asc", locale: "*", startDateTime: iso(now), endDateTime: iso(new Date(now.getTime() + 45 * 864e5)) });
    return mapTicketmaster(await getJson("https://app.ticketmaster.com/discovery/v2/events.json?" + p));
  },
};

// ── İzmir Büyükşehir Belediyesi açık verisi (anahtar gerekmez; yalnızca İzmir çevresinde sorgulanır) ──
export function mapIzmir(list) {
  const kind = (s) => { const x = String(s || "").toLocaleLowerCase("tr"); return [[/çocuk/, "kids"], [/konser|müzik|resital/, "concert"], [/tiyatro|opera|bale|gösteri/, "theatre"], [/sinema|film/, "cinema"], [/festival|şenlik/, "festival"], [/sergi/, "exhibition"], [/müze/, "museum"], [/atölye|workshop/, "workshop"], [/spor/, "sport"], [/söyleşi|seminer|eğitim|konferans|panel/, "education"]].filter(([r]) => r.test(x)).map((k) => k[1]); };
  return (Array.isArray(list) ? list : []).map((e) => {
    const timed = /T(?!00:00)\d\d:\d\d/.test(e.EtkinlikBaslamaTarihi || "");
    return {
      id: "izmir-" + e.Id, provider: "İzmir Büyükşehir Belediyesi", title: text(e.Adi), desc: text(e.KisaAciklama), cats: kind(`${e.Tur} ${e.Adi}`),
      start: String(e.EtkinlikBaslamaTarihi || "").slice(0, timed ? 16 : 10), end: String(e.EtkinlikBitisTarihi || "").slice(0, timed ? 16 : 10), allDay: !timed,
      venue: text(e.EtkinlikMerkezi), address: "", city: "İzmir", lat: null, lng: null, priceMin: null, priceMax: null, currency: "", free: typeof e.UcretsizMi === "boolean" ? e.UcretsizMi : null,
      ageMin: null, ageMax: null, indoor: null, family: null, municipal: true, url: e.EtkinlikUrl ? (/^https?:/.test(e.EtkinlikUrl) ? e.EtkinlikUrl : "https://kultursanat.izmir.bel.tr/Etkinlikler/" + e.EtkinlikUrl) : e.BiletSatisLinki || "", image: e.Resim || e.KucukAfis || "", updatedAt: "",
    };
  });
}
const izmir = {
  id: "izmir", name: "İzmir Büyükşehir Belediyesi", enabled: (env, q) => env.IZMIR !== "off" && Math.hypot((q.lat - 38.42) * 111, (q.lng - 27.14) * 87) < 90,
  load: async () => mapIzmir(await getJson("https://openapi.izmir.bel.tr/api/ibb/kultursanat/etkinlikler")),
};

// ── İzin aldığınız diğer kaynaklar: LifeCards biçiminde JSON adresleri (FEEDS, virgülle ayrılmış) ──
const feeds = {
  id: "feeds", name: "Ek kaynaklar", enabled: (env) => !!env.FEEDS,
  load: async (q, env) => (await Promise.all(env.FEEDS.split(",").map((u) => getJson(u.trim())))).flatMap((j) => (Array.isArray(j) ? j : j.events || [])),
};
export const PROVIDERS = [ticketmaster, izmir, feeds];

export async function collect(q, env, providers = PROVIDERS) {
  const active = providers.filter((p) => p.enabled(env, q));
  const res = await Promise.allSettled(active.map((p) => p.load(q, env)));
  const fetched = new Date(), day = `${fetched.getUTCFullYear()}-${p2(fetched.getUTCMonth() + 1)}-${p2(fetched.getUTCDate())}`;
  const events = [], warnings = [];
  res.forEach((r, i) => {
    if (r.status === "fulfilled") events.push(...r.value.filter((e) => e.title && e.start && (e.end || e.start).slice(0, 10) >= day).map((e) => ({ ...e, updatedAt: e.updatedAt || day })));
    else { console.error(active[i].id, r.reason?.message); warnings.push(active[i].name); }
  });
  return { events, sources: active.map((p) => p.name), warnings };
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "", allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const headers = { "Content-Type": "application/json; charset=utf-8", Vary: "Origin", "Cache-Control": "public, max-age=600", ...(ok ? { "Access-Control-Allow-Origin": origin } : {}) };
    const reply = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: status === 200 ? headers : { ...headers, "Cache-Control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "GET") return reply({ error: "method" }, 405);
    const u = new URL(req.url);
    if (u.pathname !== "/events") return reply({ ok: true, usage: "/events?lat=38.42&lng=27.14&radius=25" });
    if (origin && !ok) return reply({ error: "origin", hint: "ALLOWED_ORIGINS ayarına sitenizin adresini ekleyin" }, 403);
    const lat = num(u.searchParams.get("lat")), lng = num(u.searchParams.get("lng")), radius = Math.min(100, Math.max(1, num(u.searchParams.get("radius")) || 25));
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return reply({ error: "lat/lng" }, 400);
    // Önbelleği verimli kullanmak ve gizlilik için konum ~1 km'ye yuvarlanır; kesin süzme cihazda yapılır.
    return reply(await collect({ lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, radius: radius + 1, city: u.searchParams.get("city") || "" }, env));
  },
};
