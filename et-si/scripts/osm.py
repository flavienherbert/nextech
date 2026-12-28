"""Réponse Overpass (JSON) -> src/donnees/ville.json : emprises en mètres. Usage : osm.py entree.json sortie.json lat lon"""
import json, math, sys
src, dst, la0, lo0 = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
kx, kz = 111320*math.cos(math.radians(la0)), 110574
d = json.load(open(src)); out = []
def num(s):
    try: return float(str(s).replace("m", "").replace(",", ".").strip())
    except ValueError: return None
for e in d["elements"]:
    t = e.get("tags", {})
    if e["type"] != "way" or not ("building" in t or "building:part" in t) or t.get("location") == "underground": continue
    if e["id"] == 5013364: continue  # contour de la tour Eiffel : ses parties sont décrites à part
    h, src_h = num(t.get("height")), "osm"
    if h is None and num(t.get("building:levels")): h, src_h = num(t["building:levels"])*3.1+3, "etages"
    if h is None: h, src_h = 18, "defaut"
    p = [[round((g["lon"]-lo0)*kx, 2), round(-(g["lat"]-la0)*kz, 2)] for g in e["geometry"]][:-1]
    if len(p) < 3: continue
    out.append({"id": e["id"], "h": h, "b": num(t.get("min_height")) or 0, "s": src_h, "acier": t.get("building:material") == "steel", "p": p})
json.dump({"source": "© OpenStreetMap contributors (ODbL)", "date": d["osm3s"]["timestamp_osm_base"], "batiments": out}, open(dst, "w"), separators=(",", ":"))
print(len(out), {k: sum(b["s"] == k for b in out) for k in ("osm", "etages", "defaut")})
