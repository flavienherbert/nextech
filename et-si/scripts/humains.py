"""Silhouettes humaines (1,75 m) par champ de distance -> public/modeles/humains.glb. Une pose = un maillage ; couleur rouge du sommet = zone
(0 peau, 1 cheveux, 2 haut, 3 bas, 4 chaussures)."""
import numpy as np, trimesh, sys, concurrent.futures as cf
from skimage.measure import marching_cubes
import fast_simplification
def rot(ax, d):
    a = np.radians(d); c, s = np.cos(a), np.sin(a)
    return np.array({"x": [[1,0,0],[0,c,-s],[0,s,c]], "y": [[c,0,s],[0,1,0],[-s,0,c]], "z": [[c,-s,0],[s,c,0],[0,0,1]]}[ax])
# Repère : avant = +x, haut = +y, droite = +z. Angles : hanche/épaule (avant +), écart latéral, genou, coude.
def corps(p, femme=False):
    P = []  # (a, b, ra, rb, zone, aplatissement, base)
    T = rot("z", -p.get("buste", 2)) @ rot("y", p.get("torsion", 0)); bassin = np.zeros(3)
    up = lambda v: bassin + T @ np.array(v, float)
    ep = .165 if femme else .19
    P += [(up([0,-.03,0]), up([0,.05,0]), .126 if not femme else .136, .124 if not femme else .128, 3, 1.32), (up([0,.07,0]), up([0,.14,0]), .128 if not femme else .126, .12 if not femme else .107, 2, 1.32), (up([0,.14,0]), up([.01,.40,0]), .118 if not femme else .105, .135 if not femme else .12, 2, 1.42)]
    P += [(up([0,.44,-ep+.03]), up([0,.44,ep-.03]), .062, .062, 2, 1), (up([0,.44,0]), up([.015,.55,0]), .052, .05, 0, 1)]
    tete = T @ rot("z", -p.get("tete", 0)); c = up([.02,.56,0])
    t = lambda v: c + tete @ np.array(v, float)
    P += [(t([.012,.045,0]), t([.018,.10,0]), .066, .083, 0, .9), (t([-.018,.10,0]), t([-.008,.135,0]), .088, .083, 1, .95)]
    if femme: P += [(t([-.05,.09,0]), t([-.07,-.10,0]), .07, .05, 1, 1.3)]
    if p.get("manteau"): P += [(up([0,.05,0]), up([-.01,-.30,0]), .14, .165, 2, 1.25)]
    for s, k in ((1, "d"), (-1, "g")):
        h, e, g = p.get("h"+k, 0), p.get("e"+k, 4), p.get("k"+k, 4)
        H = bassin+np.array([0,-.06, s*.085]); C = rot("x", -s*e) @ rot("z", h); G = H+C @ [0,-.42,0]; C2 = C @ rot("z", -g); A = G+C2 @ [0,-.41,0]
        P += [(H, G, .088, .06, 3, 1), (G, A, .06, .046, 3, 1)]
        F = C2 @ rot("z", p.get("p"+k, 0)); P += [(A+F @ [-.03,-.045,0], A+F @ [.15,-.055,0], .042, .034, 4, 1)]
        b, o, d = p.get("b"+k, 0), p.get("o"+k, 8), p.get("c"+k, 15)
        E = up([0,.435, s*ep]); B = T @ rot("x", -s*o) @ rot("z", b); K = E+B @ [0,-.29,0]; B2 = B @ rot("z", d); W = K+B2 @ [0,-.25,0]
        P += [(E, K, .056, .044, 2, 1), (K, W, .044, .034, 2, 1), (W, W+B2 @ [0,-.09,0], .034, .026, 0, 1)]
    return P
def maille(nom, p, femme):
    P = corps(p, femme); pts = np.array([q for x in P for q in x[:2]]); lo, hi = pts.min(0)-.2, pts.max(0)+.2; h = .0165
    ax = [np.arange(a, b, h) for a, b in zip(lo, hi)]; Q = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    def champ(Q):
        D = []
        for a, b, ra, rb, z, w in P:
            q, A, B = Q.copy(), a.copy(), b.copy()
            if w != 1: q = q*[1,1,1/w]; A = A*[1,1,1/w]; B = B*[1,1,1/w]
            ba = B-A; t = np.clip(((q-A)@ba)/(ba@ba), 0, 1); D.append(np.linalg.norm(q-A-t[..., None]*ba, axis=-1)-(ra+(rb-ra)*t))
        return np.stack(D, -1)
    D = champ(Q); k = 45.; F = -np.log(np.exp(-k*np.clip(D, -1, 1)).sum(-1))/k
    v, f, _, _ = marching_cubes(F, 0, spacing=(h,)*3); v = v+lo; f = f[:, ::-1]
    v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=5200)
    Z = np.array([x[4] for x in P])[champ(v).argmin(-1)]
    m = trimesh.Trimesh(v, f, process=False); trimesh.repair.fix_normals(m)
    m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[Z*50, Z*0, Z*0, Z*0+255].astype(np.uint8))
    return nom, m, float(v[:, 1].min())
import math
POSES = {}
for i in range(12):
    a = i/12*2*math.pi; s, c = math.sin(a), math.cos(a)
    q = {}
    for k, S, C in (("d", s, c), ("g", -s, -c)):
        q["h"+k] = 24*S+3; q["k"+k] = 6+46*max(0, C)**1.5+(8 if S > .3 else 0); q["p"+k] = 14*max(0, S)-16*max(0, -S)*(C < .2)
        q["b"+k] = -20*S; q["c"+k] = 22; q["o"+k] = 9
    POSES[f"marche{i:02}"] = q
POSES.update({
 "debout0": {}, "debout1": dict(hd=6, kd=10, bd=35, cd=95, od=12, bg=-4, tete=12),
 "debout2": dict(hg=5, kg=9, bd=20, cd=75, bg=20, cg=75, tete=-4), 
 "flotte0": dict(buste=-6, hd=28, kd=42, hg=8, kg=24, bd=40, od=62, cd=30, bg=22, og=70, cg=35, pd=-28, pg=-30, tete=-14),
 "flotte1": dict(buste=14, hd=-6, kd=36, hg=34, kg=58, bd=78, od=40, cd=22, bg=-20, og=55, cg=30, pd=-30, pg=-30, tete=10, torsion=14),
 "flotte2": dict(buste=-12, hd=16, kd=20, hg=-10, kg=30, bd=120, od=32, cd=18, bg=95, og=48, cg=26, pd=-34, pg=-34, tete=-20),
 "saut0": dict(buste=4, hd=30, kd=62, hg=-14, kg=40, bd=150, od=16, cd=14, bg=60, og=28, cg=40, pd=-35, pg=-38, tete=-18),
 "saut1": dict(buste=-4, hd=6, kd=14, hg=-8, kg=22, bd=165, od=20, cd=8, bg=155, og=24, cg=12, pd=-38, pg=-38, tete=-24),
 "chute0": dict(buste=22, hd=34, kd=60, hg=6, kg=48, bd=70, od=75, cd=30, bg=40, og=80, cg=25, pd=-20, pg=-24, tete=22),
 "accroupi": dict(buste=30, hd=80, kd=105, hg=70, kg=98, bd=50, od=30, cd=20, bg=45, og=30, cg=20, tete=-10)})
if __name__ == "__main__":
    J = [(n+s, p | ({"manteau": 1} if s == "f" else {}), s == "f") for n, p in POSES.items() for s in ("h", "f")]
    sc = trimesh.Scene()
    with cf.ProcessPoolExecutor(3) as ex:
        for nom, m, bas in ex.map(maille, *zip(*J)):
            m.apply_translation([0, -bas if not nom.startswith("flotte") else .93, 0]); sc.add_geometry(m, geom_name=nom, node_name=nom)
    sc.export(sys.argv[1]); print(len(J), "poses", sum(len(g.faces) for g in sc.geometry.values())//len(J), "faces", sc.bounds.round(2).tolist())
