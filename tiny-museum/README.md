# Tiny Museum

*Küçük eller, ölümsüz anılar.*

Çocukların resimlerini, el işlerini ve başarılarını telefonda bir müzeye dönüştüren kişisel Android uygulaması.
Hesap, reklam, takip ve bulut yoktur. Uygulamanın internet izni de yoktur: anılar siz yedek almadıkça
veya paylaşmadıkça telefondan çıkmaz.

Android 8.0 ve üzeri telefonlarda çalışır.

## Telefona kurulum

1. `TinyMuseum.apk` dosyasını telefona indirin. Bilgisayardaysa USB kabloyla telefonun **İndirilenler** klasörüne kopyalayın.
2. Telefonda **Dosyalarım** (veya **Dosyalar**) uygulamasını açın, **İndirilenler** klasörüne girin.
3. `TinyMuseum.apk` dosyasına dokunun.
4. Telefon "bilinmeyen uygulama" uyarısı verirse **Ayarlar**'a dokunun, **Bu kaynağa izin ver** seçeneğini açın ve geri dönün.
   Uyarı, uygulama Play Store'dan gelmediği için çıkar.
5. **Yükle**'ye dokunun. Play Protect sorarsa **Yine de yükle**'yi seçin.
   Samsung telefonlarda kurulum engellenirse: Ayarlar → Güvenlik ve gizlilik → **Otomatik Engelleyici**'yi kapatın,
   kurun, sonra tekrar açın.
6. **Aç**'a dokunun ve çocukların doğum tarihlerini girin.
7. 4. adımdaki izni kurulumdan sonra kapatabilirsiniz.

## Yeni sürüm kurarken anıları korumak

1. Önce yedek alın: **Ayarlar → Yedek al**.
2. Yeni APK dosyasına dokunun ve **Güncelle**'yi seçin.
3. **Eski uygulamayı silmeyin.** Uygulamayı silmek veya "Verileri temizle" demek bütün anıları siler.

"Uygulama yüklenmedi" veya "imza uyuşmuyor" hatası çıkarsa yeni APK başka bir anahtarla imzalanmıştır.
Eskisini silmeyin; APK'yı doğru anahtarla yeniden derleyin.

## Yedekleme

Fotoğraflar uygulamanın özel alanında tutulur. Telefon bozulur veya kaybolursa yalnızca yedekten geri gelir.

- **Yedek al:** Tek dosya oluşturur. Parola koyarsanız dosya şifrelenir. Parola unutulursa yedek açılamaz.
- Yedek dosyasını bilgisayara veya USB belleğe de kopyalayın. Yalnızca aynı telefonda duran yedek, telefon kaybolursa işe yaramaz.
- **Yedekten geri yükle:** *Birleştir* mevcut anıları korur. *Tamamen değiştir* telefondakileri siler.
- **Klasör olarak dışa aktar:** Fotoğrafları klasörlere ayırır ve bir liste ekler. Bu kopya şifresizdir.

## Bilmeniz gerekenler

- **Zaman kapsülü** yalnızca telefonun tarihine bakar. Güçlü bir güvenlik veya şifreleme değildir; telefonun tarihi değiştirilirse açılabilir.
- **Uygulama kilidi** uygulamayı açmayı engeller. Telefondaki dosyaları ayrıca şifrelemez. Telefonun kendi ekran kilidini de kullanın.
- Kilit PIN'i unutulursa sıfırlanamaz. Uygulamayı silip yedekten geri yüklemek gerekir.

## Kaynaktan derleme

1. [Android Studio](https://developer.android.com/studio)'yu kurun ve **Open** ile `tiny-museum` klasörünü açın. Gerekli dosyaların inmesini bekleyin.
2. Size verilen `keystore.properties`, `tiny-museum.jks` ve `family.properties` dosyalarını `tiny-museum` klasörüne koyun.
3. Alttaki **Terminal** bölümüne yazın (Mac/Linux'ta `./gradlew`):

   ```
   gradlew.bat assembleRelease
   ```

4. APK burada oluşur: `app/build/outputs/apk/release/app-release.apk`

Testler: `gradlew.bat testDebugUnitTest`

### Depoda olmayan dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `tiny-museum.jks`, `keystore.properties` | İmza anahtarı ve parolası. Kaybolursa mevcut uygulama güncellenemez. |
| `family.properties` | İlk kurulumda gelen profil adları. Örneği: `family.properties.example` |

Bu dosyalar `.gitignore` içindedir. **Depoya yüklemeyin.**

### Yeni sürüm hazırlarken

- `app/build.gradle.kts` içindeki `versionCode` değerini artırın.
- Veritabanı tabloları değişirse `MuseumDatabase` sürümünü artırın ve `Migrations.kt` dosyasına geçiş ekleyin.
  Geçiş yazılmazsa uygulama verileri silmez, açılmayı reddeder.
- `app/schemas` klasörünü silmeyin.

## Proje yapısı

`app/src/main/java/com/tinymuseum/app/` altında:

| Klasör | İçerik |
|---|---|
| `data` | Room veritabanı, ayarlar, veri erişimi |
| `domain` | Yaş hesabı, filtreler, "geçmişte bugün" |
| `media` | Fotoğraf, video ve ses dosyaları |
| `backup` | Yedekleme, geri yükleme, dışa aktarma |
| `book` | Anı kitabı ve PDF |
| `security`, `reminder` | PIN, haftalık hatırlatma |
| `ui` | Ekranlar (Jetpack Compose) |

## Lisanslar

Yazı tipleri: Cormorant Garamond ve Figtree (SIL OFL 1.1, metinler `app/src/main/assets/licenses` içinde),
simgeler: Material Symbols (Apache 2.0).
