"""Üretim paketi: STL, 3MF, simülasyon görselleri, çizimler ve Türkçe rapor."""
from __future__ import annotations
import json
import os
import cv2
import numpy as np
from . import export, hardware, pipeline as P
from .geometry import to_arrays
from .imaging import save_image
from .optics import Scene, render

BLACK, WALNUT, DARKW, GREY = (.11, .11, .12), (.43, .27, .16), (.27, .16, .09), (.30, .30, .32)
COLORS = dict(taban_govde=WALNUT, taban_damar=DARKW, taban_kapak=DARKW)
DENSITY = dict(PLA=1.24, PETG=1.27)


def color(n):
    if n.startswith("altlik"):
        return DARKW if n.endswith("damar") else WALNUT
    return COLORS.get(n, BLACK if n.startswith("panel") else GREY)


def product_render(d, size=(700, 760), azim=-35, elev=14, **kw):
    parts = d.parts()
    s = Scene([to_arrays(m) for m in parts.values()])
    t = kw.pop("target", (0, -40, d.p.total_height * .5))
    return render(s, [color(n) for n in parts], size, azim, elev, t, kw.pop("dist", 1000), **kw)


def _label(img, text, scale=1.0):
    from PIL import Image, ImageDraw, ImageFont
    import matplotlib
    f = ImageFont.truetype(matplotlib.get_data_path() + "/fonts/ttf/DejaVuSans.ttf", int(20 * scale))
    a = np.clip(img * 255, 0, 255).astype(np.uint8)
    a = np.repeat(a[..., None], 3, 2) if a.ndim == 2 else a
    bar = np.full((int(36 * scale), a.shape[1], 3), 24, np.uint8)
    im = Image.fromarray(np.vstack([bar, a]))
    ImageDraw.Draw(im).text((10, 6 * scale), text, (240, 240, 240), f)
    return np.array(im).astype(np.float32) / 255


def _fit(a, h):
    return cv2.resize(a.astype(np.float32), (int(a.shape[1] * h / a.shape[0]), h), interpolation=cv2.INTER_AREA)


def comparison(sim, h=640):
    """Hedef | ışın takibi (ham) | hücre ölçeğinde yumuşatılmış."""
    c = [_label(_fit(sim["target"], h), "Hedef"), _label(_fit(sim["raw"], h), "Hesaplanan gölge"),
         _label(_fit(sim["soft"], h), "Gölge, uzaktan bakış")]
    return np.hstack([np.pad(x, ((0, 0), (0, 8), (0, 0))) for x in c])


def drawings(d, out):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    p, parts = d.p, d.parts()
    q = hardware.layout(p)

    def view(ax, names, ax0, ax1, off=None):
        for n in names:
            v, f = to_arrays(parts[n])
            v = v + np.array((off or {}).get(n, (0, 0, 0)))
            sec = parts[n].translate(tuple((off or {}).get(n, (0, 0, 0))))
            # siluet: parçayı bakış yönünde izdüşür
            rot = {(0, 2): (-90, 0, 0), (1, 2): None, (0, 1): (0, 0, 0)}[(ax0, ax1)]
            m = sec.rotate((0, 0, -90)).rotate((-90, 0, 0)) if rot is None else sec.rotate(rot)
            polys = m.project().simplify(.05).to_polygons()
            sx = 1
            ps = [np.c_[w[:, 0] * sx, w[:, 1]] for w in polys]
            for w in ps:
                a = .5 * np.sum(w[:, 0] * np.roll(w[:, 1], -1) - np.roll(w[:, 0], -1) * w[:, 1])
                if abs(a) > 8:
                    ax.add_collection(PolyCollection([w], facecolor=(*color(n), .16), edgecolor="#222", lw=.7))
        ax.set_aspect("equal")
        ax.autoscale_view()
        ax.axis("off")

    def dim(ax, a, b, t, o=(0, 0)):
        a, b = np.add(a, o), np.add(b, o)
        ax.annotate("", a, b, arrowprops=dict(arrowstyle="<->", color="#0b5394", lw=1))
        v = abs(b[1] - a[1]) > abs(b[0] - a[0])
        ax.text(*(a + b) / 2, t, color="#0b5394", ha="center", va="center", fontsize=9, rotation=90 if v else 0,
                bbox=dict(fc="white", ec="none", pad=1.2))

    W, H, L, lz = p.base_width / 2, p.total_height, p.light_distance, p.light_height
    # --- montaj: üç görünüş
    fig, ax = plt.subplots(1, 2, figsize=(15, 8), gridspec_kw=dict(width_ratios=(1, 2.1)))
    front = [n for n in parts if n.startswith(("panel", "taban_govde"))]
    view(ax[0], front, 0, 2)
    dim(ax[0], (-W, 0), (W, 0), f"{p.base_width:.0f}", (0, -12))
    dim(ax[0], (W, 0), (W, H), f"{H:.0f}", (14, 0))
    dim(ax[0], (-W, 0), (-W, p.base_height), f"{p.base_height:.0f}", (-12, 0))
    ax[0].set_title("Önden görünüş (LED tarafı)")
    side = [n for n in parts if n != "taban_damar"]
    view(ax[1], side, 1, 2)
    dim(ax[1], (q["front"], 0), (q["back"], 0), f"{p.base_depth:.0f}", (0, -12))
    dim(ax[1], (-L, H), (0, H), f"LED - heykel {L:.0f} (ayar {q['range'][0]:.0f}-{q['range'][1]:.0f})", (0, 14))
    dim(ax[1], (-L, 0), (-L, lz), f"{lz:.0f}", (0, 0))
    ax[1].plot([-L], [lz], "o", color="#cc7700", ms=6)
    for z in (p.base_height + 14, H - 4):
        k = 1.28
        ax[1].plot([-L, -L + k * L], [lz, lz + k * (z - lz)], "--", color="#cc7700", lw=1)
    ax[1].set_title("Yandan görünüş; kesikli çizgi: ışık konisi (duvar sağda)")
    fig.suptitle(f"Shadow Portrait montaj - {d.form.key} - ölçüler mm")
    fig.savefig(os.path.join(out, "montaj.png"), dpi=130, bbox_inches="tight")
    fig.savefig(os.path.join(out, "montaj.svg"), bbox_inches="tight")
    plt.close(fig)
    # --- patlatılmış görünüş
    off = {n: (0, 0, 70 + 25 * i) for i, n in enumerate(k for k in parts if k.startswith("panel"))}
    off.update(taban_kapak=(0, 0, -45), taban_damar=(0, 0, 14), led_kol=(0, -70, 0), led_dikme=(0, -70, 45),
               led_arka_kapak=(0, -115, 45), led_baslik=(0, -40, 45), aciklik=(0, 0, 45), isik_maskesi=(0, 25, 45))
    ps = {n: m.translate(off.get(n, (0, 0, 0))) for n, m in parts.items()}
    s = Scene([to_arrays(m) for m in ps.values()])
    img = render(s, [color(n) if n != "taban_damar" else (.2, .1, .05) for n in ps], (1300, 900), -58, 16,
                 (0, -100, 120), 1650, lit=False, bg=(1, 1, 1))
    save_image(os.path.join(out, "patlatilmis.png"), img)
    # --- LED yerleşimi: x=0 kesiti
    fig, ax = plt.subplots(figsize=(11, 7))
    for n in [k for k in ("led_baslik", "led_arka_kapak", "led_dikme", "aciklik", "isik_maskesi") if k in parts]:
        # y ekseninde küçük kaydırma ile x=0,3 düzleminde kesit
        m = parts[n].rotate((0, -90, 0)).translate((0, 0, .3 if n != "led_dikme" else 2.5))
        for w in m.slice(0).to_polygons():
            w = np.c_[w[:, 1], -w[:, 0]] if w[:, 0].mean() < 0 else np.c_[w[:, 1], w[:, 0]]
            ax.fill(w[:, 0], w[:, 1], fc=(*color(n), .45), ec="#222", lw=.8)
    ax.add_patch(plt.Rectangle((-L - 1.3, lz - 5), .4, 10, fc="#ffe9a8", ec="#aa8800"))
    ax.add_patch(plt.Rectangle((-L - 5.4, lz - 10), 1.6, 20, fc="#c9d6df", ec="#444"))
    ax.add_patch(plt.Rectangle((-L - 3.8, lz - 1.6), 2.1, 3.2, fc="#ffcc33", ec="#aa7700"))
    ax.add_patch(plt.Rectangle((-L - 15.4, lz - 10), 10, 20, fc="#dfe6ea", ec="#444", hatch="|||"))
    notes = [((-L, lz), f"Açıklık Ø{p.source_diameter:g} mm = optik kaynak", (6, 26)),
             ((-L - 1.1, lz + 4), "İnce opal film (0,1-0,3 mm)", (-14, 24)),
             ((-L - 2.8, lz), "LED (3 V, en çok 1 W), açıklığa 1-2 mm", (-4, -34)),
             ((-L - 4.6, lz - 9), "Alüminyum PCB Ø20", (-40, -18)),
             ((-L - 12, lz + 9), "Alüminyum soğutucu 20x20x10", (-44, 21)),
             ((-L + hardware.snoot_depth(p), lz + 12), "Işık maskesi (snoot)", (-4, 14))]
    for xy, t, o in notes:
        ax.annotate(t, xy, (xy[0] + o[0], xy[1] + o[1]), arrowprops=dict(arrowstyle="-", color="#0b5394"),
                    fontsize=9, color="#0b5394")
    ax.set_aspect("equal")
    ax.set_xlim(-L - 58, -L + 56)
    ax.set_ylim(lz - 42, lz + 34)
    ax.set_xlabel("y (mm), duvar sağda")
    ax.set_ylabel("z (mm)")
    ax.set_title("LED yerleşimi: başlık kesiti (x = 0)")
    ax.grid(alpha=.25)
    fig.savefig(os.path.join(out, "led_yerlesimi.png"), dpi=130, bbox_inches="tight")
    fig.savefig(os.path.join(out, "led_yerlesimi.svg"), bbox_inches="tight")
    plt.close(fig)


def thermal(power=1.0, area_cm2=26.0, h=10.0, amb=25.0):
    """Doğal taşınımla kaba üst sınır tahmini; ısının %75'i soğutucuya gider."""
    return amb + .75 * power / (h * area_cm2 * 1e-4)


def full_analysis(d, log=print, quick=False):
    s = d.scene()
    d.info["soyutluk"] = P.abstraction(d, s)
    sim = P.simulate(d, s, 64)
    geo = P.geometry_report(d)
    r = dict(sim=sim, geo=geo, kenar=P.edge_width(d, Scene([to_arrays(m) for m in d.panels])),
             hukum=P.verdict(d, sim, geo), wall=P.wall_view(d, s)[0])
    log("Işın takibi tamamlandı")
    if not quick:
        r["hassasiyet"] = P.sensitivity(d, s, log=log)
        pr = P.printed_effect(d)
        r["baski"] = P.simulate(d, d.scene(pr), 64)
    return r


def markdown(d, r):
    p, m, g = d.p, r["sim"]["metrics"], r["geo"]
    f = lambda v, k=3: "-" if v is None else (f"{v:.{k}f}".replace(".", ",") if isinstance(v, float) else str(v))
    n_ = lambda v: f"{v:g}".replace(".", ",")
    lux = r["sim"]["E"][r["sim"]["window"]]
    x = [f"# Optik ve geometri raporu: {d.form.key}", "",
         "> Bütün optik değerler **simülasyondur**: dışa aktarılan üçgen ağın ışın takibinden gelir. "
         "Fiziksel baskı yapılmadı. Gerçek sonuç baskı kalitesine, LED'e, duvara ve ortam ışığına göre farklı olur.", "",
         "## Uygunluk", ""]
    x += [f"- **{a}**: {b}" for a, b in r["hukum"]]
    x += ["", "## Optik düzen", "", "| Değer | |", "|---|---|",
          f"| Büyütme | {f(p.magnification)} |", f"| Işık açıklığı | {n_(p.source_diameter)} mm |",
          f"| Altlık yüksekliği (`altlik` klasöründeki parçalar) | {f(p.riser, 0)} mm |",
          f"| Portrenin alt kenarı, masadan yükseklik | {f(P.image_bottom(d), 0)} mm |",
          f"| Yarı gölge, duvarda (geometrik) | {f(p.wall_blur)} mm |",
          f"| Yarı gölge, heykel düzlemi karşılığı | {f(p.object_blur)} mm |",
          f"| Dış kenar %10-90 geçişi (ışın takibi) | {f(r['kenar'])} mm |",
          f"| Portre aydınlanması, 95. yüzdelik | {f(float(np.percentile(lux, 95)))} lüks ({p.lumens:g} lm varsayımıyla) |",
          "", "## Hedefe benzerlik", "", "| Ölçüt | Değer |", "|---|---|"]
    names = dict(benzerlik="Benzerlik (korelasyon, delik ölçeğinde)", ssim="SSIM (delik ölçeğinde)",
                 ssim_ham="SSIM (ham, delikler tek tek görünür)", rms_hata="RMS ton hatası",
                 siluet_iou="Silüet uyumu (IoU)", kontrast_orani="Kontrast oranı (açık : koyu, ortam ışığı dahil)", yuz_detay="Yüz ayrıntısı korunumu, ortalama",
                 yuz_detay_en_dusuk="Yüz ayrıntısı korunumu, en zayıf yüz", yuz_sayisi="Hedefteki yüz sayısı",
                 yuz_algilanan="Gölgede yazılımın algıladığı yüz",
                 yuz_hedefte_algilanan="Kıyas: hedefte algılanan yüz", hucre_yuz="En küçük yüzde yatay delik sayısı",
                 kontrol_ssim_duz="Kontrol: düz gri görüntünün SSIM'i", kontrol_ssim_ayna="Kontrol: ters çevrilmiş hedefin SSIM'i")
    x += [f"| {t} | {f(m[k])} |" for k, t in names.items() if k in m]
    if "baski" in r:
        b = r["baski"]["metrics"]
        x += ["", "## Baskı çözünürlüğünün etkisi", "",
              f"Deliklerin her kenarı {n_(p.hole_shrink)} mm daraltıldı ve köşeler {n_(p.layer)} mm katmana yuvarlandı (varsayım).", "",
              "| Ölçüt | İdeal | Baskı etkili |", "|---|---|---|"]
        x += [f"| {names[k]} | {f(m[k])} | {f(b[k])} |" for k in ("ssim", "benzerlik", "yuz_detay", "yuz_algilanan") if k in m]
        e0, e1 = lux.mean(), r["baski"]["E"][r["sim"]["window"]].mean()
        x += [f"| Ortalama aydınlanma (lüks) | {f(float(e0))} | {f(float(e1))} |"]
    if "hassasiyet" in r:
        x += ["", "## Hassasiyet", "", "Duvar görüntüsü, kaymanın kendisi değil bozulma ölçülsün diye izdüşümle hizalandı.", "",
              "| Durum | SSIM | Korelasyon | Yüz ayrıntısı | Algılanan yüz |", "|---|---|---|---|---|"]
        x += [f"| {k} | " + " | ".join(f(v[c]) for c in ("ssim", "benzerlik", "yuz_detay", "yuz_algilanan")) + " |"
              for k, v in r["hassasiyet"].items()]
    if "soyutluk" in d.info:
        x += ["", "## Işık kapalıyken portre ne kadar seçiliyor?", "",
              "Deliklerden görünen desen ile hedefin korelasyonu; 0 soyut, 1 portre açıkça görünür.", "", "| Bakış | Değer |", "|---|---|"]
        x += [f"| {k} | {f(v)} |" for k, v in d.info["soyutluk"].items()]
    x += ["", "## Geometri doğrulaması", "", "| Parça | Kapalı ağ | Gövde | Üçgen | Hacim cm3 | Baskı ölçüsü mm | Sığar |", "|---|---|---|---|---|---|---|"]
    yn = lambda b: "evet" if b else "HAYIR"
    x += [f"| {n} | {yn(q['kapali'])} | {q['govde_sayisi']} | {q['ucgen']} | {f(q['hacim_cm3'], 1)} | "
          f"{' x '.join(f(v, 1) for v in q['olcu_mm'])} | {yn(q['sigar'])} |" for n, q in g["parcalar"].items()]
    x += ["", f"- Heykel + taban gerçek dış ölçüsü (G x D x Y): {' x '.join(f(v, 0) for v in g['toplam_olcu_mm'])} mm "
          "(kabartmalı paneller ışık konisiyle birlikte biraz büyür)", f"- Montajda çakışma: {g['cakisma_mm3'] or 'yok'}",
          f"- Kabartma dışındaki desteksiz sarkma alanı (yataydan 40 dereceden yatık): {f(float(sum(g['sarkma_mm2'].values())), 0)} mm2",
          f"- LED uzaklık ayar aralığı: {g['led_ayar_araligi_mm'][0]}-{g['led_ayar_araligi_mm'][1]} mm",
          f"- LED soğutucusu için kaba sıcaklık tahmini (1 W, 26 cm2 yüzey, 25 °C oda): {thermal():.0f} °C; ölçülmedi",
          f"- Kaba plastik üst sınırı (tam dolu, {p.material}): "
          f"{sum(q['hacim_cm3'] for q in g['parcalar'].values()) * DENSITY.get(p.material, 1.25):.0f} g"]
    return "\n".join(x) + "\n"


def write_package(d, out, log=print, quick=False, stl=True, result=None):
    os.makedirs(out, exist_ok=True)
    r = result or full_analysis(d, log, quick)
    d.p.save(os.path.join(out, "proje.shadow.json"))
    parts = d.parts()
    flat = d.form.flat
    ori = {n: export.oriented(n, m, flat) for n, m in parts.items() if n != "taban_damar"}
    if "aciklik" in ori and "taban_govde" in ori:
        base = ori.pop("aciklik")
        for a in hardware.APERTURES:
            ori[f"aciklik_{a}mm".replace(".", "_")] = export.oriented("aciklik", hardware.aperture_plate(d.p, a))
    if "taban_damar" in parts:                          # gövdeyle aynı koordinatta ikinci renk
        b = parts["taban_govde"].rotate((180, 0, 0)).bounding_box()
        grain = parts["taban_damar"].rotate((180, 0, 0)) \
            .translate((-(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, -b[2]))
    if stl:
        s = os.path.join(out, "stl")
        os.makedirs(s, exist_ok=True)
        for n, m in ori.items():
            export.write_stl(os.path.join(s, n + ".stl"), m)
        if "taban_damar" in parts:
            export.write_stl(os.path.join(s, "taban_damar_ikinci_renk.stl"), grain)
    plates = export.arrange(ori, d.p.bed)
    for i, pl in enumerate(plates):
        if "taban_govde" in pl:
            a, b = ori["taban_govde"].bounding_box(), pl["taban_govde"].bounding_box()
            pl["taban_damar"] = grain.translate((b[0] - a[0], b[1] - a[1], 0))
        export.write_3mf(os.path.join(out, f"tabla_{i + 1}.3mf"), pl, {n: color(n) for n in pl})
    if stl:
        export.write_3mf(os.path.join(out, "montaj_gorunumu.3mf"), parts, {n: color(n) for n in parts})
    save_image(os.path.join(out, "karsilastirma.png"), comparison(r["sim"]))
    save_image(os.path.join(out, "duvar.png"), r["wall"])
    if "baski" in r:
        save_image(os.path.join(out, "baski_etkisi.png"), comparison(r["baski"]))
    if "taban_govde" in parts:
        save_image(os.path.join(out, "heykel.png"), np.hstack([product_render(d), product_render(d, azim=150, target=(0, 0, 105))]))
        drawings(d, out)
    if stl and "taban_govde" in parts and P.image_bottom(d) < d.p.riser:
        from . import stand
        try:
            stand.write(d.p, os.path.join(out, "altlik"), log)
        except ValueError as e:                         # heykel yine üretilebilir; altlığı kullanıcı sağlar
            log(str(e))
    with open(os.path.join(out, "rapor.md"), "w", encoding="utf-8") as h:
        h.write(markdown(d, r))
    js = dict(olcutler=r["sim"]["metrics"], geometri=r["geo"], hassasiyet=r.get("hassasiyet"),
              baski=r["baski"]["metrics"] if "baski" in r else None, soyutluk=d.info.get("soyutluk"),
              uygunluk=r["hukum"])
    with open(os.path.join(out, "rapor.json"), "w", encoding="utf-8") as h:
        json.dump(js, h, ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))
    log(f"Paket yazıldı: {out}")
    return r
