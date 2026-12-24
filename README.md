# İngilizce Öğreniyorum 🦉

2. sınıf öğrencileri için İngilizce öğrenme uygulaması: MEB 2. sınıf üniteleri ve ek konular, kelime kartları,
hafıza oyunu, yazma, sesli resimli kitaplar (Kolay / Orta / Zor), çizgi filmler, deneme ve yazılı provaları,
mikrofonla karşılıklı konuşma.

## Klasörler

| Klasör | İçerik |
|---|---|
| `docs/` | Uygulamanın kendisi (HTML/JS). iPad sürümü olarak GitHub Pages ile buradan yayınlanır. |
| `android/` | Aynı uygulamayı APK olarak paketleyen Android projesi. `app/src/main/assets/` içine `docs/` dosyaları kopyalanır. |
| `tiny-museum/` | Ayrı bir uygulama: çocukların anılarını saklayan kişisel Android müzesi. Bkz. [README](tiny-museum/README.md). |

## iPad'e kurulum

1. iPad'de **Safari** ile `https://volkankamar.github.io/ingilizce-ogreniyorum/` adresini açın.
2. **Paylaş ⬆️ → Ana Ekrana Ekle**.
3. İlk açılıştan sonra internetsiz de çalışır.

Yeni sürüm yayınlarken `docs/sw.js` içindeki `VERSION` değerini artırın; iPad bir sonraki açılışta günceller.

## Android APK derleme

1. `docs/` içindeki dosyaları `android/app/src/main/assets/` içine kopyalayın.
2. İmza anahtarını (`keystore.jks`) `android/` klasörüne koyun ve yanına `android/keystore.properties` oluşturun:
   ```
   storeFile=keystore.jks
   storePassword=...
   keyAlias=app
   keyPassword=...
   ```
   Bu iki dosya `.gitignore` ile depodan hariç tutulur; **depoya yüklemeyin**.
3. `cd android && gradle assembleRelease` → `app/build/outputs/apk/release/app-release.apk`

Telefondaki uygulamanın güncellenebilmesi için her sürüm **aynı** anahtarla imzalanmalıdır.
