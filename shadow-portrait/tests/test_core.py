"""Matematiksel, geometrik ve optik doğrulama testleri."""
import numpy as np
import pytest
from shapely import Polygon, STRtree, points, polygons
from shadow_portrait import export, pipeline as P, samples, testkit as T
from shadow_portrait.forms import TITLES
from shadow_portrait.geometry import box3, to_arrays
from shadow_portrait.mask import Grid, disk_blur, rasterize
from shadow_portrait.optics import Scene, irradiance
from shadow_portrait.params import Params

quiet = lambda *a: None
FORMS = list(TITLES)


@pytest.fixture(scope="module")
def family():
    return samples.family_image()


@pytest.fixture(scope="module")
def harmony(family):
    return P.build(family, Params(form="harmony", layout="kolaj"), quiet)


def test_penumbra_matches_theory():
    """Bıçak kenarı: dairesel kaynağın %10-90 geçişi, kapalı biçimli çözümle aynı olmalı."""
    p = Params(source_diameter=3.0)
    s = Scene([to_arrays(box3(-200, 0, 0, .001, 0, 300))])
    u = np.linspace(-3, 3, 1201)
    E, E0 = irradiance(s, p, u[None], np.full((1, 1201), p.light_height), 2000)
    t = (E / E0)[0]
    got = (u[np.argmax(t > .9)] - u[np.argmax(t > .1)]) * p.magnification
    x = np.linspace(-1, 1, 200001)                       # daire parçasının alan oranı
    F = .5 + (x * np.sqrt(1 - x * x) + np.arcsin(x)) / np.pi
    want = (x[np.argmax(F > .9)] - x[np.argmax(F > .1)]) / 2 * p.wall_blur
    assert got == pytest.approx(want, rel=.03)


def test_unblocked_irradiance_is_photometric():
    p = Params()
    s = Scene([to_arrays(box3(5000, 5001, 0, 1, 0, 1))])
    E, _ = irradiance(s, p, np.zeros((1, 1)), np.full((1, 1), p.light_height), 1)
    r = (p.light_distance + p.wall_distance) / 1000
    assert E[0, 0] == pytest.approx(p.lumens / np.pi / r ** 2, rel=1e-3)


@pytest.mark.parametrize("form", FORMS)
def test_point_source_shadow_equals_mask(form, family):
    """Noktasal ışıkta 3B ağın gölgesi, form ne olursa olsun 2B delik desenine eşit olmalı."""
    d = P.build(family, Params(form=form, layout="kolaj"), quiet, hw=False)
    g = Grid.around(d.form.window.buffer(-1).bounds, 0, .2)
    u, w = g.coords()
    U, V = np.meshgrid(u, w)
    E, E0 = irradiance(d.scene(), d.p, U, V, 1)
    tree = STRtree(polygons(d.openings if len({len(q) for q in d.openings}) == 1 else [Polygon(q) for q in d.openings]))
    hit = np.zeros(U.size, bool)
    hit[tree.query(points(U.ravel(), V.ravel()), predicate="within")[0]] = True
    inside = g.inside(d.form.window.buffer(-1))
    assert ((E > 0) != hit.reshape(U.shape))[inside].mean() < 1e-3


def test_rasterizer_area_is_exact(harmony):
    a = sum(Polygon(q).area for q in harmony.openings)
    g = harmony.target.grid
    r = rasterize(harmony.openings, g)
    assert r.sum() * g.px ** 2 == pytest.approx(a, rel=.003)
    assert r.min() >= 0 and r.max() <= 1


def test_independent_ray_tracer_agrees(harmony):
    """Embree sonucu, NumPy ile yazılmış ayrı bir Möller-Trumbore çözücüyle karşılaştırılır."""
    v, f = to_arrays(harmony.panels[0])
    t = v[f].astype(float)
    rng = np.random.default_rng(1)
    u, w = rng.uniform(-60, 60, 150), rng.uniform(60, 200, 150)
    S = np.array(harmony.p.source)
    s = Scene([(v, f)])
    e1, e2 = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    for a, b in zip(u, w):
        D = (np.array([a, 0, b]) - S) * 3
        h = np.cross(D, e2)
        det = (e1 * h).sum(1)
        ok = np.abs(det) > 1e-12
        inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
        q = S - t[:, 0]
        uu = (q * h).sum(1) * inv
        c = np.cross(q, e1)
        vv = (c @ D) * inv
        tt = (e2 * c).sum(1) * inv
        mine = bool((ok & (uu >= 0) & (vv >= 0) & (uu + vv <= 1) & (tt > 0) & (tt < 1)).any())
        assert mine == bool(s.occluded(S[None], D[None])[0])


def test_area_source_matches_convolution(harmony):
    """Sonlu kaynakta ışın takibi, maskenin disk evrişimine yakın olmalı (derinlik farkı kadar sapar)."""
    d = harmony
    g, U, V, win = P.sim_grid(d.form)
    E, E0 = irradiance(Scene([to_arrays(m) for m in d.panels]), d.p, U, V, 96)
    m = disk_blur(rasterize(d.openings, d.target.grid), d.p.object_blur)
    m = d.target.grid.sample(m, np.stack([U, V], -1))
    assert np.corrcoef((E / E0)[win], m[win])[0, 1] > .97


@pytest.mark.parametrize("form", FORMS)
@pytest.mark.parametrize("mode", ["nokta", "cizgi", "siyahbeyaz"])
def test_all_parts_valid(form, mode, family):
    d = P.build(family, Params(form=form, mode=mode, layout="kolaj"), quiet)
    g = P.geometry_report(d)
    assert all(r["kapali"] and r["sigar"] for r in g["parcalar"].values())
    assert all(r["govde_sayisi"] == 1 for n, r in g["parcalar"].items() if n != "taban_damar")
    assert g["cakisma_mm3"] == {}
    assert g["panel_taban_icinde"]


@pytest.mark.parametrize("kw", [dict(light_distance=130.0), dict(light_distance=245.0), dict(light_height=180.0),
                                dict(width=200.0, base_width=200.0), dict(total_height=280.0),
                                dict(base_height=45.0, base_depth=150.0)])
def test_parametric_range(kw, family):
    d = P.build(family, Params(form="ocean_wave", layout="kolaj", **kw), quiet)
    g = P.geometry_report(d)
    assert all(r["kapali"] for r in g["parcalar"].values()) and g["cakisma_mm3"] == {}
    assert P.simulate(d, samples=16)["metrics"]["benzerlik"] > .9


def test_led_head_does_not_block_light(harmony):
    """Başlık, açıklık ve huzme maskesi portre alanını karartmamalı."""
    g, U, V, win = P.sim_grid(harmony.form, 2.0)
    s = Scene([to_arrays(m) for m in harmony.hw.values()])
    E, E0 = irradiance(s, harmony.p, U, V, 64)
    assert (E / E0)[win].mean() > .97
    assert (E / E0)[win].min() > .5


def test_optimizer_reduces_error(harmony):
    h = harmony.info["rms"]
    assert min(h) < h[0]


def test_metrics_reject_wrong_image(harmony):
    """Yanlış hedefe karşı puan düşmeli: ölçüt her şeye 'başarılı' demiyor."""
    from shadow_portrait.metrics import compare
    r = P.simulate(harmony, samples=16)
    good = r["metrics"]
    bad, _, _ = compare(r["target"][::-1], r["E"], harmony.p, r["grid"].px, r["window"])
    assert bad["ssim"] < good["ssim"] - .3 and bad["benzerlik"] < good["benzerlik"] - .3


def test_unsuitable_design_is_reported(family):
    """Yüzler sığmıyorsa/çok küçükse yazılım HATA demeli."""
    d = P.build(family, Params(form="infinity", layout="tek"), quiet, hw=False)
    assert any(s == "HATA" for s, _ in P.verdict(d, P.simulate(d, samples=16)))
    with pytest.raises(ValueError):
        P.build(family, Params(pitch=1.5), quiet)


def test_binary_islands_are_bridged():
    d = T.name_design("AOB8")
    assert d.info["bridges"] >= 4 and len(d.panels[0].decompose()) == 1


def test_export_roundtrip(tmp_path, harmony):
    import zipfile
    from xml.etree import ElementTree as X
    m = harmony.panels[0]
    export.write_stl(tmp_path / "a.stl", m)
    v, f = export.read_stl(tmp_path / "a.stl")
    t = v[f].astype(float)
    vol = np.einsum("ij,ij->i", t[:, 0], np.cross(t[:, 1], t[:, 2])).sum() / 6
    assert vol == pytest.approx(m.volume(), rel=1e-3)
    e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1)
    assert (np.unique(e, axis=0, return_counts=True)[1] % 2 == 0).all()
    # diskten okunan STL'den yapılan ışın takibi bellektekiyle aynı
    u, w = np.meshgrid(np.linspace(-60, 60, 80), np.linspace(60, 200, 80))
    a = irradiance(Scene([(v, f)]), harmony.p, u, w, 1)[0]
    b = irradiance(Scene([to_arrays(m)]), harmony.p, u, w, 1)[0]
    assert ((a > 0) == (b > 0)).mean() > .999
    export.write_3mf(tmp_path / "a.3mf", harmony.parts())
    r = X.fromstring(zipfile.ZipFile(tmp_path / "a.3mf").read("3D/3dmodel.model"))
    assert r.get("unit") == "millimeter"
    assert len(r.findall(".//{*}object")) == len(harmony.parts())


def test_plates_do_not_overlap(harmony):
    pl = export.arrange({n: export.oriented(n, m) for n, m in harmony.parts().items() if n != "taban_damar"})
    for q in pl:
        b = [np.array(m.bounding_box()) for m in q.values()]
        for i, a in enumerate(b):
            assert a[:2].min() >= 0 and a[3:5].max() <= 270
            for c in b[i + 1:]:
                assert (a[3:5] < c[:2]).any() or (c[3:5] < a[:2]).any()


def test_params_roundtrip(tmp_path):
    p = Params(form="spiral", width=140.0)
    p.save(tmp_path / "ğü.json")
    assert Params.load(tmp_path / "ğü.json") == p


def test_turkish_path_image(tmp_path):
    from shadow_portrait.imaging import load_image, save_image
    save_image(tmp_path / "çocuk şöleni.png", samples.family_image())
    assert load_image(tmp_path / "çocuk şöleni.png").shape == (860, 1200, 3)


def test_gui_full_flow(tmp_path, monkeypatch):
    pytest.importorskip("PySide6")
    from PySide6.QtWidgets import QFileDialog
    from PySide6.QtGui import QDesktopServices
    from shadow_portrait.gui import CSS, Main, application
    import time
    app = application()
    app.setStyleSheet(CSS)
    w = Main()
    w.show()

    def wait(cond, t=90):
        e = time.time() + t
        while not cond() and time.time() < e:
            app.processEvents()
            time.sleep(.01)
        assert cond()
    w.set_image(samples.family_image(), "örnek")
    assert w.go.isEnabled() and not w.exp.isEnabled()
    w.load_params(Params(form="family_bond", layout="kolaj"))
    w.compute()
    wait(lambda: w.thread is None)
    assert w.result is not None and w.exp.isEnabled()
    if __import__("os").environ.get("SP_SHOT"):
        for i, n in ((0, "foto"), (1, "3b"), (2, "golge")):
            w.tabs.setCurrentIndex(i)
            for _ in range(5):
                app.processEvents()
            if i == 1:
                w.view.draw(900)
            w.grab().save(f"{__import__('os').environ['SP_SHOT']}/arayuz_{n}.png")
    monkeypatch.setattr(QFileDialog, "getExistingDirectory", lambda *a, **k: str(tmp_path))
    monkeypatch.setattr(QDesktopServices, "openUrl", lambda *a: True)
    w.export()
    wait(lambda: w.thread is None)
    assert (tmp_path / "shadow_family_bond" / "stl" / "panel_1.stl").exists()
    w.widgets["contrast"].setValue(2.0)
    assert not w.exp.isEnabled()                # eski sonuç dışa aktarılamaz
    w.close()
    __import__("shiboken6").delete(w)


def test_real_photo_face_survives():
    """Gerçek fotoğraf (NASA, kamu malı): yüz, hesaplanan gölgede algılanmalı."""
    d = P.build(samples.portrait_image(), Params(form="harmony"), quiet)
    m = P.simulate(d, samples=32)["metrics"]
    assert m["yuz_sayisi"] == m["yuz_algilanan"] == 1 and m["benzerlik"] > .95


def test_cli_photo_and_batch(tmp_path):
    import json
    from shadow_portrait.cli import main
    from shadow_portrait.imaging import save_image
    save_image(tmp_path / "aile.png", samples.family_image())
    (tmp_path / "liste.json").write_text(json.dumps([
        dict(foto=str(tmp_path / "yok.png"), cikti=str(tmp_path / "a")),
        dict(foto=str(tmp_path / "aile.png"), cikti=str(tmp_path / "b"), ayarlar=dict(layout="kolaj"))]))
    assert main(["toplu", str(tmp_path / "liste.json")]) == 2          # bozuk sipariş bildirilir
    assert (tmp_path / "b" / "tabla_1.3mf").exists()                   # diğeri yine de üretilir


def test_bench_kit_is_valid():
    """Test rayı, plakalar ve açıklık: kapalı, tek gövde, birbirine çakışmıyor."""
    from shadow_portrait.hardware import aperture_plate, bench
    p = T.plate_params()
    ray, ap = bench(), aperture_plate(p, 2.5)
    plates = [T.ladder(p)[0], T.name_design().panels[0], T.profile_design().panels[0]]
    for m in [ray, ap, *plates]:
        assert len(m.decompose()) == 1 and m.volume() > 0
    assert (ray ^ ap).volume() < .01
    for m in plates:
        assert (ray ^ m).volume() < .01


def test_manual_faces_override_detection(tmp_path, family):
    """Elle işaretlenen yüzler kullanılır ve projeyle birlikte saklanır."""
    from shadow_portrait.forms import build_form
    from shadow_portrait.mask import compose_target
    p = Params(form="spiral", layout="kolaj", faces=[[.208, .35, .18], [.775, .36, .17]])
    p.save(tmp_path / "a.json")
    p = Params.load(tmp_path / "a.json")
    assert len(compose_target(family, p, build_form(p)).faces) == 2


def test_gui_mark_face():
    pytest.importorskip("PySide6")
    from PySide6.QtCore import QPoint, Qt
    from PySide6.QtTest import QTest
    from shadow_portrait.gui import Main, application
    app = application()
    w = Main()
    w.show()
    w.set_image(samples.family_image(), "örnek")
    app.processEvents()
    n, c = len(w.photo.faces), w.photo.rect().center()
    QTest.mousePress(w.photo, Qt.LeftButton, Qt.NoModifier, c)
    QTest.mouseMove(w.photo, c + QPoint(30, 0))
    QTest.mouseRelease(w.photo, Qt.LeftButton, Qt.NoModifier, c + QPoint(30, 0))
    assert len(w.params().faces) == n + 1
    assert w.params().faces[-1][:2] == pytest.approx([.5, .5], abs=.02)
    QTest.mouseClick(w.photo, Qt.RightButton, Qt.NoModifier, c)
    assert len(w.params().faces) == n
    w.close()
    __import__("shiboken6").delete(w)


def test_shadow_falling_on_table_is_reported(family):
    """Altlık yoksa portrenin altı masaya düşer; yazılım bunu HATA olarak bildirmeli."""
    for h, bad in ((0.0, True), (150.0, False)):
        d = P.build(family, Params(form="spiral", layout="kolaj", riser=h), quiet, hw=False)
        v = P.verdict(d, P.simulate(d, samples=8))
        assert any(k == "HATA" and "masaya" in t for k, t in v) == bad
        assert (P.image_bottom(d) < 0) == bad and P.riser_back(d) > d.p.base_depth / 2


def test_gui_exits_cleanly():
    """Pencere kapatılınca süreç çökmeden bitmeli (çıkış kodu 0)."""
    pytest.importorskip("PySide6")
    import subprocess
    import sys
    code = ("from PySide6.QtCore import QTimer; from PySide6.QtWidgets import QApplication; from shadow_portrait import gui\n"
            "s = gui.Main.show\n"
            "gui.Main.show = lambda w: (s(w), QTimer.singleShot(300, w.close))\n"
            "raise SystemExit(gui.run())")
    r = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr[-500:]


@pytest.mark.parametrize("kw", [{}, dict(width=190, base_width=190, total_height=255, light_distance=245, light_height=130),
                                dict(riser=110, light_distance=180)])
def test_stand_is_valid(kw):
    """Altlık: kapalı, tek gövde, tablaya sığar, heykelle çakışmaz, ışığı kesmez, desteksiz basılır."""
    from shadow_portrait import hardware, stand
    from shadow_portrait.forms import build_form
    from shadow_portrait.geometry import overhang, to_arrays
    from shadow_portrait.optics import Scene
    p = Params(form="spiral", **kw)
    form, parts = build_form(p), stand.build(p)
    hw = hardware.all_hardware(p, form)
    foot = hw["led_kol"].bounding_box()
    o = stand.dims(p)
    assert o["y0"] < foot[1] and o["y1"] > stand.layout(p)["back"]
    for n, m in parts.items():
        v, f = to_arrays(m)
        e = np.sort(f[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1)
        assert (np.unique(e, axis=0, return_counts=True)[1] == 2).all(), n
        assert all((m ^ h).volume() < .01 for h in hw.values()), n
        assert max(np.ptp(v, axis=0)) < p.bed - 4
        assert "damar" in n or len(m.decompose()) == 1
    assert (parts["altlik_on"] ^ parts["altlik_arka"]).volume() < .01
    # üst damar olukları ikinci renkle dolu, yan damarlar bir çizgiden sığ; kalan yalnız vida/pim delikleri
    assert stand.GROOVE < .42
    ori = stand.oriented(stand.build(p, side_grain=False))
    assert sum(overhang(ori[n] + ori[n + "_damar"]) for n in ("altlik_on", "altlik_arka")) < 400
    # açıklıktan portre penceresinin her noktasına giden ışınlar duvara kadar altlığa değmez
    x0, z0, x1, z1 = form.window.bounds
    X, Z = np.meshgrid(np.linspace(x0, x1, 60), np.linspace(z0, z1, 60))
    r = p.source_diameter / 2
    s = Scene([to_arrays(m) for m in parts.values()])
    for dx, dz in ((0, 0), (0, r), (0, -r), (r, 0), (-r, 0)):
        a = np.array([dx, -p.light_distance, p.light_height + dz])
        d = np.c_[X.ravel(), np.zeros(X.size), Z.ravel()] - a
        assert not s.occluded(np.broadcast_to(a, d.shape), d * p.magnification).any()


def test_stand_rejects_impossible():
    from shadow_portrait import stand
    with pytest.raises(ValueError, match="Altlık"):
        stand.build(Params(form="spiral", riser=20.0))
