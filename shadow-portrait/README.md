# Shadow Portrait

Fotoğraftan, LED ile aydınlatıldığında duvara portre gölgesi düşüren 3B baskı heykel üreten masaüstü yazılımı.
Projektör, ekran veya baskılı mercek yoktur: görüntüyü yalnız heykelin delikleri oluşturur.

> **Durum:** Bütün sonuçlar simülasyondur. Hiçbir parça henüz basılmadı veya fiziksel olarak denenmedi.
> İlk adım `uretim/1_optik_test_seti` klasöründeki küçük numunedir ([docs/TEST.md](docs/TEST.md)).

![Altı form ve ışın takibiyle hesaplanan duvar görüntüleri](docs/alti_form.png)

## Windows kurulumu

1. [python.org](https://www.python.org/downloads/) adresinden 64 bit **Python 3.12** kurun ("py launcher" seçili kalsın).
2. Bu klasörü bilgisayarınıza indirin ve `kur.bat` dosyasına çift tıklayın (internet gerekir).
3. `baslat.bat` ile uygulamayı açın. Kurulumdan sonra internet gerekmez; fotoğraf bilgisayarınızdan çıkmaz.

Ekran kartı gerekmez. İsteğe bağlı `exe_olustur.bat`, Python'suz bilgisayarlar için bir klasör üretir.
Yazılım Linux'ta test edildi. Bağımlılıkların Windows paketleri olduğu doğrulandı, ama `.bat` dosyaları bir Windows
bilgisayarda çalıştırılmadı.

## Kullanım

![Arayüz](docs/arayuz.png)

1. **JPG / PNG yükle.** Bulunan yüzler turuncu kutuyla gösterilir. Gözlüklü veya küçük yüzler kaçabilir:
   eksik yüzü merkezinden sürükleyerek çizin, yanlış kutuyu sağ tıkla silin. Birden çok kişi varsa *Yüz kolajı* yerleşimini seçin.
2. Formu, ölçüleri, LED ve duvar uzaklığını ayarlayın.
3. **Hesapla ve simüle et.** Hedef ile hesaplanan gölge yan yana gelir. `HATA` satırı varsa tasarım uygun değildir.
4. **STL / 3MF ve rapor dışa aktar.**

Komut satırı:

```
baslat.bat uret aile.jpg --form spiral --yerlesim kolaj --cikti uretim\ozel\aile
baslat.bat uret aile.jpg --form family_bond --ayar width=200 --ayar base_width=200 --ayar total_height=265 ^
           --ayar light_distance=245 --ayar light_height=130 --cikti uretim\ozel\buyuk
baslat.bat uret aile.jpg --yerlesim kolaj --yuz 44.8,44.2,7.2 --yuz 54.9,47.0,6.8 --cikti uretim\ozel\elle
baslat.bat altlik proje.shadow.json --cikti uretim\ozel\altlik
baslat.bat test-seti --isim "YILMAZ" --foto portre.jpg --cikti uretim\ozel\test
baslat.bat toplu siparisler.json
```

`--yuz x,y,genişlik`: yüz merkezi ve genişliği, fotoğrafın yüzdesi.

`siparisler.json`: `[{"foto": "a.jpg", "cikti": "a", "ayarlar": {"form": "spiral", "layout": "kolaj"}}]`

`uretim/ozel/` klasörü Git'e eklenmez; müşteri fotoğraflarından üretilen dosyaları oraya yazın.

## Klasörler

| Klasör | İçerik |
|---|---|
| `shadow_portrait/` | Kaynak kod. Parametrik model `forms.py`, `geometry.py`, `hardware.py` içinde |
| `uretim/1_optik_test_seti` | İsim, silüet, portre ve kalibrasyon plakaları, test rayı |
| `uretim/2_aile_spiral` | Dört kişilik **sentetik** aile, önerilen form: STL, 3MF, çizimler, rapor |
| `uretim/3_aile_family_bond` | Aynı aile, Family Bond formu |
| `uretim/4_alti_form_tek_kisi` | Altı formun tamamı, tek sentetik kişi: 3MF, görseller, rapor |
| `docs/` | [Uygulanabilirlik](docs/UYGULANABILIRLIK.md), [Üretim](docs/URETIM.md), [Test](docs/TEST.md) |

Her paketteki `proje.shadow.json` düzenlenebilir parametrelerdir (arayüzde *Proje aç*, komut satırında `--proje`).
Fotoğraf projeye kaydedilmez, yeniden seçilir. STEP çıktısı yoktur.

## Testler

`pip install -r requirements-dev.txt` ardından `python -m pytest tests`. Testler yarı gölgeyi kapalı biçimli çözümle,
Embree'yi ayrı bir ışın çözücüyle, 3B gölgeyi 2B maskeyle karşılaştırır; bütün form ve kiplerde kapalı ağ ve çakışma arar.
