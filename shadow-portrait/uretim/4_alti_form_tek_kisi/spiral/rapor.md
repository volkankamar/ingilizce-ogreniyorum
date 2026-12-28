# Optik ve geometri raporu: spiral

> Bütün optik değerler **simülasyondur**: dışa aktarılan üçgen ağın ışın takibinden gelir. Fiziksel baskı yapılmadı. Gerçek sonuç baskı kalitesine, LED'e, duvara ve ortam ışığına göre farklı olur.

## Uygunluk

- **BİLGİ**: Sayısal ölçütler sağlandı. Bu bir simülasyon sonucudur; fiziksel baskıyla doğrulanmadı.

## Optik düzen

| Değer | |
|---|---|
| Büyütme | 3,273 |
| Işık açıklığı | 3,5 mm |
| Yarı gölge, duvarda (geometrik) | 7,955 mm |
| Yarı gölge, heykel düzlemi karşılığı | 2,431 mm |
| Dış kenar %10-90 geçişi (ışın takibi) | 5,070 mm |
| Portre aydınlanması, 95. yüzdelik | 7,031 lüks (40 lm varsayımıyla) |

## Hedefe benzerlik

| Ölçüt | Değer |
|---|---|
| Benzerlik (korelasyon, delik ölçeğinde) | 0,991 |
| SSIM (delik ölçeğinde) | 0,834 |
| SSIM (ham, delikler tek tek görünür) | 0,218 |
| RMS ton hatası | 0,063 |
| Silüet uyumu (IoU) | 0,882 |
| Kontrast oranı (açık : koyu, ortam ışığı dahil) | 7,148 |
| Yüz ayrıntısı korunumu, ortalama | 0,925 |
| Yüz ayrıntısı korunumu, en zayıf yüz | 0,925 |
| Hedefteki yüz sayısı | 1 |
| Gölgede yazılımın algıladığı yüz | 1 |
| Kıyas: hedefte algılanan yüz | 1 |
| En küçük yüzde yatay delik sayısı | 31,789 |
| Kontrol: düz gri görüntünün SSIM'i | 0,391 |
| Kontrol: ters çevrilmiş hedefin SSIM'i | 0,404 |

## Işık kapalıyken portre ne kadar seçiliyor?

Deliklerden görünen desen ile hedefin korelasyonu; 0 soyut, 1 portre açıkça görünür.

| Bakış | Değer |
|---|---|
| LED konumu | 0,911 |
| Karşıdan 1,5 m | 0,375 |
| 20° yandan | 0,177 |
| 40° yandan | 0,050 |

## Geometri doğrulaması

| Parça | Kapalı ağ | Gövde | Üçgen | Hacim cm3 | Baskı ölçüsü mm | Sığar |
|---|---|---|---|---|---|---|
| panel_1 | evet | 1 | 50114 | 44,4 | 151,6 x 205,2 x 6,0 | evet |
| panel_2 | evet | 1 | 49310 | 50,6 | 164,6 x 214,7 x 6,0 | evet |
| taban_govde | evet | 1 | 16058 | 141,3 | 150,0 x 120,0 x 30,0 | evet |
| taban_damar | evet | 30 | 13512 | 1,7 | 146,0 x 116,0 x 0,6 | evet |
| taban_kapak | evet | 1 | 1760 | 40,5 | 143,5 x 113,5 x 2,5 | evet |
| led_kol | evet | 1 | 472 | 29,8 | 16,0 x 240,0 x 25,0 | evet |
| led_dikme | evet | 1 | 228 | 7,8 | 120,8 x 12,0 x 6,0 | evet |
| led_baslik | evet | 1 | 800 | 6,6 | 28,0 x 28,0 x 23,2 | evet |
| led_arka_kapak | evet | 1 | 972 | 4,8 | 28,0 x 25,5 x 28,0 | evet |
| aciklik | evet | 1 | 272 | 0,4 | 22,0 x 22,0 x 0,8 | evet |
| isik_maskesi | evet | 1 | 952 | 12,4 | 49,4 x 49,4 x 54,8 | evet |

- Heykel + taban gerçek dış ölçüsü (G x D x Y): 165 x 120 x 231 mm (kabartmalı paneller ışık konisiyle birlikte biraz büyür)
- Montajda çakışma: yok
- Kabartma dışındaki desteksiz sarkma alanı (yataydan 40 dereceden yatık): 0 mm2
- LED uzaklık ayar aralığı: 180-252 mm
- LED soğutucusu için kaba sıcaklık tahmini (1 W, 26 cm2 yüzey, 25 °C oda): 54 °C; ölçülmedi
- Kaba plastik üst sınırı (tam dolu, PLA): 422 g
