# Travel Tower – üretime hazır prototip paketi

Ø85 × 120 mm, iki bağımsız döner fotoğraf katı (6 fotoğraf), hatıra çekmecesi ve mıknatıssız döner kılıf. Bütün parçalar tek parametre sisteminden (OpenSCAD) üretilir.

![Travel Tower](onizleme/render_hero.png)

## Hemen başlayın

1. `stl/04_test_ve_sablon/tolerance_gauge.stl` ve `tolerance_pin.stl` basın (yaklaşık 1 sa 50 dk). Pimin rahat döndüğü **en küçük** boşluğu bulun.
2. Sonuç 0,30 değilse `scad/main.scad` içindeki `mech_tolerance` değerini değiştirip STL'leri yeniden üretin.
3. Mekaniği denemek için `stl/01_mekanik` ve `stl/05_V1_mekanik_prototip` klasörlerini basın. Adetler `docs/03_baski_kilavuzu.md` içinde.
4. `docs/02_montaj_kilavuzu.md` ile monte edin.
5. Mekanik onaylanınca `stl/02_dekor_ortak` ve seçtiğiniz ülke panelini basın.

## Klasörler

| Klasör | İçerik |
|---|---|
| `scad/` | Düzenlenebilir kaynak. Başlangıç dosyası **`main.scad`** |
| `stl/01_mekanik` | Her modelde aynı olan mekanik parçalar |
| `stl/02_dekor_ortak` | Bütün ülkelerde ortak dekor parçaları ve kapak gövdesi |
| `stl/03_ulke_panelleri/<ülke>` | 10 ülke; kavisli tek parça, çok renkli üçlü ve düz baskı seçenekleri |
| `stl/04_test_ve_sablon` | Tolerans mastarı ve fotoğraf kesim mastarı |
| `stl/05_V1_mekanik_prototip` | Dekorsuz kapak ve arka duvar |
| `stl/06_rulmanli_alternatif` | 6803-2RS rulmanlı kat ve burç |
| `onizleme/` | Görseller, renkli GLB modeller, birleşik STL'ler (**basılmaz**, yalnız inceleme) |
| `docs/` | Tasarım raporu, montaj, baskı, kesim şablonu, ham doğrulama verileri |
| `scripts/` | STL üretimi, mekanik doğrulama, dilimleme tahmini |

## STL'leri yeniden üretmek

**Arayüzle:** `scad/main.scad` dosyasını açın, Customizer'da `part` seçin, F6, sonra F7.

**Yalnız OpenSCAD ile, toplu:**

```bash
./scripts/export_stl.sh bosnia cikti -D 'personal_name="AYŞE & CAN"' -D 'travel_date="MAYIS 2026"'
scripts\export_stl.bat bosnia cikti        # Windows
```

`panel_curved` (silindire sarılı kabartma) OpenSCAD 2021.01'de çok uzun sürer (testimde 9 dakikada bitmedi ve durduruldu); `SKIP_CURVED=1` ile atlayabilirsiniz. OpenSCAD'in Manifold motorlu yeni sürümlerinde hızlı olması beklenir (bu projede denenmedi).

**Python ile (hepsi yaklaşık yarım dakika, önerilen):**

```bash
pip install trimesh numpy scipy manifold3d networkx
python3 scripts/build_all.py            # 76 STL + kapalılık/manifold denetimi
python3 scripts/verify.py               # 19 mekanik kontrol
python3 scripts/verify.py product_diameter=95 photo_width=50 photo_height=35 product_height=131
python3 scripts/slice_estimate.py       # PrusaSlicer ile gram/süre/maliyet/denge
python3 scripts/make_previews.py        # renkli GLB modeller
```

Farklı bir OpenSCAD yolu için `OPENSCAD=/yol/openscad` ortam değişkenini kullanın.

## Yeni ülke eklemek

`scad/country_bosnia.scad` dosyasını kopyalayıp dört modülü (`_far`, `_mid`, `_main`, `_cut`), rengi ve adı değiştirin; `country_panels.scad` içindeki seçicilere bir satır ekleyin. Panel dış hattı ortaktır, kapak ve mekanizma değişmez.
