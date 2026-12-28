"""Son de « Les mots » : voix + musique légère + bruitages synthétiques calés sur les phrases -> sons/mix.wav, sons/voix-seule.wav."""
import json, os, subprocess, sys, numpy as np
sys.path.insert(0, "scripts"); from synthe import *; import synthe
from scipy.io import wavfile
O = "sujets/les-mots/sons/"; os.makedirs(O, exist_ok=True); DUR = json.load(open("sujets/les-mots/timeline.json"))["duree"]; U = R.uniform
MOTS = json.load(open("sujets/les-mots/timeline.json"))["mots"]
def D(p, m=None): return next(x["d"] for x in MOTS if x["p"] == p and (m is None or m in x["t"].lower()))
def fin_(p): return [x["f"] for x in MOTS if x["p"] == p][-1]
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "public/voix-mots.mp3", "-ac", "1", "-ar", str(SR), "-af", "highpass=f=70", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float); v /= abs(v).max()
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
piano = lambda t, l, g=.11: [fx(note(hz(n), 1.6, 2.4), t+k, g) for k, n in l]
murmure = lambda a, b, g=.05, h=200: fx(foule(b-a, h), a, g)
carillon = lambda t, g=.05, n=10: [fx(note(hz(76+[0, 3, 7, 10, 12][i % 5]+12*(i//5)), .8, 6), t+i*.055, g, U(-.6, .6)) for i in range(n)]
# --- la règle : ville bavarde, puis un zéro muet
pizz(.05, D(1)-.05); murmure(0, D(1), .055)
for i in range(6): fx(pop(), .12*i+.05, .09, -.5+.2*i)
a, b = D(0, "nombre")-.1, D(1)
for i in range(6): fx(tic(1900-120*i), a+(b-a)*(i+1)/7, .10)
z = D(1, "zéro")+.12; fx(boum(1.0, 70, .3), z, .4); fx(glisse(420, 110, .5), z, .13); fx(cordes((45, 48), D(2)-z, 200, 420), z, .06)
# --- le boulanger, Max
pizz(D(2)-.08, D(5)-.1, .9, -2); fx(pop(), D(2, "cinq"), .13)
for m in ("deux", "euros"): fx(tic(1500), D(3, m), .13)
fx(boing(), D(4)+.3, .12); fx(cordes((57, 61, 64), D(6)-D(5), 300, 1500), D(5), .06); m = D(5, "million"); fx(boum(1.2, 62, .3), m, .34); carillon(m, .06)
murmure(D(6), D(7)-.1, .06, 80); fx(cordes((45, 52, 57), D(7)-D(6), 200, 500), D(6), .08)
# --- Zoé : la chaleur, puis l'inquiétude
clair(D(7), .08); pizz(D(7), D(8, "quatre"), .9, 4); q = D(8, "quatre"); fx(pop(), q, .16); fx(note(523, .7, 5), q+.05, .12)
fx(cordes((45, 48, 52), D(12)-D(9), 200, 700), D(9), .09); coeur(D(10), D(12)-.1, .6, .45, .20)
# --- course chez Max
fx(boum(.8, 80, .3), D(12), .25); pizz(D(13)-.1, fin_(13)+.1, 1.3, 0, 1.6)
for x in np.arange(D(13)-.1, fin_(13)+.1, .165): fx(pas(), x, .20, -.2); fx(pas(), x+.08, .12, .25)
c = fin_(13)+.08; fx(boum(.5, 110, .7), c, .34); fx(tole(.3)*.5, c, .04); carillon(c+.12, .035, 12); fx(cordes((40, 47, 52, 55), D(16)-c, 250, 800), c, .06)
fx(boum(.8, 74, .3), D(15)-.1, .22)
# --- Max enfant : piano seul
flash(D(16)-.06); piano(D(16)-.05, [(0, 57), (.5, 60), (1.0, 64), (1.5, 62), (2.1, 60), (2.7, 57)]); murmure(D(16), D(17), .03, 500)
carillon(D(17)+.1, .03, 8); piano(D(18)-.1, [(0, 53), (.6, 57), (1.2, 60), (1.8, 64)]); fx(cordes((41, 48, 53), D(20)-D(18), 180, 480), D(18)-.1, .05)
# --- l'indice
for i, n in enumerate((45, 48, 51, 54)*2): fx(note(hz(n), .35, 9), D(20)+i*.2, .10)
a = D(21)-.06; fx(cordes((33, 39, 45), D(22)-a, 200, 700), a, .13); fx(boum(1.2, 58, .4), a, .3); [fx(pop(), a+.2+i*.23, .05, .4) for i in range(10)]
# --- l'enquête
pizz(D(22)-.05, D(23)-.1, 1.2, 0, 1.4); murmure(D(22), D(23), .05)
for m in ("école", "marché", "partout"): fx(souffle(.22, 500, 2600, .5), D(22, m)-.14, .07)
fx(note(hz(52), .9, 4), D(23), .13); fx(cordes((45, 48, 52), D(25)-D(23), 180, 450), D(23), .07); fx(ding(880), D(24, "quarante")+.1, .07)
# --- le soupçon
a = fin_(24)+.12; fx(cordes((33, 40, 45), D(30)-a, 160, 620), a, .10); coeur(D(25), D(30)-.7, .8, .5, .24); fx(note(hz(75), .7, 5), D(26)+.15, .07)
c = fin_(29)+.15; fx(fondu(filtre(bruit(.4), 700, 3000), .08, .2), c+.12, .06); fx(boum(2.0, 50, .3), c+.62, .55); fx(glisse(300, 70, .8), c+.62, .10)
# --- l'aveu
flash(D(31)-.06); [fx(pop(), D(31)+i*.085, .045, U(-.6, .6)) for i in range(18)]; fx(glisse(900, 200, 1.4), D(31)+.1, .06)
fx(cordes((45, 52, 57, 60), D(35)-D(32), 220, 700), D(32)-.1, .08); fx(souffle(1.3, 300, 1400, .5), D(32), .05)
piano(D(33)-.1, [(0, 57), (.7, 64), (1.4, 60), (2.2, 65), (2.9, 64), (3.6, 60)]); coeur(D(34), fin_(35), .9, .7, .2)
# --- le silence, voulu : un souffle, un coeur, un sifflement très bas
z = fin_(35)+.02; fx(boum(2.2, 46, .2), z, .5); fx(fondu(glisse(2600, 2520, 2.2), .4, .6), z+.1, .013); fx(fondu(filtre(bruit(2.4), 60, 260), .3, .5), z, .03); coeur(z+.55, D(36)-.5, 1.0, .9, .26)
# --- le don
a = D(36)-.4; piano(a, [(0, 57), (.35, 61), (.7, 64), (1.05, 69)]); m = D(37, "moitié")+.1; fx(cordes((57, 61, 64, 69), D(39)-.4-D(37), 300, 2200), D(37), .10)
fx(glisse(260, 1040, .7), m, .10); carillon(m, .07, 15); fx(boum(1.0, 66, .3), m+.65, .25); clair(D(38), .08)
# --- « Ouf ! » : il recommence
o = D(39); fx(tic(1500), o+.05, .3); fx(boing(), o+.35, .16); fx(note(330, .5, 6), o+.6, .10); pizz(o+1.05, DUR-.5, 1.1, 0, 1.2); [fx(pop(), o+1.0+k, .15) for k in (0, .15)]; fx(note(hz(69), 1.2, 3), DUR-.75, .12)
# --- chaque mot pris à Zoé fait un petit clic, de plus en plus grave
deb = D(8, "quatre")
for k, x in enumerate([x for x in MOTS if x["d"] > deb and x["q"] in ("tom", "zoe") and x["p"] < 36]): fx(tic(2000-13*k), x["d"], .055+.0006*k, .3)
# les bruitages s'effacent sous la voix
e = np.sqrt(np.convolve(v**2, np.ones(4800)/4800, "same")); e = np.pad(e, (0, max(0, len(piste)-len(e))))[:len(piste)]; duck = 1-.45*np.clip(e/.12, 0, 1)
z = piste*duck[:, None]; n = min(len(v), len(z)); z[:n] += v[:n, None]*.72
print("crête", abs(z).max().round(2), "| durée", len(z)/SR); fini(z, ".b.wav")
