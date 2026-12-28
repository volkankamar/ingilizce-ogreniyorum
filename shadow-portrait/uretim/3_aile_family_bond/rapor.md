# Optik ve geometri raporu: family_bond

> Bütün optik değerler **simülasyondur**: dışa aktarılan üçgen ağın ışın takibinden gelir. Fiziksel baskı yapılmadı. Gerçek sonuç baskı kalitesine, LED'e, duvara ve ortam ışığına göre farklı olur.

## Uygunluk

- **UYARI**: En küçük yüzde yatayda 18 delik var; kişi benzerliği zayıf olabilir (22+ önerilir).
- **UYARI**: 198 mm2 dik sarkma var; dilimleyicide destek açın.
- **BİLGİ**: Sayısal ölçütler sağlandı. Bu bir simülasyon sonucudur; fiziksel baskıyla doğrulanmadı.

## Optik düzen

| Değer | |
|---|---|
| Büyütme | 3,273 |
| Işık açıklığı | 3,5 mm |
| Yarı gölge, duvarda (geometrik) | 7,955 mm |
| Yarı gölge, heykel düzlemi karşılığı | 2,431 mm |
| Dış kenar %10-90 geçişi (ışın takibi) | 5,675 mm |
| Portre aydınlanması, 95. yüzdelik | 6,236 lüks (40 lm varsayımıyla) |

## Hedefe benzerlik

| Ölçüt | Değer |
|---|---|
| Benzerlik (korelasyon, delik ölçeğinde) | 0,981 |
| SSIM (delik ölçeğinde) | 0,895 |
| SSIM (ham, delikler tek tek görünür) | 0,351 |
| RMS ton hatası | 0,067 |
| Silüet uyumu (IoU) | 0,874 |
| Kontrast oranı (açık : koyu, ortam ışığı dahil) | 6,985 |
| Yüz ayrıntısı korunumu, ortalama | 0,944 |
| Yüz ayrıntısı korunumu, en zayıf yüz | 0,937 |
| Hedefteki yüz sayısı | 4 |
| Gölgede yazılımın algıladığı yüz | 4 |
| En küçük yüzde yatay delik sayısı | 18,305 |
| Kontrol: düz gri görüntünün SSIM'i | 0,208 |
| Kontrol: ters çevrilmiş hedefin SSIM'i | 0,168 |

## Baskı çözünürlüğünün etkisi

Deliklerin her kenarı 0,1 mm daraltıldı ve köşeler 0,16 mm katmana yuvarlandı (varsayım).

| Ölçüt | İdeal | Baskı etkili |
|---|---|---|
| SSIM (delik ölçeğinde) | 0,895 | 0,875 |
| Benzerlik (korelasyon, delik ölçeğinde) | 0,981 | 0,976 |
| Yüz ayrıntısı korunumu, ortalama | 0,944 | 0,943 |
| Gölgede yazılımın algıladığı yüz | 4 | 4 |
| Ortalama aydınlanma (lüks) | 2,915 | 1,974 |

## Hassasiyet

Duvar görüntüsü, kaymanın kendisi değil bozulma ölçülsün diye izdüşümle hizalandı.

| Durum | SSIM | Korelasyon | Yüz ayrıntısı | Algılanan yüz |
|---|---|---|---|---|
| LED yana -10 mm | 0,834 | 0,938 | 0,934 | 4 |
| LED yana -5 mm | 0,881 | 0,975 | 0,943 | 4 |
| LED yana +5 mm | 0,877 | 0,976 | 0,940 | 4 |
| LED yana +10 mm | 0,831 | 0,946 | 0,931 | 4 |
| LED yukarı/aşağı -10 mm | 0,848 | 0,946 | 0,933 | 4 |
| LED ileri/geri -10 mm | 0,894 | 0,981 | 0,942 | 4 |
| LED yukarı/aşağı +10 mm | 0,850 | 0,945 | 0,934 | 4 |
| LED ileri/geri +10 mm | 0,883 | 0,975 | 0,943 | 4 |
| Heykel 3° dönük | 0,874 | 0,975 | 0,933 | 4 |
| Heykel 8° dönük | 0,805 | 0,946 | 0,865 | 4 |
| Duvar 250 mm | 0,891 | 0,980 | 0,940 | 4 |
| Duvar 350 mm | 0,891 | 0,980 | 0,941 | 4 |
| Duvar 700 mm | 0,894 | 0,981 | 0,946 | 4 |
| Duvar 1000 mm | 0,888 | 0,980 | 0,948 | 4 |
| Işık açıklığı 0,5 mm | 0,882 | 0,980 | 0,933 | 4 |
| Işık açıklığı 1,5 mm | 0,886 | 0,980 | 0,937 | 4 |
| Işık açıklığı 2,5 mm | 0,883 | 0,980 | 0,940 | 4 |
| Işık açıklığı 3,5 mm | 0,895 | 0,981 | 0,943 | 4 |
| Işık açıklığı 5,0 mm | 0,900 | 0,980 | 0,946 | 4 |

## Işık kapalıyken portre ne kadar seçiliyor?

Deliklerden görünen desen ile hedefin korelasyonu; 0 soyut, 1 portre açıkça görünür.

| Bakış | Değer |
|---|---|
| LED konumu | 0,958 |
| Karşıdan 1,5 m | 0,587 |
| 20° yandan | 0,382 |
| 40° yandan | 0,074 |

## Geometri doğrulaması

| Parça | Kapalı ağ | Gövde | Üçgen | Hacim cm3 | Baskı ölçüsü mm | Sığar |
|---|---|---|---|---|---|---|
| panel_1 | evet | 1 | 103814 | 66,3 | 151,6 x 20,4 x 205,2 | evet |
| taban_govde | evet | 1 | 16858 | 133,7 | 150,0 x 120,0 x 30,0 | evet |
| taban_damar | evet | 26 | 14360 | 1,9 | 146,0 x 116,0 x 0,6 | evet |
| taban_kapak | evet | 1 | 1760 | 40,5 | 143,5 x 113,5 x 2,5 | evet |
| led_kol | evet | 1 | 472 | 29,8 | 16,0 x 240,0 x 25,0 | evet |
| led_dikme | evet | 1 | 228 | 7,8 | 120,8 x 12,0 x 6,0 | evet |
| led_baslik | evet | 1 | 800 | 6,6 | 28,0 x 28,0 x 23,2 | evet |
| led_arka_kapak | evet | 1 | 972 | 4,8 | 28,0 x 25,5 x 28,0 | evet |
| aciklik | evet | 1 | 272 | 0,4 | 22,0 x 22,0 x 0,8 | evet |
| isik_maskesi | evet | 1 | 4840 | 12,5 | 49,8 x 49,8 x 54,8 | evet |

- Heykel + taban gerçek dış ölçüsü (G x D x Y): 152 x 120 x 221 mm (kabartmalı paneller ışık konisiyle birlikte biraz büyür)
- Montajda çakışma: yok
- Kabartma dışındaki desteksiz sarkma alanı (yataydan 40 dereceden yatık): 198 mm2
- LED uzaklık ayar aralığı: 180-252 mm
- LED soğutucusu için kaba sıcaklık tahmini (1 W, 26 cm2 yüzey, 25 °C oda): 54 °C; ölçülmedi
- Kaba plastik üst sınırı (tam dolu, PLA): 377 g
