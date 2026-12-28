"""Ceviz görünümlü altlık: heykeli ve LED ayağını yükseltir, kabloyu içinden geçirir.

Üst yüzü z=0 düzlemidir (heykelin oturduğu yüzey). İki parçadır; ek yeri heykel tabanının altında kalır.
Tabla üstünde ters basılır, desteksizdir.
"""
from __future__ import annotations
import os
from types import SimpleNamespace
import manifold3d as m3
import numpy as np
from .forms import build_form
from .geometry import _ccw, box3, to_arrays
from .hardware import cyl, layout, rounded

WALL, TOP, SEAM, R = 2.0, 2.4, 3.0, 12.0
BOLT_X, GAP = 62.0, .1
GROOVE = .35        # yan damar derinliği: bir baskı çizgisinden (0,42) dar, desteksiz basılır


def _rim(o, w):
    """Dış konturdan w kadar içeride kalan kontur."""
    return rounded(o["x0"] + w, o["x1"] - w, o["y0"] + w, o["y1"] - w, R - w)


def dims(p):
    q = layout(p)
    W = p.base_width / 2 + 12
    y0 = q["post_y"] - 9 - max(0.0, q["range"][1] - p.light_distance) - 5      # LED ayağının en uzak konumu
    o = dict(x0=-W, x1=W, y0=y0, y1=q["back"] + 26, H=p.riser)
    o["seam"] = min(y0 + p.bed - 12, q["back"] - 40)
    o["cable"] = (p.base_width / 2 - 28, q["back"] + 11)
    return o


def problems(p):
    from .pipeline import riser_back
    o, e = dims(p), []
    if not 60 <= p.riser <= p.bed - 10:
        e.append(f"Altlık yüksekliği 60-{p.bed - 10:.0f} mm aralığında olmalı.")
    if o["x1"] - o["x0"] > p.bed - 4:
        e.append("Altlık genişliği baskı tablasına sığmıyor; heykel tabanını daraltın.")
    if o["seam"] < layout(p)["front"] + 8:
        e.append("Altlığın ek yeri heykel tabanının altında kalmıyor; LED uzaklığını azaltın.")
    back = riser_back(SimpleNamespace(p=p, form=build_form(p)))
    if o["y1"] > back - 5:
        e.append(f"Altlık arkada {o['y1']:.0f} mm uzanıyor, ışık için sınır {back:.0f} mm; LED'i alçaltın.")
    return e


def _wave(s, rng, y, amp):
    return y + amp * np.sin(s / rng.uniform(24, 46) + rng.uniform(0, 6)) + .5 * amp * np.sin(s / 13 + rng.uniform(0, 6))


def _strip(s, c, hw):
    return np.r_[np.c_[s, c - hw], np.c_[s, c + hw][::-1]]


def _top_grain(o):
    rng = np.random.default_rng(11)
    s = np.linspace(o["y0"] - 2, o["y1"] + 2, 160)
    out, x = [], o["x0"] + 5
    while x < o["x1"] - 3:
        c = _wave(s, rng, x, 1.3) + 4 * np.exp(-((s + 190) / 42) ** 2) * np.sign(x - 8)
        hw = .42 + .3 * np.sin(s / 23 + x) ** 2
        out.append(np.r_[np.c_[c - hw, s], np.c_[c + hw, s][::-1]])
        x += rng.uniform(4.4, 7.4)
    return _ccw(out) ^ _rim(o, 2.5)


def _marks(p):
    """Heykel tabanının dört köşesini gösteren koyu L işaretleri."""
    q, W = layout(p), p.base_width / 2 + 1.5
    m = m3.CrossSection()
    for sx in (-1, 1):
        for y, sy in ((q["front"] - 1.5, 1), (q["back"] + 1.5, -1)):
            a = np.sort([sx * W, sx * (W + 1.2)])
            b = np.sort([y, y - sy * 1.2])
            m = m + m3.CrossSection.square((1.2, 13.2)).translate((a[0], b[0] if sy > 0 else b[1] - 13.2))
            m = m + m3.CrossSection.square((13.2, 1.2)).translate((a[0] if sx < 0 else a[1] - 13.2, b[0]))
    return m


def _side_grain(o):
    """Yan yüzlerde sığ, uçlara doğru incelen yatay damarlar."""
    rng, cut = np.random.default_rng(5), m3.Manifold()
    d, H = GROOVE, o["H"]
    for axis, a, b, faces in (("y", o["y0"] + R, o["y1"] - R, (o["x0"], o["x1"])),
                              ("x", o["x0"] + R, o["x1"] - R, (o["y0"], o["y1"]))):
        for k, f in enumerate(faces):
            z, polys = -H + 9.0, []
            while z < -7:
                n = rng.integers(1, 3)
                e = np.sort(rng.uniform(a, b, 2)) if n == 2 else np.array([a, a])
                for u, v in ((a, e[0] - 6), (e[1] + 6 if n == 2 else a, b)):
                    if v - u < 30:
                        continue
                    s = np.linspace(u, v, 70)
                    t = np.clip(np.minimum(s - u, v - s) / 18, 0, 1)
                    polys.append(_strip(s, _wave(s, rng, z, .9), .08 + .5 * t))
                z += rng.uniform(5.5, 9.5)
            c = _ccw(polys).extrude(d + 1)       # (s, z, derinlik)
            t = f - d if k else f - 1
            m = [[0, 0, 1, t], [1, 0, 0, 0], [0, 1, 0, 0]] if axis == "y" else [[1, 0, 0, 0], [0, 0, 1, t], [0, 1, 0, 0]]
            cut = cut + c.transform(np.array(m, float))
    return cut


def _foot(x, y, sx, sy, H):
    """Kauçuk ayak yüzeyi: duvardan 45 dereceden dik açılır, desteksiz basılır."""
    a = box3(*np.sort([x, x + sx * 16]), *np.sort([y, y + sy * 16]), -H, -H + 2)
    b = box3(*np.sort([x, x + sx * 1]), *np.sort([y, y + sy * 1]), -H + 24, -H + 25)
    return (a + b).hull()


def build(p, side_grain=True):
    """{ad: Manifold}: altlik_on, altlik_arka ve ikinci renk damarları."""
    err = problems(p)
    if err:
        raise ValueError("Altlık üretilemez:\n- " + "\n- ".join(err))
    o = dims(p)
    H, ys = o["H"], o["seam"]
    outer = _rim(o, 0).extrude(H).translate((0, 0, -H))
    shell = outer - _rim(o, WALL).extrude(H - TOP + 1).translate((0, 0, -H - 1))
    if side_grain:
        shell = shell - _side_grain(o)
    inner = _rim(o, WALL - .5).extrude(H - 1).translate((0, 0, -H))
    ribs = m3.Manifold()
    n = max(2, round((o["x1"] - o["x0"]) / 48))
    for x in np.linspace(o["x0"], o["x1"], n + 1)[1:-1]:
        ribs = ribs + box3(x - .8, x + .8, o["y0"], o["y1"], -14, -1)
        for y, s in ((o["y0"], 1), (o["y1"], -1)):
            ribs = ribs + box3(x - .8, x + .8, *np.sort([y, y + s * 9]), -H, -1)
    m = max(3, round((o["y1"] - o["y0"]) / 52))
    for y in np.linspace(o["y0"], o["y1"], m + 1)[1:-1]:
        if abs(y - ys) < 14:
            continue
        ribs = ribs + box3(o["x0"], o["x1"], y - .8, y + .8, -14, -1)
        for x, s in ((o["x0"], 1), (o["x1"], -1)):
            ribs = ribs + box3(*np.sort([x, x + s * 9]), y - .8, y + .8, -H, -1)
    # ek yerinde karşılıklı iki bölme; ortası kablo ve el için açık
    bulk = box3(o["x0"], o["x1"], ys - SEAM, ys + SEAM, -H, -1) - box3(-38, 38, ys - 9, ys + 9, -H - 1, -34)
    feet = m3.Manifold()
    w = WALL - .5
    for sx, x in ((1, o["x0"] + w), (-1, o["x1"] - w)):
        for sy, y in ((1, o["y0"] + w), (-1, o["y1"] - w), (-1, ys - 1), (1, ys + 1)):
            feet = feet + _foot(x, y, sx, sy, H)
    body = shell + ((ribs + bulk + feet) ^ inner)
    cx, cy = o["cable"]
    slot = (cyl(5, 40, (cx - 4, cy, -30)) + cyl(5, 40, (cx + 4, cy, -30))).hull()
    collar = (cyl(7, 13, (cx - 4, cy, -14)) + cyl(7, 13, (cx + 4, cy, -14))).hull()
    body = body + (collar ^ inner) - slot
    body = body - (box3(cx - 9, cx + 9, o["y1"] - 12, o["y1"] + 1, -H - 1, -H + 8)
                   + cyl(9, 13, (cx, o["y1"] - 12, -H + 8), "y"))                    # arkadan kablo çıkışı
    bolts = [(s * BOLT_X, z) for s in (-1, 1) for z in (-30.0, -H + 38)]
    for x, z in bolts:
        body = body - cyl(2.2, 40, (x, ys - 20, z), "y")
    grain = (_top_grain(o) + _marks(p)) - m3.CrossSection([np.c_[
        np.r_[[cx - 13, cx + 13, cx + 13, cx - 13]], np.r_[[cy - 7, cy - 7, cy + 7, cy + 7]]]])
    inlay = grain.extrude(.6).translate((0, 0, -.6)) ^ outer
    body = body - inlay
    big = 2000
    front, back = box3(-big, big, -big, ys - GAP, -big, big), box3(-big, big, ys + GAP, big, -big, big)
    # koni pimler iki yarıyı hizalar
    pins = [(s * (BOLT_X + 18), -52.0) for s in (-1, 1)]
    a, b = body ^ front, body ^ back
    cone = lambda x, z, c: m3.Manifold.cylinder(2.6 + c, 5 + c, 2.4, 48).rotate((-90, 0, 0)).translate((x, ys - GAP, z))
    for x, z in pins:
        a = a + cone(x, z, 0)
        b = b - cone(x, z, p.clearance).translate((0, GAP, 0)) - cyl(5 + p.clearance, 2 * GAP + .1, (x, ys - .1, z), "y")
    return dict(altlik_on=a, altlik_arka=b, altlik_on_damar=inlay ^ front, altlik_arka_damar=inlay ^ back)


def oriented(parts):
    """Ters çevrilmiş (üst yüz tablada) ve ortalanmış gövde + damar çiftleri."""
    out = {}
    for n in ("altlik_on", "altlik_arka"):
        m = parts[n].rotate((180, 0, 0))
        b = m.bounding_box()
        t = (-(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, -b[2])
        out[n] = m.translate(t)
        out[n + "_damar"] = parts[n + "_damar"].rotate((180, 0, 0)).translate(t)
    return out


def write(p, out, log=print):
    """STL, 3MF, ölçülü çizim ve görsel yazar."""
    from . import export
    from .imaging import save_image
    from .optics import Scene, render
    from .report import color
    os.makedirs(out, exist_ok=True)
    parts = build(p)
    ori = oriented(parts)
    for n, m in ori.items():
        export.write_stl(os.path.join(out, n + ("_ikinci_renk" if n.endswith("damar") else "") + ".stl"), m)
    for n in ("altlik_on", "altlik_arka"):
        pl = {k: ori[k].translate((p.bed / 2, p.bed / 2, 0)) for k in (n, n + "_damar")}
        export.write_3mf(os.path.join(out, f"tabla_{n}.3mf"), pl, {k: color(k) for k in pl})
    o = dims(p)
    s = Scene([to_arrays(m) for m in parts.values()])
    c = [color(n) for n in parts]
    t = (0, (o["y0"] + o["y1"]) / 2, -o["H"] / 2)
    save_image(os.path.join(out, "altlik.png"), np.hstack([
        render(s, c, (900, 700), -38, 26, t, 1500), render(s, c, (900, 700), 150, -28, t, 1500, lit=False)]))
    drawing(p, parts, os.path.join(out, "altlik_cizim.png"))
    log(f"Altlık yazıldı: {out}")
    return parts


def drawing(p, parts, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from .report import WALNUT
    o, q = dims(p), layout(p)
    body = parts["altlik_on"] + parts["altlik_arka"]
    fig, ax = plt.subplots(1, 2, figsize=(15, 7))
    for a, cs in ((ax[0], body.translate((0, 0, 1.2)).slice(0)), (ax[1], body.translate((0, 0, 60)).slice(0))):
        for w in sorted(cs.simplify(.02).to_polygons(), key=lambda w: -abs(np.ptp(w[:, 0]) * np.ptp(w[:, 1]))):
            area = np.sum(w[:, 0] * np.roll(w[:, 1], -1) - np.roll(w[:, 0], -1) * w[:, 1])
            a.fill(w[:, 1], w[:, 0], fc=(*WALNUT, 1) if area > 0 else "white", ec="#222", lw=.6)
        a.set_aspect("equal")
        a.axis("off")

    def dim(a, u, v, t):
        a.annotate("", u, v, arrowprops=dict(arrowstyle="<->", color="#0b5394"))
        a.text((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, t, color="#0b5394", ha="center", va="center", fontsize=10,
               rotation=90 if u[0] == v[0] else 0, bbox=dict(fc="white", ec="none", pad=1.5))
    x0, x1, y0, y1, ys = (o[k] for k in ("x0", "x1", "y0", "y1", "seam"))
    for a in ax:
        dim(a, (y0, x0 - 14), (ys, x0 - 14), f"ön {ys - y0:.0f}")
        dim(a, (ys, x0 - 14), (y1, x0 - 14), f"arka {y1 - ys:.0f}")
        dim(a, (y0, x0 - 30), (y1, x0 - 30), f"{y1 - y0:.0f}")
        dim(a, (y0 - 14, x0), (y0 - 14, x1), f"{x1 - x0:.0f}")
    W = p.base_width / 2
    ax[0].add_patch(plt.Rectangle((q["front"], -W), p.base_depth, 2 * W, fill=False, ls="--", ec="#ffd9a0", lw=1.8))
    ax[0].text((q["front"] + q["back"]) / 2, 0, "heykel\ntabanı", ha="center", va="center", color="white", fontsize=11)
    ax[0].add_patch(plt.Rectangle((q["arm_y"][0], -8), q["front"] - q["arm_y"][0], 16, fill=False, ls="--", ec="#ffd9a0", lw=1.4))
    ax[0].text(q["arm_y"][0] + 60, 18, "LED kolu ve ayağı", ha="center", color="white", fontsize=10)
    ax[0].set_title("Üstten (duvar sağda). Beyaz delik: kablo")
    ax[1].set_title("60 mm aşağıdan kesit: kaburgalar, ek bölmesi")
    fig.suptitle(f"Altlık, yükseklik {o['H']:.0f} mm; ölçüler mm. 4 adet M4 x 16 cıvata + somun ek bölmesinden geçer")
    fig.savefig(path, dpi=130, bbox_inches="tight")
    plt.close(fig)
