"""OSM + volumes bâtis de Paris -> public/ville/sol.glb (sols disjoints) et src/donnees/ville.json (bâtiments, arbres, rues).
Usage : quartier.py dossier_sources lat lon"""
import json, math, sys, os, collections
import numpy as np, trimesh, mapbox_earcut as earcut
from shapely.geometry import shape, Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, polygonize, linemerge
from shapely.strtree import STRtree
D, la0, lo0 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
kx, kz = 111320*math.cos(math.radians(la0)), 110574
X = lambda lon, lat: ((lon-lo0)*kx, -(lat-la0)*kz)
J = lambda n: json.load(open(f"{D}/{n}"))["elements"]
pts = lambda g: [X(p["lon"], p["lat"]) for p in g]
zone = box(-790, -640, 890, 740)
def num(s):
    try: return float(str(s).replace("m", "").replace(",", ".").strip())
    except ValueError: return None
def surfaces(els, f):
    out = []
    for e in els:
        if not f(e.get("tags", {})): continue
        if e["type"] == "way" and len(e["geometry"]) > 3: out.append(Polygon(pts(e["geometry"])).buffer(0))
        elif e["type"] == "relation":
            r = {k: [LineString(pts(m["geometry"])) for m in e["members"] if m.get("role") == k and m.get("geometry")] for k in ("outer", "inner")}
            ext = unary_union(list(polygonize(unary_union(r["outer"])))) if r["outer"] else Polygon()
            inn = unary_union(list(polygonize(unary_union(r["inner"])))) if r["inner"] else Polygon()
            out.append(ext.difference(inn).buffer(0))
    return unary_union([o for o in out if not o.is_empty])
# --- bâtiments
et = []
for f in json.load(open(f"{D}/paris.geojson"))["features"]:
    n = f["properties"].get("l_plan_h") or ""
    if f["geometry"] and n.startswith("R+"):
        try: et.append((shape(f["geometry"]), int(n[2:])))
        except ValueError: pass
pg = [Polygon([X(*c) for c in (g.exterior if g.geom_type == "Polygon" else g.geoms[0].exterior).coords]).buffer(0) for g, _ in et]
arbre = STRtree(pg)
bat, polys, cpt = [], [], collections.Counter()
for e in J("g_bat.json"):
    t = e.get("tags", {})
    if e["type"] != "way" or t.get("location") == "underground" or (num(t.get("layer")) or 0) < 0 or e["id"] == 5013364: continue
    if t.get("building:material") == "steel" or "Eiffel" in t.get("name", ""): continue
    p = Polygon(pts(e["geometry"])).buffer(0) if len(e["geometry"]) > 3 else None
    if p is None or p.is_empty or p.geom_type != "Polygon" or p.area < 12 or not zone.contains(p.centroid) or p.centroid.distance(Point(0, 0)) < 95: continue
    h, s = num(t.get("height")), "osm"
    if h is None and num(t.get("building:levels")): h, s = num(t["building:levels"])*3.1+3, "etages_osm"
    if h is None:
        c = [(p.intersection(pg[k]).area, et[k][1]) for k in arbre.query(p)]
        c = [x for x in c if x[0] > 5]
        if c: h, s = sum(a*(n+1) for a, n in c)/sum(a for a, _ in c)*3.1+1.5, "paris"
    if h is None: h, s = 9 if p.area < 60 else 18, "defaut"
    cpt[s] += 1
    p = p.simplify(0.25); q = list(p.exterior.coords)[:-1]
    if not Polygon(q).exterior.is_ccw: q = q[::-1]
    bat.append({"id": e["id"], "h": round(h, 1), "b": num(t.get("min_height")) or 0, "p": [[round(a, 2), round(b, 2)] for a, b in q]}); polys.append(p)
print("bâtiments", len(bat), dict(cpt))
B = unary_union(polys).buffer(0)
from shapely.prepared import prep
Bp = prep(B)
for b in bat:
    q = b["p"]; f = ""
    for i, a in enumerate(q):
        c = q[(i+1) % len(q)]; l = math.hypot(c[0]-a[0], c[1]-a[1]) or 1; nx, nz = (c[1]-a[1])/l, -(c[0]-a[0])/l
        f += "0" if any(Bp.contains(Point(a[0]+(c[0]-a[0])*k+s*nx*1.2, a[1]+(c[1]-a[1])*k+s*nz*1.2)) for k in (.5,) for s in (1,)) else "1"
    b["f"] = f
# --- sols
eau = surfaces(J("g_eau.json"), lambda t: "Seine" in t.get("name", "") or t.get("water") == "river").intersection(zone)
bassin = surfaces(J("g_eau.json"), lambda t: t.get("water") != "river" and "Seine" not in t.get("name", "")).intersection(zone).difference(eau)
L = {"primary": 15, "secondary": 13, "tertiary": 10, "residential": 8.5, "unclassified": 8, "living_street": 7, "primary_link": 7, "secondary_link": 7, "trunk": 14}
rues, ponts, noms = [], [], collections.defaultdict(list)
for e in J("g_rue.json"):
    t = e.get("tags", {}); w = L.get(t.get("highway"))
    if e["type"] != "way" or len(e["geometry"]) < 2: continue
    l = LineString(pts(e["geometry"]))
    if t.get("name"): noms[t["name"]].append(l)
    if t.get("tunnel") in ("yes", "covered") or (num(t.get("layer")) or 0) < 0: continue
    if t.get("bridge") == "yes" and l.intersects(eau):
        ponts.append({"nom": t.get("name"), "l": 12 if w else 5, "p": [list(map(lambda v: round(v, 2), c)) for c in l.coords]})
    if w: rues.append((l, num(t.get("width")) or w))
R = unary_union([l.buffer(w/2, cap_style=2, join_style=1) for l, w in rues] + [l.interpolate(0).buffer(w/2) for l, w in rues] + [l.interpolate(l.length).buffer(w/2) for l, w in rues]).intersection(zone).difference(B)
tablier = unary_union([l.buffer(17 if "Iéna" in (n or "") else 9, cap_style=2) for n, ls in noms.items() if n and "Pont" in n for l in ls if l.intersects(eau)] or [Polygon()])
R_sol, R_pont = R.difference(eau), R.intersection(eau).intersection(tablier)
trott = zone.difference(eau).difference(R).difference(B)
herbe = surfaces(J("g_vert.json"), lambda t: t.get("landuse") in ("grass", "flowerbed") or t.get("natural") in ("scrub", "wood") or t.get("leisure") == "pitch").intersection(trott).buffer(-.05)
sable = surfaces(J("g_vert.json"), lambda t: t.get("leisure") in ("park", "garden")).intersection(trott).difference(herbe)
trott = trott.difference(herbe).difference(sable).difference(bassin)
sc = trimesh.Scene()
def poly(g): return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > .3]
def plat(nom, g, y):
    V, F, n = [], [], 0
    for p in poly(g.simplify(.06)):
        an = [np.array(r.coords)[:-1] for r in (p.exterior, *p.interiors)]; v = np.vstack(an)
        i = earcut.triangulate_float64(v, np.cumsum([len(a) for a in an]).astype(np.uint32)).reshape(-1, 3)
        a, b, c = v[i[:, 0]], v[i[:, 1]], v[i[:, 2]]
        s = (b[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1])-(b[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0]) > 0
        i[s] = i[s][:, ::-1]
        V.append(np.c_[v[:, 0], np.full(len(v), y), v[:, 1]]); F.append(i+n); n += len(v)
    m = trimesh.Trimesh(np.vstack(V), np.vstack(F), process=False); sc.add_geometry(m, geom_name=nom, node_name=nom); print(nom, len(m.faces))
def mur(nom, g, y0, y1):
    V, F, n = [], [], 0
    for p in poly(g):
        for r in (p.exterior, *p.interiors):
            c = np.array(r.coords)
            for a, b in zip(c[:-1], c[1:]):
                V += [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]; F += [[n, n+1, n+2], [n, n+2, n+3]]; n += 4
    m = trimesh.Trimesh(np.array(V), np.array(F), process=False); sc.add_geometry(m, geom_name=nom, node_name=nom); print(nom, len(m.faces))
plat("chaussee", R_sol, 0); plat("trottoir", trott, .14); plat("herbe", herbe, .17); plat("allee", sable, .14); plat("eau", eau, -7.5)
if not bassin.is_empty: plat("bassin", bassin, .1)
mur("bordure", R_sol.simplify(.06), 0, .14); mur("quai", eau, -9, 1.0)
if not tablier.is_empty: plat("pont", tablier.intersection(eau.buffer(3)), .1)
os.makedirs("public/ville", exist_ok=True); sc.export("public/ville/sol.glb")
ok = trott.union(sable).union(herbe)
A = [X(e["lon"], e["lat"]) for e in J("g_vert.json") if e["type"] == "node"]
A = [[round(a, 1), round(b, 1)] for a, b in A if zone.contains(Point(a, b)) and ok.contains(Point(a, b)) and B.distance(Point(a, b)) > 1.5 and math.hypot(a, b) > 70]
axes = [[round(c, 2) for q in l.coords for c in q] + [w] for l, w in rues if w >= 8]
json.dump({"source": "© OpenStreetMap contributors (ODbL) ; hauteurs manquantes : Ville de Paris, volumes bâtis (ODbL)", "batiments": bat, "arbres": A, "ponts": ponts, "axes": axes}, open("src/donnees/ville.json", "w"), separators=(",", ":"))
print("arbres", len(A), "ponts", [(p["nom"], p["p"][0], p["p"][-1]) for p in ponts][:8], "eau", eau.bounds)
for n in ("Rue de Monttessuy", "Avenue de la Bourdonnais", "Rue de l'Université", "Avenue Rapp", "Quai Branly", "Pont d'Iéna"):
    for l in noms.get(n, []): print(n, [tuple(round(v) for v in c) for c in l.coords][:6], round(l.length))
