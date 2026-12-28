"""Hedef ile IŞIN TAKİBİYLE hesaplanan gölge arasındaki sayısal ölçütler."""
from __future__ import annotations
import cv2
import numpy as np
from skimage.metrics import structural_similarity
from .imaging import detect_faces


def perceived(E, p, window, blur_px=0.0):
    """Aydınlanma -> 0-1 algısal ton. Tek serbestlik: pozlama (99. yüzdelik)."""
    e = E + p.ambient_lux
    e = cv2.GaussianBlur(e.astype(np.float32), (0, 0), blur_px) if blur_px > 0 else e
    white = np.percentile(e[window], 99)
    return np.clip(e / max(white, 1e-9), 0, 1) ** (1 / p.gamma)


def _corr(a, b):
    a, b = a - a.mean(), b - b.mean()
    return float((a * b).sum() / max(np.sqrt((a * a).sum() * (b * b).sum()), 1e-12))


def ssim(a, b, window):
    _, m = structural_similarity(a.astype(np.float64), b.astype(np.float64), data_range=1.0,
                                 gaussian_weights=True, sigma=1.5, use_sample_covariance=False, full=True)
    return float(m[window].mean())


def compare(target, E, p, px, window, faces=(), grid=None):
    """target: 0-1 ton; E: lüks (aynı ızgara). px: mm/piksel."""
    raw = perceived(E, p, window)
    e = E + p.ambient_lux
    hi, lo = np.percentile(cv2.GaussianBlur(e.astype(np.float32), (0, 0), p.pitch / px)[window], (99, 1))
    s = .5 * p.pitch / px
    soft = perceived(E, p, window, s)
    tb = cv2.GaussianBlur(target.astype(np.float32), (0, 0), s)
    # SSIM'i hücre ölçeğinde bir pikselle değerlendir (yarım adım)
    k = max(1, int(round(p.pitch / 2 / px)))
    ds = lambda a: cv2.resize(a.astype(np.float32), (a.shape[1] // k, a.shape[0] // k), interpolation=cv2.INTER_AREA)
    wd = ds(window.astype(np.float32)) > .99
    a, b = ds(tb), ds(soft)
    # göz siyah seviyesine uyum sağlar: benzerlik siyah/beyaz normalize edilerek,
    # kaybedilen kontrast ise ayrıca 'kontrast_orani' olarak raporlanır
    n0, n1 = np.percentile(b[wd], (1, 99))
    b = np.clip((b - n0) / max(n1 - n0, 1e-6), 0, 1)
    r0 = np.percentile(raw[window], 1)
    raw_n = np.clip((raw - r0) / max(1 - r0, 1e-6), 0, 1)
    out = dict(ssim_ham=ssim(target, raw_n, window), ssim=ssim(a, b, wd),
               benzerlik=_corr(a[wd], b[wd]), rms_hata=float(np.sqrt(((a - b)[wd] ** 2).mean())))
    # olumsuz kontroller: ölçüt yanlış görüntüyü gerçekten düşük puanlıyor mu?
    flat = np.where(wd, float(b[wd].mean()), 0)
    out["kontrol_ssim_duz"] = ssim(a, flat, wd)
    out["kontrol_ssim_ayna"] = ssim(a[::-1, ::-1], b, wd & wd[::-1, ::-1])
    t = float(cv2.threshold((a[wd] * 255).astype(np.uint8), 0, 255, cv2.THRESH_OTSU)[0]) / 255
    t2 = float(cv2.threshold((b[wd] * 255).astype(np.uint8), 0, 255, cv2.THRESH_OTSU)[0]) / 255
    A, B = (a <= t)[wd], (b <= t2)[wd]
    out["siluet_iou"] = float((A & B).sum() / max((A | B).sum(), 1))
    out["kontrast_orani"] = float(hi / max(lo, 1e-9))
    out["yuz_sayisi"] = len(faces)
    if faces and grid is not None:
        band = lambda x: cv2.GaussianBlur(x, (0, 0), 1.0 / px) - cv2.GaussianBlur(x, (0, 0), 5.0 / px)
        ta, ra = band(target.astype(np.float32)), band(raw.astype(np.float32))
        sc = []
        for u, w, fw, fh in faces:
            x, y = grid.to_px((u, w))
            x0, x1 = int(max(0, x - fw / 2 / px)), int(x + fw / 2 / px)
            y0, y1 = int(max(0, y - fh / 2 / px)), int(y + fh / 2 / px)
            q = window[y0:y1, x0:x1]
            if q.sum() > 50:
                sc.append(_corr(ta[y0:y1, x0:x1][q], ra[y0:y1, x0:x1][q]))
        out["yuz_detay"] = float(np.mean(sc)) if sc else 0.0
        out["yuz_detay_en_dusuk"] = float(np.min(sc)) if sc else 0.0

        def count(image):
            found = detect_faces(cv2.resize(image.astype(np.float32), None, fx=1.5, fy=1.5), False)
            ok = 0
            for u, w, fw, fh in faces:
                x, y = grid.to_px((u, w)) * 1.5
                ok += any(abs(a + c / 2 - x) < .4 * fw / px * 1.5 and abs(b + d / 2 - y) < .4 * fh / px * 1.5
                          and .5 < c * px / 1.5 / fw < 2 for a, b, c, d in found)
            return ok
        out["yuz_algilanan"] = count(soft)
        out["yuz_hedefte_algilanan"] = count(target)    # kıyas: aynı algılayıcı hedefin kendisinde
        out["hucre_yuz"] = float(min(f[2] for f in faces) / p.pitch)
    return {k: (round(v, 4) if isinstance(v, float) else v) for k, v in out.items()}, raw, soft
