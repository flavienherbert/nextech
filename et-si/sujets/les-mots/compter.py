"""Compteur de Zoé : baisse d'un mot à chaque mot dit par Zoé ou par Tom. Les lignes « > n » sont les valeurs attendues."""
import re
n = None; tot = {}; L = open("script.txt", encoding="utf8").read().splitlines(); mots = lambda s: [m for m in s.split() if re.search(r"\w", m)]
for l in L:
    if l[0] == ">": v = int(l[1:]); print("   attendu", v, "| compteur", n); n = v if n is None else n; continue
    q, t = l.split(" : ", 1); k = len(mots(t)); tot[q] = tot.get(q, 0) + k
    if n is not None and q in ("TOM", "ZOE"): n -= k
    print(f"{n} {q} {k}")
print(tot, sum(tot.values()), "mots")
