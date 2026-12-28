"""Komut satırı: python -m shadow_portrait [arayuz | uret | toplu | altlik | test-seti | ornek]"""
from __future__ import annotations
import argparse
import json
import os
import sys
from dataclasses import fields
from . import samples
from .forms import TITLES
from .imaging import load_image, save_image
from .params import Params


def _params(a):
    p = Params.load(a.proje) if a.proje else Params()
    for kv in a.ayar or []:
        k, _, v = kv.partition("=")
        t = {f.name: type(getattr(p, f.name)) for f in fields(p)}
        if k not in t:
            raise SystemExit(f"Bilinmeyen ayar: {k}\nGeçerli: {', '.join(t)}")
        setattr(p, k, v.lower() in ("1", "true", "evet") if t[k] is bool else t[k](v.replace(",", ".") if t[k] is float else v))
    if a.yuz:
        try:
            p.faces = [[float(v) / 100 for v in y.split(",")] for y in a.yuz]
            assert all(len(y) == 3 for y in p.faces)
        except (ValueError, AssertionError):
            raise SystemExit("--yuz biçimi: x,y,genişlik (yüzde olarak, ör. 44.8,44.6,6.9)")
    for k in ("form", "mode", "layout"):
        if getattr(a, k):
            setattr(p, k, getattr(a, k))
    return p


def _job(img, p, out, quick=False, stl=True):
    from . import pipeline, report
    d = pipeline.build(img, p)
    r = report.write_package(d, out, quick=quick, stl=stl)
    for s, t in r["hukum"]:
        print(f"[{s}] {t}")
    return 2 if any(s == "HATA" for s, _ in r["hukum"]) else 0


def test_kit(out, text="AİLEM", photo=None):
    from . import export, pipeline as P, report, testkit as T
    os.makedirs(out, exist_ok=True)
    img = load_image(photo) if photo else None
    for n, d in (("asama1_isim", T.name_design(text)), ("asama2_siluet", T.profile_design()),
                 ("asama3_portre", T.portrait_design(img))):
        s = d.scene()
        r = P.simulate(d, s, 96)
        export.write_stl(os.path.join(out, n + "_plaka.stl"), export.oriented("panel", d.panels[0], True))
        save_image(os.path.join(out, n + ".png"), report.comparison(r, 420))
        with open(os.path.join(out, n + ".json"), "w", encoding="utf-8") as h:
            json.dump(dict(r["metrics"], kopru=d.info.get("bridges")), h, indent=1, ensure_ascii=False)
        print(n, r["metrics"])
    p = T.plate_params()
    m, _ = T.ladder(p)
    export.write_stl(os.path.join(out, "kalibrasyon_plakasi.stl"), export.oriented("panel", m, True))
    export.write_stl(os.path.join(out, "test_rayi.stl"), export.oriented("ray", T.bench()))
    for a in (1.5, 2.5, 3.5):
        export.write_stl(os.path.join(out, f"aciklik_{a}mm.stl".replace(".", "_", 1)),
                         export.oriented("aciklik", T.aperture_plate(p, a)))


def main(argv=None):
    for s in (sys.stdout, sys.stderr):                   # Windows konsolunda Türkçe karakter
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(prog="shadow_portrait", description=__doc__)
    sub = ap.add_subparsers(dest="cmd")
    sub.add_parser("arayuz", help="grafik arayüz (varsayılan)")
    u = sub.add_parser("uret", help="fotoğraftan üretim paketi")
    u.add_argument("foto")
    b = sub.add_parser("toplu", help="JSON sipariş listesinden toplu üretim: [{foto, cikti, ayarlar}]")
    b.add_argument("liste")
    s_ = sub.add_parser("altlik", help="kayıtlı proje için ceviz görünümlü altlık")
    s_.add_argument("proje", help="proje.shadow.json")
    s_.add_argument("--yukseklik", type=float, help="mm; verilmezse projedeki değer")
    s_.add_argument("--cikti", default="cikti/altlik")
    t = sub.add_parser("test-seti", help="küçük optik test numunesi")
    t.add_argument("--isim", default="AİLEM")
    t.add_argument("--foto")
    o = sub.add_parser("ornek", help="sentetik aile ile örnek paket")
    o.add_argument("--tek-kisi", action="store_true")
    for q in (u, o):
        q.add_argument("--form", choices=TITLES)
        q.add_argument("--mode", "--kip", choices=("nokta", "cizgi", "siyahbeyaz", "siluet"))
        q.add_argument("--layout", "--yerlesim", choices=("tek", "kolaj"))
        q.add_argument("--proje", help="kayıtlı proje.shadow.json")
        q.add_argument("--ayar", action="append", metavar="AD=DEĞER")
        q.add_argument("--yuz", action="append", metavar="X,Y,G",
                       help="yüz merkezi ve genişliği, fotoğrafın yüzdesi; her yüz için bir kez")
        q.add_argument("--hizli", action="store_true", help="hassasiyet taramasını atla")
        q.add_argument("--stlsiz", action="store_true", help="yalnız 3MF yaz")
    for q in (u, o, t):
        q.add_argument("--cikti", default="cikti")
    a = ap.parse_args(argv)
    try:
        if a.cmd in (None, "arayuz"):
            from .gui import run
            return run()
        if a.cmd == "test-seti":
            return test_kit(a.cikti, a.isim, a.foto)
        if a.cmd == "altlik":
            from . import stand
            p = Params.load(a.proje)
            p.riser = a.yukseklik or p.riser
            stand.write(p, a.cikti)
            return 0
        if a.cmd == "toplu":
            code = 0
            with open(a.liste, encoding="utf-8") as h:
                jobs = json.load(h)
            for j in jobs:
                print("==", j["cikti"])
                try:
                    code = max(code, _job(load_image(j["foto"]), Params(**j.get("ayarlar", {})), j["cikti"], True))
                except Exception as e:                    # bir sipariş diğerlerini durdurmasın
                    print("[HATA]", e)
                    code = 2
            return code
        img = load_image(a.foto) if a.cmd == "uret" else samples.person_image() if a.tek_kisi else samples.family_image()
        return _job(img, _params(a), a.cikti, a.hizli, not a.stlsiz)
    except (ValueError, OSError) as e:
        print("[HATA]", e, file=sys.stderr)
        return 1
