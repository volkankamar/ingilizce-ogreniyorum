#!/usr/bin/env python3
"""Renkli GLB montaj modelleri (kapalı/açık/patlatılmış) ve birleşik STL önizlemeleri üretir.
Birleşik modeller YALNIZ önizlemedir, basılmaz."""
import sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from ttlib import *
P = params(); T = tempfile.mkdtemp(); OUT = f"{ROOT}/onizleme"; os.makedirs(OUT, exist_ok=True)
PANEL = dict(re.findall(r'(\w+)_color = "(#\w+)"', "".join(open(f"{ROOT}/scad/country_{c}.scad").read() for c in COUNTRIES)))
HEX = dict(ivory="#EFE3CB", navy="#17233B", gold="#C9982F", petg="#8D8F93", photo="#7FB2D6")
names = "base latch_spring drawer_housing drawer drawer_handle rear_wall center_shaft bearing_bushing rotor platform_ring photo_frame top_cap trim_ring medallion medallion_ring compass_emblem cover_shell trim_swirl name_plate".split()
def ex(n): scad(n, f"{T}/{n}.stl", placement="assembly"); return n, load(f"{T}/{n}.stl")
with ThreadPoolExecutor(4) as e: G = dict(e.map(ex, names))
rot = lambda a: trimesh.transformations.rotation_matrix(np.radians(a), (0, 0, 1))
def scene(c, cover, drawer, ex=0, angs=(0, 0)):
    sc = trimesh.Scene(); n = [0]
    def add(m, mat, z=0, y=0, pre=None, a=0, col=None):
        m = m.copy(); 
        if pre is not None: m.apply_transform(pre)
        m.apply_translation((0, y, z)); m.apply_transform(rot(a))
        h = col or HEX[mat]; rgb = [round(255*((int(h[i:i+2], 16)/255+.055)/1.055)**2.4) for i in (1, 3, 5)]+[255]   # glTF doğrusal renk ister
        m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=mat+(h if mat == "navy" else ""), baseColorFactor=rgb, metallicFactor=.9 if mat == "gold" else 0, roughnessFactor=.35 if mat == "gold" else .7))
        n[0] += 1; sc.add_geometry(m, node_name=f"{mat}_{n[0]}", geom_name=f"{mat}_{n[0]}")
    pc = PANEL[c]; E = ex; dy = -drawer*P["drawer_travel"]
    add(G["base"], "navy", -75*E, col=pc); add(G["trim_ring"], "gold", 3-58*E)
    for s in (1, -1):
        L = G["latch_spring"].copy()
        if s < 0: L.apply_scale((-1, 1, 1)); L.fix_normals()
        add(L, "petg", -66*E)
    add(G["drawer_housing"], "ivory", -18*E); add(G["drawer"], "ivory", -18*E, dy-75*E); add(G["drawer_handle"], "gold", -18*E, dy-95*E)
    add(G["rear_wall"], "ivory", 45*E, 75*E); add(G["name_plate"], "gold", 45*E, 95*E); add(G["center_shaft"], "petg", 14*E)
    ph = trimesh.creation.box((45, .3, 30)); ph.apply_translation((0, -(P["frame_front"]-3.6)-.45, P["rotor_h"]-17))
    for i in range(2):
        z = P["z_deck"]+i*P["pitch"]; add(G["bearing_bushing"], "petg", z+(30+85*i)*E)
        z += P["bushing_flange"]+(62+88*i)*E
        add(G["rotor"], "ivory", z, a=angs[i]); add(G["platform_ring"], "gold", z-8*E, a=angs[i])
        for a in (0, 120, 240):
            add(G["photo_frame"], "ivory", z, -22*E, a=a+angs[i]); add(ph, "photo", z, -10*E, a=a+angs[i])
    zt = 200*E
    add(G["trim_ring"], "gold", P["z_cap"]+zt); add(G["top_cap"], "ivory", zt+16*E); add(G["medallion"], "navy", zt+30*E, col=pc)
    add(G["medallion_ring"], "gold", zt+38*E); add(G["compass_emblem"], "gold", zt+46*E)
    add(G["cover_shell"], "ivory", 45*E, -130*E, a=cover)
    d = f"{ROOT}/stl/03_ulke_panelleri/{c}/{c}_panel_curved_"; zp = P["panel_z0"]+P["trim_w"]+.15
    add(load(d+"body.stl"), "navy", zp+45*E, -152*E, a=cover, col=pc); add(load(d+"relief.stl"), "ivory", zp+45*E, -152*E, a=cover); add(load(d+"text.stl"), "gold", zp+45*E, -152*E, a=cover)
    add(G["trim_swirl"], "gold", 45*E, -172*E, a=cover)
    return sc
def save(n, s, stl=True):
    if stl: trimesh.util.concatenate([g for g in s.dump()]).export(f"{OUT}/{n}_birlesik.stl")
    for g in s.geometry.values(): g.apply_transform(trimesh.transformations.rotation_matrix(-np.pi/2, (1, 0, 0)))   # glTF: Y yukarı
    s.export(f"{OUT}/{n}.glb")
save("bosnia_kapali", scene("bosnia", 0, 0)); save("bosnia_acik", scene("bosnia", 180, 1, angs=(60, 0))); save("bosnia_patlatilmis", scene("bosnia", 0, 0, 1))
save("bosnia_yarim", scene("bosnia", 75, 0, angs=(20, 50)), False)
for c in COUNTRIES[1:]: save(f"{c}_kapali", scene(c, 0, 0), False)
