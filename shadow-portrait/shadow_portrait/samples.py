"""Test görüntüleri. Sentetik olanlar matematiksel çizimdir, gerçek kişi değildir."""
import cv2
import numpy as np


def text_image(text="AİLEM", size=(900, 420)) -> np.ndarray:
    import matplotlib
    from PIL import Image, ImageDraw, ImageFont
    fp = matplotlib.get_data_path() + "/fonts/ttf/DejaVuSans-Bold.ttf"
    W, H = size
    s = 300
    while True:
        f = ImageFont.truetype(fp, s)
        b = f.getbbox(text)
        if b[2] - b[0] < W * .9 and b[3] - b[1] < H * .8:
            break
        s -= 4
    im = Image.new("L", size, 0)
    ImageDraw.Draw(im).text(((W - b[2] - b[0]) / 2, (H - b[3] - b[1]) / 2), text, 255, f)
    return np.array(im)


def profile_image(n=800) -> np.ndarray:
    """Tek kişilik yan yüz silüeti: koyu yüz, açık zemin."""
    from scipy.interpolate import splev, splprep
    pts = np.array([(.42, .10), (.56, .12), (.665, .22), (.69, .34), (.685, .40), (.73, .47),
                    (.765, .53), (.735, .56), (.705, .565), (.71, .60), (.73, .62), (.712, .645),
                    (.728, .67), (.70, .70), (.705, .735), (.69, .775), (.63, .80), (.56, .79),
                    (.545, .85), (.57, .92), (.68, 1.0), (.16, 1.0), (.27, .90), (.29, .78),
                    (.21, .64), (.17, .45), (.20, .26), (.30, .14)])
    tck, _ = splprep(np.vstack([pts, pts[:1]]).T, s=0.0004, per=False)
    c = np.array(splev(np.linspace(0, 1, 600), tck)).T
    im = np.full((n, n), 255, np.uint8)
    cv2.fillPoly(im, [(c * n * 16).astype(np.int32)], 0, cv2.LINE_AA, 4)
    return im


def _blob(X, Y, cx, cy, rx, ry, soft=.06):
    d = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
    return np.clip((1 - d) / soft + .5, 0, 1)


def family_image(w=1200, h=860) -> np.ndarray:
    """Dört kişilik SENTETİK aile (gölgelendirilmiş elipsoitler). Fotoğrafın yerini tutmaz."""
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    im = np.full((h, w), .74, np.float32) - .10 * (Y / h)
    people = [  # cx, cy, yarıçap, saç uzunluğu, saç tonu, ten, giysi
        (250, 290, 100, 0.0, .10, .80, .22), (930, 300, 95, 1.0, .20, .86, .55),
        (480, 520, 80, .9, .28, .88, .72), (715, 540, 74, 0.0, .16, .84, .35)]
    for cx, cy, r, lng, hair, skin, cloth in people:
        def put(m, v):
            nonlocal im
            im = im * (1 - m) + v * m
        if lng:
            put(_blob(X, Y, cx, cy + .30 * r, 1.12 * r, 1.65 * r), hair)
        put(np.clip(_blob(X, Y, cx, cy + 3.3 * r, 1.75 * r, 1.95 * r), 0, 1),
            cloth * (1 - .25 * (X - cx) / r / 1.75))
        put(_blob(X, Y, cx, cy + 1.25 * r, .36 * r, .55 * r), skin * .62)
        put(_blob(X, Y, cx, cy - .22 * r, 1.0 * r, 1.22 * r), hair)
        nx, ny = (X - cx) / (.86 * r), (Y - cy - .08 * r) / (1.14 * r)
        nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
        sh = np.clip(.42 + .62 * (-.38 * nx - .30 * ny + .82 * nz), 0, 1.1)
        top = np.clip((Y - (cy - .62 * r - .10 * r * np.cos(3 * nx))) / (.07 * r), 0, 1)
        put(_blob(X, Y, cx, cy + .08 * r, .86 * r, 1.14 * r) * top, skin * sh)
        for s in (-1, 1):
            ex = cx + s * .36 * r
            put(.35 * _blob(X, Y, ex, cy - .02 * r, .25 * r, .19 * r, .7), .25)
            put(_blob(X, Y, ex, cy, .165 * r, .085 * r, .3), .93)
            put(_blob(X, Y, ex, cy, .082 * r, .085 * r, .25), .06)
            brow = cy - .25 * r + .35 * (X - ex) ** 2 / r
            put(np.clip(1 - np.abs(Y - brow) / (.05 * r), 0, 1) * (abs(X - ex) < .24 * r), hair)
        put(.45 * _blob(X, Y, cx + .10 * r, cy + .28 * r, .09 * r, .26 * r, .8), .3)
        put(.7 * _blob(X, Y, cx, cy + .43 * r, .15 * r, .05 * r, .6), .3)
        mouth = cy + .72 * r - .30 * (X - cx) ** 2 / r
        put(np.clip(1.4 - np.abs(Y - mouth) / (.05 * r), 0, 1) * (abs(X - cx) < .33 * r), .22)
    rng = np.random.default_rng(0)
    im = cv2.GaussianBlur(im, (0, 0), 1.4) + rng.normal(0, .008, im.shape)
    return np.repeat((np.clip(im, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2)


def portrait_image() -> np.ndarray:
    """Tek gerçek portre testi: scikit-image 'astronaut' (NASA, kamu malı)."""
    from skimage.data import astronaut
    return astronaut()[0:300, 70:370]


def person_image() -> np.ndarray:
    """Sentetik ailenin tek kişisi."""
    return family_image()[120:520, 795:1065]
