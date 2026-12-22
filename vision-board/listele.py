"""tasarimlar/<Kategori>/ içindeki PNG, JPG, WEBP dosyalarından liste.js üretir.
Kullanım: python3 listele.py   (gerekli: pip install pillow)"""
import json, pathlib
from PIL import Image
K = pathlib.Path(__file__).parent / 'tasarimlar'
out = []
for f in sorted(K.glob('*/*')):
    if f.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
        w, h = Image.open(f).size
        out.append(dict(ad=f.stem.replace('-', ' '), kategori=f.parent.name, dosya=f'{f.parent.name}/{f.name}', oran=round(h / w, 4)))
(K / 'liste.js').write_text('window.TASARIMLAR = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
print(len(out), 'tasarım listelendi')
