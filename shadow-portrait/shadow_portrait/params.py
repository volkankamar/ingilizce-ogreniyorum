"""Tüm tasarım parametreleri (mm). JSON olarak kaydedilip yeniden açılabilir."""
from __future__ import annotations
import json
from dataclasses import asdict, dataclass, field, fields


@dataclass
class Params:
    # --- görüntü ---
    mode: str = "nokta"            # nokta | cizgi | siyahbeyaz | siluet
    remove_bg: bool = True
    background: float = 0.95       # arka plan tonu (0 siyah - 1 beyaz)
    contrast: float = 1.1
    brightness: float = 0.0
    detail: float = 0.5            # 0-1 yerel kontrast + keskinleştirme
    threshold: float = 0.5
    face_tone: float = 0.74        # her yüzün ortanca tonu buna çekilir (0: kapalı)
    gamma: float = 1.8             # hedef ton -> ışık geçirgenliği üssü
    layout: str = "tek"            # tek | kolaj (yüzler ayrı ayrı büyütülür)
    zoom: float = 1.0
    shift_x: float = 0.0           # pencere genişliğinin oranı
    shift_y: float = 0.0
    # elle işaretlenen yüzler: [merkez x, merkez y, genişlik], fotoğraf en/boyuna oranla
    faces: list = field(default_factory=list)
    # --- heykel ---
    form: str = "spiral"
    width: float = 150.0
    total_height: float = 220.0
    thickness: float = 2.4
    relief: float = 1.0            # derinlik (kıvrım) çarpanı
    base_width: float = 150.0
    base_depth: float = 120.0
    base_height: float = 30.0
    # --- delik deseni ---
    pitch: float = 2.4
    rib: float = 0.8               # delikler arası en ince duvar
    min_hole: float = 0.9
    # --- optik ---
    light_distance: float = 220.0  # LED açıklığı -> heykel nominal düzlemi (y=0)
    light_height: float = 110.0
    riser: float = 150.0          # heykelin altına konan altlık (kutu/raf) yüksekliği, ayrı parça
    light_x: float = 0.0
    source_diameter: float = 3.5   # açıklık (aperture) çapı
    wall_distance: float = 500.0   # heykel -> duvar
    lumens: float = 40.0           # açıklıktan çıkan akı (varsayım, ölçülmeli)
    ambient_lux: float = 1.0       # duvardaki ortam ışığı
    snoot: bool = True
    compensate: bool = True        # cos^4 kararmasını delik boyutuyla dengele
    # --- baskı ---
    material: str = "PLA"
    layer: float = 0.16
    clearance: float = 0.2         # geçme payı (taraf başına)
    hole_shrink: float = 0.10      # beklenen delik daralması (taraf başına, varsayım)
    bed: float = 270.0

    @property
    def magnification(self) -> float:
        return (self.light_distance + self.wall_distance) / self.light_distance

    @property
    def object_blur(self) -> float:
        """Yarı gölgenin heykel düzlemindeki karşılığı: s(1-1/M)."""
        return self.source_diameter * (1 - 1 / self.magnification)

    @property
    def wall_blur(self) -> float:
        return self.source_diameter * (self.magnification - 1)

    @property
    def source(self):
        return (self.light_x, -self.light_distance, self.light_height)

    def save(self, path):
        with open(path, "w", encoding="utf-8") as f:
            json.dump(asdict(self), f, indent=2, ensure_ascii=False)

    @classmethod
    def load(cls, path):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        known = {f.name for f in fields(cls)}
        unknown = set(d) - known
        if unknown:
            raise ValueError(f"Bilinmeyen parametre: {sorted(unknown)}")
        return cls(**d)

    def problems(self) -> list[str]:
        """Geometri kurulmadan yakalanabilen hatalar."""
        e = []
        if self.pitch - self.rib < self.min_hole:
            e.append("Delik adımı çok küçük: adım - duvar, en küçük delikten az.")
        if self.rib < 0.6:
            e.append("Delikler arası duvar 0,6 mm altında; 0,4 mm nozulla güvenilir değil.")
        if self.thickness < 1.2:
            e.append("Panel kalınlığı 1,2 mm altında; ışık sızdırır ve kırılgandır.")
        if self.total_height - self.base_height < 80:
            e.append("Heykel yüksekliği (toplam - taban) en az 80 mm olmalı.")
        if self.total_height - self.base_height + 14 > self.bed or self.width > self.bed:
            e.append(f"Panel {self.bed:.0f} mm baskı hacmine sığmıyor.")
        if self.width < 90 or self.width > self.base_width * 1.35:
            e.append("Heykel genişliği 90 mm ile taban genişliğinin 1,35 katı arasında olmalı.")
        if self.base_width < 130 or self.base_depth < 100 or not 28 <= self.base_height <= 60:
            e.append("Taban en az 130 x 100 mm, yüksekliği 28-60 mm olmalı.")
        if not self.base_depth - 32 + 20 <= self.light_distance <= 245:
            e.append(f"LED uzaklığı {self.base_depth - 12:.0f}-245 mm aralığında olmalı.")
        if not self.base_height + 20 <= self.light_height <= self.total_height:
            e.append("LED yüksekliği taban üstü +20 mm ile toplam yükseklik arasında olmalı.")
        if abs(self.light_x) > 1e-6:
            e.append("Kol heykelin ekseninde: üretim için LED yanal konumu 0 olmalı "
                     "(yanal kayma yalnız hassasiyet analizinde kullanılır).")
        if self.wall_distance < 100:
            e.append("Duvar uzaklığı en az 100 mm olmalı.")
        if not 0.3 <= self.source_diameter <= 8:
            e.append("Işık açıklığı 0,3-8 mm aralığında olmalı.")
        return e
