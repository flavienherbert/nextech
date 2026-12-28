"""Monte le dialogue : une réplique = un fichier. Coupe les silences trop longs, égalise les voix, place les pauses de jeu,
cale chaque mot, mesure l'ouverture de la bouche à 30 i/s. -> sons/.dialogue.wav, public/voix-mensonge.mp3, timeline.json"""
import os; os.environ.setdefault("HF_HUB_OFFLINE", "1")
import difflib, json, re, subprocess, unicodedata, numpy as np
from scipy.io import wavfile; from faster_whisper import WhisperModel
SR = 48000; D = "sujets/le-mensonge/sons/repliques/"
# (fichier, personnage, pause avant en s, texte)
L = [("t01", "tom", 0, "Dans ma ville, quand tu mens, tu grandis. Un centimètre par personne qui te croit. Et si on découvre ton mensonge, tu redeviens petit."),
 ("t02", "tom", .22, "Ma prof fait deux mètres. Le vendeur de voitures, six. Et lui, c'est Max. Trente mètres. Il dit à tout le monde qu'il a sauvé Zoé de la rivière."),
 ("t03", "tom", .3, "Moi, c'est Tom. Le plus petit de la ville. J'étais là, ce jour-là. Et je sais que Max ment."),
 ("b1", "boulanger", .3, "Il arrive !"), ("t04", "tom", .35, "Le sol tremble. Les tuiles tombent."), ("m1", "max", .3, "À midi, je raconte tout à la télé !"),
 ("t05", "tom", .25, "Dix millions de personnes vont le croire."), ("z1", "zoe", .3, "Dix millions de centimètres... Tom, ça fait cent kilomètres !"), ("t06", "tom", .3, "Il va écraser la ville."),
 ("z2", "zoe", .4, "Moi, je me souviens de rien. Et toi, tu sais ce qui s'est passé ?"), ("t07", "tom", .75, "Oui. J'étais là."), ("z3", "zoe", .35, "Et t'as rien dit ?"),
 ("t08", "tom", .5, "Max m'a promis que je serais grand, moi aussi."), ("z4", "zoe", .65, "Alors viens. Tu vas dire la vérité à tout le monde."), ("t09", "tom", .25, "Il est midi moins cinq. On court !"),
 ("m2", "max", .8, "Salut, minus ! Dis-leur que je suis un héros."), ("t10", "tom", .35, "La lumière rouge s'allume. On est en direct."), ("z5", "zoe", .3, "Vas-y, Tom. Dis la vérité."),
 ("t11", "tom", .75, "C'est pas Max qui a sauvé Zoé. C'est moi !"), ("t12", "tom", .6, "Plus un bruit. Et tout le monde me croit. Max perd dix mètres. Puis vingt."), ("m3", "max", .2, "Non, non, non !"),
 ("t13", "tom", .3, "Il est plus petit que Zoé. Toute la place hurle de joie."), ("z6", "zoe", .7, "Merci, Tom. Attends... pourquoi tu grandis ?"),
 ("t14", "tom", .8, "Parce que moi aussi, j'ai menti. Personne n'a sauvé Zoé. Elle est sortie toute seule. Max et moi, on a juste regardé. Et dix millions de personnes viennent de me croire.")]
TON = {"tom": 1, "zoe": 1, "max": 1.25, "boulanger": 1}; VIT = {"tom": 1.08, "zoe": 1.06, "max": 1.06, "boulanger": 1.05}; MAXI = .30  # silence intérieur le plus long
norm = lambda s: re.sub(r"[^a-z0-9%]", "", unicodedata.normalize("NFD", s.lower().replace("œ", "oe")).encode("ascii", "ignore").decode())
import functools; W = functools.cache(lambda: WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4))
def lit(f, q):
    k = TON[q]; return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", D+f+".mp3", "-ac", "1", "-af", f"aresample={SR},asetrate={SR*k:.0f},aresample={SR},atempo={VIT[q]/k:.4f},highpass=f=80", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
def serre(x):  # silences ramenés à MAXI, bords coupés
    n = 480; e = np.sqrt((x[:len(x)//n*n].reshape(-1, n)**2).mean(1)); v = e > e.max()*.018; i = np.flatnonzero(v); a, b = max(0, i[0]-3), min(len(v), i[-1]+8); out = []; k = a
    while k < b:
        if v[k]: out.append(x[k*n:(k+1)*n]); k += 1; continue
        j = k
        while j < b and not v[j]: j += 1
        s = x[k*n:j*n]; g = int(MAXI*SR)
        if len(s) > g: h = g//2; f = np.linspace(1, 0, 240); s1, s2 = s[:h].copy(), s[-h:].copy(); s1[-240:] *= f; s2[:240] *= f[::-1]; s = np.concatenate([s1, s2])
        out.append(s); k = j
    y = np.concatenate(out); y[:240] *= np.linspace(0, 1, 240); y[-960:] *= np.linspace(1, 0, 960); act = np.sqrt((y**2)); r = np.sqrt((y[act > act.max()*.05]**2).mean()); return y*(.16/r)
def cale(x, mots, indice):
    from scipy.signal import resample_poly
    import hashlib, pathlib; ch = pathlib.Path("/tmp/claude-0/s/933454259553/scratchpad/ecoutes"); ch.mkdir(exist_ok=True); c = ch/(hashlib.md5(x.tobytes()).hexdigest()+".json")
    if not c.exists():
        seg, _ = W().transcribe(np.concatenate([np.zeros(3200), resample_poly(x, 1, 3)]).astype(np.float32), language="fr", word_timestamps=True, beam_size=5, condition_on_previous_text=False, initial_prompt="Tom, Zoé, Max.")
        g = []
        for s in seg:
            for k in s.words:
                if g and not k.word.startswith(" "): g[-1][0] += k.word; g[-1][2] = k.end
                else: g.append([k.word, k.start, k.end])
        c.write_text(json.dumps(g))
    w = [(norm(a), b-.2, e-.2) for a, b, e in json.loads(c.read_text())]; a = [norm(m["t"]) for m in mots]; d = len(x)/SR; dit = " ".join(k[0] for k in w)
    for t, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, [k[0] for k in w], autojunk=False).get_opcodes():
        if t == "equal":
            for k in range(i2-i1): mots[i1+k].update(d=w[j1+k][1], f=w[j1+k][2], ok=1)
        elif i2 > i1:
            p = mots[i1-1].get("f", 0) if i1 else 0; s, e = (w[j1][1], w[j2-1][2]) if j2 > j1 else (p, w[j1][1] if j1 < len(w) else d); c = s; tot = sum(len(a[k])+1 for k in range(i1, i2))
            for k in range(i1, i2): z = c+(e-s)*(len(a[k])+1)/tot; mots[k].update(d=c, f=z, ok=0); c = z
    # un mot ne commence ni ne finit dans un silence
    n = 480; e = np.sqrt((x[:len(x)//n*n].reshape(-1, n)**2).mean(1)); v = e > e.max()*.03; k = 0
    while k < len(v):
        j = k
        while j < len(v) and not v[j]: j += 1
        if j-k >= 9 and k and j < len(v):
            s, z = k*.01, j*.01; c = [q for q in range(1, len(mots)) if s-.35 < (mots[q-1]["f"]+mots[q]["d"])/2 < z+.3]
            if c: q = min(c, key=lambda q: (not re.search(r"[.,?!]$", mots[q-1]["t"]), abs(mots[q]["d"]-z))); mots[q]["d"] = z; mots[q]["f"] = max(mots[q]["f"], z+.08); mots[q-1]["f"] = max(mots[q-1]["d"]+.05, s+.04)
        k = max(j, k+1)
    mots[0]["d"] = max(0, min(mots[0]["d"], .05)); mots[-1]["f"] = d-.03
    for q in range(1, len(mots)): mots[q]["d"] = max(mots[q]["d"], mots[q-1]["d"]+.05)
    return dit
P, M, REP, S = [], [], [], [np.zeros(int(.12*SR))]; t = .12
for f, q, pause, txt in L:
    if pause: S.append(np.zeros(int(pause*SR))); t += int(pause*SR)/SR
    x = serre(lit(f, q)); mots = []
    for ph in re.split(r"(?<=[.?!])\s+", txt):
        P.append(ph)
        for m in ph.split():
            if re.fullmatch(r"[?!]", m): mots[-1]["t"] += "\u00a0"+m
            else: mots.append({"t": m, "p": len(P)-1, "q": q})
    dit = cale(x, mots, txt); ko = [m["t"] for m in mots if not m["ok"]]; print(f"{f:4}{q:10}{t:6.2f} {len(x)/SR:5.2f}s {'  ??? '+str(ko)+' entendu : '+dit if ko else ''}")
    for m in mots: m["d"] = round(m["d"]+t, 3); m["f"] = round(m["f"]+t, 3); M.append(m)
    REP.append({"q": q, "d": round(t, 3), "f": round(t+len(x)/SR, 3), "p": mots[0]["p"]}); S.append(x); t += len(x)/SR
S.append(np.zeros(int(3.0*SR))); z = np.concatenate(S); dur = len(z)/SR
# bouche : 0 fermée, 1 entrouverte, 2 ouverte, 3 ronde (énergie + part de graves)
n = SR//30; B = []; 
for i in range(int(dur*30)):
    w = z[max(0, i*n-n//2):i*n+n+n//2]; e = float(np.sqrt((w**2).mean())); F = abs(np.fft.rfft(w*np.hanning(len(w))))**2; h = np.fft.rfftfreq(len(w), 1/SR); g = F[(h > 1200) & (h < 4000)].sum()/max(1e-9, F[(h > 150) & (h < 4000)].sum())
    B.append(0 if e < .022 else 1 if e < .075 else 3 if g < .05 else 2)
json.dump({"duree": dur, "phrases": P, "repliques": REP, "mots": M, "bouche": "".join(map(str, B))}, open("sujets/le-mensonge/timeline.json", "w"), ensure_ascii=False, indent=0)
wavfile.write("sujets/le-mensonge/sons/.dialogue.wav", SR, (z/abs(z).max()*.9).astype(np.float32)); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "sujets/le-mensonge/sons/.dialogue.wav", "-b:a", "192k", "public/voix-mensonge.mp3"], check=True)
print("durée", round(dur, 2)); print(" | ".join(f"{i}:{next(m['d'] for m in M if m['p'] == i):.2f}" for i in range(len(P))))
