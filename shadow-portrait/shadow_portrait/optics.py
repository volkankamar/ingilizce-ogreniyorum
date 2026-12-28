"""Işın takibi: duvar -> LED açıklığı görünürlüğü, gerçek üçgen ağ üzerinde (Embree).

Fotoğraf bu modüle hiç girmez; tek girdi üçgen ağ ve ışık/duvar konumudur.
"""
from __future__ import annotations
import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh


class Scene:
    def __init__(self, meshes):
        self.tri = [np.asarray(v, np.float32)[f] for v, f in meshes]
        self.s = rtcore_scene.EmbreeScene()
        for t in self.tri:
            TriangleMesh(self.s, t)

    def occluded(self, o, d, far=1.0):
        n = len(o)
        out = np.empty(n, bool)
        for i in range(0, n, 1 << 20):
            j = slice(i, i + (1 << 20))
            r = self.s.run(np.ascontiguousarray(o[j], np.float32), np.ascontiguousarray(d[j], np.float32),
                           np.full(len(o[j]), far, np.float32), query="OCCLUDED")
            out[j] = r != -1
        return out

    def hit(self, o, d):
        return self.s.run(np.ascontiguousarray(o, np.float32), np.ascontiguousarray(d, np.float32), output=1)


def disk_samples(n, d):
    k = np.arange(n) + .5
    r = d / 2 * np.sqrt(k / n)
    a = np.pi * (1 + 5 ** .5) * k
    return np.c_[r * np.cos(a), r * np.sin(a)]


def nominal_to_wall(P, S, wall_y, rot=0.0):
    """Nominal düzlem noktasının (u,w) S'den duvara merkezi izdüşümü."""
    c, s = np.cos(rot), np.sin(rot)
    Q = np.stack([P[..., 0] * c, P[..., 0] * s, P[..., 1]], -1)
    d = Q - S
    k = (wall_y - S[1]) / d[..., 1]
    return S + d * k[..., None]


def irradiance(scene, p, U, V, samples=64, light_shift=(0, 0, 0), wall_distance=None,
               rot=0.0, source_diameter=None):
    """(u,w) noktalarının duvardaki karşılıklarında bağıl aydınlanma (lüks).

    rot, light_shift: yalnız ışın noktalarını taşır; sahne aynı değerlerle kurulmalıdır
    (bkz. Design.scene), böylece LED başlığı ışıkla birlikte hareket eder.
    Dönen: E (engelli), E0 (heykel yokken).
    """
    S = np.array(p.source, float) + np.array(light_shift, float)
    wy = p.wall_distance if wall_distance is None else wall_distance
    wall = nominal_to_wall(np.stack([U, V], -1), S, wy, rot).reshape(-1, 3)
    sd = p.source_diameter if source_diameter is None else source_diameter
    pts = disk_samples(samples, sd) if samples > 1 else np.zeros((1, 2))
    I0 = p.lumens / np.pi
    E = np.zeros(len(wall))
    E0 = np.zeros(len(wall))
    for a, b in pts:
        q = S + (a, 0, b)
        d = q - wall
        r2 = (d ** 2).sum(1)
        e = I0 * (d[:, 1] ** 2 / r2) / r2 * 1e6             # cos*cos / r^2, mm -> m
        vis = ~scene.occluded(wall, d, .9999)
        E += e * vis
        E0 += e
    n = len(pts)
    return (E / n).reshape(U.shape), (E0 / n).reshape(U.shape)


def seen_from(scene, eye, U, V):
    """Bir izleyicinin (u,w) noktasından arkayı görüp görmediği (delik açık mı)."""
    P = np.stack([U.ravel(), 0 * U.ravel(), V.ravel()], -1)
    o = np.broadcast_to(np.asarray(eye, float), P.shape)
    return ~scene.occluded(o, (P - o) * 3.0, 1.0).reshape(U.shape)


def render(scene, colors, size=(560, 640), azim=-35.0, elev=14.0, target=(0, 0, 115), dist=900.0,
           fov=20.0, lit=True, bg=(.93, .92, .90)):
    """Basit gölgeli önizleme (grafik kartı gerektirmez)."""
    w, h = size
    a, e = np.radians(azim), np.radians(elev)
    f = np.array([np.sin(-a) * np.cos(e), np.cos(a) * np.cos(e), -np.sin(e)])
    r = np.cross(f, (0, 0, 1))
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    eye = np.array(target, float) - f * dist
    k = np.tan(np.radians(fov / 2))
    X, Y = np.meshgrid((np.arange(w) + .5 - w / 2) / (h / 2) * k, (h / 2 - np.arange(h) - .5) / (h / 2) * k)
    d = (f + X[..., None] * r + Y[..., None] * u).reshape(-1, 3)
    o = np.broadcast_to(eye, d.shape)
    q = scene.hit(o, d)
    hit = q["geomID"] >= 0
    n = q["Ng"] / np.maximum(np.linalg.norm(q["Ng"], axis=1, keepdims=True), 1e-9)
    n = np.where((n * d).sum(1, keepdims=True) > 0, -n, n)
    pos = o + d * q["tfar"][:, None].clip(0, 1e5) + n * .05
    key = np.array([-.45, -.65, .75])
    key /= np.linalg.norm(key)
    sh = np.zeros(len(d))
    if hit.any():
        sh[hit] = np.clip(n[hit] @ key, 0, 1)
        if lit:
            sh[hit] *= ~scene.occluded(pos[hit], np.broadcast_to(key * 900, (hit.sum(), 3)))
    amb = .38 + .16 * n[:, 2] - .12 * n[:, 0]
    base = np.array(list(colors) + [bg])[np.where(hit, q["geomID"], len(colors))]
    spec = .10 * sh ** 12
    img = np.where(hit[:, None], base * (amb + .85 * sh)[:, None] + spec[:, None], np.array(bg))
    return np.clip(img, 0, 1).reshape(h, w, 3).astype(np.float32)
