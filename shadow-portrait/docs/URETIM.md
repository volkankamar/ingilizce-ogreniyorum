# Üretim: Snapmaker U1

## Yazıcı verileri

| Özellik | Değer | Kaynak |
|---|---|---|
| Baskı hacmi | 270 x 270 x 270 mm | [Snapmaker](https://www.snapmaker.com/snapmaker-u1/specs), [SSS](https://wiki.snapmaker.com/en/FAQ/u1) |
| Kafa | 4 bağımsız kafa, 0,4 mm paslanmaz çelik nozul | aynı |
| En yüksek nozul / tabla | 300 °C / 100 °C | [AU](https://www.snapmaker.com/en-AU/snapmaker-u1/specs), [CA](https://www.snapmaker.com/en-CA/snapmaker-u1/specs) |
| Kafalar arası konum | 0,04 mm içinde | Snapmaker |
| Katman yüksekliği aralığı | **Resmi değer bulunamadı** | Dilimleyici profilinden kontrol edin |

Bu değerler Snapmaker sayfalarının arama özetlerinden alındı; sayfalara doğrudan erişilemedi. Siparişten önce göz atın.

## Baskı ayarları (başlangıç önerisi, denenmedi)

Kolay yol: paketteki `tabla_*.3mf` dosyalarını dilimleyicide açın. Parçalar ayrı nesnelerdir; renkleri kafalara siz atayın.

| Parça | Malzeme | Yön | Katman | Duvar / dolgu | Destek |
|---|---|---|---|---|---|
| Spiral panelleri | Mat siyah PLA | Yatık, ön yüz tablada | 0,16 | 6 duvar, %100 | Yok |
| Diğer paneller | Mat siyah PLA | Dik, 5-8 mm kenarlık (brim) | 0,16 | 6 duvar, %100 | Formun alt eteği; delik içlerinde **kapalı** |
| Taban gövdesi + damar | Ceviz tonlu PLA + koyu kahve PLA | Ters | 0,20 | 3 duvar, %15 | Panel yuvaları ve kablo deliği kontrol edilsin |
| Taban kapağı, kol, dikme | PLA veya PETG | Düz / yan | 0,20 | 4 duvar, %40 | Kol soketi yok |
| LED başlığı, arka kapak, açıklık, ışık maskesi | **Siyah PETG** | Listedeki yön | 0,16 | 4 duvar, %100 | Arka kapak kulakları |

- Panel hızı: dış duvar 40-60 mm/s. "Dış duvar önce" ve düşük akış, delik doğruluğuna yardım eder.
- Dilimleyicide **delik telafisi** ayarını kalibrasyon plakası ölçüldükten sonra girin.
- Delik adımı 2,4 mm, en ince duvar 0,8 mm (iki hat), en küçük delik 0,9 mm, panel 2,4 mm, geçme payı 0,2 mm/taraf.

## PLA mı PETG mi?

| | PLA | PETG |
|---|---|---|
| Küçük delik ve iplenme | **Daha temiz** | İplenmeye yatkın |
| Mat siyah seçenek | **Bol** | Az, daha parlak |
| Isı dayanımı (camsı geçiş) | ~60 °C | **~80 °C** |
| Kırılganlık | Daha kırılgan | **Daha tok** |
| Kullanım | Heykel, taban | LED başlığı ve çevresi |

**Işık sızıntısı:** 2,4 mm dolu mat siyah yeterli olmalı; karanlıkta LED'i panele dayayıp kontrol edin. Sızarsa kalınlığı 3 mm yapın.

## Malzeme listesi (bir ürün)

| Malzeme | Adet |
|---|---|
| Mat siyah PLA | 85-120 g (panel) + ~40 g (kol, dikme) |
| Ceviz tonlu PLA + koyu kahve PLA | ~185 g üst sınır; %15 dolguyla daha az |
| Siyah PETG | ~25 g |
| 1 W, 3 V sıcak beyaz güç LED'i, Ø20 mm alüminyum PCB, **ışıyan alanı 3,5 mm'den küçük, ek lens yok** | 1 |
| Alüminyum soğutucu 20 x 20 x 10 mm + ısı iletken bant | 1 |
| İnce opal difüzör film (0,1-0,3 mm) | 10 x 10 mm |
| Sabit akım LED sürücü, 5 V giriş, 300 mA | 1 |
| 5 V USB kablo, ara anahtar | 1 |
| 2 damarlı ince kablo | 0,8 m |
| M3 ısıl geçme somun (dış Ø4,2-4,6) | 1 |
| M3 x 20 vida (kol kilidi) | 1 |
| M3 x 25 vida + somun (dikme altı ve başlık menteşesi) | 2 |
| M3 x 12 sac vidası (kapak) | 4 |
| M2,5 x 6 sac vidası (LED arka kapağı) | 2 |
| Kaymaz ayak | 4 |

## Montaj

`montaj.png`, `patlatilmis.png` ve `led_yerlesimi.png` her pakettedir.

1. M3 somunu taban altındaki kol kanalına, üstteki deliğe sıcak havya ile gömün.
2. Dikmeyi kol soketine sokup M3 x 25 ile sabitleyin.
3. LED PCB'sini ısı bandıyla soğutucuya yapıştırın. Açıklık plakasını başlığın içinden öne itin, arkasına opal filmi koyun,
   LED'i 1-2 mm arkasına yerleştirin. LED bacakları metale veya plakaya değmesin.
4. Arka kapağı takın, menteşeyi dikmeye M3 x 25 ile bağlayın. Işık maskesini öne geçirin (geniş ağız heykele bakar).
5. Kabloyu kolun yan oluğundan taban içine, sürücüye ve arka delikten dışarı alın.
6. Kolu kanala yerleştirin, alt kapağı vidalayın, kol kilidini yarım sıkın.
7. Panelleri yuvalarına bastırın. Spiral'de `panel_1` LED tarafında, `panel_2` arkada.
8. Açıklık ile heykel ön yüzü arası **220 mm**, açıklık merkezi taban altından **110 mm** olacak şekilde ayarlayıp sıkın.
9. Heykeli LED ayağıyla birlikte altlığın üstüne, koyu köşe işaretlerinin arasına koyun; yoksa portrenin altı duvara değil
   masaya düşer. Kendi kutunuzu kullanacaksanız raporda yazan yükseklik ve arka uzantı sınırına uyun.

Spiral'de arka panel ışık konisi nedeniyle büyüktür: gerçek toplam ölçü ~231 mm yükseklik ve ~165 mm genişliktir.

## Altlık

`altlik` klasöründedir; tek başına da üretilir: `baslat.bat altlik proje.shadow.json --yukseklik 150 --cikti altlik`.
Fiziksel olarak basılıp denenmedi.

| | 150 mm heykel | 190 mm heykel |
|---|---|---|
| Genişlik x derinlik x yükseklik | 174 x 360 x 150 mm | 214 x 371 x 150 mm |
| Plastik (tam dolu üst sınır) | ~770 g | ~900 g |

1. `altlik_on` ve `altlik_arka` ayrı tablalarda, **ters** (damarlı yüz tablada), desteksiz basılır. Katman 0,20-0,24, 3 duvar, %15 dolgu,
   en ince duvar 2 mm. Köşe kalkmasına karşı tablayı temizleyin; ön parçada kenarlık (brim) için yalnız 5 mm yer var.
2. Koyu damar ikinci renktir: gövde ve `_damar` parçasını 3MF içinde aynı konumda bırakın. Renk değişimi yalnız ilk 0,6 mm'dedir.
3. İki parçayı koni pimlerden hizalayın, alttan girerek 4 adet M4 x 16 cıvata, pul ve somunla sıkın.
4. Alttaki sekiz köşe yüzeyine 2-3 mm kauçuk ayak yapıştırın. Altlığın altı açıktır.
5. Kabloyu heykelin arkasındaki delikten içeri, altlığın arka alt ağzından dışarı alın. LED sürücüsü taban içinde kalır.
6. Heykelin ve LED ayağının altına ince kaymaz bant koyun.

## Isı ve güvenlik

Kaba hesap (doğal taşınım, 26 cm2 soğutucu yüzeyi, 1 W): soğutucu ~54 °C. PLA sınırına yakın olduğu için başlık PETG olmalıdır.
Bu değer ölçülmedi. İlk çalıştırmada 1 saat boyunca sıcaklık ölçün; soğutucu 60 °C'yi geçerse akımı 150-200 mA'e düşürün.
Sürücüsüz bağlamayın, LED'e doğrudan bakmayın, ölçüm bitmeden gözetimsiz bırakmayın.
Satış için CE (EMC, RoHS), göz güvenliği (EN 62471) ve müşteri fotoğraflarında KVKK yükümlülükleri ayrıca değerlendirilmelidir.
