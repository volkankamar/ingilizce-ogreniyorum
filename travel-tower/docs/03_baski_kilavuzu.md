# Baskı kılavuzu, parça listesi ve üretim tahmini

Gram ve süreler PrusaSlicer 2.7.2 ile gerçek dilimlemeden alınmıştır: 0,20 mm katman, 3 çevre, %18 gyroid, `scripts/print_profile.ini`. Bambu Lab gibi hızlı yazıcılarda süre belirgin biçimde kısalır, eski Ender sınıfında uzayabilir.

## Parça listesi ve baskı yönü (bir ürün, 30 baskı parçası)

STL dosyaları doğru yönde kayıtlıdır; **döndürmeden** basın. Destek gerekmez.

| Parça | STL | Adet | Renk | Malzeme | g/adet | dk/adet | Yön ve not |
|---|---|:-:|---|---|--:|--:|---|
| Taban | `base` | 1 | Lacivert | PLA+ | 19,6 | 73 | Alt yüz |
| Çekmece gövdesi | `drawer_housing` | 1 | Fildişi | PLA+ | 32,4 | 125 | Ters: tavan tablada |
| Çekmece | `drawer` | 1 | Fildişi | PLA+ | 18,8 | 67 | Taban aşağı |
| Arka duvar | `rear_wall` | 1 | Fildişi | PLA+ | 26,8 | 82 | Ters: üst uç tablada, tırnaklar yukarı; 4 mm brim |
| Döner kılıf | `cover_shell` | 1 | Fildişi | PLA+ | 32,8 | 124 | Dik, alt dil tablada; 5 mm brim |
| Döner kat | `rotor` | 2 | Fildişi | PLA+ | 32,2 | 111 | Disk aşağı |
| Fotoğraf çerçevesi | `photo_frame` | 6 | Fildişi | PLA+ | 2,2 | 9 | Yüzüstü (ön yüz tablada) |
| Üst kapak | `top_cap` | 1 | Fildişi | PLA+ | 21,4 | 79 | Ters: üst yüz tablada |
| Ülke paneli | `bosnia_panel_curved` | 1 | Lacivert | PLA+ | 12,5 | 82 | Dik, kavisli; 5 mm brim |
| Madalyon | `medallion` | 1 | Lacivert | PLA+ | 4,8 | 17 | Ters: üst yüz tablada |
| Taban/üst altın halka | `trim_ring` | 2 | Altın | PLA+ silk | 1,4 | 6 | Düz |
| Kat kenar halkası | `platform_ring` | 2 | Altın | PLA+ silk | 1,2 | 4 | Düz |
| Çekmece tutamağı | `drawer_handle` | 1 | Altın | PLA+ silk | 0,7 | 3 | Kesiti tablada; 3 mm brim |
| Madalyon halkası | `medallion_ring` | 1 | Altın | PLA+ silk | 0,7 | 3 | Düz |
| Pusula | `compass_emblem` | 1 | Altın | PLA+ silk | 0,8 | 4 | Sırtı tablada |
| Kıvrımlı şerit | `trim_swirl` | 1 | Altın | PETG | 1,2 | 4 | Düz |
| İsim plakası | `name_plate` | 1 | Altın | PETG | 1,3 | 8 | Yazı yukarı |
| Merkez mili | `center_shaft` | 1 | Gri | PETG | 5,8 | 23 | **Yatık**, düz yüz tablada; %60 doluluk |
| Yatak burcu | `bearing_bushing` | 2 | Gri | PETG | 7,6 | 45 | Flanş aşağı; %40 doluluk |
| Mandal yayı | `latch_spring` | 2 | Gri | PETG | 0,3 | 2 | Düz; %100 doluluk |

Donanım: 2 × M4×12 (biri havşa başlı), 4 × M3×12.

## Renk bazında üretim

| Renk / malzeme | Toplam g | Toplam saat |
|---|--:|--:|
| Lacivert / PLA+ | 36,9 | 2,9 |
| Fildişi / PLA+ | 209,8 | 12,6 |
| Altın / PLA+ silk | 7,5 | 0,5 |
| Altın / PETG | 2,5 | 0,2 |
| Gri / PETG | 21,6 | 2,0 |
| **Toplam** | **278** | **18,1** |

Süre parçaların tek tek toplamıdır; aynı renk parçaları tek tablada basmak ısınma süresinden kazandırır.

## Tahmini maliyet

| Kalem | TL |
|---|--:|
| Filament (%8 fire ile) | 210 |
| Elektrik | 9 |
| Vida ve yapıştırıcı | 20 |
| **Toplam** | **239** |

**Birim fiyatlar benim varsayımımdır, güncel piyasa fiyatı değildir:** filament 700 TL/kg, elektrik 4 TL/kWh, ortalama 120 W. Kendi fiyatlarınızı `scripts/slice_estimate.py` başına yazıp çalıştırın. İşçilik, yazıcı amortismanı, hatalı baskı ve ambalaj dahil değildir; satış fiyatı için bunları ekleyin.

## Başlangıç ayarları

| Ayar | PLA+ gövde | PETG hareketli |
|---|---|---|
| Katman | 0,20 (panelde 0,16) | 0,16–0,20 |
| Çevre | 3–4 | 4 |
| Doluluk | %15–20 | Tabloya bakın |
| Dikiş | Arkada/hizalı | Hizalı, burçta "rastgele" değil |
| İlk katman | Fil ayağı telafisi 0,15 mm | 0,15 mm |

Fil ayağı telafisi önemlidir: kapak dili ve kanallar ilk katmandan başlar.

## Ülke paneli için üç yöntem

1. **Tek renk, `<ülke>_panel_curved.stl`**: dik basılır, kabartmalar sonradan boyanabilir. Mekanik uyumu en güvenli yol.
2. **AMS/MMU, `_panel_curved_body` + `_relief` + `_text`**: üç dosyayı dilimleyiciye **birlikte, tek nesnenin parçaları** olarak yükleyin, her birine renk verin. Dik baskıda neredeyse her katmanda renk değiştiği için atık yüksektir.
3. **Tek nozul, üç renk, `<ülke>_panel_flat.stl` (önerilen seri yöntem)**: düz basılır. 0,20 mm katmanda filament değişimleri: **1,00 mm üstünde krem, 1,80 mm üstünde altın**. PETG kullanın; panel kapağın kavisine esnetilerek yapıştırılır. PLA ise önce 60–65 °C suda yumuşatın, aksi hâlde çatlayabilir.

`trim_swirl` ve `name_plate` düz basılıp esnetildiği için PETG önerilir.

## Tek renkli yazıcı

Bütün altın ve lacivert parçalar ayrı STL olduğu için filament değiştirip ayrı tablalarda basmanız yeterlidir. Tamamı tek filamentle basılıp altın parçalar akrilik veya yaldız boyayla da tamamlanabilir.

## Tolerans mastarı

`tolerance_gauge` üzerinde 0,20 / 0,25 / 0,30 / 0,35 / 0,40 / 0,50 mm deliği ve kanalı vardır.

- Ø16 pim, yatak burcunu temsil eder: sallanmadan serbest dönen en küçük değeri seçin.
- 1,6 mm dil, kapak dilini temsil eder: elle kolayca kayan en küçük değeri seçin.
- İkisi farklıysa büyük olanı `mech_tolerance` yapın.

## Rulmanlı seçenek

`06_rulmanli_alternatif` içindeki kat ve burçtan 2'şer adet, ayrıca 2 × **6803-2RS (17 × 26 × 5 mm)** rulman gerekir. Rulman katın altındaki yuvaya basılır. Diğer parçalar aynıdır. İlk prototip için baskı burç yeterlidir.
