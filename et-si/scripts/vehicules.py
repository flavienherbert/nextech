"""GLB d'origine -> public/modeles/<nom>.glb : mètres, avant vers +x, roues à y=0, un maillage par matière (peinture, vitre, autre)."""
import sys, numpy as np, trimesh, colorsys
from PIL import Image
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
src, out = sys.argv[1], sys.argv[2]
# fichier, longueur réelle (m), axe long, avant inversé, hauteur max conservée (fraction)
V = {"citadine": ("25c6874d", 2.70, "x", False, 1), "monospace": ("237d7241", 5.14, "x", False, 1), "fourgon": ("98d85b40", 5.14, "x", False, 1)}
for nom, (f, long, axe, inv, hmax) in V.items():
    s = trimesh.load(f"{src}/{f}.glb"); g = {}
    for m in s.dump():
        mat = m.visual.material; n = (mat.name or "x").lower(); g.setdefault(n, []).append(m)
    tous = trimesh.util.concatenate([trimesh.Trimesh(m.vertices, m.faces, process=False) for l in g.values() for m in l])
    b = tous.bounds; ymax = b[0][1]+(b[1][1]-b[0][1])*hmax
    if hmax < 1:
        for l in g.values():
            for m in l: m.update_faces((m.vertices[m.faces][:, :, 1] < ymax).all(1)); m.remove_unreferenced_vertices()
        b = np.array([np.min([m.bounds[0] for l in g.values() for m in l if len(m.faces)], 0), np.max([m.bounds[1] for l in g.values() for m in l if len(m.faces)], 0)])
    R = np.eye(4)
    if axe == "z": R = trimesh.transformations.rotation_matrix(np.pi/2, [0, 1, 0])
    if inv: R = trimesh.transformations.rotation_matrix(np.pi, [0, 1, 0]) @ R
    k = long/(b[1]-b[0])[0 if axe == "x" else 2]; c = (b[0]+b[1])/2
    M = R @ np.diag([k, k, k, 1]) @ trimesh.transformations.translation_matrix([-c[0], -b[0][1], -c[2]])
    sc = trimesh.Scene()
    for n, l in g.items():
        m = trimesh.util.concatenate(l) if len(l) > 1 else l[0]
        m.apply_transform(M); mat = m.visual.material
        img = getattr(mat, "baseColorTexture", None); fac = getattr(mat, "baseColorFactor", None)
        genre = "peinture" if ("body" in n or nom != "citadine") else "vitre" if "glass" in n else "autre"
        print(nom, n, genre, len(m.faces), fac, img and img.size)
        pm = PBRMaterial(name=genre+"_"+n.split(" ")[0], baseColorTexture=img and img.convert("RGB"), baseColorFactor=None if img else ([255]*4 if genre == "peinture" else fac), metallicFactor=0.2, roughnessFactor=.4)
        uv = m.visual.uv if m.visual.uv is not None else np.zeros((len(m.vertices), 2))
        t = trimesh.Trimesh(m.vertices, m.faces, process=False, visual=TextureVisuals(uv=uv, material=pm)); sc.add_geometry(t, geom_name=pm.name, node_name=pm.name)
    print(nom, np.round(sc.bounds, 2).tolist()); sc.export(f"{out}/{nom}.glb")

# SUV : couleurs par sommet, allégé par quadriques
import fast_simplification
from scipy.spatial import cKDTree
s = trimesh.load(f"{src}/6f2f754c.glb"); Vs, Fs, Cs, n = [], [], [], 0
for nd in s.graph.nodes_geometry:
    T, g = s.graph[nd]; m = s.geometry[g].copy().apply_transform(T); c = getattr(m.visual, "vertex_attributes", {}).get("color")
    if c is None: c = np.full((len(m.vertices), 4), 40)
    c = np.asarray(c)[:, :3].astype(float); c = c/255 if c.max() > 1.5 else c
    m2 = trimesh.Trimesh(m.vertices, m.faces, process=False); u = trimesh.Trimesh(m.vertices, m.faces, process=True)
    v, f = fast_simplification.simplify(np.asarray(u.vertices, np.float32), np.asarray(u.faces, np.int32), target_count=max(150, int(len(u.faces)*.3)))
    q = trimesh.Trimesh(v, f, process=False); q.unmerge_vertices(); _, i = cKDTree(m.vertices).query(q.triangles_center); col = np.repeat(c[i], 3, 0)
    Vs.append(q.vertices); Fs.append(q.faces+n); Cs.append(col); n += len(q.vertices)
V_, F_, C_ = np.vstack(Vs), np.vstack(Fs), np.vstack(Cs); lo, hi = V_.min(0), V_.max(0); k = 4.58/(hi[2]-lo[2])
V_ = (V_-[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2])*k; V_ = np.c_[V_[:, 2], V_[:, 1], -V_[:, 0]]
u, ct = np.unique(C_.round(1), axis=0, return_counts=True); print("suv", len(F_), [(a.tolist(), int(b)) for a, b in zip(u, ct)][:12])
C_ = np.clip(C_/max(.3, np.percentile(C_.max(1), 92))*.95, 0, 1)
T_ = V_[F_].mean(1); L_ = C_[F_].mean((1, 2)); sat = np.ptp(C_[F_].mean(1), axis=1)
roue = (np.minimum(abs(T_[:, 0]-1.33), abs(T_[:, 0]+1.33))**2+(T_[:, 1]-.36)**2 < .40**2) & (abs(T_[:, 2]) > .6)
peint = (L_ > .5) & (sat < .12) & ~roue; vitre = (L_ < .36) & (T_[:, 1] > .95) & ~roue; print("peinture", peint.sum(), "vitre", vitre.sum(), "roue", roue.sum())
C_ = np.where(C_ < .65, C_*.12, C_*.7); sc = trimesh.Scene()
for nom_, s_ in (("peinture_suv", peint), ("vitre_suv", vitre), ("autre_suv", ~peint & ~vitre)):
    m = trimesh.Trimesh(V_, F_[s_], process=False); c_ = C_ if nom_ != "peinture_suv" else np.ones_like(C_)
    m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[c_*255, np.full(len(C_), 255)].astype(np.uint8)); m.remove_unreferenced_vertices(); sc.add_geometry(m, geom_name=nom_, node_name=nom_); print(np.round(sc.bounds, 2).tolist()); sc.export(f"{out}/suv.glb")
