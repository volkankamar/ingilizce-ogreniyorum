#!/usr/bin/env python3
"""Mekanik doğrulama: parçaları MONTE konumda dışa aktarır ve gerçek boole kesişimi hesaplar.
   python3 scripts/verify.py  -> docs/dogrulama_raporu.json + ekran çıktısı"""
import itertools, json, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from ttlib import *
P = params(); T = tempfile.mkdtemp()
EXTRA = dict(a.split("=") for a in sys.argv[1:] if "=" in a)
EXTRA = {k: (float(v) if v.replace(".", "").isdigit() else v) for k, v in EXTRA.items()}
if EXTRA: P = params(**EXTRA)
parts = "base latch_spring drawer_housing drawer drawer_handle rear_wall center_shaft bearing_bushing rotor platform_ring photo_frame top_cap trim_ring medallion medallion_ring compass_emblem cover_shell trim_swirl name_plate panel_curved_body".split()
def ex(p): scad(p, f"{T}/{p}.stl", placement="assembly", **EXTRA); return p, to_m(load(f"{T}/{p}.stl"))
with ThreadPoolExecutor(4) as e: G = dict(e.map(ex, parts))
def union(l): return m3.Manifold.batch_boolean(l, m3.OpType.Add)
V1 = EXTRA.get("product_version") == "V1"
vol = lambda a, b: (a ^ b).volume()
R = []; TH = 0.5      # mm3; yüzey teması sayısal gürültüsü eşiği
def chk(name, ok, detail): R.append(dict(kontrol=name, sonuc="GECTI" if ok else "KALDI", detay=detail)); print(("GECTI " if ok else "KALDI ")+name+": "+detail)

NF = int(round((P["z_cap"]-P["bushing_flange"]-P["z_deck"])/P["pitch"]))
ph = to_m(trimesh.creation.box((EXTRA.get("photo_width", 45), .3, EXTRA.get("photo_height", 30))))
fb = P["frame_front"]-3.6
ph = ph.translate((0, -fb-.45, P["rotor_h"]-2.0-EXTRA.get("photo_height", 30)/2))
frames = [G["photo_frame"].rotate((0, 0, a)) for a in (0, 120, 240)]; photos = [ph.rotate((0, 0, a)) for a in (0, 120, 240)]
zr = lambda i: P["z_deck"]+P["bushing_flange"]+i*P["pitch"]
def floor(i, ang): return [m.rotate((0, 0, ang)).translate((0, 0, zr(i))) for m in [G["rotor"], G["platform_ring"]]+frames+photos]
springs = [G["latch_spring"], G["latch_spring"].mirror((1, 0, 0))]
S = dict(base=G["base"], housing=G["drawer_housing"], wall=G["rear_wall"], shaft=G["center_shaft"], cap=G["top_cap"],
         ring_alt=G["trim_ring"].translate((0, 0, 3)), ring_ust=G["trim_ring"].translate((0, 0, P["z_cap"])),
         medallion=G["medallion"], medallion_ring=G["medallion_ring"], compass=G["compass_emblem"], name_plate=G["name_plate"],
         spring_R=springs[0], spring_L=springs[1], drawer=G["drawer"], handle=G["drawer_handle"])
for i in range(NF): S[f"bushing{i}"] = G["bearing_bushing"].translate((0, 0, P["z_deck"]+i*P["pitch"]))
door = [G["cover_shell"], G["trim_swirl"], G["panel_curved_body"]]

if V1:
    door = door[:1]
    for k in ("medallion", "medallion_ring", "compass", "name_plate"): S.pop(k)
# 1 sabit parçalar
w = [(a, b, round(vol(S[a], S[b]), 2)) for a, b in itertools.combinations(S, 2)]
press = {("cap", "medallion")}                   # bilinçli sıkı geçme
w = [x for x in w if x[2] > TH and (x[0], x[1]) not in press]
chk("Sabit parçalar arası çakışma", not w, f"{len(S)} parça, tüm ikililer; ihlal: {w or 'yok'}")
fl = floor(0, 0); w = [(a, b, round(vol(fl[a], fl[b]), 2)) for a, b in itertools.combinations(range(len(fl)), 2) if vol(fl[a], fl[b]) > TH]
chk("Çerçeve/fotoğraf/tambur uyumu", not w, f"3 çerçeve + 3 fotoğraf + disk; ihlal: {w or 'yok'}")
fr = [abs(vol(d, e)) for d, e in itertools.combinations(door, 2)] or [0]
chk("Kapak gövdesi/panel/şerit uyumu", max(fr) < TH, f"en büyük kesişim {max(fr):.2f} mm3")
# 2 kat dönüşü
stat = union(list(S.values())+door); mx = 0
for i in range(NF):
    for a in range(0, 120, 5): mx = max(mx, vol(union(floor(i, a)), stat))
chk("Katların 360° dönüşü (kapak+çekmece kapalı)", mx < TH, f"{NF} kat, 5° adım (120° simetri = 72 konum); en büyük kesişim {mx:.3f} mm3")
if NF > 1:
    u0 = union(floor(0, 0)); g = min(vol(union(floor(1, a)), u0) for a in (0,)); mx = max(vol(union(floor(1, a)), u0) for a in range(0, 120, 5))
    d = min(union(floor(1, a)).min_gap(u0, 5) for a in (0, 30, 60)); chk("Katlar arası bağımsız dönüş", mx < TH and d > .4, f"en küçük boşluk {d:.2f} mm")
rot = union(floor(0, 0)); d = rot.min_gap(union([S["wall"]]), 5); chk("Kat - arka duvar boşluğu", d > .8, f"{d:.2f} mm")
# en kötü yalpa
tilt = np.degrees(np.arctan(2*.3/(P["rotor_h"]-2.8))); dz = 35*np.radians(tilt)
bad = max(vol(rot.translate((0, 0, -zr(0))).rotate((tilt, 0, b)).translate((0, 0, zr(0)+.15)), union([S["wall"], S["cap"]]+([union(floor(1, 0))] if NF > 1 else []))) for b in range(0, 360, 60))
chk("En kötü yalpada temas", bad < TH, f"yatak boşluğunun izin verdiği en fazla eğim {tilt:.2f}° (kenarda ±{dz:.2f} mm < {P['pitch']-P['rotor_h']:.1f} mm kat boşluğu)")
# 3 kapak dönüşü (yaylar esnediği için ayrı)
D = union(door); rest = union([v for k, v in S.items() if not k.startswith("spring")]+[x for i in range(NF) for x in floor(i, 0)])
v = {a: vol(D.rotate((0, 0, a)), rest) for a in range(0, 360, 10)}; chk("Kapağın 360° dönüşü", max(v.values()) < TH, f"10° adım; en büyük kesişim {max(v.values()):.3f} mm3")
sp = union(springs); s = {a: vol(D.rotate((0, 0, a)), sp) for a in (0, 5, 20, 60, 90, 180)}
chk("Mandal: kapalı ve açık konumda gerilimsiz", s[0] < .3 and s[180] < .3, f"yay-kapak girişimi kapalı {s[0]:.2f}, açık {s[180]:.2f} mm3")
chk("Mandal: arada kavrama var", s[5] > .5, f"5° dönüşte girişim {s[5]:.2f} mm3 (yay {P['latch_bite']} mm esnemeli)")
s2 = max(vol(D.rotate((0, 0, 180+a)), sp) for a in (6, -6)); chk("Mandal: açık konumda uç tutuşu", s2 > .3, f"180±6° girişim {s2:.2f} mm3")
# 4 çekmece
dr = union([G["drawer"], G["drawer_handle"]]); fixed = union([v for k, v in S.items() if k not in ("drawer", "handle")]+[x for i in range(NF) for x in floor(i, 60)])
tr = P["drawer_travel"]; opened = D.rotate((0, 0, 180)); fx = fixed+opened
mx = max(vol(dr.translate((0, -y, 0)), fx) for y in np.linspace(0, tr, 15)); chk("Çekmece hareketi (kapak açık)", mx < TH, f"0-{tr:.1f} mm; en büyük kesişim {mx:.3f} mm3")
o = vol(dr.translate((0, -tr-1, 0)), S["housing"]); chk("Çekmece durdurucusu", o > 2, f"+1 mm aşımda gövdeye girişim {o:.1f} mm3 (sert dayama)")
o = vol(dr.translate((0, -2, 0)), D); chk("Kapalı kapak çekmeceyi kilitler", o > 5, f"2 mm harekette girişim {o:.0f} mm3")
mx = max(vol(dr.translate((0, 0, -z)), S["housing"]) for z in np.linspace(0, 27, 10)); chk("Çekmece alttan takılıp sökülebilir (taban çıkarılınca)", mx < TH, f"en büyük kesişim {mx:.3f} mm3")
# 5 çerçeve askısı ve fotoğraf
f0 = G["photo_frame"]; ro = G["rotor"]+G["platform_ring"]
up = max(vol(f0.translate((0, -y, 1.45)), ro) for y in (0, 1, 2, 3)); lk = vol(f0.translate((0, -1.0, .8)), ro)
chk("Çerçeve 1,45 mm kaldırılınca çıkar", up < TH, f"girişim {up:.2f} mm3"); chk("Çerçeve monte üründe kilitli", lk > .5, f"0,8 mm kalkıkken 1 mm çekmede girişim {lk:.2f} mm3")
ins = {}
for x in np.linspace(0, 48, 13):
    ins[x] = max(vol(ph.translate((x, 0, zr(0))), S["wall"]+opened+S["housing"]+S["cap"]), vol(ph.translate((x, 0, 0)), ro+f0))
chk("Fotoğraf sökmeden yandan takılır", max(ins.values()) < 1.0, f"sürme yolu boyunca girişim en çok {max(ins.values()):.2f} mm3 (tırnakta 0,3 mm kart esner)")
# 6 ölçü
allp = union(list(S.values())+door); b = allp.bounding_box(); dia = 2*np.linalg.norm(np.asarray(allp.to_mesh().vert_properties)[:, :2], axis=1).max()
chk("Dış ölçüler", True, f"çap {dia:.2f} mm, yükseklik {b[5]-b[2]:.2f} mm")
json.dump(R, open(os.path.join(ROOT, "docs", "dogrulama_raporu.json"), "w"), ensure_ascii=False, indent=1) if not EXTRA else None
n = sum(r["sonuc"] == "KALDI" for r in R); print(f"\n{len(R)} kontrol, {n} başarısız"); sys.exit(bool(n))
