#!/usr/bin/env python3
"""A4 fotoğraf kesim şablonu (PDF + SVG, gerçek ölçü). %100 ölçekle yazdırın."""
import os, sys, matplotlib; matplotlib.use("pdf")
import matplotlib.pyplot as plt
W, H = (float(sys.argv[1]), float(sys.argv[2])) if len(sys.argv) > 2 else (45, 30)
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "fotograf_kesim_sablonu")
f = plt.figure(figsize=(210/25.4, 297/25.4)); a = f.add_axes([0, 0, 1, 1]); a.set_xlim(0, 210); a.set_ylim(0, 297); a.axis("off")
a.text(105, 282, "TRAVEL TOWER – Fotoğraf Kesim Şablonu", ha="center", size=14, weight="bold")
a.text(105, 275, f"%100 (gerçek boyut) yazdırın. Kesim: {W:g} × {H:g} mm (düz çizgi), çerçevede görünen alan: {W-3:g} × {H-3:g} mm (kesikli)", ha="center", size=8)
gx, gy = 8, 9; nx = int((190+gx)//(W+gx)); ny = min(6, int((215+gy)//(H+gy))); x0 = (210-nx*W-(nx-1)*gx)/2; k = 0
for j in range(ny):
    for i in range(nx):
        x, y = x0+i*(W+gx), 262-H-j*(H+gy); k += 1
        a.add_patch(plt.Rectangle((x, y), W, H, fill=False, lw=.6)); a.add_patch(plt.Rectangle((x+1.5, y+1.5), W-3, H-3, fill=False, lw=.4, ls="--", ec="gray"))
        a.text(x+W/2, y+H/2, f"{(k-1)//6+1}. set / {(k-1)%6+1}", ha="center", va="center", size=8, color="gray")
a.plot([55, 155], [22, 22], "k", lw=.8)
for t in range(0, 101, 10): a.plot([55+t]*2, [20, 24], "k", lw=.8)
a.text(105, 14, "Ölçek denetimi: bu çizgi cetvelle tam 100 mm ölçülmelidir", ha="center", size=8)
f.savefig(OUT+".pdf"); f.savefig(OUT+".svg")
