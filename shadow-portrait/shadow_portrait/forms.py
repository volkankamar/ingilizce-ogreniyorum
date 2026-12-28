"""Altı heykel formu.

Temel ilke: LED'den çıkan her ışın nominal düzlemde (u, w) noktasıyla etiketlenir. Malzeme
ışın boyunca ileri-geri taşınırsa NOKTASAL ışık için gölge değişmez. Bu yüzden form, derinlik
fonksiyonu d(u, w) üzerinde serbesttir; portre ise (u, w) maskesinde yaşar.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from typing import Callable
import numpy as np
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

TITLES = {
    "infinity": "Infinity - Sonsuzluk", "family_bond": "Family Bond - Aile Bağı",
    "spiral": "Spiral", "tree_of_life": "Tree of Life - Hayat Ağacı",
    "harmony": "Harmony - Modern Geometri", "ocean_wave": "Ocean Wave - Okyanus Dalgası",
}
FOOT_W = 104.0


@dataclass
class Form:
    key: str
    outline: Polygon
    window: Polygon                       # portrenin düştüğü alan
    depths: list[Callable]                # her fiziksel panel için d(u, w)
    assign: Callable | None = None        # hücre merkezi -> panel no
    cutouts: list[Polygon] = field(default_factory=list)
    foot_y: list[float] = field(default_factory=lambda: [0.0])
    # (çokgen, derinlik kayması, kalınlık): yalnız dolu çerçevede; gölgeyi değiştirmeyen kabartma
    ribbons: list[tuple] = field(default_factory=list)
    flat: bool = False                    # paneller düz, yatık basılabilir


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _superellipse(cx, cy, rx, ry, n=2.6, k=160):
    t = np.linspace(0, 2 * np.pi, k, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    return Polygon(np.c_[cx + rx * np.sign(c) * abs(c) ** (2 / n),
                         cy + ry * np.sign(s) * abs(s) ** (2 / n)])


def _stepped(g, height, step=.8):
    """45 derece basamaklı kabartma: her basamak kendi kendini taşır."""
    out = []
    for i in range(int(round(height / step))):
        q = g.buffer(-step * i)
        out += [(k, -step * (i + 1), step * (i + 1) + 1.0) for k in getattr(q, "geoms", [q])
                if k.geom_type == "Polygon" and k.area > 12]
    return out


def _poly(g):
    if g.geom_type != "Polygon":
        g = max(g.geoms, key=lambda q: q.area)
    return Polygon(g.exterior)


def build_form(p) -> Form:
    W, z0, z1 = p.width, p.base_height, p.total_height
    H = z1 - z0
    fw = min(FOOT_W, W - 16)
    foot = 14.0                                   # taban üstündeki düz bölge
    R = p.relief

    def rise(w):                                  # ayakta sıfır, yukarıda tam
        return smooth(z0 + 9, z0 + 45, w)

    # 45 derecede açılan ayak: desteksiz basılır
    skirt = Polygon([(-fw / 2, z0), (fw / 2, z0), (W / 2, z0 + (W - fw) / 2),
                     (W / 2, z1), (-W / 2, z1), (-W / 2, z0 + (W - fw) / 2)])
    neck = box(-fw / 2, z0, fw / 2, z0 + foot)

    if p.form == "harmony":
        ch = 0.16 * W
        o = skirt.intersection(Polygon([(-W / 2, z0), (W / 2, z0), (W / 2, z1 - 2 * ch),
                                        (W / 2 - 2 * ch, z1), (-W / 2 + ch, z1),
                                        (-W / 2, z1 - ch)]))
        P = W / 3

        def d(u, w):                              # akordeon kıvrım, yukarı doğru eğimli
            t = (u + .22 * (w - z0)) / P
            tri = 2 * abs(2 * (t - np.floor(t + .5))) - 1
            return R * 9 * tri * rise(w)
        return Form(p.form, _poly(o), _poly(o.buffer(-7).intersection(box(-W, z0 + foot, W, z1))),
                    [d])

    if p.form == "ocean_wave":
        u = np.linspace(-W / 2, W / 2, 90)
        crest = z1 - .10 * H + .10 * H * np.sin(2 * np.pi * (u / W * 1.15 + .08))
        o = skirt.intersection(Polygon([(-W / 2, z0), (W / 2, z0), *zip(u[::-1], crest[::-1])]))

        def d(u, w):
            f = (w - z0) / H
            return R * (9 - 2 * f) * np.sin(2 * np.pi * (2.1 * f + .28 * np.sin(np.pi * u / W * 1.4))) \
                * rise(w)
        return Form(p.form, _poly(o), _poly(o.buffer(-7).intersection(box(-W, z0 + foot, W, z1))),
                    [d])

    if p.form == "infinity":                      # dik duran sonsuzluk: iki halkalı şerit
        rs = .215 * H
        rb = (H - 2 * rs) / 2 + 9
        cb, cs = z1 - rb, z0 + rs + 1
        rx, sx = min(W / 2, rb * 1.22), min(W * .40, rs * 1.75)
        big = _superellipse(0, cb, rx, rb, 2.1)
        small = _superellipse(0, cs, sx, rs, 2.1)
        o = unary_union([big, small, neck.intersection(box(-fw / 2, z0, fw / 2, z0 + 10))])
        o = o.buffer(7).buffer(-14).buffer(7).intersection(box(-W / 2, z0, W / 2, z1))
        eye = _superellipse(0, cs + 2, sx - 15, rs - 14, 2.0)

        def d(u, w):
            f = smooth(cs, cb, w)
            r = np.hypot(u / rx, (w - cb) / rb)
            return R * rise(w) * f * (7 * u / rx + 4 * r ** 2)
        win = _superellipse(0, cb + 2, rx - 11, rb - 11, 2.1)
        # iki halka şeridi: üst halka öne çıkar, kesişimde alttakinin üstünden geçer
        clear = _poly(o).buffer(-.6).difference(win.buffer(1.0)).difference(eye.buffer(1.0))
        ring = lambda q, t: q.buffer(-1).difference(q.buffer(-t)).intersection(clear)
        rb_ = _stepped(ring(big, 10), 4) + _stepped(ring(small, 13), 2)
        return Form(p.form, _poly(o), win, [d], cutouts=[eye], ribbons=rb_)

    if p.form == "family_bond":
        cx, hy = W * .245, H * .235
        c = [(-cx, z0 + 1.10 * hy + 6), (cx, z0 + 1.02 * hy + 6),
             (-cx * .98, z1 - 1.05 * hy), (cx * .98, z1 - 1.02 * hy)]
        rad = [(W * .255, hy * 1.10), (W * .255, hy * 1.08), (W * .25, hy * 1.05), (W * .255, hy * 1.02)]
        lobes = [_superellipse(x, y, a, b, 2.8) for (x, y), (a, b) in zip(c, rad)]
        core = box(-W * .12, z0, W * .12, z1 - hy)
        o = unary_union([*lobes, core, neck, Polygon([(-fw / 2, z0), (fw / 2, z0),
                         (W * .49, z0 + 1.0 * hy), (-W * .49, z0 + 1.0 * hy)])])
        o = o.buffer(5).buffer(-10).buffer(5).intersection(box(-W / 2, z0, W / 2, z1))
        amp = [10, -8, -8, 10]                    # komşu formlar zıt yönde kabarır

        def d(u, w):
            s = 0
            for (x, y), (a, b), m in zip(c, rad, amp):
                q = np.clip(1 - ((u - x) / a) ** 2 - ((w - y) / b) ** 2, 0, 1)
                s = s + m * q * (2 - q)
            return R * s * rise(w)
        return Form(p.form, _poly(o), _poly(o.buffer(-6).intersection(box(-W, z0 + foot, W, z1))),
                    [d])

    if p.form == "spiral":
        o = skirt.intersection(_superellipse(0, z0 + H * .46, W / 2, H * .54, 4.5))
        gap = 19.0
        cy = z0 + .55 * H

        def assign(u, w):                         # dönen şeritler iki derinliğe dağılır
            r = np.hypot(u, w - cy)
            a = np.arctan2(w - cy, u)
            return (np.sin(3 * a + r / 13.0) > 0).astype(int)

        def front(u, w):
            return 0 * u

        def back(u, w):
            return gap + 0 * u
        return Form(p.form, _poly(o), _poly(o.buffer(-7).intersection(box(-W, z0 + foot, W, z1))),
                    [front, back], assign=assign, foot_y=[0.0, gap], flat=True)

    if p.form == "tree_of_life":
        cy = z0 + .615 * H
        crown = [_superellipse(0, cy, W * .445, H * .345, 2.1)]
        for i in range(13):                       # yaprak kümeleri
            a = np.pi * (-.22 + 1.44 * i / 12)
            crown.append(Point(W * .39 * np.cos(a), cy + H * .285 * np.sin(a)).buffer(W * .110))
        trunk = Polygon([(-15, z0), (-10, z0 + 14), (-8.5, z0 + .20 * H), (-13, z0 + .32 * H), (13, z0 + .32 * H),
                         (8.5, z0 + .20 * H), (10, z0 + 14), (15, z0)])
        roots = [LineString([(0, z0 + 26), (s * fw * .20, z0 + 11), (s * (fw / 2 - 4), z0 + 3)]).buffer(4)
                 for s in (-1, 1)]
        o = unary_union([*crown, trunk, *roots, box(-fw / 2, z0, fw / 2, z0 + 7)])
        o = o.intersection(box(-W / 2, z0, W / 2, z1)).buffer(2).buffer(-2)
        out = _poly(o)
        rx, rz = W * .395, H * .318
        # dallar gövdeden çıkıp tacın iki yanını sarar; portre penceresi dallara göre kesilir
        limbs = []
        for s in (-1, 1):
            for f, e in ((1.0, .30), (.86, -.20)):
                a = np.linspace(-np.pi / 2, e, 40)
                pts = np.c_[s * f * (rx + 5) * np.cos(a), cy + (rz + 5) * np.sin(a) * (1 + .10 * (1 - f))]
                limbs.append(LineString([(0, z0 + .20 * H), *pts[2:]]).buffer(3.4 if f == 1 else 2.2))
        win = _superellipse(0, cy + 1, rx, rz, 2.1)
        side = unary_union(limbs[::2])
        win = _poly(win.difference(unary_union([side, limbs[1].intersection(box(-W, z0, W, cy - rz * .72)),
                                                limbs[3].intersection(box(-W, z0, W, cy - rz * .72))]).buffer(1)))
        leaves = []
        for i in range(17):
            a = np.pi * (.06 + .88 * i / 16)
            lf = affinity.rotate(affinity.scale(Point(W * .447 * np.cos(a), cy + H * .352 * np.sin(a))
                                                .buffer(1), 1.5, 3.6), np.degrees(a) - 90 + (28 if i % 2 else -28))
            if out.buffer(-1.8).contains(lf) and not win.buffer(1.5).union(side).intersects(lf):
                leaves.append(lf)
        holes = [Polygon(i) for i in getattr(o, "interiors", [])]

        def d(u, w):                              # kubbe biçimli taç
            q = np.clip(1 - (u / (W * .5)) ** 2 - ((w - cy) / (H * .42)) ** 2, 0, 1)
            return -R * 15 * q * rise(w)
        bark = unary_union([trunk.buffer(-1.5), side, *[r.buffer(-1) for r in roots]]) \
            .intersection(out.buffer(-.6)).difference(win.buffer(.6))
        rib = _stepped(bark, 3)
        return Form(p.form, out, win, [d], cutouts=holes + leaves, ribbons=rib)

    raise ValueError(f"Bilinmeyen form: {p.form}")
