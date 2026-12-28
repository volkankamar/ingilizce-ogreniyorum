"""Düşük maliyetli optik test numunesi: 70 mm plakalar + küçük ray (Aşama 1-3)."""
from __future__ import annotations
import numpy as np
from shapely.geometry import box
from . import samples
from .forms import Form
from .geometry import _ccw, box3, cs_from_shapely, even_odd, warp_solid
from .hardware import BENCH, aperture_plate, bench
from .mask import DotScreen, binary_openings, compose_target, optimize
from .params import Params
from .pipeline import Design

FLAT = lambda u, w: 0 * u


def plate_form():
    return Form("plaka", box(-35, 10, 35, 80), box(-31.5, 13.5, 31.5, 76.5), [FLAT], flat=True)


def plate_params(**kw):
    d = dict(form="plaka", width=70.0, light_distance=BENCH["L"], light_height=BENCH["lz"],
             source_diameter=2.5, wall_distance=250.0, base_height=10.0, total_height=80.0,
             remove_bg=False, snoot=False)
    d.update(kw)
    return Params(**d)


def _plate(p, openings, evenodd=False):
    f = plate_form()
    sec = cs_from_shapely(f.outline) - (even_odd(openings) if evenodd else _ccw(openings))
    parts = sorted(sec.decompose(), key=lambda q: -q.area())
    return warp_solid(parts[0], FLAT, p) + box3(-20, 20, 0, p.thickness, 3.2, 10.8)


def make(img, p, log=lambda *a: None) -> Design:
    f = plate_form()
    t = compose_target(img, p, f)
    screen = idx = None
    info = {}
    if p.mode in ("siyahbeyaz", "siluet"):
        o, info = binary_openings(t, p)
    else:
        screen = DotScreen(p, f)
        o, idx, info["rms"] = optimize(t, p, screen, log=log)
    d = Design(p, f, t, [_plate(p, o, screen is None)], o, idx, screen, info)
    d.info["paneller"] = [dict(kirinti_mm2=0, kirinti_adet=0)]
    d.hw = dict(test_rayi=bench(), aciklik=aperture_plate(p, p.source_diameter))
    return d


HOLES = (.6, .8, .9, 1.0, 1.2, 1.4, 1.6, 2.0)
SLITS = (.4, .5, .6, .8, 1.0, 1.2)
TONES = (.9, 1.1, 1.3, 1.5, 1.6)


def ladder(p):
    """Kalibrasyon plakası: delik ve yarık merdiveni, beş ton alanı, keskinlik yıldızı."""
    hexa = np.c_[np.cos(np.radians(np.arange(6) * 60 + 30)), np.sin(np.radians(np.arange(6) * 60 + 30))] / np.sqrt(3)
    o = []
    for i, h in enumerate(HOLES):
        for k in range(4):
            o.append(hexa * h + (-28 + 4.0 * i, 74 - 4.0 * k))
    for i, s in enumerate(SLITS):
        x = 8 + 4.4 * i
        o.append(np.array([(x - s / 2, 61.5), (x + s / 2, 61.5), (x + s / 2, 75), (x - s / 2, 75)]))
    for i, h in enumerate(TONES):
        for r in range(5):
            for c in range(4):
                o.append(hexa * h + (-28.5 + 12.6 * i + 2.4 * (c + .5 * (r % 2)), 44 + r * 2.078))
    for k in range(12):                                     # yıldız: merkeze doğru daralan dilimler
        a = np.radians(np.array([k * 30, k * 30 + 15]))
        r0, r1 = 5.5, 13.5
        o.append(np.array([(r0 * np.cos(a[0]), 27 + r0 * np.sin(a[0])), (r1 * np.cos(a[0]), 27 + r1 * np.sin(a[0])),
                           (r1 * np.cos(a[1]), 27 + r1 * np.sin(a[1])), (r0 * np.cos(a[1]), 27 + r0 * np.sin(a[1]))]))
    return _plate(p, o), o


def name_design(text="AİLEM"):
    return make(samples.text_image(text), plate_params(mode="siyahbeyaz"))


def profile_design():
    return make(samples.profile_image(), plate_params(mode="siluet"))


def portrait_design(img=None):
    return make(samples.person_image() if img is None else img,
                plate_params(mode="nokta", remove_bg=True))
