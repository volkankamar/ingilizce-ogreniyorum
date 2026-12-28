"""Taban, ayarlı LED kolu, LED başlığı, ışık maskesi (snoot) ve optik test düzeneği."""
from __future__ import annotations
import manifold3d as m3
import numpy as np
from .geometry import TENON_D, TENON_T, box3, cs_from_shapely, tenon_width

APERTURES = (1.5, 2.5, 3.5)


def cyl(r, h, at, axis="z", seg=48):
    c = m3.Manifold.cylinder(h, r, r, seg)
    if axis == "x":
        c = c.rotate((0, 90, 0))
    if axis == "y":
        c = c.rotate((-90, 0, 0))
    return c.translate(at)


def rounded(x0, x1, y0, y1, r):
    return m3.CrossSection.square((x1 - x0 - 2 * r, y1 - y0 - 2 * r)).translate((x0 + r, y0 + r)) \
        .offset(r, m3.JoinType.Round, 2, 48)


def layout(p):
    """Ortak ölçüler (dünya koordinatı)."""
    L = p.light_distance
    y1 = 32.0
    d = dict(front=y1 - p.base_depth, back=y1, post_y=-L - 36.0, arm_z=(3.0, 11.0), arm_w=16.0)
    d["arm_len"] = min(245.0, L + 20.0)
    d["arm_y"] = (d["post_y"] - 9.0, d["post_y"] - 9.0 + d["arm_len"])
    d["lock_y"] = d["front"] + 18.0
    s = d["lock_y"]
    lo, hi = max(d["arm_y"][0] + 30, s - 40), min(d["arm_y"][1] - 7, s + 32)
    d["slot_y"] = (lo, hi)
    # kol dışarı çekilince (LED uzaklaşınca) vida yuvanın iç ucuna yaklaşır
    d["range"] = (max(L - (s - lo), p.base_depth - 12.0), L + (hi - s))
    return d


SNOOT_MARGIN = 3.0


def snoot_depth(p):
    """Maske plakasının LED'e uzaklığı: uzadıkça huzme kenarı keskinleşir; tabana çarpmamalı."""
    return float(np.clip(p.light_distance - (p.base_depth - 32.0) - 4.0, 15.0, 45.0))


def base_parts(p, form):
    q = layout(p)
    c = p.clearance
    W, H = p.base_width / 2, p.base_height
    f, b = q["front"], q["back"]
    shell = rounded(-W, W, f, b, 8).extrude(H)
    cavity = rounded(-W + 3, W - 3, f + 3, b - 3, 5.5).extrude(H - 4)
    body = shell - cavity
    inside = box3(-W + 1, W - 1, f + 1, b - 1, 0, H - 1)
    tw = tenon_width(p)
    add, cut = [], []
    for fy in form.foot_y:                                      # panel yuvaları
        add.append(box3(-tw / 2 - 3, tw / 2 + 3, fy - 3.4, fy + TENON_T + 3.4, H - TENON_D - 2.2, H - 1))
        cut.append(box3(-tw / 2 - c, tw / 2 + c, fy - c, fy + TENON_T + c,
                        H - TENON_D - .4, H + 1))
    z0, z1 = q["arm_z"]
    aw = q["arm_w"] / 2 + c + .05
    add.append(box3(-aw - 4, aw + 4, f + 1, q["lock_y"] + 14, 2.7, min(H - 4, z1 + 13)))
    cut.append(box3(-aw, aw, f - 1, q["lock_y"] + 15, -1, z1 + .25))
    cut.append(cyl(2.0, 9, (0, q["lock_y"], z1)))               # M3 ısıl geçme somun yuvası
    screws = [(sx * (W - 8), y) for sx in (-1, 1) for y in (f + 9, b - 9)]
    for x, y in screws:
        add.append(cyl(4.5, H - 3 - 2.7, (x, y, 2.7)))
        cut.append(cyl(1.3, 11, (x, y, 2)))
    cut.append(cyl(3.6, 8, (W - 28, b - 5, 9), "y"))              # kablo çıkışı
    for a in add:
        body = body + (a ^ inside)
    for a in cut:
        body = body - a
    # kapak: tabanın içine gömülür
    lid = rounded(-W + 3.25, W - 3.25, f + 3.25, b - 3.25, 5.25).extrude(2.5)
    for x, y in screws:
        lid = lid - cyl(1.7, 5, (x, y, -1)) - m3.Manifold.cylinder(1.4, 3.1, 1.7, 48).translate((x, y, -.01))
    lid = lid - cyl(1.7, 5, (0, q["lock_y"], -1)) - cyl(3.2, 1.2, (0, q["lock_y"], -.2))
    # kolun üstünden geçmesi için ön duvar boşluğu kapakla kapanır
    grain = []
    rng = np.random.default_rng(7)
    for i in range(int(p.base_depth / 5.2)):
        y = f + 4 + i * 5.2 + rng.uniform(-1, 1)
        x = np.linspace(-W - 2, W + 2, 90)
        k = rng.uniform(.5, 1.0)
        cy = y + 1.6 * np.sin(x / rng.uniform(20, 34) + rng.uniform(0, 6)) \
            + 3.2 * np.exp(-((x - 28) / 26) ** 2) * np.sign(y - (f + b) / 2 + .1)
        hw = k * (.55 + .30 * np.sin(x / 17 + i))
        hw = np.maximum(hw, .42)
        grain.append(np.r_[np.c_[x, cy - hw], np.c_[x, cy + hw][::-1]])
    g = m3.CrossSection(grain) ^ rounded(-W + 2, W - 2, f + 2, b - 2, 6)
    for fy in form.foot_y:
        g = g - m3.CrossSection.square((tw + 6, TENON_T + 4)).translate((-tw / 2 - 3, fy - 2))
    inlay = g.extrude(.6).translate((0, 0, H - .6))
    body = body - inlay
    return dict(taban_govde=body, taban_damar=inlay, taban_kapak=lid)


def arm_parts(p):
    q = layout(p)
    y0, y1 = q["arm_y"]
    z0, z1 = q["arm_z"]
    w = q["arm_w"] / 2
    py = q["post_y"]
    c = p.clearance
    arm = box3(-w, w, y0, y1, z0, z1) + box3(-w, w, y0, y0 + 18, 0, 25)
    arm = arm - box3(-3 - c, 3 + c, py - 6 - c, py + 6 + c, 5, 26) - cyl(1.7, 40, (-20, py, 17), "x")
    arm = arm - box3(-1.75, 1.75, *q["slot_y"], -1, 30)
    arm = arm - box3(-w - 1, -w + 3.2, y0 + 20, y1 + 1, z1 - 3, z1 + 1)       # kablo oluğu
    lz = p.light_height
    post = box3(-3, 3, py - 6, py + 6, 5.2, lz + 16) - cyl(1.7, 40, (-20, py, 17), "x")
    post = post - box3(-5, 5, py - 1.75, py + 1.75, max(34, lz - 32), lz + 10)
    return dict(led_kol=arm, led_dikme=post)


def aperture_plate(p, d, y=None):
    """Işığın gerçekte çıktığı açıklık. Ön yüzü y=-L düzleminde."""
    y = -p.light_distance if y is None else y
    t = .8
    pl = box3(-11, 11, y - t, y, p.light_height - 11, p.light_height + 11)
    # arkaya doğru açılan koni: ince kenar öndedir, eğik ışınlar kesilmez
    k = m3.Manifold.cylinder(t + .02, d / 2, d / 2 + .8, 64).rotate((90, 0, 0)).translate((0, y + .01, p.light_height))
    return pl - k


def head_parts(p):
    L, lz = p.light_distance, p.light_height
    o, i = 14.0, 11.2
    y0 = -L - 22
    f = m3.Manifold.cylinder(1.22, 5.5, 9.0, 64).rotate((-90, 0, 0)).translate((0, -L - .01, lz))
    head = box3(-o, o, y0, -L + 1.2, lz - o, lz + o) - box3(-i, i, y0 - 1, -L, lz - i, lz + i) - f
    for s in (-1, 1):                                              # soğutma yarıkları
        for x in (-6, 0, 6):
            zc = lz + s * o
            head = head - box3(x - 1.2, x + 1.2, y0 + 5, -L - 9.5, zc - 4, zc + 4)
        head = head - cyl(1.05, 6, (s * o - 3, y0 + 2.5, lz), "x")
    lid = box3(-o, o, y0 - 3, y0, lz - o, lz + o)
    rim = box3(-i + .2, i - .2, y0 - .5, y0 + 4.5, lz - i + .2, lz + i - .2) \
        - box3(-9, 9, y0 - 1, y0 + 6, lz - 9, lz + 9)
    lid = lid + rim
    for s in (-1, 1):
        lid = lid - cyl(1.3, 6, (s * 11 - 3, y0 + 2.5, lz), "x")
        for x in (-8.5, 8.5):
            lid = lid - box3(x - 1.2, x + 1.2, y0 - 4, y0 + 1, lz + s * 5 - 3.4, lz + s * 5 + 3.4)
    py = -L - 36.0
    ears = box3(-7.2, -3.25, py - 7, y0 - 2, lz - 7, lz + 7) + box3(3.25, 7.2, py - 7, y0 - 2, lz - 7, lz + 7)
    ears = ears - cyl(1.7, 40, (-20, py, lz), "x")
    return dict(led_baslik=head, led_arka_kapak=lid + ears)


def _cone(v, lz, a):
    y = 1.4 - v[:, 2]                                              # -0.6 .. 1.4
    k = (a + y) / a
    return np.c_[v[:, 0] * k, y, lz + (v[:, 1] - lz) * k]


def snoot(p, form):
    """Huzmeyi portre penceresiyle sınırlar: heykelin dışına ve süs boşluklarına ışık taşmaz."""
    L, lz = p.light_distance, p.light_height
    a = snoot_depth(p)
    k = a / L
    win = form.window.buffer(SNOOT_MARGIN)
    hole = cs_from_shapely(win).translate((0, -lz)).scale((k, k)).translate((0, lz))
    x0, z0, x1, z1 = win.bounds
    o, i, w = 15.6, 14.2, 1.4
    half = max(o, k * max(abs(x0), abs(x1), z1 - lz, lz - z0) + 3.0)
    tube = lambda r0, r1, y0, y1: (box3(-r0, r0, y0, y0 + .01, lz - r0, lz + r0)
                                   + box3(-r1, r1, y1 - .01, y1, lz - r1, lz + r1)).hull()
    s = box3(-o, o, -L - 9, -L + 1.3, lz - o, lz + o) + tube(o, half, -L + 1.2, -L + a) \
        + box3(-half, half, -L + a - .1, -L + a + .8, lz - half, lz + half)
    s = s - box3(-i, i, -L - 10, -L + 1.3, lz - i, lz + i) - tube(i, half - w, -L + 1.2, -L + a)
    cut = hole.extrude(2.0).warp_batch(lambda v: _cone(np.asarray(v), lz, a)).translate((0, -L + a, 0))
    return dict(isik_maskesi=s - cut)


def _cone(v, lz, a):
    y = 1.4 - v[:, 2]                                              # -0.6 .. 1.4
    k = (a + y) / a
    return np.c_[v[:, 0] * k, y, lz + (v[:, 1] - lz) * k]


def all_hardware(p, form):
    d = {}
    d.update(base_parts(p, form))
    d.update(arm_parts(p))
    d.update(head_parts(p))
    d["aciklik"] = aperture_plate(p, p.source_diameter)
    if p.snoot:
        d.update(snoot(p, form))
    return d


# ------------------------------------------------------------------ optik test düzeneği
BENCH = dict(L=110.0, lz=45.0, size=70.0)


def bench(c=.2):
    """Tek parça küçük ray: önde plaka yuvası, arkada açıklık çerçevesi."""
    L, lz = BENCH["L"], BENCH["lz"]
    b = box3(-22, 22, -L - 26, 12, 0, 8)
    b = b + box3(-24, 24, -6, 9, 0, 9) - box3(-20 - c, 20 + c, -c, 2.4 + c, 3, 11)
    fr = box3(-15, 15, -L - 6, -L + 1.2, 0, lz + 13) - box3(-11.2, 11.2, -L - 1.1, -L, lz - 11.2, lz + 14)
    fr = fr - m3.Manifold.cylinder(1.22, 5.5, 9, 64).rotate((-90, 0, 0)).translate((0, -L - .01, lz))
    fr = fr - box3(-9, 9, -L - 7, -L - 1, lz - 9, lz + 9)
    for s in (-1, 1):
        fr = fr + box3(s * 13 - 2, s * 13 + 2, -L - 20, -L - 5, 0, 30)
    return b + fr
