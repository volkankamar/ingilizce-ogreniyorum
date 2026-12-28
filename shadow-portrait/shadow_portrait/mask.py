"""Hedef ton -> delik deseni. Tüm koordinatlar nominal düzlemde (u, w), mm."""
from __future__ import annotations
from dataclasses import dataclass, field
import cv2
import numpy as np
import shapely
import shapely.affinity
from scipy import ndimage as ndi
from .imaging import faces_of, person_mask, to_tone

PX = 0.2   # iç raster çözünürlüğü (mm)


@dataclass
class Grid:
    u0: float
    w1: float            # üst kenar
    nx: int
    ny: int
    px: float = PX

    @classmethod
    def around(cls, bounds, pad=0.0, px=PX):
        a, b, c, d = bounds
        return cls(a - pad, d + pad, int(np.ceil((c - a + 2 * pad) / px)),
                   int(np.ceil((d - b + 2 * pad) / px)), px)

    def coords(self):
        return (self.u0 + (np.arange(self.nx) + .5) * self.px,
                self.w1 - (np.arange(self.ny) + .5) * self.px)

    def to_px(self, pts):
        pts = np.asarray(pts, float)
        return np.stack([(pts[..., 0] - self.u0) / self.px - .5,
                         (self.w1 - pts[..., 1]) / self.px - .5], -1)

    def sample(self, img, pts):
        q = self.to_px(pts)
        return ndi.map_coordinates(img, [q[..., 1], q[..., 0]], order=1, mode="nearest")

    def inside(self, poly):
        u, w = self.coords()
        U, V = np.meshgrid(u, w)
        return shapely.contains_xy(poly, U, V)


def rasterize(polys, g: Grid, ss=5) -> np.ndarray:
    """Örtüşmeyen çokgenlerin piksel başına alan oranı (yatayda kesin, dikeyde ss alt satır).

    cv2.fillPoly sınır piksellerini de boyayıp alanı ~%10 fazla saydığı için kullanılmaz.
    """
    out = np.zeros((g.ny, g.nx + 2))
    if not polys:
        return out[:, :g.nx].astype(np.float32)
    n = np.array([len(q) for q in polys])
    P = (g.to_px(np.concatenate(polys)) + .5) * (1, ss)
    end = np.cumsum(n)
    nxt = np.arange(len(P)) + 1
    nxt[end - 1] = end - n
    Q = P[nxt]
    cross = P[:, 0] * Q[:, 1] - Q[:, 0] * P[:, 1]
    sign = np.repeat(np.sign(np.add.reduceat(cross, end - n)), n)
    lo, hi = np.minimum(P[:, 1], Q[:, 1]), np.maximum(P[:, 1], Q[:, 1])
    r0 = np.ceil(lo - .5).astype(int).clip(0, g.ny * ss)
    r1 = np.ceil(hi - .5).astype(int).clip(0, g.ny * ss)
    k = np.maximum(r1 - r0, 0)
    e = np.repeat(np.arange(len(P)), k)
    row = np.arange(k.sum()) - np.repeat(np.cumsum(k) - k, k) + r0[e]
    t = (row + .5 - P[e, 1]) / (Q[e, 1] - P[e, 1])
    x = np.clip(P[e, 0] + t * (Q[e, 0] - P[e, 0]), 0, g.nx)
    s = -np.sign(Q[e, 1] - P[e, 1]) * sign[e] * -1
    i = np.floor(x).astype(int)
    fr = x - i
    W = g.nx + 2
    acc = np.bincount((row // ss) * W + i, -s * (1 - fr), g.ny * W) \
        + np.bincount((row // ss) * W + i + 1, -s * fr, g.ny * W)
    out = np.cumsum(acc.reshape(g.ny, W), 1)[:, :g.nx] / ss
    return np.clip(out, 0, 1).astype(np.float32)


def disk_blur(img, d_mm, px=PX):
    """Dairesel ışık kaynağının (açıklığın) evrişim çekirdeği."""
    r = d_mm / 2 / px
    if r < .4:
        return img.astype(np.float32)
    n = int(np.ceil(r)) + 1
    s = 8
    y, x = np.mgrid[0:(2 * n + 1) * s, 0:(2 * n + 1) * s]
    c = ((2 * n + 1) * s - 1) / 2
    k = (np.hypot(x - c, y - c) <= r * s).astype(np.float32)
    k = k.reshape(2 * n + 1, s, 2 * n + 1, s).mean((1, 3))
    return cv2.filter2D(img.astype(np.float32), -1, (k / k.sum()).astype(np.float32),
                        borderType=cv2.BORDER_CONSTANT)


# ------------------------------------------------------------------ hedef yerleşimi
@dataclass
class Target:
    grid: Grid
    tone: np.ndarray                 # 0-1, pencere dışı 0
    window: np.ndarray               # bool
    faces: list = field(default_factory=list)   # (u, w, genişlik, yükseklik)
    clipped: float = 0.0             # pencere dışında kalan yüz alanı oranı
    fg: np.ndarray | None = None


def _warp(img, src_c, scale, g, dst_c, fill):
    """src_c pikseli dst_c (u,w) noktasına gelir; scale: mm / piksel."""
    k = g.px / scale
    q = g.to_px(np.array(dst_c))
    M = np.array([[k, 0, src_c[0] - k * q[0]], [0, k, src_c[1] - k * q[1]]], np.float32)
    im = cv2.GaussianBlur(img, (0, 0), .45 * k) if k > 1.2 else img
    return cv2.warpAffine(im.astype(np.float32), M, (g.nx, g.ny),
                          flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=float(fill))


def compose_target(img, p, form) -> Target:
    g = Grid.around(form.window.bounds)
    win = g.inside(form.window)
    faces = faces_of(img, p)
    flat = img.ndim == 2
    pm = person_mask(img, faces) if (p.remove_bg and not flat) else None
    if p.mode == "siluet":
        if pm is None:
            gray = img if flat else cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
            tone = (gray > p.threshold * 255).astype(np.float32)
        else:
            tone = 1 - (pm > .5).astype(np.float32)
    elif flat:
        tone = img.astype(np.float32) / 255
    else:
        tone = to_tone(img, p, pm, faces)
    H, W = tone.shape
    edge = np.r_[tone[0], tone[:, 0], tone[:, -1]]
    fill = p.background if pm is not None and p.mode != "siluet" else float(np.median(edge))
    fg_src = pm if pm is not None else np.ones_like(tone)
    a, b, c, d = form.window.bounds
    ww, wh = c - a, d - b
    centre = form.window.representative_point() if form.key == "ocean_wave" else form.window.centroid
    cu, cw = (a + c) / 2, centre.y
    out_faces = []

    if p.layout == "kolaj" and len(faces) >= 2:
        n = len(faces)
        cols = 2 if n <= 4 else 3
        rows = int(np.ceil(n / cols))
        canvas = np.full((g.ny, g.nx), fill, np.float32)
        fgc = np.zeros_like(canvas)
        order = sorted(faces, key=lambda f: -f[2])
        inset = .04
        u, w = g.coords()
        for i, (x, y, fw, fh) in enumerate(order):
            r, k = divmod(i, cols)
            tw, th = ww * (1 - 2 * inset) / cols, wh * (1 - 2 * inset) / rows
            m = n - r * cols
            off = (cols - min(m, cols)) * tw / 2
            uc = a + ww * inset + (k + .5) * tw + off
            wc = d - wh * inset - (r + .5) * th
            sc = min(tw / (1.42 * fw), th / (1.78 * fh)) * p.zoom
            src, tn, fs = (x + fw / 2, y + fh * .52), tone, fg_src
            if pm is not None:         # kişiyi tek başına ayır: arkadaki kişi zemine karışmasın
                x0, x1 = max(0, int(x - 1.1 * fw)), min(W, int(x + 2.1 * fw))
                y0, y1 = max(0, int(y - 1.0 * fh)), min(H, int(y + 2.4 * fh))
                f0 = (x - x0, y - y0, fw, fh)
                fs = person_mask(img[y0:y1, x0:x1], [f0])
                tn = (1 - (fs > .5)).astype(np.float32) if p.mode == "siluet" else \
                    to_tone(img[y0:y1, x0:x1], p, fs, [f0])
                src = (src[0] - x0, src[1] - y0)
            t = _warp(tn, src, sc, g, (uc, wc), fill)
            fm = _warp(fs, src, sc, g, (uc, wc), 0)
            soft = lambda v, h: np.clip((h - np.abs(v)) / 2.5, 0, 1)
            m2 = np.outer(soft(w - wc, th / 2), soft(u - uc, tw / 2))
            canvas = canvas * (1 - m2) + t * m2
            fgc = np.maximum(fgc, fm * m2)
            out_faces.append((uc, wc + .02 * fh * sc, fw * sc, fh * sc))
        tone_t, fg = canvas, fgc
    else:
        if faces:                      # bütün yüzler sığacak en büyük kadraj
            x0 = min(f[0] - .32 * f[2] for f in faces)
            x1 = max(f[0] + 1.32 * f[2] for f in faces)
            y0 = min(f[1] - .42 * f[3] for f in faces)
            y1 = max(f[1] + 1.45 * f[3] for f in faces)
            inner = .92 if form.window.area / (ww * wh) > .9 else .82
            sc = min(ww * inner / (x1 - x0), wh * inner / (y1 - y0))
            src = ((x0 + x1) / 2, (y0 + y1) / 2)
        else:
            sc = min(ww * .94 / W, wh * .94 / H)
            src = (W / 2, H / 2)
        sc *= p.zoom
        dst = (cu + p.shift_x * ww, cw + p.shift_y * wh)
        # fotoğrafın altı bittiğinde pencere gövde tonuyla uzasın
        pad = int(np.ceil(wh / sc)) if faces else 0
        ext = np.pad(tone, ((0, pad), (0, 0)), mode="edge") if pad else tone
        fex = np.pad(fg_src, ((0, pad), (0, 0)), mode="edge") if pad else fg_src
        tone_t = _warp(ext, src, sc, g, dst, fill)
        fg = _warp(fex, src, sc, g, dst, 0)
        for x, y, fw, fh in faces:
            out_faces.append((dst[0] + (x + fw / 2 - src[0]) * sc, dst[1] - (y + fh / 2 - src[1]) * sc,
                              fw * sc, fh * sc))
    tot = lost = 0.0
    for fu, fw_, fa, fb in out_faces:
        e = shapely.affinity.scale(shapely.Point(fu, fw_).buffer(1), fa / 2, fb / 2)
        tot += e.area
        lost += e.difference(form.window).area
    if p.mode in ("siyahbeyaz", "siluet"):
        tone_t = (tone_t > (.5 if p.mode == "siluet" else p.threshold)).astype(np.float32)
    # pencere kenarında çerçeveye yumuşak geçiş
    dist = ndi.distance_transform_edt(np.pad(win, 1))[1:-1, 1:-1] * g.px
    if p.mode in ("nokta", "cizgi"):
        tone_t = tone_t * np.clip(dist / 4, 0, 1)
    return Target(g, np.where(win, np.clip(tone_t, 0, 1), 0).astype(np.float32), win,
                  out_faces, lost / tot if tot else 0.0, fg)


# ------------------------------------------------------------------ ekranlar
class DotScreen:
    """Sivri tepeli altıgen delikler: dik baskıda çatıları kendini taşır."""

    def __init__(self, p, form):
        self.p = p
        a, b, c, d = form.window.bounds
        P, dy = p.pitch, p.pitch * np.sqrt(3) / 2
        j = np.arange(int((d - b) / dy) + 2)
        i = np.arange(int((c - a) / P) + 2)
        J, I = np.meshgrid(j, i, indexing="ij")
        mid = (a + c) / 2 - P * (len(i) // 2)
        pos = np.stack([mid + P * (I + .5 * (J % 2)), b + dy * J], -1).reshape(-1, 2)
        ok = shapely.contains_xy(form.window.buffer(-P * .55), pos[:, 0], pos[:, 1])
        self.pos = pos[ok]
        self.cell = np.arange(len(self.pos))
        self.hmin, self.hmax = p.min_hole, P - p.rib
        self.cmin, self.cmax = (self.hmin / P) ** 2, (self.hmax / P) ** 2
        # düşük uyuşmazlıklı eşik: en küçük delikten koyu tonlar seyreltilerek verilir
        ij = np.stack([I, J], -1).reshape(-1, 2)[ok]
        self.thr = (ij @ np.array([.7548776662, .5698402910])) % 1
        ang = np.radians(np.arange(6) * 60 + 30)
        self.unit = np.c_[np.cos(ang), np.sin(ang)] / np.sqrt(3)

    def quantize(self, c):
        c = np.clip(c, 0, self.cmax)
        return np.where(c < self.cmin, np.where(c / self.cmin > .08 + .92 * self.thr, self.cmin, 0), c)

    def polygons(self, c):
        q = self.quantize(c)
        k = np.flatnonzero(q > 0)
        h = self.p.pitch * np.sqrt(q[k])
        return list(self.pos[k][:, None] + self.unit[None] * h[:, None, None]), self.cell[k]

    def cells(self, extra):
        s = (self.p.pitch / 2 + extra) * 2
        return self.pos[:, None] + self.unit[None] * s


class LineScreen:
    """45 derecelik, genişliği tonla değişen yarıklar; bağ köprüleriyle taşınır."""

    def __init__(self, p, form):
        self.p = p
        P = p.pitch
        a, b, c, d = form.window.bounds
        t = np.array([1, 1]) / np.sqrt(2)
        n = np.array([-1, 1]) / np.sqrt(2)
        self.t, self.n = t, n
        mid = np.array([(a + c) / 2, (b + d) / 2])
        R = np.hypot(c - a, d - b) / 2
        self.nodes, self.seg = 9, 6 * P
        ds = (self.seg - p.rib) / (self.nodes - 1)
        s0 = np.arange(-int(R / self.seg) - 1, int(R / self.seg) + 2) * self.seg
        r0 = np.arange(-int(R / P) - 1, int(R / P) + 2)
        pos, thr = [], []
        for r in r0:
            for s in s0 + (r % 2) * self.seg / 2:
                q = mid + n * r * P + t * (s + p.rib / 2 + np.arange(self.nodes) * ds)[:, None]
                pos.append(q)
                thr.append((np.arange(self.nodes) // 3 * .618 + r * .7549 + s * .11) % 1)
        pos, thr = np.array(pos), np.array(thr)
        ok = shapely.contains_xy(form.window.buffer(-P * .55), pos[..., 0], pos[..., 1])
        keep = ok.sum(1) >= 3
        pos, thr, self.ok = pos[keep], thr[keep], ok[keep]
        self.pos, self.thr = pos.reshape(-1, 2), thr.ravel()
        self.nseg = len(pos)
        self.ds = ds
        self.hmin, self.hmax = max(.5, .6 * p.min_hole), P - p.rib
        self.cmin, self.cmax = self.hmin / P, self.hmax / P

    def quantize(self, c):
        c = np.where(self.ok.ravel(), np.clip(c, 0, self.cmax), 0)
        return np.where(c < self.cmin, np.where(c / self.cmin > .1 + .9 * self.thr, self.cmin, 0), c)

    def polygons(self, c):
        h = (self.quantize(c) * self.p.pitch).reshape(self.nseg, self.nodes)
        pos = self.pos.reshape(self.nseg, self.nodes, 2)
        out, idx = [], []
        for i in range(self.nseg):
            on = np.flatnonzero(np.diff(np.r_[0, h[i] > 0, 0]))
            for s, e in on.reshape(-1, 2):
                if e - s < 2:
                    continue
                o = self.n * (h[i, s:e, None] / 2)
                out.append(np.r_[pos[i, s:e] - o, (pos[i, s:e] + o)[::-1]])
                idx.append(i)
        return out, np.array(idx, int)

    def cells(self, extra):
        q = self.pos.reshape(self.nseg, self.nodes, 2)
        e = self.n * (self.p.pitch / 2 + extra)
        a = q[:, 0] - self.t * (self.p.rib / 2 + extra)
        b = q[:, -1] + self.t * (self.p.rib / 2 + extra)
        return np.stack([a - e, b - e, b + e, a + e], 1)


def falloff(p, U, V):
    """Lambert kaynak + dik duvar: göreli aydınlanma cos^4."""
    L = p.light_distance
    return (L * L / (L * L + (U - p.light_x) ** 2 + (V - p.light_height) ** 2)) ** 2


def optimize(target: Target, p, screen, iterations=12, log=None, form=None):
    """Kapalı çevrim ters çözüm: delik deseni -> yarı gölge -> hata -> düzeltme."""
    g = target.grid
    u, w = g.coords()
    E = falloff(p, *np.meshgrid(u, w))
    if p.snoot and form is not None:             # huzme maskesinin yumuşak kenarı da dengelenir
        from .hardware import SNOOT_MARGIN, snoot_depth
        d = p.source_diameter * (p.light_distance / snoot_depth(p) - 1)
        E = E * np.maximum(disk_blur(g.inside(form.window.buffer(SNOOT_MARGIN)), d), .3)
    T = target.tone ** p.gamma * screen.cmax * .97
    if p.compensate:
        T = T * np.quantile(E[target.window], .08) / E
    T = np.minimum(T, screen.cmax)
    # hücre ölçeğinde karşılaştır: hücreden ince ayrıntı zaten taşınamaz
    sig = .42 * p.pitch / g.px
    Tb = cv2.GaussianBlur(disk_blur(T, 0), (0, 0), sig)
    # yarı gölgenin yumuşatmasını önden dengeleyen başlangıç
    c = g.sample(T, screen.pos)
    c0 = c.copy()
    best, hist = None, []
    for k in range(iterations):
        polys, idx = screen.polygons(c)
        sim = cv2.GaussianBlur(disk_blur(rasterize(polys, g), p.object_blur), (0, 0), sig)
        err = (Tb - sim)
        rms = float(np.sqrt((err[target.window] ** 2).mean()))
        hist.append(rms)
        if best is None or rms < best[0]:
            best = (rms, polys, idx)
        c = np.clip(c + .7 * g.sample(err, screen.pos), 0, screen.cmax * 1.0)
        c = np.where(c0 <= 1e-4, 0, c)
    if log:
        log(f"Optimizasyon RMS: {hist[0]:.4f} -> {best[0]:.4f}")
    return best[1], best[2], hist


# ------------------------------------------------------------------ ikili kipler
def binary_openings(target: Target, p):
    """Açık alanları deliğe çevirir; havada kalan dolu adaları köprüyle bağlar."""
    g = target.grid
    pad = 8
    k = lambda mm: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(round(mm / 2 / g.px)) + 1,) * 2)
    op = np.pad((target.tone > .5) & target.window, pad).astype(np.uint8)
    op = cv2.morphologyEx(op, cv2.MORPH_OPEN, k(p.min_hole))
    solid = cv2.morphologyEx(1 - op, cv2.MORPH_OPEN, k(p.rib))
    solid[:pad] = solid[-pad:] = 1
    solid[:, :pad] = solid[:, -pad:] = 1
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=4)
    main = lab == lab[0, 0]
    out, bridges, dropped = main.astype(np.uint8), 0, 0
    todo = sorted((i for i in range(1, n) if i != lab[0, 0]), key=lambda i: -st[i, 4])
    for i in todo:
        isl = lab == i
        area = st[i, 4] * g.px ** 2
        if area < 4:
            dropped += 1
            continue
        dist, (iy, ix) = ndi.distance_transform_edt(out == 0, return_indices=True)
        ys, xs = np.nonzero(isl)
        cy, cx = ys.mean(), xs.mean()
        ang = np.arctan2(ys - cy, xs - cx)
        sectors = 1 if area < 40 else 3
        base = ang[np.argmin(dist[ys, xs])]
        for s in range(sectors):
            d = np.angle(np.exp(1j * (ang - base - 2 * np.pi * s / sectors)))
            sel = np.abs(d) <= np.pi / sectors
            if not sel.any():
                continue
            j = np.flatnonzero(sel)[np.argmin(dist[ys[sel], xs[sel]])]
            a, b = (int(xs[j]), int(ys[j])), (int(ix[ys[j], xs[j]]), int(iy[ys[j], xs[j]]))
            cv2.line(out, a, b, 1, max(1, int(round(max(1.2, p.rib) / g.px))))
            bridges += 1
        out[isl] = 1
    f = cv2.GaussianBlur((1 - out).astype(np.float32), (0, 0), 1.2)
    from skimage.measure import find_contours
    polys = []
    for c in find_contours(np.pad(f, 1), .5):
        c = cv2.approxPolyDP(c[:, ::-1].astype(np.float32), .12, True)[:, 0] - 1 - pad
        if len(c) >= 3:
            polys.append(np.c_[g.u0 + (c[:, 0] + .5) * g.px, g.w1 - (c[:, 1] + .5) * g.px])
    return polys, dict(bridges=bridges, dropped=dropped)
