# LifeCards

**Hayatını kolaylaştır, kart kart planla.** · *Card by card, life made easier.*

Üyelik istemeyen, çevrimdışı çalışan, telefona yüklenebilen (PWA) bir yaşam planlama uygulaması. Derleme adımı ve
dış kütüphane yoktur: dosyaları bir web adresine koymanız yeterlidir.

## 1. Dosya yapısı

```
docs/lifecards/            ← Yayınlanan uygulama
  index.html               Sayfa iskeleti
  manifest.webmanifest     Telefona yükleme bilgileri
  sw.js                    Çevrimdışı çalışma
  css/app.css              Tasarım, açık/koyu tema, renkler
  data/cities.json         81 il, ilçeler ve dünya şehirleri
  fonts/  icons/           Yazı tipleri, uygulama simgeleri
  js/config.js             ★ Sizin değiştireceğiniz ayarlar
  js/templates.js          ★ 18 kategori ve 10 mağaza paketi
  js/i18n.js               ★ Türkçe ve İngilizce metinler
  js/model.js              Kart kuralları (aşama, B planı, tekrar kullanım)
  js/store.js              Cihazdaki veri, yedekleme, şifreleme
  js/app.js ui.js html.js  Açılış, pencereler, güvenli şablon
  js/geo.js dates.js calendar.js pdf.js icons.js
  js/events/               Etkinlik modülü (service, filter, demo, links, places)
  js/views/                Ekranlar (home, cards, card, discover, store, settings)

lifecards/
  worker/worker.js         Etkinlik sunucusu: API anahtarları burada gizli kalır
  worker/wrangler.toml     Sunucu ayarları
  android/                 Android uygulaması (APK) ve build.sh derleyicisi
  tests/                   Otomatik testler
```

## 2. Bilgisayarda çalıştırma

`index.html` dosyasına çift tıklamak **çalışmaz**; küçük bir yerel sunucu gerekir.

1. [nodejs.org](https://nodejs.org) adresinden **LTS** sürümünü kurun.
2. GitHub'da depo sayfasında **Code → Download ZIP** deyin, dosyayı açın.
3. Klasörün içinde Terminal (Windows'ta PowerShell) açın.
4. Şunu yazın: `npx http-server docs -p 8080`
5. Tarayıcıda `http://localhost:8080/lifecards/` adresini açın. Durdurmak için terminalde `Ctrl + C`.

## 3. Elle test listesi

| Deneyin | Beklenen |
|---|---|
| Yeni kart → Seyahat | Görevleri hazır bir kart açılır |
| Planlar bölümünde B'ye dokunun | Tek dokunuşla B planı etkin olur |
| Deneyim → puan, "sonraki sefere öneri" → Kartı tamamla | Kart Anılar'a eklenir |
| Sıfırla ve tekrar kullan | İşaretler temizlenir, öneriniz kartın üstünde çıkar |
| Keşfet → Şehir ve ilçe seç | Üzerinde **DEMO** yazan örnekler yakından uzağa sıralanır |
| Keşfet → Hafta sonu | A/B/C planlı tek kart oluşur |
| Kart menüsü → PDF olarak indir | Premium demoyu açınca PDF iner |
| Ayarlar → Yedek indir, sonra geri yükle | Kartlar geri gelir |
| Uçak modunda uygulamayı açın | Açılır ve kart kaydeder |

Otomatik testler:

```
node --test lifecards/tests/unit.test.mjs
node lifecards/tests/e2e.cjs          (Playwright kurulu olmalı: npm i playwright && npx playwright install chromium)
```

## 4. İnternette yayınlama (ücretsiz, GitHub Pages)

Bu depo zaten GitHub Pages kullanıyor; `docs/` klasörü ana dala girince uygulama kendiliğinden yayınlanır.

1. Değişiklikleri ana dala birleştirin (GitHub'da **Compare & pull request → Merge**).
2. Birkaç dakika sonra açın: `https://volkankamar.github.io/ingilizce-ogreniyorum/lifecards/`
3. Açılmazsa: depoda **Settings → Pages → Deploy from a branch → ana dal, /docs → Save**.
4. Telefonda açın. iPhone: Safari → Paylaş → Ana Ekrana Ekle. Android: Chrome menüsü → Uygulamayı yükle.

**Satışa çıkmadan önce** LifeCards'ı ayrı bir depoya ve kendi alan adınıza taşıyın: `docs/lifecards/` ve `lifecards/`
klasörlerini yeni depoya kopyalamak yeterlidir. Kullanıcı verisi adrese bağlı saklandığı için adresi sonradan
değiştirmek kullanıcıların kartlarını taşımaz; yedek alıp geri yüklemeleri gerekir. Bu yüzden erken taşıyın.

### Yayınlamadan, yalnızca kendi telefonunuzda (Android APK)

`LifeCards.apk` dosyasını telefona alıp dokunun. Android "bilinmeyen kaynak" izni ister; dosyayı açtığınız uygulamaya
(Chrome, Dosyalar) bir kez izin verin. Uygulama tamamen telefonun içinden çalışır, hiçbir siteye yüklenmez.

APK'yı yeniden üretmek için: `ANDROID_HOME=/sdk/yolu lifecards/android/build.sh`. Android SDK (platform 34, build-tools 35) ve
Java 17+ gerekir. `lifecards/android/` içine size verilen `lifecards.jks` ve `keystore.properties` dosyalarını koyun. **Bu iki
dosyayı depoya yüklemeyin ve kaybetmeyin:** başka anahtarla üretilen sürüm eskisinin üstüne kurulmaz. Yeni sürümde `build.sh`
içindeki `CODE` değerini bir artırın.

## 5. Gerçek etkinlik verisini bağlama

API anahtarı tarayıcıya konursa herkes görebilir. Bu yüzden anahtarı küçük, ücretsiz bir ara sunucu (Cloudflare Worker) saklar.

1. **Anahtar alın:** [developer.ticketmaster.com](https://developer.ticketmaster.com) → üye olun → uygulama oluşturun → **Consumer Key**'i kopyalayın.
   Ticari kullanım koşullarını okuyun.
2. [cloudflare.com](https://dash.cloudflare.com/sign-up) üzerinde ücretsiz hesap açın.
3. Terminalde sırayla:
   ```
   cd lifecards/worker
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put TICKETMASTER_KEY
   ```
   Son komut anahtarı sorar; yapıştırıp Enter'a basın.
4. `deploy` komutu `https://lifecards-events.ADINIZ.workers.dev` gibi bir adres verir.
5. Denemek için uygulamada **Ayarlar → Etkinlik kaynağı** alanına bu adresi sonuna `/events` ekleyerek yazın.
6. Herkes için açmak üzere aynı adresi `docs/lifecards/js/config.js` içindeki `eventsUrl` alanına yazıp yayınlayın.
7. Kendi alan adınıza geçerseniz `wrangler.toml` içindeki `ALLOWED_ORIGINS` değerine ekleyin ve yeniden `deploy` edin.

**Hazır kaynaklar:** Ticketmaster (anahtarlı) ve İzmir Büyükşehir Belediyesi açık verisi (anahtarsız, yalnızca İzmir çevresinde).
Durumları için bölüm 6'ya bakın.

**Sunucusuz seçenek:** Etkinlikleri kendiniz yazabilirsiniz. `docs/lifecards/data/events.json` dosyası oluşturup
`eventsUrl: "./data/events.json"` yapın:

```json
{ "events": [ {
  "id": "1", "title": "Etkinlik adı", "start": "2027-01-16T14:00", "end": "2027-01-16T16:00",
  "venue": "Mekân", "city": "İstanbul", "lat": 40.99, "lng": 29.03, "cats": ["kids", "theatre"],
  "free": false, "priceMin": 150, "currency": "TRY", "ageMin": 4, "ageMax": 9, "indoor": true, "family": true,
  "municipal": false, "url": "https://resmi-sayfa", "image": "", "provider": "Kaynak adı", "updatedAt": "2027-01-02"
} ] }
```

Bilinmeyen alanı `null` bırakın: uygulama "belirtilmemiş" yazar, tahmin etmez. Kategoriler: `kids family concert theatre
cinema festival exhibition museum workshop sport education nature`.

**Yeni kaynak eklemek:** `worker.js` içindeki `PROVIDERS` listesine, bu biçimi döndüren bir nesne ekleyin. Uygulamada değişiklik
gerekmez. Yalnızca API'si, açık verisi veya yazılı izni olan kaynakları kullanın.

## 6. Dış hizmet gerektiren veya henüz olmayanlar

| Özellik | Durum |
|---|---|
| Canlı etkinlikler | Bölüm 5'teki sunucu kurulana kadar yalnızca demo ve resmi arama bağlantıları görünür |
| Kaynakların sınanması | İzmir: 24.12.2026'da canlı denendi, çalışıyor (o gün yalnızca 1 etkinlik vardı; kaynak koordinat vermediği için mesafe "bilinmiyor" görünür). Ticketmaster: anahtar olmadığı için canlı denenmedi, Türkiye kapsamı ayrıca kontrol edilmeli. OpenStreetMap: geliştirme ortamından sunucuya bağlanılamadı, yalnızca örnek yanıtla denendi |
| Yakındaki mekânlar | Ortak OpenStreetMap sunucusunu kullanır. Küçük ölçek içindir; satışta ücretli/kendi sunucunuzu `overpassUrl` alanına yazın |
| Ödeme | Yok. Mağaza ve Premium demodur, kilitler cihazda tutulur. Gerçek satış için ödeme sağlayıcısı ve sunucuda doğrulama gerekir |
| Uygulama kapalıyken bildirim | Android uygulamasında (APK) var. Tarayıcı/PWA sürümünde yok; bunun yerine Takvime ekle kullanılır; takvim uyarısı uygulama kapalıyken de gelir |
| Cihazlar arası senkronizasyon | Yok. Yedek dosyasıyla taşınır |
| Cihazdaki verinin korunması | Veriler tarayıcının uygulamaya özel alanında durur, ayrıca şifrelenmez. Parola verilen yedekler AES-256 ile şifrelenir |
| PDF | Sayfalar görüntü olarak üretilir; metin seçilemez |
| İlçeler | GeoNames verisinden 900 kadarı var; listede olmayan ilçe için il seçin |
| Satış öncesi hukuk | KVKK/GDPR metni, kullanım koşulları ve "LifeCards" adının marka araştırması yapılmalı |

## 7. Lisanslar

Figtree ve Gabarito (OFL), Lucide (ISC), GeoNames (CC BY 4.0), OpenStreetMap (ODbL).
