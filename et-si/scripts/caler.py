"""Cale chaque mot du script exact sur la voix. Usage : caler.py voix.mp3 voix.txt sortie.json
Texte affiché = script ; Whisper ne fournit que les horaires."""
import difflib, json, re, subprocess, sys, unicodedata
import numpy as np
from faster_whisper import WhisperModel
son, txt, out = sys.argv[1:4]
norm = lambda s: re.sub(r"[^a-z0-9%]", "", unicodedata.normalize("NFD", s.lower().replace("œ", "oe")).encode("ascii", "ignore").decode())
phrases, mots = [], []
for i, p in enumerate(re.split(r"(?<=[.?!])\s+", open(txt, encoding="utf8").read().strip())):
    phrases.append(p)
    for m in p.split():
        if re.fullmatch(r"[?!:;%][.,]?", m) and mots: mots[-1]["t"] += "\u00a0" + m
        else: mots.append({"t": m, "p": i})
pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", son, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
seg, info = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4).transcribe(
    pcm, language="fr", word_timestamps=True, beam_size=5, initial_prompt="Chiffres : 5 secondes, 18 centimètres, 12 mètres, 69 mètres, 18 %, 55 km/h.")
W = [w for s in seg for w in s.words]
a, b = [norm(m["t"]) for m in mots], [norm(w.word) for w in W]
for t, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if t == "equal":
        for k in range(i2 - i1): mots[i1+k].update(d=W[j1+k].start, f=W[j1+k].end, ok=1)
    elif t == "replace":
        d, f, n = W[j1].start, W[j2-1].end, sum(len(a[k]) + 1 for k in range(i1, i2)); c = d
        for k in range(i1, i2):
            e = c + (f - d) * (len(a[k]) + 1) / n; mots[k].update(d=c, f=e, ok=0); c = e
i = 0
while i < len(mots):  # mots absents de la transcription : interpolés entre voisins
    if "d" in mots[i]: i += 1; continue
    j = i
    while j < len(mots) and "d" not in mots[j]: j += 1
    d = mots[i-1]["f"] if i else 0; f = mots[j]["d"] if j < len(mots) else info.duration
    for k in range(i, j): mots[k].update(d=d+(f-d)*(k-i)/(j-i), f=d+(f-d)*(k-i+1)/(j-i), ok=0)
    i = j
# Recalage sur les silences réels : un mot ne commence pas pendant un silence et n'y déborde pas
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", son, "-af", "silencedetect=noise=-38dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
SI = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", log)), map(float, re.findall(r"silence_end: ([\d.]+)", log))))
for s, e in SI:
    c = [k for k in range(1, len(mots)) if s - .35 < (mots[k-1]["f"]+mots[k]["d"])/2 < e + .25]
    if not c: print("silence sans frontière de mots", s, e); continue
    k = min(c, key=lambda k: (not re.search(r"[.,?!:]$", mots[k-1]["t"]), abs(mots[k]["d"]-e)))
    mots[k]["d"] = min(e, mots[k]["f"]-.05) if mots[k]["f"] > e else e; mots[k]["f"] = max(mots[k]["f"], e+.08); mots[k-1]["f"] = max(mots[k-1]["d"]+.05, min(mots[k-1]["f"], s+.06))
for k in range(1, len(mots)): mots[k]["d"] = max(mots[k]["d"], mots[k-1]["d"]+.04)
for m in mots: m["d"], m["f"] = round(m["d"], 3), round(m["f"], 3)
json.dump({"duree": info.duration, "phrases": phrases, "mots": mots}, open(out, "w"), ensure_ascii=False, indent=0)
print("durée", info.duration, "mots", len(mots), "non reconnus", [m["t"] for m in mots if not m["ok"]])
for i, p in enumerate(phrases):
    g = [m for m in mots if m["p"] == i]; print(f'{i:2} {g[0]["d"]:6.2f} {g[-1]["f"]:6.2f} {p}')
