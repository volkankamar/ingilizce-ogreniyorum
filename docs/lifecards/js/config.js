// ─────────────────────────────────────────────────────────────
//  LifeCards ayarları. Uygulamayı yayınlarken değiştireceğiniz
//  tek dosya burasıdır. BURAYA API ANAHTARI YAZMAYIN: bu dosyayı
//  siteyi açan herkes görebilir. Anahtarlar sunucuda (worker) durur.
// ─────────────────────────────────────────────────────────────
export const CONFIG = {
  version: "1.0.0",

  // Etkinlik kaynağının adresi. İki seçenek:
  //  1) Kendi Cloudflare Worker adresiniz:  "https://lifecards-events.ADINIZ.workers.dev/events"
  //  2) Aynı biçimde hazırlanmış bir JSON dosyası:  "./data/events.json"
  // Boşsa uygulama canlı etkinlik göstermez; açıkça işaretli demo ve resmi arama bağlantıları sunar.
  eventsUrl: "",

  // Yakındaki mekânlar (OpenStreetMap). Yoğun ticari kullanımda kendi/ücretli sunucunuzu yazın.
  overpassUrl: "https://overpass-api.de/api/interpreter",

  // Ücretsiz sürüm sınırları
  free: { cards: 20, customCategories: 2 },

  // true: Premium ve mağaza ödeme almadan "demo" olarak açılır.
  demoPayments: true,
};
