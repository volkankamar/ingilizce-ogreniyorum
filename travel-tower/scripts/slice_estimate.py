#!/usr/bin/env python3
"""Her parçayı PrusaSlicer ile GERÇEKTEN dilimler; gram, süre, maliyet, çıkıntı ve denge raporu üretir."""
import json, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from ttlib import *
# --- Maliyet varsayımları: kendi fiyatlarınızla değiştirin ---
PLA_TL_KG, PETG_TL_KG, KW, TL_KWH, WASTE = 700, 700, 0.12, 4.0, 1.08
HARDWARE_TL = 20
C = next((a for a in sys.argv[1:]), "bosnia"); M, D, L = "01_mekanik/", "02_dekor_ortak/", f"03_ulke_panelleri/{C}/{C}_"
# dosya, adet, renk, malzeme, ekstra dilimleyici ayarı
BOM = [(M+"base",1,"Lacivert","PLA+",[]),(M+"drawer_housing",1,"Fildişi","PLA+",[]),(M+"drawer",1,"Fildişi","PLA+",[]),
 (D+"rear_wall",1,"Fildişi","PLA+",["--brim-width","4"]),(D+"cover_shell",1,"Fildişi","PLA+",["--brim-width","5"]),(M+"rotor",2,"Fildişi","PLA+",[]),
 (M+"photo_frame",6,"Fildişi","PLA+",[]),(M+"top_cap",1,"Fildişi","PLA+",[]),
 (L+"panel_curved",1,"Lacivert","PLA+",["--brim-width","5"]),(D+"medallion",1,"Lacivert","PLA+",[]),
 (M+"trim_ring",2,"Altın","PLA+ silk",[]),(M+"platform_ring",2,"Altın","PLA+ silk",[]),(M+"drawer_handle",1,"Altın","PLA+ silk",[]),
 (D+"medallion_ring",1,"Altın","PLA+ silk",[]),(D+"compass_emblem",1,"Altın","PLA+ silk",[]),(D+"trim_swirl",1,"Altın","PETG",[]),(D+"name_plate",1,"Altın","PETG",[]),
 (M+"center_shaft",1,"Gri","PETG",["--fill-density","60%"]),(M+"bearing_bushing",2,"Gri","PETG",["--fill-density","40%"]),(M+"latch_spring",2,"Gri","PETG",["--fill-density","100%","--fill-pattern","rectilinear"])]
ALT = [(L+"panel_flat",1,"-","PETG",[]),("05_V1_mekanik_prototip/V1_cover_shell",1,"-","PLA+",["--brim-width","5"]),("05_V1_mekanik_prototip/V1_rear_wall",1,"-","PLA+",["--brim-width","4"]),
 ("04_test_ve_sablon/tolerance_gauge",1,"-","PETG",[]),("04_test_ve_sablon/tolerance_pin",1,"-","PETG",[])]
T = tempfile.mkdtemp()
def secs(t): return sum(int(n)*dict(d=86400,h=3600,m=60,s=1)[u] for n, u in re.findall(r"(\d+)([dhms])", t))
def one(x):
    f, q, col, mat, ex = x; g = f"{T}/{os.path.basename(f)}.gcode"; dens = "1.27" if mat == "PETG" else "1.24"
    r = subprocess.run(["prusa-slicer","--export-gcode","--load",f"{ROOT}/scripts/print_profile.ini","--filament-density",dens,*ex,"-o",g,f"{ROOT}/stl/{f}.stl"],capture_output=True,text=True)
    if r.returncode or not os.path.exists(g): raise RuntimeError(f+r.stderr[-300:])
    s = open(g).read(); gr = float(re.search(r"total filament used \[g\] = ([\d.]+)", s).group(1)); t = secs(re.search(r"estimated printing time \(normal mode\) = (.*)", s).group(1))
    m = load(f"{ROOT}/stl/{f}.stl"); n = m.face_normals; c = m.triangles_center[:, 2]
    ov = m.area_faces[(n[:, 2] < -np.sin(np.radians(50))) & (c > .25)].sum()     # yataydan <40° aşağı bakan yüz
    warn = [l.strip() for l in (r.stdout+r.stderr).splitlines() if re.search("warn|stabil|loose|bridg|empty", l, re.I)]
    return dict(parca=f, adet=q, renk=col, malzeme=mat, gram=round(gr, 2), dk=round(t/60, 1), cikinti_mm2=round(float(ov), 1), uyari=warn[:3])
with ThreadPoolExecutor(4) as e: rows, alt = list(e.map(one, BOM)), list(e.map(one, ALT))
for r in rows+alt: print(f"{r['parca']:52s} x{r['adet']} {r['renk']:9s}{r['malzeme']:10s}{r['gram']:7.1f} g {r['dk']:6.0f} dk  cikinti {r['cikinti_mm2']:6.0f} mm2 {r['uyari'] or ''}")
tg = sum(r["gram"]*r["adet"] for r in rows); tm = sum(r["dk"]*r["adet"] for r in rows)
col = {}
for r in rows: a = col.setdefault((r["renk"], r["malzeme"]), [0, 0]); a[0] += r["gram"]*r["adet"]; a[1] += r["dk"]*r["adet"]
cost = dict(filament=tg*WASTE*PLA_TL_KG/1000, elektrik=tm/60*KW*TL_KWH, donanim=HARDWARE_TL); cost["toplam"] = sum(cost.values())
print({k: [round(x, 1) for x in v] for k, v in col.items()}); print(f"TOPLAM {tg:.0f} g, {tm/60:.1f} saat, maliyet {cost}")
# --- Denge: gerçek dilimlenmiş gramlar + monte konum ağırlık merkezleri ---
P = params(); zr = [P["z_deck"]+P["bushing_flange"]+i*P["pitch"] for i in range(2)]; G = {r["parca"].split("/")[-1]: r for r in rows}
def cg(p):
    scad(p, f"{T}/{p}_a.stl", placement="assembly", country=C); return load(f"{T}/{p}_a.stl").center_mass
names = "base drawer_housing drawer rear_wall cover_shell rotor photo_frame top_cap medallion trim_ring platform_ring drawer_handle medallion_ring compass_emblem trim_swirl name_plate center_shaft bearing_bushing latch_spring panel_curved_body".split()
with ThreadPoolExecutor(4) as e: CG = dict(zip(names, e.map(cg, names)))
def balance(door, drawer, content):
    items = []
    for n in names:
        g = G[f"{C}_panel_curved" if n == "panel_curved_body" else n]["gram"]; c = CG[n].copy()
        if n in ("cover_shell", "trim_swirl", "panel_curved_body") and door: c[:2] *= -1
        if n in ("drawer", "drawer_handle"): c[1] -= drawer
        if n in ("rotor", "platform_ring"): items += [(g, c+[0, 0, z]) for z in zr]
        elif n == "photo_frame": items += [(3*g, np.array([0, 0, c[2]+z])) for z in zr]
        elif n == "trim_ring": items += [(g, c+[0, 0, 3]), (g, c+[0, 0, P["z_cap"]])]
        elif n == "bearing_bushing": items += [(g, c+[0, 0, P["z_deck"]+i*P["pitch"]]) for i in range(2)]
        elif n == "latch_spring": items.append((2*g, c*[0, 1, 1]))
        else: items.append((g, c))
    if content: items.append((content, np.array([0, -8-drawer, 14])))
    W = sum(g for g, _ in items); c = sum(g*v for g, v in items)/W; r = P["R_out"]-.8
    return dict(agirlik_g=round(W), ag_merkezi=[round(float(v), 1) for v in c], devrilme_acisi_one=round(float(np.degrees(np.arctan2(r+c[1], c[2]))), 1),
                cekmece_ucuna_devirme_yuku_g=round(float(W*(r+c[1])/(38.5+drawer-r))) if drawer else None)
B = {"kapali": balance(0, 0, 0), "kapak_acik": balance(1, 0, 0), "cekmece_acik_bos": balance(1, P["drawer_travel"], 0), "cekmece_acik_100g": balance(1, P["drawer_travel"], 100)}
for k, v in B.items(): print(k, v)
json.dump(dict(ulke=C, parcalar=rows, alternatifler=alt, renk={" / ".join(k): v for k, v in col.items()}, toplam_g=tg, toplam_saat=tm/60, maliyet_TL=cost, denge=B), open(f"{ROOT}/docs/uretim_raporu.json", "w"), ensure_ascii=False, indent=1)
