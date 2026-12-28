# Fiziksel prototip test prosedürü

Sıra önemlidir: küçük numune geçmeden büyük heykeli basmayın.

## A. Kalibrasyon ve optik numune (`uretim/1_optik_test_seti`)

Basın: `test_rayi`, `aciklik_2_5mm`, `kalibrasyon_plakasi`, `asama1_isim_plaka`, `asama2_siluet_plaka`, `asama3_portre_plaka`.
Bütün plakalar yatık, 0,16 mm katman, mat siyah PLA.

1. **Delikler.** Plakanın sol üstündeki sütunlar 0,6 / 0,8 / 0,9 / 1,0 / 1,2 / 1,4 / 1,6 / 2,0 mm, yarıklar 0,4 / 0,5 / 0,6 / 0,8 / 1,0 / 1,2 mm.
   Her sütunda dört deliğin dördü de açıksa o çap güvenilirdir. *En küçük delik* ayarına bu değeri girin.
2. **Daralma.** 2,0 mm deliği kumpasla (düz kenardan düz kenara) ölçün. `(2,0 - ölçüm) / 2` değerini `hole_shrink` ayarına ve
   dilimleyicinin delik telafisine girin.
3. **Sızıntı.** LED'i dolu bölgeye dayayın. Karanlıkta ışık görünüyorsa kalınlığı artırın.
4. **Gölge.** Plakayı raya, LED'i açıklığın arkasına takın. Plaka - duvar 250 mm, oda karanlık. Portre için önce 2,5 mm, sonra 3,5 mm
   açıklığı deneyin. Telefonu sabitleyip pozlamayı kilitleyerek fotoğraflayın.

| Ölçüm | Beklenen (simülasyon) | Geçme ölçütü |
|---|---|---|
| Duvardaki plaka genişliği (70 mm) | 229 mm | ±5 mm |
| Plaka kenarının %10-90 geçişi, 2,5 mm açıklık | ~3,9 mm | < 6 mm |
| İsim | Okunur | 3 m'den 3 kişinin 3'ü okur |
| Silüet | Profil net | Burun ve çene ayrılıyor |
| Portre | Yüz algılanıyor | 5 kişinin 4'ü yüz görüyor |

## B. Tam boy heykel

1. Panelleri basın; tıkalı delikleri arkadan ışıkla sayın. %1'den fazlaysa ayarları düzeltip yeniden basın.
2. Heykel 150 mm altlık üzerinde; LED 220 mm, taban altından yükseklik 110 mm, duvar 500 mm. Büyütme 3,27: 150 mm heykel duvarda ~490 mm genişlik verir.
3. LED'i ±5 ve ±10 mm kaydırın, duvarı 350 / 700 / 1000 mm yapın; rapordaki hassasiyet tablosuyla karşılaştırın.
4. Lüksmetre ile açık ve koyu bölgeyi ölçün. Oranı rapordaki *Kontrast oranı* ile karşılaştırın, `lumens` ayarını gerçeğe göre düzeltin.
5. Kişileri tanıyan 5 kişiye kim olduklarını sorun. En az 4'ü bilmeli.
6. 1 saat sonra soğutucu ve başlık sıcaklığını ölçün (sınır 60 °C).
7. Sonuçları yazın: tarih, malzeme, ayarlar, ölçümler, fotoğraf.

## Başarısızlık durumları

| Belirti | Olası neden | Çözüm |
|---|---|---|
| Görüntü tümüyle bulanık | Kaynak büyük, difüzör açıklıktan uzak | 2,5 veya 1,5 mm açıklık; filmi açıklığa yaslayın |
| Noktalar ayrı ayrı görünüyor | Kaynak küçük | 3,5 mm açıklık |
| Çift gölge | LED'de birden çok çip veya yansıma | Tek çipli LED; başlık içi mat siyah |
| Görüntü soluk | Oda aydınlık, akı düşük | Odayı karartın; duvarı 300 mm'ye yaklaştırın |
| Portre yarım kesik | Işık maskesi ters veya LED eksen dışı | Maskeyi çevirin; yüksekliği 110 mm yapın |
| Spiral'de şeritler arasında çizgi | Paneller veya LED kaymış | LED'i ±5 mm oynatıp en ince çizgide sabitleyin |
| Küçük delikler kapalı | Fazla akış, yüksek hız, nemli filament | Akış kalibrasyonu, kurutma, *En küçük delik* 1,0-1,1 |
| Delikler arası duvar kopuyor | Duvar çok ince | *En ince duvar* 0,9-1,0; adımı aynı oranda artırın |
| Gölge genel olarak koyu | Delik daralması | `hole_shrink` ölçün, dilimleyicide telafi edin |
| Yüz tanınmıyor | Yüz başına delik az, fotoğraf düz ışıkta | Kolaj, daha büyük heykel, yandan ışıklı fotoğraf, kontrast artışı |
| Dik panel devriliyor | Tabla teması dar | Kenarlık 8 mm; Spiral'i yatık basın |
| Başlık yumuşuyor | Aşırı ısı | Akımı düşürün, soğutucuyu büyütün, PETG kullanın |
| Geçme çok sıkı / gevşek | Tolerans | *Geçme payı* 0,15-0,30 |
