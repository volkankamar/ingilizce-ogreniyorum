#!/usr/bin/env python3
"""Bütün STL dosyalarını üretir ve manifold/kapalılık denetimi yapar.
   python3 scripts/build_all.py            -> her şey
   python3 scripts/build_all.py bosnia     -> yalnız bir ülke paneli
Gerekenler: OpenSCAD 2021.01+, pip install trimesh numpy scipy manifold3d networkx"""
import json, os, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
from ttlib import *
STL = os.path.join(ROOT, "stl")
MECH = "base latch_spring drawer_housing drawer drawer_handle center_shaft bearing_bushing rotor platform_ring photo_frame top_cap trim_ring".split()
DECO = "cover_shell rear_wall trim_swirl medallion medallion_ring compass_emblem name_plate".split()
TEST = "tolerance_gauge tolerance_pin photo_template".split()

def simple(job):
    folder, name, part, defs = job
    os.makedirs(f"{STL}/{folder}", exist_ok=True); p = f"{STL}/{folder}/{name}.stl"
    scad(part, p, **defs); return finish(p)

def finish(p, mesh=None):
    m = mesh if mesh is not None else load(p)
    m.export(p)                                  # ikili STL
    m = load(p); b = m.bounds
    try: to_m(m); mf = True
    except Exception: mf = False
    return dict(file=os.path.relpath(p, STL), watertight=bool(m.is_watertight), manifold=mf, volume_mm3=round(float(m.volume), 1),
                bodies=int(m.body_count), size=[round(float(x), 2) for x in b[1]-b[0]], zmin=round(float(b[0][2]), 3))

def country(c):
    d = f"{STL}/03_ulke_panelleri/{c}"; os.makedirs(d, exist_ok=True); P = params(); R, h, zp = P["R_door_o"], P["relief_height"], -P["trim_w"]-0.15
    res = []
    with tempfile.TemporaryDirectory() as t:
        def uv(n): scad("uv_"+n, f"{t}/{n}.stl", country=c); return to_m(load(f"{t}/{n}.stl"))
        lay = {n: wrap(uv(n), R-0.1, R+h*k, zp, R) for n, k in dict(far=.4, mid=.6, main=.8, text=1.0).items()}
        scad("panel_curved_body", f"{t}/b.stl"); body = to_m(load(f"{t}/b.stl"))
    relief = lay["far"]+lay["mid"]+lay["main"]
    # çok renkli baskı parçaları üst üste binmez: kabartma, gövdenin içindeki 0,1 mm'yi gövdeden alır
    for n, M in dict(panel_curved=body+relief+lay["text"], panel_curved_body=body-relief-lay["text"],
                     panel_curved_relief=relief-lay["text"], panel_curved_text=lay["text"]).items():
        res.append(finish(f"{d}/{c}_{n}.stl", to_t(M)))
    p = f"{d}/{c}_panel_flat.stl"; scad("panel_flat", p, country=c); res.append(finish(p))
    return res

if __name__ == "__main__":
    t0 = time.time(); only = sys.argv[1:]
    jobs = [] if only else [("01_mekanik", p, p, {}) for p in MECH] + [("02_dekor_ortak", p, p, {}) for p in DECO] + \
        [("04_test_ve_sablon", p, p, {}) for p in TEST] + \
        [("05_V1_mekanik_prototip", "V1_"+p, p, dict(product_version="V1")) for p in ("cover_shell", "rear_wall")] + \
        [("06_rulmanli_alternatif", "BB_"+p, p, dict(use_ball_bearing=True)) for p in ("rotor", "bearing_bushing")]
    with ThreadPoolExecutor(os.cpu_count()) as ex:
        a = ex.map(simple, jobs); b = ex.map(country, only or COUNTRIES)
        rep = list(a) + [x for r in b for x in r]
    bad = [r for r in rep if not (r["watertight"] and r["manifold"] and r["volume_mm3"] > 0 and (abs(r["zmin"]) < .01 or r["file"].endswith(("_relief.stl", "_text.stl"))))]
    if not only: json.dump(rep, open(f"{STL}/stl_rapor.json", "w"), indent=1)
    for r in rep: print(("OK  " if r not in bad else "HATA"), r["file"], r["size"], "govde:", r["bodies"])
    print(f"{len(rep)} STL, {len(bad)} sorunlu, {time.time()-t0:.0f} sn"); sys.exit(bool(bad))
