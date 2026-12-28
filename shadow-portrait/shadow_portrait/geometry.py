"""Maske + form -> kapalı (manifold) 3B paneller."""
from __future__ import annotations
import manifold3d as m3
import numpy as np
from .forms import FOOT_W

TENON_D, TENON_T = 14.0, 6.0


def cs_from_shapely(g):
    if g.geom_type != "Polygon":
        return m3.CrossSection.batch_boolean([cs_from_shapely(q) for q in g.geoms], m3.OpType.Add)
    c = m3.CrossSection([np.array(g.exterior.coords)[:-1]])
    if c.is_empty() or c.area() < 0:
        c = m3.CrossSection([np.array(g.exterior.coords)[:-1][::-1]])
    for i in g.interiors:
        q = np.array(i.coords)[:-1]
        c = c - _ccw([q])
    return c


def _ccw(polys):
    out = []
    for q in polys:
        x, y = q[:, 0], q[:, 1]
        out.append(q if (x * np.roll(y, -1) - np.roll(x, -1) * y).sum() > 0 else q[::-1])
    return m3.CrossSection(out) if out else m3.CrossSection()


def even_odd(polys):
    return m3.CrossSection.even_odd(polys) if polys else m3.CrossSection()


def box3(x0, x1, y0, y1, z0, z1):
    return m3.Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def warp_solid(cs, depth, p, thickness=None, offset=0.0):
    """2B kesiti LED'e yakınsayan ışınlar boyunca kalınlaştırır.

    Delik duvarları ışınlara paralel olduğundan kalınlık ek gölge yaratmaz.
    """
    T = thickness or p.thickness
    lx, ly, lz = p.source
    L = -ly
    solid = cs.extrude(1.0)
    t = np.linspace(-1, 1, 25)
    b = cs.bounds()
    U, V = np.meshgrid(b[0] + (t + 1) / 2 * (b[2] - b[0]), b[1] + (t + 1) / 2 * (b[3] - b[1]))
    D = depth(U, V) * np.ones_like(U)
    if np.ptp(D) > 1e-9:
        solid = solid.refine_to_length(5.0)

    def f(v):
        v = np.asarray(v)
        y = depth(v[:, 0], v[:, 1]) + offset + (1 - v[:, 2]) * T
        k = (L + y) / L
        return np.c_[lx + k * (v[:, 0] - lx), y, lz + k * (v[:, 1] - lz)]
    return solid.warp_batch(f)


def tenon_width(p):
    return min(FOOT_W, p.width - 16) - 2.0


def build_panels(form, p, openings, cell_idx=None, screen=None, binary=False, solid_only=False):
    """Panelleri kurar. openings: (u,w) delik çokgenleri."""
    outline = cs_from_shapely(form.outline)
    cut = m3.CrossSection()
    if form.cutouts:
        cut = _ccw([np.array(c.exterior.coords)[:-1] for c in form.cutouts])
    n = 1 if binary else len(form.depths)
    regions = [outline - cut]
    if n > 1:
        # hücreler bütün olarak bir panele verilir; delik hiçbir zaman ikiye bölünmez
        ring = outline - cs_from_shapely(form.window.buffer(-.4)) - cut
        c = screen.cells(0).mean(1)
        a = form.assign(c[:, 0], c[:, 1])
        cells = screen.cells(p.rib / 2 - .02)
        inside = cs_from_shapely(form.window)
        base = [m3.CrossSection([q for q in cells[a == i]]).offset(.02, m3.JoinType.Miter) for i in range(n)]
        seen = m3.CrossSection.batch_boolean(base, m3.OpType.Add)
        rest = inside - seen                        # hücresiz kenar kırıntıları iki panelde de dolu
        regions = [(ring + base[i] + rest) ^ (outline - cut) for i in range(n)]
    out, stats = [], []
    for i in range(n):
        if solid_only:
            sec = regions[i]
        elif binary:
            sec = regions[i] - even_odd(openings)
        else:
            sel = openings if n == 1 else [q for q, k in zip(openings, cell_idx) if a[k] == i]
            sec = regions[i] - _ccw(sel)
        parts = sec.decompose()
        parts = sorted(parts, key=lambda q: -q.area())
        lost = sum(q.area() for q in parts[1:])     # çerçeveye bağlanmayan kırıntılar
        stats.append(dict(kirinti_mm2=round(lost, 2), kirinti_adet=len(parts) - 1))
        body = warp_solid(parts[0], form.depths[i], p)
        if i == 0 and not solid_only:
            for poly, off, thick in form.ribbons:
                body = body + warp_solid(cs_from_shapely(poly), form.depths[0], p, thick, off)
        body = body.trim_by_plane((0, 0, 1), p.base_height + .25)
        fy = form.foot_y[i]
        tw = tenon_width(p)
        foot = box3(-tw / 2, tw / 2, fy, fy + TENON_T,
                    p.base_height - TENON_D, p.base_height + 4)
        out.append(body + foot)
    return out, stats


def to_arrays(man):
    m = man.to_mesh()
    return np.asarray(m.vert_properties[:, :3], np.float32), np.asarray(m.tri_verts, np.int64)


def overhang(man, limit_deg=50.0):
    """Yataya göre desteksiz sarkan alan (mm2). Tabla teması hariç."""
    v, f = to_arrays(man)
    t = v[f].astype(float)
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    a = np.linalg.norm(n, axis=1) / 2
    nz = n[:, 2] / np.maximum(2 * a, 1e-12)
    bed = t[:, :, 2].max(1) < v[:, 2].min() + .05
    bad = (nz < -np.sin(np.radians(limit_deg))) & ~bed
    return float(a[bad].sum())
