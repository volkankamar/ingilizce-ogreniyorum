"""Fotoğraf işleme. Her şey yerel bilgisayarda çalışır, ağ erişimi yoktur."""
from __future__ import annotations
import threading
import cv2
import numpy as np


def load_image(path) -> np.ndarray:
    """JPG/PNG okur (Türkçe karakterli Windows yolları dahil), RGB uint8 döner."""
    data = np.fromfile(str(path), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR)   # EXIF yönünü uygular
    if img is None:
        raise ValueError(f"Görüntü okunamadı: {path}")
    h, w = img.shape[:2]
    s = 1600 / max(h, w)
    if s < 1:
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)


def save_image(path, img):
    a = np.clip(img * 255, 0, 255).astype(np.uint8) if img.dtype.kind == "f" else img
    if a.ndim == 3:
        a = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    ok, buf = cv2.imencode(".png", a)
    if not ok:
        raise OSError("PNG kodlanamadı")
    buf.tofile(str(path))


_local = threading.local()


def detect_faces(img: np.ndarray, strict=6) -> list[tuple[int, int, int, int]]:
    # CascadeClassifier iş parçacığı güvenli değildir: her iş parçacığına ayrı kopya
    cascade = getattr(_local, "cascade", None)
    if cascade is None:
        cascade = _local.cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    g = img if img.ndim == 2 else cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    if g.dtype != np.uint8:
        g = np.clip(g * 255, 0, 255).astype(np.uint8)
    m = max(24, min(g.shape) // 14)
    f = cascade.detectMultiScale(cv2.equalizeHist(g), 1.05, strict, minSize=(m, m))
    f = [tuple(int(v) for v in r) for r in f]
    if f:  # en büyüğün yarısından küçükler genellikle yanlış alarmdır
        big = max(r[2] for r in f)
        f = [r for r in f if r[2] >= 0.5 * big]
    return sorted(f)


def person_mask(img: np.ndarray, faces=None) -> np.ndarray:
    """GrabCut ile kişi maskesi (0-1). Yüz kutularından tohumlanır."""
    faces = detect_faces(img) if faces is None else faces
    H, W = img.shape[:2]
    s = min(1.0, 480 / max(H, W))
    small = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    h, w = small.shape[:2]
    m = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    if faces:
        for x, y, fw, fh in faces:
            x, y, fw, fh = (v * s for v in (x, y, fw, fh))
            cx, cy = x + fw / 2, y + fh / 2
            body = np.array([[cx - fw * .45, cy + fh * .5], [cx + fw * .45, cy + fh * .5],
                             [cx + fw * 1.15, cy + fh * 1.2], [cx + fw * 1.3, h],
                             [cx - fw * 1.3, h], [cx - fw * 1.15, cy + fh * 1.2]], np.int32)
            cv2.fillPoly(m, [body], cv2.GC_PR_FGD)
            cv2.ellipse(m, (int(cx), int(cy - fh * .05)), (int(fw * .72), int(fh * .85)),
                        0, 0, 360, cv2.GC_PR_FGD, -1)
        for x, y, fw, fh in faces:
            x, y, fw, fh = (v * s for v in (x, y, fw, fh))
            cv2.ellipse(m, (int(x + fw / 2), int(y + fh / 2)), (int(fw * .4), int(fh * .5)),
                        0, 0, 360, cv2.GC_FGD, -1)
    else:
        cv2.ellipse(m, (w // 2, int(h * .55)), (int(w * .36), int(h * .5)), 0, 0, 360,
                    cv2.GC_PR_FGD, -1)
    b = max(2, w // 60)
    m[:b] = cv2.GC_BGD
    m[: h // 2, :b] = cv2.GC_BGD
    m[: h // 2, -b:] = cv2.GC_BGD
    cv2.setRNGSeed(1)
    cv2.grabCut(small, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    fg = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
    if n > 1:
        keep = st[1:, 4] >= 0.15 * st[1:, 4].max()
        fg = np.r_[False, keep][lab].astype(np.uint8)
    out = cv2.resize(fg.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(out, (0, 0), 1.2)


def to_tone(img, p, mask=None) -> np.ndarray:
    """RGB -> 0-1 hedef ton (kontrast, detay, arka plan uygulanmış)."""
    g = (cv2.cvtColor(img, cv2.COLOR_RGB2GRAY) if img.ndim == 3 else img).astype(np.float32)
    if g.max() > 1.5:
        g /= 255
    if p.detail > 0:
        cl = cv2.createCLAHE(1 + 2.5 * p.detail, (6, 6))
        e = cl.apply((np.clip(g, 0, 1) * 255).astype(np.uint8)).astype(np.float32) / 255
        g = g + p.detail * (e - g)
        s = max(g.shape) / 130
        g = g + p.detail * (g - cv2.GaussianBlur(g, (0, 0), s))
    ref = g[mask > .5] if mask is not None and (mask > .5).sum() > 100 else g
    lo, hi = np.percentile(ref, (1, 99))
    g = (g - lo) / max(hi - lo, 1e-3)
    g = np.clip((g - .5) * p.contrast + .5 + p.brightness, 0, 1)
    if mask is not None:
        g = g * mask + p.background * (1 - mask)
    return g.astype(np.float32)
