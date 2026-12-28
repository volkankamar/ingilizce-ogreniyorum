"""Uçtan uca akış: görüntü -> hedef -> optimizasyon -> 3B parça -> ışın takibi -> rapor."""
from __future__ import annotations
import itertools
import math
import os
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
import numpy as np
from . import export, hardware
from .forms import build_form
from .geometry import build_panels, overhang, to_arrays
from .mask import DotScreen, Grid, LineScreen, binary_openings, compose_target, optimize
from .metrics import _corr, compare
from .optics import Scene, irradiance, seen_from

SIM_PX = 0.4


@dataclass
class Design:
    p: object
    form: object
    target: object
    panels: list
    openings: list
    cell_idx: object
    screen: object
    info: dict = field(default_factory=dict)
    hw: dict = field(default_factory=dict)

    @property
    def binary(self):
        return self.p.mode in ("siyahbeyaz", "siluet")

    def parts(self):
        d = {f"panel_{i + 1}": m for i, m in enumerate(self.panels)}
        d.update(self.hw)
        return d

    def scene(self, panels=None, light_shift=(0, 0, 0), rot=0.0):
        """Işın takibi sahnesi: paneller + bütün donanım.

        LED başlığı light_shift kadar ışıkla birlikte kayar; rot yalnız heykeli ve tabanı döndürür.
        """
        ms = [m.rotate((0, 0, math.degrees(rot))) for m in (self.panels if panels is None else panels)]
        for n, m in self.hw.items():
            head = n in ("aciklik", "isik_maskesi") or n.startswith("led_")
            ms.append(m.translate(tuple(light_shift)) if head else m.rotate((0, 0, math.degrees(rot))))
        return Scene([to_arrays(m) for m in ms])


def build(img, p, log=print, hw=True) -> Design:
    err = p.problems()
    if err:
        raise ValueError("Üretilemez parametreler:\n- " + "\n- ".join(err))
    t0 = time.time()
    form = build_form(p)
    target = compose_target(img, p, form)
    screen, idx, info = None, None, {}
    if p.mode in ("siyahbeyaz", "siluet"):
        openings, info = binary_openings(target, p)
    else:
        screen = (DotScreen if p.mode == "nokta" else LineScreen)(p, form)
        openings, idx, info["rms"] = optimize(target, p, screen, log=log, form=form)
    log(f"{len(openings)} açıklık hesaplandı")
    panels, st = build_panels(form, p, openings, idx, screen, screen is None)
    info["paneller"] = st
    d = Design(p, form, target, panels, openings, idx, screen, info)
    if hw:
        d.hw = hardware.all_hardware(p, form)
    log(f"3B geometri hazır ({time.time() - t0:.1f} sn)")
    return d


def sim_grid(form, px=SIM_PX):
    g = Grid.around(form.window.bounds, 0, px)
    u, w = g.coords()
    U, V = np.meshgrid(u, w)
    return g, U, V, g.inside(form.window)


def target_on(d, g, U, V):
    return d.target.grid.sample(d.target.tone, np.stack([U, V], -1)).astype(np.float32)


def simulate(d, scene=None, samples=64, **kw):
    """Tek koşul için gölge + ölçütler."""
    move = {k: kw[k] for k in ("light_shift", "rot") if k in kw}
    scene = d.scene(**move) if move or scene is None else scene
    g, U, V, win = sim_grid(d.form)
    E, E0 = irradiance(scene, d.p, U, V, samples, **kw)
    T = target_on(d, g, U, V)
    m, raw, soft = compare(T, E, d.p, g.px, win, d.target.faces, g)
    return dict(metrics=m, E=E, E0=E0, target=T, raw=raw, soft=soft, window=win, grid=g, U=U, V=V)


def wall_view(d, scene, px=.7, samples=48, margin=18):
    """Duvarın tamamı (heykel dış hattı, taban ve LED maskesi dahil)."""
    a, b, c, e = d.form.outline.bounds
    g = Grid.around((a, b - 4, c, e), margin, px)
    u, w = g.coords()
    U, V = np.meshgrid(u, w)
    E, _ = irradiance(scene, d.p, U, V, samples)
    win = g.inside(d.form.window)
    white = np.percentile(E[win] + d.p.ambient_lux, 99)
    return np.clip((E + d.p.ambient_lux) / white, 0, 1) ** (1 / 2.2), E


def edge_width(d, scene, samples=256):
    """Heykel dış kenarının duvardaki %10-90 geçişi (mm), ışın takibiyle."""
    p = d.p
    x0 = d.form.outline.bounds[2]
    res = []
    for w in np.linspace(p.base_height + 60, p.total_height - 60, 7):
        inter = d.form.outline.intersection(__import__("shapely").LineString([(0, w), (x0 + 5, w)]))
        xe = inter.bounds[2]
        r = max(3.0, 1.5 * p.object_blur)
        u = np.linspace(xe - min(r, 2.5), xe + r, 600)
        E, E0 = irradiance(scene, p, u[None], np.full((1, 600), w), samples)
        t = (E / E0)[0]
        if t[0] < .05 and t[-1] > .95:
            res.append((u[np.argmax(t > .9)] - u[np.argmax(t > .1)]) * p.magnification)
    return float(np.median(res)) if res else float("nan")


def printed_effect(d):
    """Baskı etkisi: delikler daralır, köşeler katmana/hat genişliğine yuvarlanır."""
    import manifold3d as m3
    p = d.p
    out, idx = [], []
    for i, q in enumerate(d.openings):
        if d.binary:
            out.append(np.c_[q[:, 0], np.round(q[:, 1] / p.layer) * p.layer])
            continue
        r = m3.CrossSection([q]).offset(-p.hole_shrink, m3.JoinType.Miter).to_polygons()
        if r and np.ptp(r[0], axis=0).min() > .35:
            z = r[0].copy()
            z[:, 1] = np.round(z[:, 1] / p.layer) * p.layer
            out.append(z)
            idx.append(d.cell_idx[i])
    pan, _ = build_panels(d.form, p, out, np.array(idx, int), d.screen, d.binary)
    return pan


def sensitivity(d, scene, samples=32, log=print):
    """Her satır tam ışın takibidir; duvar görüntüsü izdüşümle hizalanıp kıyaslanır."""
    pick = lambda r: {k: r["metrics"].get(k) for k in ("ssim", "benzerlik", "yuz_detay", "yuz_algilanan")}
    jobs = {f"LED yana {s:+d} mm": dict(light_shift=(s, 0, 0)) for s in (-10, -5, 5, 10)}
    for s in (-10, 10):
        jobs[f"LED yukarı/aşağı {s:+d} mm"] = dict(light_shift=(0, 0, s))
        jobs[f"LED ileri/geri {s:+d} mm"] = dict(light_shift=(0, s, 0))
    jobs.update({f"Heykel {a}° dönük": dict(rot=math.radians(a)) for a in (3, 8)})
    jobs.update({f"Duvar {D} mm": dict(wall_distance=float(D)) for D in (250, 350, 700, 1000)})
    # açıklık taramasında takılı açıklık plakası sahneden çıkarılır; yoksa büyük kaynak kesilir
    bare = Scene([to_arrays(m) for m in d.panels])
    jobs.update({f"Işık açıklığı {s} mm".replace(".", ","): dict(source_diameter=s, scene=bare)
                 for s in (.5, 1.5, 2.5, 3.5, 5.0)})
    with ThreadPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        res = ex.map(lambda k: pick(simulate(d, k.pop("scene", scene), samples, **k)),
                     [dict(v) for v in jobs.values()])
        M = dict(zip(jobs, res))
    log("Hassasiyet taraması bitti")
    return M


def abstraction(d, scene):
    """Işık kapalıyken portre ne kadar okunuyor? (deliklerden görünen desen ile hedef korelasyonu)"""
    import cv2
    g, U, V, win = sim_grid(d.form)
    T = cv2.GaussianBlur(target_on(d, g, U, V), (0, 0), .5 * d.p.pitch / g.px)
    z = d.p.light_height
    out = {}
    for n, e in {"LED konumu": d.p.source, "Karşıdan 1,5 m": (0, -1500, z + 60),
                 "20° yandan": (-513, -1410, z + 60), "40° yandan": (-964, -1149, z + 60)}.items():
        s = seen_from(scene, e, U, V).astype(np.float32)
        out[n] = round(_corr(cv2.GaussianBlur(s, (0, 0), .5 * d.p.pitch / g.px)[win], T[win]), 3)
    return out


def geometry_report(d):
    """Her parça için kapalılık, hacim, sığma; montajda ikili çakışma hacmi."""
    rows, parts = {}, d.parts()
    for n, m in parts.items():
        v, f = to_arrays(m)
        e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1)
        _, c = np.unique(e, axis=0, return_counts=True)
        b = np.array(export.oriented(n, m, d.form.flat).bounding_box())
        s = b[3:] - b[:3]
        diag = (s[0] + s[1]) / math.sqrt(2)
        rows[n] = dict(ucgen=len(f), kapali=bool((c == 2).all()), govde_sayisi=len(m.decompose()),
                       hacim_cm3=round(m.volume() / 1000, 2), olcu_mm=[round(float(x), 1) for x in s],
                       sigar=bool(max(s[0], s[1]) < d.p.bed or diag < d.p.bed) and bool(s[2] < d.p.bed))
    clash = {}
    for a, b in itertools.combinations(parts, 2):
        v = (parts[a] ^ parts[b]).volume()
        if v > .01:
            clash[f"{a} x {b}"] = round(v, 3)
    solid, _ = build_panels(d.form, d.p, [], d.cell_idx, d.screen, d.binary, solid_only=True)
    over = {f"panel_{i + 1}": round(overhang(export.oriented("panel", m, d.form.flat)), 1) for i, m in enumerate(solid)}
    b = [np.array(m.bounding_box()) for m in d.panels]
    if "taban_govde" in d.hw:
        b.append(np.array(d.hw["taban_govde"].bounding_box()))
    whole = np.max([q[3:] for q in b], 0) - np.min([q[:3] for q in b], 0)
    b = b[:len(d.panels)]
    y = (min(q[1] for q in b), max(q[4] for q in b))
    q = hardware.layout(d.p)
    return dict(parcalar=rows, toplam_olcu_mm=[float(v) for v in whole], cakisma_mm3=clash, sarkma_mm2=over, panel_y=[round(float(x), 1) for x in y],
                led_ayar_araligi_mm=[round(float(x)) for x in q["range"]],
                panel_taban_icinde=bool(y[0] > q["front"] and y[1] < q["back"] + 1))


def image_bottom(d):
    """Portre penceresinin alt kenarının masadan yüksekliği (mm). Heykel `riser` kadar yüksekte durur."""
    p = d.p
    return p.riser + p.light_height - p.magnification * (p.light_height - d.form.window.bounds[1])


def riser_back(d):
    """Altlığın heykel merkezinden duvara doğru en fazla uzanabileceği mesafe (mm); fazlası ışığı keser."""
    p, w0 = d.p, d.form.window.bounds[1]
    return p.light_distance * w0 / max(p.light_height - w0, 1e-6)


def verdict(d, sim, geo=None):
    """Kullanıcıya gösterilen dürüst uygunluk listesi: (seviye, mesaj)."""
    m, p, out = sim["metrics"], d.p, []
    add = lambda s, t: out.append((s, t))
    if d.target.clipped > .02:
        add("HATA", f"Yüz alanının %{100 * d.target.clipped:.0f} kadarı bu formun penceresine sığmıyor. "
                    "Yakınlaştırmayı azaltın, 'kolaj' yerleşimini veya başka bir form seçin.")
    if d.form.key != "plaka":
        low, need = image_bottom(d), d.p.riser - image_bottom(d)
        if low < 0:
            add("HATA", f"Portrenin alt {-low:.0f} mm'lik kısmı duvara değil masaya düşer. Altlık yüksekliğini en az "
                        f"{int(-(-need // 10) * 10)} mm yapın ya da LED'i alçaltın.")
        elif need > 0:
            add("BİLGİ", f"Heykel en az {int(-(-need // 10) * 10)} mm yüksek bir altlıkta durmalı; altlık heykel merkezinden "
                         f"duvara doğru en çok {riser_back(d):.0f} mm uzanabilir.")
    if m["yuz_sayisi"]:
        h = m["hucre_yuz"]
        if h < 14:
            add("HATA", f"En küçük yüzde yatayda yalnız {h:.0f} delik var; yüz tanınmaz. Heykeli büyütün, "
                        "'kolaj' yerleşimini seçin veya kişi sayısını azaltın.")
        elif h < 22:
            add("UYARI", f"En küçük yüzde yatayda {h:.0f} delik var; kişi benzerliği zayıf olabilir (22+ önerilir).")
        if m.get("yuz_algilanan", 0) < m["yuz_sayisi"]:
            add("UYARI", f"Yazılım gölgede {m['yuz_sayisi']} yüzden {m['yuz_algilanan']} tanesini algıladı "
                         f"(hedef görüntünün kendisinde {m['yuz_hedefte_algilanan']}).")
        if m.get("yuz_detay", 1) < .45:
            add("UYARI", f"Yüz ayrıntısı korunumu düşük ({m['yuz_detay']:.2f}).")
    elif p.mode in ("nokta", "cizgi"):
        add("UYARI", "Fotoğrafta yüz bulunamadı; yüz ölçütleri hesaplanmadı, kadraj tüm görüntüye göre yapıldı.")
    if m["ssim"] < .5 or m["benzerlik"] < .75:
        add("HATA", f"Gölge hedefe yeterince benzemiyor (SSIM {m['ssim']:.2f}, korelasyon {m['benzerlik']:.2f}).")
    lux = float(np.percentile(sim["E"][sim["window"]], 95))
    if lux < 5 * p.ambient_lux:
        add("UYARI", f"Görüntü parlaklığı {lux:.1f} lüks; {p.ambient_lux:.1f} lüks ortam ışığında soluk kalır.")
    front = d.info.get("soyutluk", {}).get("Karşıdan 1,5 m", 0)
    if front > .6:
        add("UYARI", f"Işık kapalıyken de portre tam karşıdan seçilebilir (benzerlik {front:.2f}). "
                     "Daha soyut görünüm için Spiral formunu kullanın.")
    if geo:
        bad = [n for n, r in geo["parcalar"].items() if not r["kapali"] or r["govde_sayisi"] != 1
               and n != "taban_damar"]
        if bad:
            add("HATA", "Geçersiz ağ veya kopuk parça: " + ", ".join(bad))
        if geo["cakisma_mm3"]:
            add("HATA", "Montajda çakışma: " + ", ".join(geo["cakisma_mm3"]))
        if not geo["panel_taban_icinde"]:
            add("HATA", "Panel derinliği tabanın dışına taşıyor; kabartmayı azaltın.")
        if not all(r["sigar"] for r in geo["parcalar"].values()):
            add("HATA", "Bir parça baskı tablasına sığmıyor.")
        s = sum(geo["sarkma_mm2"].values())
        if s > 150:
            add("UYARI", f"{s:.0f} mm2 dik sarkma var; dilimleyicide destek açın.")
        k = sum(q["kirinti_mm2"] for q in d.info["paneller"])
        if k > 1:
            add("UYARI", f"Çerçeveye bağlanmayan {k:.1f} mm2 kırıntı atıldı.")
    if not any(s == "HATA" for s, _ in out):
        add("BİLGİ", "Sayısal ölçütler sağlandı. Bu bir simülasyon sonucudur; fiziksel baskıyla doğrulanmadı.")
    return out
