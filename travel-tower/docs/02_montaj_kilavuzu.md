# Montaj kılavuzu

![Patlatılmış görünüm](../onizleme/render_exploded.png)

**Gerekenler**

| Malzeme | Adet |
|---|---|
| M4 × 12 havşa başlı vida (alt) | 1 |
| M4 × 12 bombe veya silindir başlı vida, baş en çok Ø8 × 2,6 mm (üst) | 1 |
| M3 × 12 silindir veya bombe başlı vida, baş en çok Ø6 mm | 4 |
| Jel siyanoakrilat yapıştırıcı | az miktar |
| İnce zımpara, maket bıçağı, tornavida/alyan | – |

Vidalar plastiğe kendi dişini açar. Dirençle karşılaşınca yarım tur geri alın; aşırı sıkmayın.

## A. Alt gruplar (yapıştırmalı)

1. Bütün parçaların tabla kenarındaki "fil ayağını" ve brim izlerini temizleyin. Özellikle kapağın alt dilini ve kanalları kontrol edin.
2. Bir `trim_ring` halkasını tabanın dış basamağına, diğerini üst kapağın alt basamağına yapıştırın. **Kanala yapıştırıcı taşırmayın.**
3. İki `platform_ring` halkasını katların disk kenarına alttan geçirin, alt yüzler aynı hizada olsun, 3 noktadan yapıştırın.
4. `drawer_handle` tutamağını çekmece nişinin yanlarındaki yarıklara üstten sürün, birer damla yapıştırıcı koyun.
5. `medallion_ring` halkasını madalyonun çevresine, `compass_emblem` yıldızını madalyonun ortasına yapıştırın. Uzun kollar yatay ve dikey dursun.
6. **V2/V3 kapak:** Ülke panelini kapağın yuvasında kuru deneyin, sonra yapıştırın. Ardından `trim_swirl` şeridini panel ile yuva kenarı arasındaki boşluğa, bir köşeden başlayıp kavise esneterek yerleştirin. İsim plakasını arka duvarın yuvasına aynı şekilde yapıştırın.

## B. Çerçeveler

7. Çerçeveyi tamburun yüzüne, oturacağı yerin yaklaşık 1,5 mm üstünden dayayıp aşağı itin. Alttaki iki dil diske, üstteki iki kanca tambur kenarına girer. Altı çerçeveyi takın. Fotoğrafın sürüldüğü açık kenar, önden bakınca sağdadır.

## C. Ana montaj

8. Mili çekmece gövdesinin tavanındaki altıgen yuvaya oturtun. Alttan **havşa başlı M4** ile sıkın. Vida başı tavandan taşmamalı.
9. Gövdeyi ters çevirin. Çekmeceyi **alttan** yerleştirin; arkadaki iki ray çıkıntısı yan raylara oturur.
10. İki mandal yayını tabandaki yuvalara bırakın, çıkıntılar dışa baksın. İkinci yay birincinin ters çevrilmiş hâlidir. Tabanı kapatıp 4 adet M3 ile sıkın. Çekmeceyi deneyin: yaklaşık 35 mm açılıp durmalı.
11. Ürünü düz çevirin. Arka duvarın beş tırnağını gövdenin arkasındaki yuvalara oturtun.
12. Sırayla mile geçirin: burç (flanş altta) → kat → burç → kat. Her kat kendi ağırlığıyla serbest dönmeli.
13. Döner kılıfı yukarıdan taban kanalına indirin. Kapalı konuma çevirince iki yandaki mandal oturur.
14. Üst kapağı mile, arka duvarın üst ucuna ve kılıfın üst diline aynı anda oturtun. Üstten M4 ile **yalnız boşluk kalmayana kadar** sıkın. Kılıf zorlanıyorsa çeyrek tur gevşetin.
15. Madalyonun üç pimini üst kapağa bastırın. Yapıştırmayın; bakımda arkadaki tırnak oyuğundan kaldırılır.

## Kullanım

- **Açma:** kılıfı yana doğru çevirin, 180°'de açık konumda durur.
- **Fotoğraf değiştirme:** çerçeveyi öne getirin, fotoğrafı sağ kenardan sürün. Çıkarırken pencereden parmakla sağa kaydırın. 45 × 30 mm kesin; önüne aynı ölçüde şeffaf film koyabilirsiniz. Toplam kalınlık en çok 0,5 mm.
- **Kapatma:** önce çekmeceyi itin, sonra kılıfı çevirin.

## Söküm

Madalyon → üst M4 → üst kapak → kılıf → katlar. Çekmece için yalnız tabandaki 4 adet M3'ü sökmek yeterlidir.

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| Kat sıkı dönüyor | Burcu hafif zımparalayın veya `mech_tolerance` 0,35 yapın |
| Kat sallanıyor | `mech_tolerance` 0,25 yapın, burcu ve katı yeniden basın |
| Kılıf sıkı | Üst vidayı gevşetin; kanalda yapıştırıcı veya fil ayağı arayın |
| Mandal zayıf | `closing_mechanism.scad` içinde `latch_t` 1,8 yapın |
| Mandal çok sert | `latch_t` 1,4 yapın veya çıkıntıyı zımparalayın |
| Fotoğraf gevşek | Arkasına bir kat ince karton koyun |
