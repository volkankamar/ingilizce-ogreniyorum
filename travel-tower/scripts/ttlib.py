"""Travel Tower betiklerinin ortak yardımcıları."""
import os, re, shutil, subprocess, tempfile
import numpy as np, trimesh, manifold3d as m3
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCAD = os.path.join(ROOT, "scad", "main.scad")
OPENSCAD = os.environ.get("OPENSCAD", "openscad")
COUNTRIES = "bosnia turkiye italy france greece croatia montenegro japan spain germany".split()
DUMP = "R_door_o relief_height panel_z0 drawer_travel pitch z_deck bushing_flange z_cap groove_depth z_cap_top R_out pocket_h rotor_h frame_front core_len z_base drawer_h latch_bite trim_w".split()

def scad(part, out, **defs):
    """main.scad'den tek parça üretir; uyarı/hata varsa durur."""
    args = [OPENSCAD, "-o", out, "-D", f'part="{part}"']
    for k, v in defs.items():
        v = f'"{v}"' if isinstance(v, str) else str(v).lower() if isinstance(v, bool) else str(v)
        args += ["-D", f"{k}={v}"]
    r = subprocess.run(args + [SCAD], capture_output=True, text=True)
    bad = [l for l in r.stderr.splitlines() if re.search("WARNING|ERROR", l)]
    if r.returncode or bad:
        raise RuntimeError(f"{part}: rc={r.returncode} " + " | ".join(bad[:4]))
    return r.stderr

def params(**defs):
    with tempfile.TemporaryDirectory() as d:
        e = scad("dump", os.path.join(d, "x.stl"), **defs)
    vals = eval(re.search(r"TT = (\[.*?\])", e).group(1))
    return dict(zip(DUMP, vals))

def load(path):
    m = trimesh.load(path, process=True)
    return m

def to_m(mesh):
    M = m3.Manifold(m3.Mesh(np.asarray(mesh.vertices, np.float32), np.asarray(mesh.faces, np.uint32)))
    if M.status() != m3.Error.NoError: raise RuntimeError(f"manifold değil: {M.status()}")
    return M

def to_t(M):
    g = M.to_mesh(); return trimesh.Trimesh(g.vert_properties[:, :3], g.tri_verts, process=True)

def wrap(M, r0, r1, z0, R_ref, step=2.0):
    """z=0..1 kalınlıklı (u,v) levhasını r0..r1 yarıçapına sarar (parameters.scad wrap() ile aynı geometri)."""
    du = R_ref*np.radians(step); lo, *_ = M.bounding_box(); hi = M.bounding_box()[3]
    out = []
    for i in range(int(np.floor(lo/du))-1, int(np.ceil(hi/du))+2):
        s = M.trim_by_plane((1, 0, 0), (i-.5)*du).trim_by_plane((-1, 0, 0), -(i+.5)*du)
        if s.is_empty(): continue
        def f(P):
            P = np.asarray(P); a = P[:, 0]/R_ref; r = r0+(r1-r0)*P[:, 2]
            return np.stack([r*np.sin(a), -r*np.cos(a), P[:, 1]+z0], 1)
        out.append(s.warp_batch(f))
    return m3.Manifold.batch_boolean(out, m3.OpType.Add)
