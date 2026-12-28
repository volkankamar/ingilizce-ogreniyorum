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
    s = 2400 / max(h, w)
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


def _cascades():
    # CascadeClassifier iş parçacığı güvenli değildir: her iş parçacığına ayrı kopya
    if not hasattr(_local, "c"):
        _local.c = [cv2.CascadeClassifier(cv2.data.haarcascades + f"haarcascade_frontalface_{n}.xml")
                    for n in ("default", "alt2")]
    return _local.c


def detect_faces(img: np.ndarray, strict=True) -> list[tuple[int, int, int, int]]:
    """İki sınıflandırıcının birleşimi. Gözlüklü, eğik veya küçük yüzleri yine de kaçırabilir."""
    g = img if img.ndim == 2 else cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    if g.dtype != np.uint8:
        g = np.clip(g * 255, 0, 255).astype(np.uint8)
    m = max(24, min(g.shape) // 28)
    default, alt = _cascades()
    found = []
    for c, im, n, least in ((alt, g, 3, 20.0), (default, g, 6, 5.0), (default, cv2.equalizeHist(g), 6 if strict else 3, 5.0 if strict else -9)):
        r, _, w = c.detectMultiScale3(im, 1.05, n, minSize=(m, m), outputRejectLevels=True)
        for b, q in sorted(zip(r, w), key=lambda t: -float(t[1])):
            x, y, bw, bh = (int(v) for v in b)
            if float(q) >= least and not any(
                    abs(x + bw / 2 - X - W / 2) < .5 * max(bw, W) and abs(y + bh / 2 - Y - H / 2) < .5 * max(bh, H)
                    for X, Y, W, H in found):
                found.append((x, y, bw, bh))
    if found:  # en büyüğün yarısından küçükler genellikle yanlış alarmdır
        big = max(r[2] for r in found)
        found = [r for r in found if r[2] >= 0.5 * big]
    return sorted(found)


def faces_of(img, p):
    """Elle işaretlenen yüzler varsa onlar, yoksa otomatik bulunanlar (piksel)."""
    H, W = img.shape[:2]
    if p.faces:
        return sorted((int((x - w / 2) * W), int(y * H - w * W / 2), int(w * W), int(w * W)) for x, y, w in p.faces)
    return detect_faces(img)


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


def balance_faces(g, faces, median):
    """Gölgede ve güneşte kalan yüzleri ortak ton aralığına getirir.

    En küçük basılabilir delik koyu yarı tonları veremediği için yüz teni açık tonlara taşınmalıdır.
    """
    H, W = g.shape
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    out, tot = np.zeros_like(g), np.full_like(g, 1e-12)
    d = [((X - x - w / 2) ** 2 + (Y - y - h / 2) ** 2) / (.45 * w) ** 2 for x, y, w, h in faces]
    near = np.min(d, 0)
    for (x, y, w, h), q in zip(faces, d):
        in_face = ((X - x - w / 2) / (.36 * w)) ** 2 + ((Y - y - h / 2) / (.46 * h)) ** 2 < 1
        v = g[in_face]
        lo, hi = np.percentile(v, (2, 97))
        n = np.clip((g - lo) / max(hi - lo, .05), 0, 1)
        m = float(np.clip(np.median(n[in_face]), .05, .95))
        e = float(np.clip(np.log(median) / np.log(m), .3, 1.8))
        k = np.exp(-(q - near))
        out += k * n ** e
        tot += k
    return (out / tot).astype(np.float32)


def to_tone(img, p, mask=None, faces=()) -> np.ndarray:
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
    if faces and p.face_tone > 0:
        g = balance_faces(g, faces, p.face_tone)
        # koyu tonu ezmeden kontrast: orta nokta yüz tonudur
        g = np.clip((g - p.face_tone) * p.contrast + p.face_tone + p.brightness, 0, 1)
        return (g if mask is None else g * mask + p.background * (1 - mask)).astype(np.float32)
    ref = g[mask > .5] if mask is not None and (mask > .5).sum() > 100 else g
    lo, hi = np.percentile(ref, (1, 99))
    g = (g - lo) / max(hi - lo, 1e-3)
    g = np.clip((g - .5) * p.contrast + .5 + p.brightness, 0, 1)
    if mask is not None:
        g = g * mask + p.background * (1 - mask)
    return g.astype(np.float32)
