# Uygulanabilirlik analizi

## Sonuç

Ürün optik olarak uygulanabilir görünüyor, üç koşulla:

1. **Yüz başına yatayda en az ~22 delik.** 150 x 220 mm heykelde dört kişilik grup fotoğrafı olduğu gibi kullanılırsa
   yüz başına 6-8 delik düşer ve yüzler kaybolur. *Yüz kolajı* bunu 18'e, 200 x 265 mm heykel 23'e çıkarır.
2. **Karanlık oda.** Tahmini portre aydınlanması ~6 lükstür (açıklıktan 40 lm çıktığı varsayımıyla). Ortam ışığı 1 lüks civarında olmalı.
3. **LED uzakta olmalı.** 120 mm derinliğindeki tabana sığmaz; bu yüzden tabandan çıkan ayarlı bir kol eklendi (LED - heykel 220 mm).

## Yöntem

LED'den çıkan her ışın, heykelin nominal düzleminde bir `(u, w)` noktasından geçer. Malzemeyi ışın boyunca ileri geri
taşımak noktasal ışıkta gölgeyi değiştirmez. Portre `(u, w)` üzerindeki delik deseninde, sanat formu ise derinlik
fonksiyonunda yaşar; ikisi birbirinden bağımsız seçilir. Testler bu eşitliği altı formda da doğrular (uyumsuz piksel < binde 1).

Gerçek LED nokta değildir. Yarı gölge genişliği, `s` açıklık çapı ve `M` büyütme için:

- Duvarda `s (M - 1)`: 3,5 mm açıklık ve M = 3,27 için 8,0 mm
- Heykel düzleminde `s (1 - 1/M)`: 2,4 mm, yani bir delik adımı

Bu eşitlik bilerek seçildi: yarı gölge delik adımına eşit olduğunda noktalar kaynaşıp gri tona dönüşür. Tek kişilik gerçek
portre taramasında ham SSIM, 0,5 mm açıklıkta 0,10 iken 3,5 mm'de 0,38 oldu. İsim ve silüette ise küçük açıklık daha iyidir.

## Yöntemlerin karşılaştırması

| Yöntem | Karar | Neden |
|---|---|---|
| Perspective projection | **Kullanılıyor** | Delikler LED'e yakınsayan konilerdir; kalın duvar ek gölge yapmaz |
| Ray casting / tracing | **Kullanılıyor** | Doğrulama: duvardan açıklığın 64 noktasına, bütün parçalarla (Embree) |
| Shadow casting geometry | **Kullanılıyor** | Delikler hücre bütünlüğüyle iki derinliğe bölünür (Spiral) |
| Halftone perforation | **Kullanılıyor** | FDM yarı saydam ton veremez; gri, delik alanıyla verilir |
| Inverse rendering | **Kullanılıyor** | Delik boyutları, yarı gölgeli tahmin ile hedef farkına göre yinelemeli düzeltilir |
| Anamorphic projection | **Kullanılıyor** | Kıvrımlı yüzeyde delik konum ve boyutu ışığa göre ölçeklenir |
| Computational shadow sculpture | Kısmen | Mitra ve Pauly (2009) çok ışıklı ikili gölgeleri hedefler; burada tek ışık ve gri ton var |
| Voxel carving | Kullanılmıyor | 0,2 mm voksel yüz milyonlarca hücre ister, delik kenarını basamaklar |
| Differentiable rendering | Kullanılmıyor | Tek ışıkta problem delik alanında neredeyse doğrusal; basit geri besleme yakınsıyor |
| Topology optimization | Kullanılmıyor | Taşıyıcılık sorunu yok; bağlantı kuralı (delikler arası duvar, köprüler) yeterli |

Kaynak: [Mitra & Pauly, Shadow Art](https://infoscience.epfl.ch/record/149329),
[Neural Shadow Art](https://arxiv.org/html/2411.19161v2).

## Sayısal sonuçlar (simülasyon, kolaj; belirtilmedikçe 150 x 220 mm)

| | Spiral, sentetik | Family Bond, sentetik | Spiral, gerçek fotoğraf | Spiral 190 x 255 ince desen, gerçek fotoğraf |
|---|---|---|---|---|
| SSIM, delik ölçeğinde | 0,89 | 0,9 | 0,9 | 0,88 |
| SSIM, ham | 0,28 | 0,35 | 0,28 | 0,38 |
| Korelasyon | 0,98 | 0,98 | 0,97 | 0,98 |
| Silüet uyumu (IoU) | 0,89 | 0,87 | 0,85 | 0,87 |
| Yüz ayrıntısı korunumu | 0,93 | 0,94 | 0,9 | 0,92 |
| Kontrast oranı | 6,86 | 7,05 | 6,22 | 6,89 |
| Yüz başına delik | 18 | 18 | 18 | 26 |
| Algılanan yüz (hedefte algılanan) | 4/4 (4/4) | 4/4 (4/4) | 3/4 (4/4) | 3/4 (3/4) |
| Baskı etkisiyle SSIM | 0,87 | 0,88 | 0,88 | 0,82 |
| LED 10 mm yana kayınca SSIM | 0,76 | 0,84 | 0,74 | 0,75 |
| Işık kapalı, karşıdan benzerlik | 0,28 | 0,62 | 0,22 | 0,16 |

Kontrol amaçlı düz gri görüntünün SSIM'i 0,2-0,36 arasıdır. "Delik ölçeğinde SSIM" iki görüntüyü de yarım delik adımıyla
yumuşatır; ham değer çok daha düşüktür ve raporda ayrıca verilir.

## Dört kişi hangi forma sığar?

| Form (150 x 220 mm, kolaj) | Yüz başına delik | Sonuç |
|---|---|---|
| Spiral, Harmony, Family Bond | 18 | Uygun, uyarılı |
| Ocean Wave | 18 | Yüz alanının ~%5'i dalga tepesinde kesiliyor; yazılım reddeder |
| Tree of Life | 13 | Yazılım reddeder; 1-2 kişi için |
| Infinity | 11 | Yazılım reddeder; 1 kişi için |

## Bilinen sınırlar

- **Soyutluk:** Tek katmanlı formlarda portre, ışık kapalıyken tam karşıdan kısmen seçilir (benzerlik 0,6-0,7). Yandan kaybolur.
  İki katmanlı Spiral'de karşıdan ~0,24'e iner. "Portre hiç görünmez" vaadi yalnız Spiral için makul.
- **Kişi benzerliği ölçülmedi.** Yazılım "yüz algılandı" der; "doğru kişi tanındı" demez.
- **Gerçek aile fotoğrafı** ile denendi; kişisel olduğu için fotoğraf ve çıktıları depoda yoktur. Deneme üç eksik gösterdi ve
  düzeltildi: gölgede kalan yüzlerin siyah lekeye dönmesi (yüz başına ton dengeleme), arkadaki kişinin zemine karışması
  (kişiyi tek başına ayırma) ve gözlüklü ya da küçük yüzlerin bulunamaması (elle işaretleme).
- **Arka plan kaldırma** (GrabCut) karmaşık arka planlarda hata yapabilir. Yüz bulucu yandan veya çok eğik yüzleri kaçırabilir.
- Simülasyon, delik içi yansımayı, plastikten sızan ışığı, delik iplenmesini ve duvar dokusunu içermez.
