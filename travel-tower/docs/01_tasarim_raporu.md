# Travel Tower – Tasarım ve doğrulama raporu

## 1. Mimari

Aşağıdan yukarıya:

1. **Taban**: kapak kanalı, iki yaylı mandal yuvası, çekmecenin kayma yüzeyi.
2. **Çekmece gövdesi**: 4 mm tavanı üst yapının temelidir.
3. **Altıgen merkez mili**: iki ucundan M4 vidayla çekilir, çekmece gövdesi ile üst kapağı birbirine bağlayan gergi çubuğu gibi çalışır.
4. **Kat başına bir sabit burç**: altıgen mile geçer, dönemez. Her kat kendi burcunun flanşına oturur; bu yüzden bir kat çevrilirken diğeri sürüklenmez.
5. **Arka duvar**: 186° yay. Alttan beş tırnak, üstten basamakla kilitlenir ve üst kapağı taşır.
6. **Döner kılıf (kapak)**: 186° yay. Alt ve üst kanalda arka duvarın dışında döner.
7. **Üst kapak, madalyon, pusula**: madalyon üst vidayı gizler.

İki kat **aynı parçadır**, altı çerçeve de aynı parçadır.

## 2. Kapak mekanizması seçimi

| Ölçüt (5 en iyi) | A. Döner kılıf | B. Menteşeli iki parça | C. Kayar panel |
|---|:-:|:-:|:-:|
| Üretim kolaylığı | 4 | 3 | 3 |
| Maliyet | 5 | 3 | 4 |
| Dayanıklılık | 5 | 2 | 3 |
| Görünüm | 5 | 3 | 4 |
| Kullanım | 5 | 4 | 2 |
| **Toplam** | **24** | **15** | **16** |

Puanlar mühendislik değerlendirmesidir, ölçüm değildir.

- **B elendi:** menteşe silindirin dışına taşar, kanat açılırken yanda yaklaşık 80 mm yer ister, menteşe pimi baskı katmanlarını ayıracak yönde yüklenir ve ayrıca bir mandal gerekir.
- **C elendi:** yukarı kayan panel açıkken yüksekliği iki katına yaklaştırır; çevresel kayan panel ise zaten A seçeneğidir.
- **A seçildi:** açıkken ürün büyümez, kopacak menteşe yoktur, 360° serbest döner. Yalnız A modellendi; B ve C için kod yoktur.

**Kapanma:** Tabandaki iki PETG yaprak yayın çıkıntısı kapağın alt dilindeki çentiklere girer. Açık konumda aynı çıkıntılar kapağın iki ucunu tutar. Hesaplanan değerler: yay başına yaklaşık 1,6 N, uzama %0,7 (E = 2000 MPa kabulüyle). Yay ayrı parçadır, kırılırsa yalnız o değişir. `cover_mechanism = "rotary_friction"` yaysız, yalnız sürtünmeli sürümü verir.

Kapak kapalıyken çekmeceyi de kilitler. Çekmece açıkken kapak kapanmaz.

## 3. Ölçüler ve değişiklikler

| Özellik | Hedef | Sonuç | Neden |
|---|---|---|---|
| Yükseklik | 120 | **120** (pusula dahil) | – |
| Çap | 85 | **85** (kabartma dahil) | – |
| Fotoğraf | 45 × 30 | **45 × 30**, görünen 42 × 27 | – |
| Taban | 3 | **3**, ayrıca 3 mm kanal bölgesi | Kapak dili için kanal gerekiyor |
| Üst kapak | 4 | **4**, ayrıca 3 mm kanal bölgesi | Aynı neden |
| Fotoğraf katı | ~35 | **36,4** (adım 37,2) | 30 mm fotoğraf + pervaz + 2,4 mm disk; katlar arası 0,8 mm |
| Çekmece bölümü | ~30 | **27 gövde + taban**; çekmece yüksekliği 22,3 | 120 mm'yi korumak için |
| Sabit duvar | 2,4 | **2,4** | – |
| Kapak duvarı | 2,4 | **1,6 gövde + 1,0 panel = 2,6** | Panel ayrı parça olduğu için katmanlı |

Çekmecenin iç alanı yaklaşık 52 × 47–55 × 20 mm. Biletler katlanarak sığar. Açılma mesafesi 35 mm.

**Radyal yığın (mm):** kat 35,0 · boşluk 1,1 · arka duvar 36,1–38,5 · boşluk 0,4 · kapak 38,9–41,5 · kabartma 42,5.

## 4. Sayısal doğrulama

Parçalar monte konumda dışa aktarılıp gerçek katı kesişimleri hesaplandı (`scripts/verify.py`, ham sonuç `dogrulama_raporu.json`). **19 kontrolün 19'u geçti.**

| Kontrol | Sonuç |
|---|---|
| Sabit parçaların bütün ikili kesişimleri | Çakışma yok |
| Her katın 360° dönüşü, 5° adım | Çakışma yok |
| Katlar arası boşluk | 0,80 mm |
| Kat – arka duvar boşluğu | 1,09 mm |
| Yatak boşluğunun izin verdiği en büyük eğim | 1,02°; kenarda ±0,62 mm, katlar değmez |
| Kapağın 360° dönüşü, 10° adım | Çakışma yok (yaylar hariç, onlar esner) |
| Çekmece 0–35,2 mm | Çakışma yok; +1 mm'de sert dayama |
| Çekmecenin alttan takılması | Engel yok |
| Çerçeve kilidi | Monte üründe çıkmaz, katı sökünce çıkar |
| Fotoğrafın yandan takılması | Ürün sökülmeden mümkün |
| 76 STL dosyası | Hepsi kapalı ve manifold |

Ayrıca 1 ve 3 katlı, Ø95 mm / 50×35 mm fotoğraflı, 0,20 ve 0,40 mm toleranslı, rulmanlı, V1 ve farklı duvar/kabartma sürümleri de aynı testten geçirildi.

**Doğrulama sırasında düzeltilenler**

- Mandal yayının çıkıntısı kanal tabanına giriyordu (0,66 mm³); yuva genişletildi.
- Çerçeve askısı montaj boşluğuna göre fazla kısaydı; 1,2 mm'den 1,4 mm'ye çıkarıldı.
- Çerçevenin alt dilleri baskıda havada başlıyordu; ön yüzle aynı düzleme alındı.
- İki ülke panelinde tek noktada değen kabartmalar kapalı olmayan ağ üretiyordu; ayrıldı.
- Tek katlı sürümde isim plakası üst kapağa giriyordu; konumu yüksekliğe bağlandı.

### Denge (dilimlenmiş gerçek gramajlarla, 278 g)

| Durum | Ağırlık merkezi yüksekliği | Öne devrilme açısı | Çekmece ucuna devirme yükü |
|---|---|---|---|
| Kapalı | 57 mm | 35° | – |
| Kapak açık, çekmece boş ve açık | 57 mm | 39° | ~400 g |
| Çekmecede 100 g | 46 mm | 36° | ~395 g |

Sonuç: normal kullanımda devrilmez, ancak açık çekmecenin ucuna bastırılırsa (yaklaşık 4 N) devrilir. Daha ağır bir his isterseniz tabanın altına keçe veya metal pul yapıştırabilirsiniz.

### Merkez mili

9 mm altıgen PETG mil **yatık** basılır; katmanlar eksen boyunca uzanır. Arka duvarın desteği yok sayılırsa, tepeye 10 N yanal kuvvette eğilme gerilmesi yaklaşık 10 MPa'dır. PETG'nin yaklaşık 45 MPa dayanımına göre güvenlik katsayısı 4'ün üzerindedir.

### En ince kesitler

| Yer | Kalınlık | Değerlendirme |
|---|---|---|
| Ülke paneli gövdesi | 1,0 mm | Kapağa yapışınca 2,6 mm olur |
| Kapak gövdesi, panel arkası | 1,6 mm | 3–4 çevre çizgisi |
| Altın halkalar (taban/üst) | 1,5 mm | Yapıştırılınca flanşla birlikte çalışır |
| Kapak dili, mandal çentiğinde | ~0,75 mm | Yerel, 3 mm genişlik |
| Döner disk, çerçeve dili yuvası altında | 0,8 mm | Yerel, 10 × 2,6 mm |

## 5. Fiziksel prototip olmadan doğrulanamayanlar

- Dönme hissi, sürtünme ve gıcırtı. Tolerans mastarı bunun içindir.
- Mandalın açılma kuvveti ve PETG yayın yorulma ömrü.
- Yapıştırılan panelin ve kıvrımlı şeridin kavisten zamanla kalkıp kalkmayacağı.
- 1,0 mm'lik kavisli panelin dik baskıda titreşimi. Dilimleyici bu parça için stabilite uyarısı verdi.
- Küçük "TRAVEL TOWER" yazısının (3,5 mm harf) netliği.
- Fotoğraf tutma tırnağının sizin fotoğraf kâğıdınızla sıkılığı.
- M3/M4 vida dişlerinin baskı plastiğinde tekrarlı sökmeye dayanımı.
- Düşme dayanımı, güneşte ve araç içinde ısı etkisi (PLA yaklaşık 55–60 °C'de yumuşar).

## 6. Üç aşama

| | V1 – Mekanik | V2 – Bosna-Hersek | V3 – Koleksiyon |
|---|---|---|---|
| Amaç | Dönme, çekmece, kapak denemesi | Premium görünüm | Seri üretim |
| Fark | Düz kapak, düz arka duvar | Mostar paneli, altın şerit, pusula, isim plakası | Yalnız panel ve taban/madalyon rengi değişir |
| Seçim | `product_version="V1"` | `"V2"` | `"V3"`, `country=...` |

V2 ve V3 geometrisi aynıdır; fark üretim yöntemidir. V3 için `panel_flat` önerilir: Bosna panelinde 82 dk yerine 54 dk, iki filament değişimiyle üç renk, desteksiz. Gövde setleri stoklanıp yalnız panel ülkeye göre basılabilir.

Motifler bu proje için yazılmış özgün 2B geometrilerdir; hazır STL veya logo kullanılmadı. Ticari satıştan önce, yaşayan veya yakın dönem mimarlara ait yapıların (ör. Berlin Televizyon Kulesi) ilgili ülkedeki kullanım haklarını bir uzmana sorun.
