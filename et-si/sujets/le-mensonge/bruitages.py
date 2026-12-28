"""Son de « Le mensonge » : voix + musique légère + bruitages synthétiques calés sur les phrases -> sons/mix.wav, sons/voix-seule.wav."""
import json, os, subprocess, sys, numpy as np
sys.path.insert(0, "scripts"); from synthe import *; import synthe
from scipy.io import wavfile
O = "sujets/le-mensonge/sons/"; os.makedirs(O, exist_ok=True); DUR = json.load(open("sujets/le-mensonge/timeline.json"))["duree"]; U = R.uniform
MOTS = json.load(open("sujets/le-mensonge/timeline.json"))["mots"]
def D(p, m=None): return next(x["d"] for x in MOTS if x["p"] == p and (m is None or m in x["t"].lower()))
def fin_(p): return [x["f"] for x in MOTS if x["p"] == p][-1]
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
pas_ = .28; motif = [57, 64, 69, 64, 57, 64, 72, 64, 53, 60, 69, 60, 52, 59, 68, 59]
def pizz(a, b, g=1, dec=0, vit=1.):
    for i in range(int((b-a)/(pas_/vit))): t = a+i*pas_/vit; n = motif[i % 16]+dec; fx(note(hz(n), .32, 13), t, g*(.055 if i % 4 else .085), .25*(-1)**i); (i % 8 == 0) and fx(note(hz(n-12), .6, 5), t, g*.10)
clair = lambda t, g=.10: [fx(note(hz(n), .9, 4), t+i*.09, g) for i, n in enumerate((69, 73, 76, 81))]
flash = lambda t: (fx(fondu(filtre(bruit(.45), 1500, 7000), .01, .35), t-.05, .05), fx(ding(1560), t, .04))
# --- la règle, les menteurs : espiègle
pizz(.05, D(10)-.1)
g = D(0, "grandis"); fx(glisse(210, 760, .62), g-.05, .18); fx(boum(.6, 90, .3), g+.6, .2)
for i in range(5): fx(pop(), D(1)+.15+i*.27, .13, -.5+.25*i)
g = D(2, "redeviens"); fx(glisse(820, 180, .6), g, .16); fx(boing(), g+.55, .14)
fx(note(523, .5, 6), D(3)+.4, .12); fx(note(440, .5, 6), D(4, "six"), .12)
fx(glisse(130, 420, 1.1), D(5)-.05, .11); fx(boum(1.6, 58, .3), D(6)+.03, .4)
fx(foule(D(7, "sauvé")-D(7), 200), D(7), .08); fx(bravo(D(7, "sauvé")-D(7)), D(7), .08); flash(D(7, "sauvé")-.08); fx(plouf(), D(7, "sauvé"), .07)
fx(fondu(filtre(bruit(.2), 700, 2500), .05, .1), D(8), .03)
# --- le secret : la musique se retire
flash(D(10)-.05); fx(plouf(1.3), D(10), .09); fx(cordes((45, 52, 57), D(12)-D(10)+.2, 220, 600), D(10)-.1, .10)
# --- il arrive : menace
fx(boum(1.2, 60, .4), D(12)-.2, .4); seisme(D(13)+.13, .7); fx(foule(1.6, 350), D(13), .10)
for _ in range(16): fx(tole(U(.2, .4)), D(14)+U(0, .9), U(.03, .08), U(-.8, .8))
fx(cordes((33, 40, 45), D(16)-D(13), 200, 520), D(13), .13)
for i in range(16): fx(tic(1500+i*90), D(16)+i*.06, .08)
fx(ding(), D(16)+1.0, .13)
for i in range(6): fx(pop(), D(17)+.05+i*.26, .06)
fx(boum(1.1, 64, .2), D(18, "cent"), .4); fx(glisse(900, 260, .75), D(18), .08)
fx(souffle(.85, 160, 1700, .97), D(19)-.1, .26); seisme(D(19)+.75, .75)
# --- la question : piano seul, puis le coeur
piano = lambda t, l, g=.11: [fx(note(hz(n), 1.6, 2.4), t+k, g) for k, n in l]
piano(D(20)-.1, [(0, 57), (.55, 60), (1.1, 64), (1.9, 69), (2.5, 67)]); fx(cordes((45, 52), D(26)-D(20), 180, 420), D(20), .055)
coeur(fin_(21)+.1, D(24)-.2, .8, .7, .22); fx(boum(1.4, 60, .2), D(22), .25); fx(boum(.9, 78, .3), D(24)-.05, .25)
piano(D(25)-.1, [(0, 65), (.5, 64), (1.2, 60)]); flash(D(25, "je")-.06); piano(D(26)-.45, [(0, 57), (.45, 61), (.8, 64), (1.2, 69)])
# --- la course
for i in range(5): fx(tic(2100 if i % 2 else 1700), D(28)+i*.24, .22)
pizz(D(28), D(30)-.6, 1.3, 0, 1.6)
for x in np.arange(fin_(28)+.05, D(30)-.8, .165): fx(pas(), x, .20, -.2); fx(pas(), x+.08, .12, .25)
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
# --- fête, puis bascule
fx(boing(), D(43)+.3, .14); fx(note(330, .5, 6), D(43)+.6, .08)
a = D(44); d = D(46)-a; fx(foule(d, 300), a, .13); fx(bravo(d), a, .13); clair(a); clair(a+.9, .07); pizz(a, D(46)-.1, 1.0, 4, 1.25); fx(cordes((57, 61, 64, 69), d, 700, 2200), a, .07)
fx(glisse(620, 480, .5, .03), D(46)-.02, .07); g = D(47); fx(glisse(150, 640, 1.0), g, .15); fx(tole(.9)*.6, g+.3, .04)
c = fin_(47)+.12+.16; [fx(craque(U(.08, .2)), c-.14+U(0, .25), U(.12, .3), U(-.4, .4)) for _ in range(9)]; fx(boum(.9, 85, .6), c, .38)
fx(cordes((45, 48, 52), D(52)-D(48), 200, 520), D(48)-.1, .11); piano(D(48), [(0, 57), (.7, 60)]); flash(D(49)-.08); fx(plouf(1.2), D(49), .08); piano(D(49), [(.1, 64), (.9, 63), (1.5, 60), (2.5, 57), (3.2, 56)])
a = D(52); e_ = fin_(52)+.12; fx(glisse(60, 230, e_-a), a, .14); fx(souffle(e_-a, 80, 700, .8), a, .16); fx(cordes((33, 45, 52, 57), e_-a, 200, 1500), a, .14); fx(ding(), D(52, "dix")+.1, .10)
seisme(e_+.05, .8); fx(foule(2.4, 350), e_, .05); fx(cordes((33, 40, 45, 52, 56), DUR-e_, 900, 1800), e_, .20); fx(boum(1.8, 52, .4), e_+.75, .55)
# les bruitages s'effacent sous la voix
e = np.sqrt(np.convolve(v**2, np.ones(4800)/4800, "same")); e = np.pad(e, (0, max(0, len(piste)-len(e))))[:len(piste)]; duck = 1-.45*np.clip(e/.12, 0, 1)
z = piste*duck[:, None]; n = min(len(v), len(z)); z[:n] += v[:n, None]*.72
print("crête", abs(z).max().round(2), "| durée", len(z)/SR); fini(z, ".b.wav")
