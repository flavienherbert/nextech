"""Son de « Le mensonge » : voix + musique légère + bruitages synthétiques calés sur les phrases -> sons/mix.wav, sons/voix-seule.wav."""
import json, os, subprocess, sys, numpy as np
sys.path.insert(0, "scripts"); from synthe import *; import synthe
from scipy.io import wavfile
O = "sujets/le-mensonge/sons/"; os.makedirs(O, exist_ok=True); DUR = json.load(open("sujets/le-mensonge/timeline.json"))["duree"]; U = R.uniform
MOTS = json.load(open("sujets/le-mensonge/timeline.json"))["mots"]
def D(p, m=None): return next(x["d"] for x in MOTS if x["p"] == p and (m is None or m in x["t"].lower()))
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "public/voix-mensonge.mp3", "-ac", "1", "-ar", str(SR), "-af", "highpass=f=70", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float); v /= abs(v).max()
def fini(z, nom): wavfile.write(O+nom, SR, (z/abs(z).max()*.89).astype(np.float32))
piste = ouvrir(DUR); pose(v[:int(DUR*SR)], 0, .9); fini(piste.copy(), ".v.wav")
piste = ouvrir(DUR); fx = lambda x, t, g, p=0.: pose(x, max(0, t), g, p)
# --- petits sons
def note(f, d=.5, k=9): t = T(d); return norm((np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)*np.exp(-t*12)+.15*np.sin(6*np.pi*f*t)*np.exp(-t*20))*np.exp(-t*k)*np.minimum(1, t/.004))
def glisse(f0, f1, d, vib=0): t = T(d); f = f0*(f1/f0)**(t/d)*(1+vib*np.sin(2*np.pi*9*t)); return norm(fondu(np.sin(2*np.pi*np.cumsum(f)/SR), .01, .06))
pop = lambda: glisse(380, 1150, .09); boing = lambda: glisse(190, 95, .5, .09)*np.exp(-T(.5)*4)
tic = lambda f=2100: norm(np.sin(2*np.pi*f*T(.05))*np.exp(-T(.05)*110)+.4*bruit(.05)/3*np.exp(-T(.05)*200))
pas = lambda: norm(filtre(bruit(.09), 90, 900)*np.exp(-T(.09)*45))
plouf = lambda d=.9: norm(fondu(filtre(bruit(d), 350, 3200)*np.exp(-T(d)*4), .01, .1))
def foule(d, aigu=0): return norm(fondu(sum(filtre(bruit(d), f, f*1.35)*(1+.6*np.sin(2*np.pi*U(2, 6)*T(d)+U(0, 6))) for f in (420+aigu, 640+aigu, 950+aigu, 1400+aigu)), .15, min(.5, d*.3)))
def bravo(d): z = np.zeros(int(d*SR)); \
    [z.__setitem__(slice(i, i+len(c)), z[i:i+len(c)]+c*U(.3, 1)) for i in R.integers(0, len(z)-2400, int(d*70)) for c in [norm(filtre(bruit(.04), 900, 4200)*np.exp(-T(.04)*90))]]; return norm(z)
ding = lambda f=1320: note(f, 1.1, 4)
# --- musique : une couleur par émotion
hz = lambda n: 440*2**((n-69)/12)
def cordes(notes, d, f0=300, f1=1500):  # ensemble de cordes : dents de scie désaccordées, filtre qui s'ouvre
    t = T(d); z = sum((2*((hz(n)*k*t+U(0, 1)) % 1)-1)*(1+.12*np.sin(2*np.pi*U(4, 6)*t)) for n in notes for k in (.996, 1.0, 1.004))
    a, b = filtre(z, 60, f0), filtre(z, 60, f1); m = np.linspace(0, 1, len(t)); return norm(fondu(a*(1-m)+b*m, min(.4, d*.3), min(.6, d*.3)))
def coeur(a, b, d0=.82, d1=.6, g=.3):
    x = a
    while x < b: k = (x-a)/(b-a); fx(boum(.42, 74, 0), x, g*(.7+.5*k)); fx(boum(.36, 60, 0), x+.17, g*(.45+.3*k)); x += d0+(d1-d0)*k
def seisme(t, g): fx(boum(2.2, 54, .8), t, g); fx(fondu(filtre(bruit(1.4), 0, 160)/2*np.exp(-T(1.4)*2), .01, .3), t, g*.5)
fx(fondu(ville(DUR), .2, .5), 0, .02)
# --- la place : Max se penche, direct, aveu, chute
a = D(29, "court")+.5
fx(souffle(1.0, 80, 520, .7), a, .3); fx(glisse(92, 58, 1.1), a, .16); seisme(a+.95, .3); fx(cordes((33, 45, 48), D(32)-a, 180, 520), a, .15)
fx(foule(D(32)-a, -60), a, .025)
r = D(32, "rouge"); b_ = note(1175, .3, 5); fx(tic(1500), r-.05, .25); fx(b_, r, .14); fx(fondu(glisse(1850, 2100, .4), .1, .2), D(33)+.15, .02)
fx(cordes((45, 52, 57, 60), D(36)-.35-D(32), 260, 900), D(32), .085); coeur(D(33), D(37)-.1)
fx(boum(2.4, 50, .25), D(37), .6); fx(cordes((33, 45), 1.0, 700, 200), D(37), .12)      # « C'est moi ! »
fx(fondu(glisse(2600, 2500, 1.1), .3, .5), D(38)-.05, .012)                                  # silence qui siffle
fx(foule(1.0, 120), D(39, "croit"), .07); fx(cordes((57, 60, 64, 69), 1.2, 400, 1900), D(39, "croit")-.15, .10)
for p, m, k in ((40, "perd", .62), (41, "vingt", .85)): t = D(p, m); fx(glisse(620*k, 170*k, .42), t-.02, .22); fx(boum(1.2, 74-10*(k > .7), .6), t+.38, .36); fx(tole(.5)*.5, t+.3, .04)
for i, n in enumerate((69, 68, 65, 64, 62, 60, 57, 56)): fx(note(hz(n), .3, 11), D(42)+i*.15, .10)
fx(glisse(700, 190, 1.05, .03), D(42)+.1, .13); fx(boing(), D(42)+1.2, .16)
# les bruitages s'effacent sous la voix
e = np.sqrt(np.convolve(v**2, np.ones(4800)/4800, "same")); e = np.pad(e, (0, max(0, len(piste)-len(e))))[:len(piste)]; duck = 1-.45*np.clip(e/.12, 0, 1)
z = piste*duck[:, None]; n = min(len(v), len(z)); z[:n] += v[:n, None]*.72
print("crête", abs(z).max().round(2), "| durée", len(z)/SR); fini(z, ".b.wav")
