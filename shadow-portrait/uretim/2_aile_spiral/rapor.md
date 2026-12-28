# Optik ve geometri raporu: spiral

> Bütün optik değerler **simülasyondur**: dışa aktarılan üçgen ağın ışın takibinden gelir. Fiziksel baskı yapılmadı. Gerçek sonuç baskı kalitesine, LED'e, duvara ve ortam ışığına göre farklı olur.

## Uygunluk

- **BİLGİ**: Heykel en az 110 mm yüksek bir altlıkta durmalı; altlık heykel merkezinden duvara doğru en çok 147 mm uzanabilir.
- **UYARI**: En küçük yüzde yatayda 18 delik var; kişi benzerliği zayıf olabilir (22+ önerilir).
- **BİLGİ**: Sayısal ölçütler sağlandı. Bu bir simülasyon sonucudur; fiziksel baskıyla doğrulanmadı.

## Optik düzen

| Değer | |
|---|---|
| Büyütme | 3,273 |
| Işık açıklığı | 3,5 mm |
| Altlık yüksekliği (`altlik` klasöründeki parçalar) | 150 mm |
| Portrenin alt kenarı, masadan yükseklik | 44 mm |
| Yarı gölge, duvarda (geometrik) | 7,955 mm |
| Yarı gölge, heykel düzlemi karşılığı | 2,431 mm |
| Dış kenar %10-90 geçişi (ışın takibi) | 5,070 mm |
| Portre aydınlanması, 95. yüzdelik | 7,358 lüks (40 lm varsayımıyla) |

## Hedefe benzerlik

| Ölçüt | Değer |
|---|---|
| Benzerlik (korelasyon, delik ölçeğinde) | 0,981 |
| SSIM (delik ölçeğinde) | 0,891 |
| SSIM (ham, delikler tek tek görünür) | 0,281 |
| RMS ton hatası | 0,074 |
| Silüet uyumu (IoU) | 0,894 |
| Kontrast oranı (açık : koyu, ortam ışığı dahil) | 6,856 |
| Yüz ayrıntısı korunumu, ortalama | 0,931 |
| Yüz ayrıntısı korunumu, en zayıf yüz | 0,915 |
| Hedefteki yüz sayısı | 4 |
| Gölgede yazılımın algıladığı yüz | 4 |
| Kıyas: hedefte algılanan yüz | 4 |
| En küçük yüzde yatay delik sayısı | 18,198 |
| Kontrol: düz gri görüntünün SSIM'i | 0,203 |
| Kontrol: ters çevrilmiş hedefin SSIM'i | 0,201 |

## Baskı çözünürlüğünün etkisi

Deliklerin her kenarı 0,1 mm daraltıldı ve köşeler 0,16 mm katmana yuvarlandı (varsayım).

| Ölçüt | İdeal | Baskı etkili |
|---|---|---|
| SSIM (delik ölçeğinde) | 0,891 | 0,868 |
| Benzerlik (korelasyon, delik ölçeğinde) | 0,981 | 0,973 |
| Yüz ayrıntısı korunumu, ortalama | 0,931 | 0,935 |
| Gölgede yazılımın algıladığı yüz | 4 | 4 |
| Ortalama aydınlanma (lüks) | 3,561 | 2,472 |

## Hassasiyet

Duvar görüntüsü, kaymanın kendisi değil bozulma ölçülsün diye izdüşümle hizalandı.

| Durum | SSIM | Korelasyon | Yüz ayrıntısı | Algılanan yüz |
|---|---|---|---|---|
| LED yana -10 mm | 0,755 | 0,914 | 0,894 | 4 |
| LED yana -5 mm | 0,858 | 0,971 | 0,926 | 4 |
| LED yana +5 mm | 0,862 | 0,974 | 0,925 | 4 |
| LED yana +10 mm | 0,762 | 0,917 | 0,899 | 4 |
| LED yukarı/aşağı -10 mm | 0,762 | 0,926 | 0,892 | 4 |
| LED ileri/geri -10 mm | 0,879 | 0,977 | 0,930 | 4 |
| LED yukarı/aşağı +10 mm | 0,764 | 0,927 | 0,899 | 4 |
| LED ileri/geri +10 mm | 0,878 | 0,976 | 0,930 | 4 |
| Heykel 3° dönük | 0,778 | 0,949 | 0,877 | 4 |
| Heykel 8° dönük | 0,613 | 0,828 | 0,632 | 4 |
| Duvar 250 mm | 0,889 | 0,980 | 0,926 | 4 |
| Duvar 350 mm | 0,890 | 0,980 | 0,928 | 4 |
| Duvar 700 mm | 0,886 | 0,980 | 0,935 | 4 |
| Duvar 1000 mm | 0,884 | 0,980 | 0,936 | 4 |
| Işık açıklığı 0,5 mm | 0,872 | 0,978 | 0,928 | 4 |
| Işık açıklığı 1,5 mm | 0,878 | 0,979 | 0,926 | 4 |
| Işık açıklığı 2,5 mm | 0,883 | 0,980 | 0,928 | 4 |
| Işık açıklığı 3,5 mm | 0,887 | 0,980 | 0,932 | 4 |
| Işık açıklığı 5,0 mm | 0,897 | 0,980 | 0,936 | 4 |

## Işık kapalıyken portre ne kadar seçiliyor?

Deliklerden görünen desen ile hedefin korelasyonu; 0 soyut, 1 portre açıkça görünür.

| Bakış | Değer |
|---|---|
| LED konumu | 0,935 |
| Karşıdan 1,5 m | 0,283 |
| 20° yandan | 0,217 |
| 40° yandan | 0,087 |

## Geometri doğrulaması

| Parça | Kapalı ağ | Gövde | Üçgen | Hacim cm3 | Baskı ölçüsü mm | Sığar |
|---|---|---|---|---|---|---|
| panel_1 | evet | 1 | 48826 | 44,7 | 151,6 x 205,2 x 6,0 | evet |
| panel_2 | evet | 1 | 47488 | 50,6 | 164,6 x 214,7 x 6,0 | evet |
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
