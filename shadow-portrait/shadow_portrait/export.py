"""STL ve 3MF yazıcıları (milimetre)."""
from __future__ import annotations
import zipfile
import numpy as np
from .geometry import to_arrays

# (dönüş ekseni açıları, açıklama) -> parçanın tablaya oturduğu yön
ORIENT = {
    "taban_govde": ((180, 0, 0), "ters (üst yüz tablada)"),
    "taban_damar": ((180, 0, 0), "ters, gövdeyle birlikte ikinci renk"),
    "taban_kapak": ((180, 0, 0), "ters"),
    "led_kol": ((0, 0, 0), "düz"), "led_dikme": ((0, 90, 0), "yan yatık"),
    "led_baslik": ((-90, 0, 0), "ön yüz tablada"),
    "led_arka_kapak": ((0, 90, 0), "yan yatık; kulak altlarına destek"),
    "aciklik": ((-90, 0, 0), "ön yüz tablada"),
    "isik_maskesi": ((-90, 0, 0), "maske plakası tablada"),
}


def oriented(name, man, flat=False):
    if flat and name.startswith("panel"):
        man = man.rotate((90, 0, 0))                      # ön yüz tablada
    key = next((k for k in ORIENT if name.startswith(k)), None)
    if key:
        man = man.rotate(ORIENT[key][0])
    b = man.bounding_box()
    return man.translate((-(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, -b[2]))


def write_stl(path, man):
    v, f = to_arrays(man)
    t = v[f]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    rec = np.zeros(len(t), np.dtype([("n", "<f4", 3), ("t", "<f4", (3, 3)), ("a", "<u2")]))
    rec["n"], rec["t"] = n, t
    with open(path, "wb") as h:
        h.write(b"Shadow Portrait (mm)".ljust(80, b" "))
        h.write(np.uint32(len(t)).tobytes())
        rec.tofile(h)


def read_stl(path):
    with open(path, "rb") as h:
        h.seek(80)
        n = int(np.frombuffer(h.read(4), "<u4")[0])
        rec = np.frombuffer(h.read(), np.dtype([("n", "<f4", 3), ("t", "<f4", (3, 3)), ("a", "<u2")]), n)
    v, i = np.unique(rec["t"].reshape(-1, 3), axis=0, return_inverse=True)
    return v, i.reshape(-1, 3)


def write_3mf(path, parts, colors=None):
    """parts: {ad: Manifold}. Her parça ayrı nesne, adı ve rengiyle."""
    colors = colors or {}
    names = list(parts)
    x = ['<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="tr-TR" '
         'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">'
         '<metadata name="Application">Shadow Portrait</metadata><resources><basematerials id="1000">']
    for n in names:
        c = colors.get(n, (.1, .1, .1))
        x.append(f'<base name="{n}" displaycolor="#%02X%02X%02X"/>' % tuple(int(255 * q) for q in c))
    x.append("</basematerials>")
    for i, n in enumerate(names):
        v, f = to_arrays(parts[n])
        x.append(f'<object id="{i + 1}" name="{n}" type="model" pid="1000" pindex="{i}"><mesh><vertices>')
        x.append("".join('<vertex x="%.4f" y="%.4f" z="%.4f"/>' % tuple(r) for r in v.tolist()))
        x.append("</vertices><triangles>")
        x.append("".join('<triangle v1="%d" v2="%d" v3="%d"/>' % tuple(r) for r in f.tolist()))
        x.append("</triangles></mesh></object>")
    x.append("</resources><build>")
    x += [f'<item objectid="{i + 1}"/>' for i in range(len(names))]
    x.append("</build></model>")
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.'
                   'openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/'
                   'vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/'
                   'vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.'
                   'openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="r0" '
                   'Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
        z.writestr("3D/3dmodel.model", "".join(x))


def arrange(parts, bed=270.0, gap=8.0):
    """Baskı yönündeki parçaları tablalara raf düzeniyle dağıtır; [ {ad: Manifold} ] döner."""
    plates, cur, x, y, row = [], {}, gap, gap, 0.0
    for n, m in sorted(parts.items(), key=lambda k: -(k[1].bounding_box()[4] - k[1].bounding_box()[1])):
        b = m.bounding_box()
        w, d = b[3] - b[0], b[4] - b[1]
        if w > bed - 2 or d > bed - 2:                    # uzun kol: çapraz yerleştir
            m = m.rotate((0, 0, 45))
            b = m.bounding_box()
            w, d = b[3] - b[0], b[4] - b[1]
        if x + w > bed:
            x, y, row = gap, y + row + gap, 0.0
        if y + d > bed and cur:
            plates.append(cur)
            cur, x, y, row = {}, gap, gap, 0.0
        cur[n] = m.translate((x - b[0], y - b[1], -b[2]))
        x, row = x + w + gap, max(row, d)
    if cur:
        plates.append(cur)
    return plates
