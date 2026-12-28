"""Türkçe masaüstü arayüzü (PySide6). Ekran kartı gerektirmez."""
from __future__ import annotations
import os
import sys
import traceback
from dataclasses import replace
import numpy as np
import shiboken6
from PySide6.QtCore import QObject, Qt, QThread, QTimer, QUrl, Signal
from PySide6.QtGui import QColor, QDesktopServices, QImage, QPainter, QPen, QPixmap
from PySide6.QtWidgets import (QApplication, QCheckBox, QComboBox, QDoubleSpinBox, QFileDialog, QFormLayout, QGroupBox,
                               QHBoxLayout, QLabel, QLineEdit, QMainWindow, QMessageBox, QProgressBar, QPushButton,
                               QScrollArea, QSizePolicy, QTabWidget, QTextBrowser, QVBoxLayout, QWidget)
from . import samples
from .forms import TITLES, build_form
from .imaging import detect_faces, load_image
from .params import Params

CSS = """
* { font-size: 13px; } QMainWindow, QWidget { background: #1d1f23; color: #e8e6e1; }
QGroupBox { border: 1px solid #373a41; border-radius: 6px; margin-top: 14px; padding: 8px 6px 6px; }
QGroupBox::title { subcontrol-origin: margin; left: 10px; color: #e0a458; }
QPushButton { background: #33363d; border: 1px solid #474b54; border-radius: 5px; padding: 7px 12px; }
QPushButton:hover { background: #3e424a; } QPushButton:disabled { color: #7a7d84; }
QPushButton#ana { background: #c47f2c; color: #17181b; font-weight: 600; border: none; }
QPushButton#ana:disabled { background: #5c4a33; }
QComboBox, QDoubleSpinBox, QLineEdit { background: #292b30; border: 1px solid #474b54; border-radius: 4px; padding: 4px; }
QTabBar::tab { background: #26282d; padding: 8px 16px; } QTabBar::tab:selected { background: #373a41; color: #f0b870; }
QTextBrowser { background: #f7f5f0; color: #222; }
"""
MODES = {"nokta": "Noktalı portre", "cizgi": "Çizgili portre", "siyahbeyaz": "Siyah-beyaz", "siluet": "Silüet"}
LAYOUTS = {"tek": "Fotoğrafın tamamı", "kolaj": "Yüz kolajı (yüzler büyür)"}


def pixmap(a):
    a = np.clip(a * 255, 0, 255).astype(np.uint8) if a.dtype.kind == "f" else a
    a = np.repeat(a[..., None], 3, 2) if a.ndim == 2 else a
    a = np.ascontiguousarray(a)
    return QPixmap.fromImage(QImage(a.data, a.shape[1], a.shape[0], a.shape[1] * 3, QImage.Format_RGB888).copy())


class ImageBox(QLabel):
    def __init__(self, text=""):
        super().__init__(text)
        self.setAlignment(Qt.AlignCenter)
        self.setMinimumSize(200, 200)
        self.setSizePolicy(QSizePolicy.Ignored, QSizePolicy.Ignored)
        self.pm = None

    def show_array(self, a):
        self.pm = pixmap(a)
        self._fit()

    def _fit(self):
        if self.pm:
            self.setPixmap(self.pm.scaled(self.size(), Qt.KeepAspectRatio, Qt.SmoothTransformation))

    def resizeEvent(self, e):
        self._fit()


class PhotoBox(ImageBox):
    """Fotoğraf üzerinde yüz işaretleme: sol tuşla merkezden sürükle, sağ tıkla sil."""
    edited = Signal(list)

    def __init__(self, text):
        super().__init__(text)
        self.faces, self.start = [], None

    def _fit(self):
        super()._fit()
        pm = self.pixmap()
        if self.pm and not pm.isNull():
            pm = QPixmap(pm)
            q = QPainter(pm)
            q.setPen(QPen(QColor("#f0a040"), 2))
            for x, y, w in self.faces:
                r = w * pm.width()
                q.drawRect(int(x * pm.width() - r / 2), int(y * pm.height() - r / 2), int(r), int(r))
            q.end()
            self.setPixmap(pm)

    def pos01(self, e):
        s = self.pm.size().scaled(self.size(), Qt.KeepAspectRatio)
        return ((e.position().x() - (self.width() - s.width()) / 2) / s.width(),
                (e.position().y() - (self.height() - s.height()) / 2) / s.height(), s.height() / s.width())

    def mousePressEvent(self, e):
        if not self.pm:
            return
        x, y, k = self.pos01(e)
        if e.button() == Qt.RightButton:
            keep = [f for f in self.faces if abs(f[0] - x) > f[2] / 2 or abs(f[1] - y) * k > f[2] / 2]
            if len(keep) != len(self.faces):
                self.faces = keep
                self._fit()
                self.edited.emit(self.faces)
        elif 0 <= x <= 1 and 0 <= y <= 1:
            self.start = (x, y)

    def mouseMoveEvent(self, e):
        if self.start:
            x, y, k = self.pos01(e)
            w = 2 * max(abs(x - self.start[0]), abs(y - self.start[1]) * k)
            old = self.faces
            self.faces = old + [[*self.start, w]]
            self._fit()
            self.faces = old
            self.size_ = w

    def mouseReleaseEvent(self, e):
        w, self.size_ = getattr(self, "size_", 0), 0
        if self.start and w > .015:
            self.faces = self.faces + [[round(float(v), 4) for v in (*self.start, w)]]
            self.edited.emit(self.faces)
        self.start = None
        self._fit()


class View3D(ImageBox):
    """Fareyle döndürülen, ışın takipli önizleme."""

    def __init__(self):
        super().__init__("Modeli görmek için Hesapla düğmesine basın")
        self.az, self.el, self.dist, self.scene, self.last = -35.0, 14.0, 1000.0, None, None
        self.fine = QTimer(self, singleShot=True, interval=180)
        self.fine.timeout.connect(lambda: self.draw(700))

    def set_design(self, d):
        from .geometry import to_arrays
        from .optics import Scene
        from .report import color
        parts = d.parts()
        self.scene, self.colors = Scene([to_arrays(m) for m in parts.values()]), [color(n) for n in parts]
        self.mid = (0, -40, d.p.total_height / 2)
        self.draw(700)

    def draw(self, n):
        if self.scene:
            from .optics import render
            w, h = max(self.width(), 50), max(self.height(), 50)
            k = n / max(w, h)
            self.show_array(render(self.scene, self.colors, (int(w * k), int(h * k)), self.az, self.el, self.mid,
                                   self.dist, bg=(.17, .18, .20)))

    def mousePressEvent(self, e):
        self.last = e.position()

    def mouseMoveEvent(self, e):
        if self.last is not None:
            d = e.position() - self.last
            self.last = e.position()
            self.az += d.x() * .5
            self.el = float(np.clip(self.el + d.y() * .4, -20, 85))
            self.draw(260)
            self.fine.start()

    def wheelEvent(self, e):
        self.dist = float(np.clip(self.dist * .9 ** (e.angleDelta().y() / 120), 300, 2500))
        self.draw(260)
        self.fine.start()


class Worker(QObject):
    log, done, failed = Signal(str), Signal(object), Signal(str)

    def __init__(self, fn):
        super().__init__()
        self.fn = fn

    def run(self):
        try:
            self.done.emit(self.fn(self.log.emit))
        except ValueError as e:
            self.failed.emit(str(e))
        except Exception:
            self.failed.emit(traceback.format_exc())


class Main(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Shadow Portrait - Gölge Heykeli Tasarımı")
        self.resize(1320, 840)
        self.p, self.img, self.design, self.result, self.thread = Params(), None, None, None, None
        self.name = ""
        self.widgets = {}
        self.timer = QTimer(self, singleShot=True, interval=250)
        self.timer.timeout.connect(self.preview)
        root = QWidget()
        self.setCentralWidget(root)
        lay = QHBoxLayout(root)
        lay.addWidget(self._controls())
        lay.addWidget(self._views(), 1)
        self.refresh_buttons()

    # ---- kurulum
    def _num(self, form, key, label, lo, hi, step, dec=0, suffix=" mm", tip=""):
        w = QDoubleSpinBox(minimum=lo, maximum=hi, singleStep=step, decimals=dec, suffix=suffix)
        w.setValue(getattr(self.p, key))
        w.setToolTip(tip)
        w.valueChanged.connect(self.changed)
        self.widgets[key] = w
        form.addRow(label, w)

    def _combo(self, form, key, label, items):
        w = QComboBox()
        w.setSizeAdjustPolicy(QComboBox.AdjustToMinimumContentsLengthWithIcon)
        w.setMinimumContentsLength(12)
        for k, t in items.items():
            w.addItem(t, k)
        w.setCurrentIndex(w.findData(getattr(self.p, key)))
        w.currentIndexChanged.connect(self.changed)
        self.widgets[key] = w
        form.addRow(label, w)

    def _check(self, form, key, label, tip=""):
        w = QCheckBox(label, checked=getattr(self.p, key), toolTip=tip)
        w.toggled.connect(self.changed)
        self.widgets[key] = w
        form.addRow(w)

    def _group(self, lay, title):
        g = QGroupBox(title)
        f = QFormLayout(g)
        lay.addWidget(g)
        return f

    def _controls(self):
        box = QWidget()
        v = QVBoxLayout(box)
        f = self._group(v, "1. Fotoğraf")
        b = QPushButton("JPG / PNG yükle…")
        b.clicked.connect(self.open_photo)
        s = QPushButton("Örnek (sentetik aile)")
        s.clicked.connect(lambda: self.set_image(samples.family_image(), "sentetik örnek"))
        row = QHBoxLayout()
        row.addWidget(b)
        row.addWidget(s)
        f.addRow(row)
        self.text = QLineEdit(placeholderText="veya isim yazıp Enter'a basın")
        self.text.returnPressed.connect(self.use_text)
        f.addRow(self.text)
        self._combo(f, "mode", "Görünüm", MODES)
        self._combo(f, "layout", "Yerleşim", LAYOUTS)
        self._check(f, "remove_bg", "Arka planı kaldır")
        self._num(f, "background", "Arka plan tonu", 0, 1, .05, 2, "")
        self._num(f, "contrast", "Kontrast", .5, 3, .05, 2, "")
        self._num(f, "brightness", "Parlaklık", -.5, .5, .05, 2, "")
        self._num(f, "detail", "Ayrıntı", 0, 1, .1, 1, "")
        self._num(f, "face_tone", "Yüz tonu dengeleme", 0, .9, .02, 2, "", "Her yüzü aynı aydınlığa getirir. 0: kapalı")
        self._num(f, "threshold", "Siyah-beyaz eşiği", .1, .9, .05, 2, "")
        self._num(f, "zoom", "Yakınlaştırma", .4, 3, .05, 2, "x")
        self._num(f, "shift_x", "Yatay kaydırma", -.5, .5, .02, 2, "")
        self._num(f, "shift_y", "Dikey kaydırma", -.5, .5, .02, 2, "")
        f = self._group(v, "2. Heykel")
        self._combo(f, "form", "Form", TITLES)
        self._num(f, "total_height", "Toplam yükseklik", 120, 284, 5)
        self._num(f, "width", "Heykel genişliği", 90, 260, 5)
        self._num(f, "relief", "Kıvrım derinliği", 0, 1.5, .1, 1, "x")
        self._num(f, "thickness", "Panel kalınlığı", 1.2, 4, .2, 1)
        self._num(f, "base_width", "Taban genişliği", 130, 260, 5)
        self._num(f, "base_depth", "Taban derinliği", 100, 200, 5)
        self._num(f, "base_height", "Taban yüksekliği", 28, 60, 1)
        f = self._group(v, "3. Işık ve duvar")
        self._num(f, "light_distance", "LED - heykel", 80, 245, 5)
        self._num(f, "light_height", "LED yüksekliği", 50, 284, 5)
        self._num(f, "riser", "Altlık yüksekliği", 0, 400, 10, 0, " mm", "Heykelin altındaki altlık; dışa aktarınca altlik klasörüne yazılır. Alçaksa portrenin altı masaya düşer")
        self._num(f, "wall_distance", "Heykel - duvar", 100, 3000, 25)
        self._num(f, "source_diameter", "Işık açıklığı çapı", .3, 8, .5, 1, tip="Küçük: keskin noktalar. Büyük: yumuşak gri tonlar.")
        self._num(f, "lumens", "Işık akısı (varsayım)", 1, 300, 5, 0, " lm")
        self._num(f, "ambient_lux", "Ortam ışığı", 0, 100, .5, 1, " lüks")
        self._check(f, "snoot", "Işık maskesi (huzme sınırlayıcı)")
        self._check(f, "compensate", "Kenar kararmasını dengele")
        f = self._group(v, "4. Baskı")
        self._combo(f, "material", "Malzeme", {"PLA": "PLA (heykel için önerilir)", "PETG": "PETG"})
        self._num(f, "pitch", "Delik adımı", 1.6, 5, .1, 1)
        self._num(f, "rib", "En ince duvar", .6, 2, .1, 1)
        self._num(f, "min_hole", "En küçük delik", .6, 2, .1, 1)
        self._num(f, "layer", "Katman", .08, .28, .04, 2)
        self._num(f, "clearance", "Geçme payı", .05, .5, .05, 2)
        v.addStretch()
        sc = QScrollArea(widgetResizable=True)
        sc.setWidget(box)
        sc.setHorizontalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        side = QWidget()
        side.setFixedWidth(430)
        o = QVBoxLayout(side)
        o.addWidget(sc, 1)
        self.go = QPushButton("Hesapla ve simüle et", objectName="ana")
        self.go.clicked.connect(self.compute)
        self.exp = QPushButton("STL / 3MF ve rapor dışa aktar…")
        self.exp.clicked.connect(self.export)
        row = QHBoxLayout()
        for t, fn in (("Proje aç…", self.open_project), ("Proje kaydet…", self.save_project)):
            q = QPushButton(t)
            q.clicked.connect(fn)
            row.addWidget(q)
        self.bar = QProgressBar(maximum=0, visible=False, textVisible=False, maximumHeight=6)
        o.addWidget(self.go)
        o.addWidget(self.exp)
        o.addLayout(row)
        o.addWidget(self.bar)
        return side

    def _views(self):
        w = QWidget()
        v = QVBoxLayout(w)
        self.tabs = QTabWidget()
        a = QWidget()
        h = QHBoxLayout(a)
        self.photo, self.target = PhotoBox("Fotoğraf yükleyin"), ImageBox("Hedef önizlemesi")
        self.photo.edited.connect(self.faces_edited)
        h.addWidget(self._titled("Fotoğraf: eksik yüzü merkezinden sürükleyerek çizin, yanlışı sağ tıkla silin", self.photo))
        h.addWidget(self._titled("Heykel penceresindeki hedef", self.target))
        self.tabs.addTab(a, "Fotoğraf")
        self.view = View3D()
        self.tabs.addTab(self.view, "3B heykel")
        c = QWidget()
        h = QHBoxLayout(c)
        self.s_target, self.s_shadow, self.s_wall = ImageBox(), ImageBox(), ImageBox()
        h.addWidget(self._titled("Hedef", self.s_target))
        h.addWidget(self._titled("3B modelden hesaplanan gölge", self.s_shadow))
        h.addWidget(self._titled("Duvarın tamamı", self.s_wall))
        self.tabs.addTab(c, "Gölge simülasyonu")
        self.rep = QTextBrowser()
        self.tabs.addTab(self.rep, "Rapor")
        self.msg = QLabel("Fotoğraf yükleyin veya örnekle başlayın.", wordWrap=True)
        self.msg.setTextInteractionFlags(Qt.TextSelectableByMouse)
        v.addWidget(self.tabs, 1)
        v.addWidget(self.msg)
        return w

    def _titled(self, t, w):
        q = QWidget()
        v = QVBoxLayout(q)
        v.setContentsMargins(0, 0, 0, 0)
        l = QLabel(t, alignment=Qt.AlignCenter)
        v.addWidget(l)
        v.addWidget(w, 1)
        return q

    # ---- durum
    def params(self):
        d = {}
        for k, w in self.widgets.items():
            d[k] = w.value() if isinstance(w, QDoubleSpinBox) else w.isChecked() if isinstance(w, QCheckBox) else w.currentData()
        return replace(self.p, **d)

    def load_params(self, p):
        self.p = p
        for k, w in self.widgets.items():
            w.blockSignals(True)
            x = getattr(p, k)
            w.setValue(x) if isinstance(w, QDoubleSpinBox) else w.setChecked(x) if isinstance(w, QCheckBox) \
                else w.setCurrentIndex(w.findData(x))
            w.blockSignals(False)
        if self.img is not None:
            self.show_faces()
        self.changed()

    def changed(self, *_):
        self.result = None                      # eski sonuç yeni ayarlarla dışa aktarılamaz
        self.refresh_buttons()
        self.timer.start()

    def refresh_buttons(self):
        busy = self.thread is not None
        self.go.setEnabled(self.img is not None and not busy)
        self.exp.setEnabled(self.result is not None and not busy)
        self.bar.setVisible(busy)

    def faces_edited(self, faces):
        self.p = replace(self.p, faces=faces)
        self.changed()

    def show_faces(self):
        H, W = self.img.shape[:2]
        if self.p.faces:
            self.photo.faces = self.p.faces
        else:
            self.photo.faces = [[(x + w / 2) / W, (y + w / 2) / H, w / W] for x, y, w, _ in detect_faces(self.img)]
        self.photo._fit()

    def set_image(self, img, name):
        if self.img is not None:                 # işaretler önceki fotoğrafa aitti
            self.p = replace(self.p, faces=[])
        self.img, self.name = img, name
        self.photo.show_array(img)
        self.show_faces()
        self.tabs.setCurrentIndex(0)
        self.changed()

    def open_photo(self):
        f, _ = QFileDialog.getOpenFileName(self, "Fotoğraf seç", "", "Fotoğraf (*.jpg *.jpeg *.png)")
        if f:
            try:
                self.set_image(load_image(f), os.path.basename(f))
            except (ValueError, OSError) as e:
                QMessageBox.warning(self, "Fotoğraf açılamadı", str(e))

    def use_text(self):
        t = self.text.text().strip()
        if t:
            self.widgets["mode"].setCurrentIndex(self.widgets["mode"].findData("siyahbeyaz"))
            self.set_image(samples.text_image(t), t)

    def preview(self):
        if self.img is None:
            return
        from .mask import compose_target
        p = self.params()
        try:
            err = p.problems()
            if err:
                self.msg.setText("⚠ " + " ".join(err))
                return
            t = compose_target(self.img, p, build_form(p))
            self.target.show_array(t.tone)
            n = min((f[2] for f in t.faces), default=0) / p.pitch
            s = f"{self.name}: {len(t.faces)} yüz bulundu."
            if t.faces:
                s += f" En küçük yüz yatayda {n:.0f} delik (22+ önerilir)."
                if n < 14 and p.layout == "tek" and len(t.faces) > 1:
                    s += " Yüzler çok küçük: 'Yüz kolajı' yerleşimini deneyin."
            self.msg.setText(s + " Sonuç için 'Hesapla ve simüle et'e basın.")
        except Exception as e:
            self.msg.setText(f"⚠ Önizleme yapılamadı: {e}")

    # ---- işler
    def start(self, fn, done):
        self.thread, self.worker = QThread(), Worker(fn)
        self.worker.moveToThread(self.thread)
        self.thread.started.connect(self.worker.run)
        self.worker.log.connect(self.msg.setText)
        # bağlı metotlar kullanılır: Qt bunları arayüz iş parçacığında çalıştırır (lambda'yı çalıştırmaz)
        self.on_done = done
        self.worker.done.connect(self._job_done)
        self.worker.failed.connect(self._job_failed)
        self.refresh_buttons()
        self.thread.start()

    def _job_done(self, r):
        self.finish(self.on_done, r)

    def _job_failed(self, e):
        self.finish(self.error, e)

    def finish(self, fn, r):
        self.thread.quit()
        self.thread.wait()
        self.thread = None
        fn(r)
        self.refresh_buttons()

    def error(self, e):
        self.msg.setText("Hesaplama durdu.")
        QMessageBox.warning(self, "Hesaplanamadı", e[-1500:])

    def compute(self):
        from . import pipeline, report
        self.timer.stop()
        img, p = self.img, self.params()

        def job(log):
            d = pipeline.build(img, p, log)
            log("Işın takibi çalışıyor…")
            return p, d, report.full_analysis(d, log, quick=True)
        self.start(job, self.computed)

    def computed(self, r):
        from .report import markdown
        p, d, res = r
        self.view.set_design(d)
        self.s_target.show_array(res["sim"]["target"])
        self.s_shadow.show_array(res["sim"]["raw"])
        self.s_wall.show_array(res["wall"])
        self.rep.setMarkdown(markdown(d, res))
        self.msg.setText("\n".join(f"[{a}] {b}" for a, b in res["hukum"]))
        self.tabs.setCurrentIndex(2)
        if p == self.params():                  # hesap sırasında ayar değiştiyse dışa aktarma kapalı kalır
            self.design, self.result = d, res

    def export(self):
        if any(a == "HATA" for a, _ in self.result["hukum"]):
            q = QMessageBox.question(self, "Tasarımda hata var", "Bu tasarım uygunluk denetiminden geçmedi. "
                                     "Yine de dosyalar yazılsın mı?")
            if q != QMessageBox.Yes:
                return
        out = QFileDialog.getExistingDirectory(self, "Üretim paketinin yazılacağı klasör")
        if out:
            from .report import write_package
            d, out = self.design, os.path.join(out, f"shadow_{self.design.form.key}")
            self.start(lambda log: (write_package(d, out, log), out)[1], self.exported)

    def exported(self, out):
        self.msg.setText(f"Üretim paketi yazıldı: {out}")
        QDesktopServices.openUrl(QUrl.fromLocalFile(out))

    def open_project(self):
        f, _ = QFileDialog.getOpenFileName(self, "Proje aç", "", "Shadow Portrait (*.shadow.json)")
        if f:
            try:
                self.load_params(Params.load(f))
            except (ValueError, OSError) as e:
                QMessageBox.warning(self, "Proje açılamadı", str(e))

    def save_project(self):
        f, _ = QFileDialog.getSaveFileName(self, "Proje kaydet", "proje.shadow.json", "Shadow Portrait (*.shadow.json)")
        if f:
            self.params().save(f)

    def closeEvent(self, e):
        if self.thread is not None:
            self.thread.quit()
            self.thread.wait()
        e.accept()


_app = None


def application():
    """Tek QApplication; süreç boyunca modülde tutulur."""
    global _app
    _app = QApplication.instance() or QApplication(sys.argv[:1])
    return _app


def run():
    app = application()
    app.setStyleSheet(CSS)
    w = Main()
    w.show()
    code = app.exec()
    shiboken6.delete(w)     # silmeyi çöp toplayıcıya bırakmak kapanışta çökmeye yol açıyor
    return code
