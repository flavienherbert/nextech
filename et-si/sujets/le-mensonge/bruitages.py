"""Son de « Le mensonge » : voix + musique légère + bruitages synthétiques calés sur les phrases -> sons/mix.wav, sons/voix-seule.wav."""
import json, os, subprocess, sys, numpy as np
sys.path.insert(0, "scripts"); from synthe import *; import synthe
from scipy.io import wavfile
O = "sujets/le-mensonge/sons/"; os.makedirs(O, exist_ok=True); DUR = 93.0; U = R.uniform
MOTS = json.load(open("sujets/le-mensonge/timeline.json"))["mots"]
def D(p, m=None): return next(x["d"] for x in MOTS if x["p"] == p and (m is None or m in x["t"].lower()))
FIN = [x["f"] for x in MOTS if x["p"] == 59][-1]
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
# --- musique : pizzicato en la mineur, coupée aux moments forts
muet = [(D(7, "qui")-.1, D(8)), (D(16), D(18)), (D(33), D(38)), (D(48), D(51)), (D(56), DUR)]
libre = lambda t: not any(a <= t < b for a, b in muet)
pas_ = .28; motif = [57, 64, 69, 64, 57, 64, 72, 64, 53, 60, 69, 60, 52, 59, 68, 59]; hz = lambda n: 440*2**((n-69)/12)
for i in range(int(DUR/pas_)):
    t = i*pas_; n = motif[i % 16]
    if libre(t): fx(note(hz(n), .32, 13), t, .055 if i % 4 else .085, .25*(-1)**i); (i % 8 == 0) and fx(note(hz(n-12), .6, 5), t, .10)
for a, b in muet: fx(fondu(nappe(b-a, 55), min(.5, (b-a)*.3), .3), a, .07)
fx(fondu(ville(DUR), .2, .5), 0, .022)
# --- histoire
g = D(0, "grandis"); fx(glisse(210, 760, .62), g-.05, .20); fx(boum(.6, 90, .3), g+.6, .22)
for i in range(5): fx(pop(), D(1)+.15+i*.27, .16, -.5+.25*i)
for p, f in ((2, 523), (3, 440)): fx(note(f, .5, 6), D(p)+.3+.8*(p == 3), .15)
fx(glisse(130, 420, 1.1), D(4)-.05, .13); fx(boum(1.6, 58, .3), D(4, "trente")+.05, .42)
fx(foule(D(5, "sauvé")-D(5), 200), D(5), .10); fx(bravo(D(5, "sauvé")-D(5)), D(5), .10); fx(plouf(), D(5, "sauvé"), .10); fx(ding(1560), D(5, "sauvé"), .07)
fx(glisse(520, 300, .4), D(6)+.2, .09); fx(plouf(1.4), D(7, "s'est")-.05, .10)
fx(boum(1.2, 60, .4), D(8)-.02, .45); fx(foule(1.7, 350), D(9), .16)
for x in np.arange(D(9), D(10), .075): fx(pas(), x+U(0, .03), .10, U(-.7, .7))
fx(souffle(1.3, 120, 900, .7), D(10), .24)
def seisme(t, g): fx(boum(2.2, 54, .8), t, g); fx(fondu(filtre(bruit(1.4), 0, 160)/2*np.exp(-T(1.4)*2), .01, .3), t, g*.5)
seisme(D(11)+.17, .75)
for _ in range(16): fx(tole(U(.2, .4)), D(11, "les")+U(0, 1.0), U(.03, .09), U(-.8, .8))
for i in range(4): fx(tic(2100 if i % 2 else 1700), D(12)+i*.17, .22)
fx(fondu(filtre(bruit(.5), 1500, 7000), .01, .3), D(12, "raconte"), .06); fx(note(784, .4, 7), D(12, "raconte")+.1, .1); fx(note(988, .5, 7), D(12, "raconte")+.24, .1)
for i in range(16): fx(tic(1500+i*90), D(13)+i*.06, .10)
fx(ding(), D(13)+1.0, .16)
for i in range(5): fx(pop(), D(14, "ses")-.35+i*.15, .08)
fx(glisse(900, 260, .75), D(14, "devient"), .13); fx(boum(1.1, 64, .2), D(15)+.72, .4)
fx(souffle(1.05, 160, 1700, .97), D(16)-.03, .3); seisme(D(16)+1.02, .85)
fx(plouf(1.2), D(17), .14); fx(plouf(.6), D(17)+.6, .10)
for i in range(3): fx(pop(), D(18)+.1+i*.16, .12)
for x in (.1, .35, .6, 1.0): fx(glisse(U(300, 420), U(700, 950), .07), D(20)+x, .09)
for i in range(3): fx(glisse(260+40*i, 620, .09), D(21, "parler")-.1+.13*i, .16)
fx(glisse(300, 700, .22), D(22)+.27, .16); fx(note(1047, .4, 7), D(22)+.45, .12)
for x in (0, .12, .24, .36): fx(note(880-90*x*4, .13, 20), D(23)+.72+x, .07)
fx(glisse(700, 300, .25), D(23, "reperdu")-.05, .16); fx(glisse(820, 180, .8), D(24)+.88, .18); fx(boing(), D(24)+1.65, .16)
for i in range(5): fx(tic(2100 if i % 2 else 1700), D(25)+i*.18, .28)
for x in np.arange(D(26), D(28), .165): fx(pas(), x, .22, -.2); fx(pas(), x+.08, .13, .25)
fx(fondu(filtre(bruit(.35), 1800, 5200)*np.linspace(1, .3, int(.35*SR)), .01, .1), D(28), .13)
fx(boum(.8, 70, .1), D(29), .25); fx(glisse(500, 330, .5), D(30)+.2, .08)
x = D(31)
while x < D(38): fx(boum(.45, 74, 0), x, .20); fx(boum(.38, 62, 0), x+.17, .13); x += .78-.03*(x-D(31))/2
fx(boum(1.4, 60, .2), D(34), .35); fx(boum(.9, 78, .3), D(35), .3); fx(plouf(1.2), D(36), .06)
fx(norm(filtre(bruit(.08), 200, 2500)*np.exp(-T(.08)*50)), D(38)+.2, .3)
for x in np.arange(D(38, "fonce")-.15, D(39), .15): fx(pas(), x, .24)
fx(souffle(1.6, 90, 600, .6), D(39)+.1, .22); fx(tole(1.2)*.5, D(39)+.6, .05); seisme(D(39)+1.55, .35)
fx(fondu(nappe(D(44)-D(40), 41), .4, .3), D(40), .13); fx(boum(1., 50, .1), D(41), .4); fx(boum(1., 50, .1), D(43), .35)
b = note(1175, .3, 5); fx(b, D(44)+.45, .22); fx(b, D(44)+.75, .22); fx(foule(1.0), D(45), .05)
for i in range(3): fx(glisse(330, 520, .1), D(46)+.12+i*.39, .10)
fx(fondu(filtre(bruit(.35), 700, 3000), .02, .1), D(47)+.1, .10); fx(fondu(glisse(1850, 2100, .5), .1, .2), D(47)+.5, .035)
fx(boum(2.0, 52, .25), D(49)-.03, .6)
t0 = D(50); [fx(tic(900), t0+.15+i*.42, .10) for i in range(3)]
for p, d, k in ((51, .35, .35), (52, .2, .6), (53, .2, .8)): fx(glisse(500*k+300, 160*k+60, .35), D(p)-.03+d, .25); fx(boum(1.3, 66-8*(p-51), .6), D(p)+d+.25, .3+.12*(p-51))
fx(boing(), D(54)+.15, .2); fx(note(330, .5, 6), D(54)+.5, .1); fx(note(311, .8, 5), D(54)+.75, .1)
d = D(56)-D(55); fx(foule(d, 300), D(55), .17); fx(bravo(d), D(55), .17)
for i, n in enumerate((69, 73, 76, 81)): fx(note(hz(n), .9, 4), D(55)+i*.12, .12)
fx(glisse(620, 560, .7, .03), D(56)+.7, .06); fx(boum(1.1, 60, .1), D(57), .3); fx(glisse(110, 520, D(59)-D(58)), D(58), .12); fx(souffle(D(59)-D(58), 200, 900, .8), D(58), .10)
c = D(59, "craquer"); [fx(craque(U(.08, .2)), c-.2+U(0, .35), U(.12, .3), U(-.4, .4)) for _ in range(9)]; fx(boum(.9, 85, .6), c, .4)
fx(plouf(1.0), FIN, .32); fx(fondu(nappe(1.03, 49), .03, .1), FIN, .25); fx(boum(1.4, 55, .4), FIN+1.02, .6)
# les bruitages s'effacent sous la voix
e = np.sqrt(np.convolve(v**2, np.ones(4800)/4800, "same")); e = np.pad(e, (0, max(0, len(piste)-len(e))))[:len(piste)]; duck = 1-.45*np.clip(e/.12, 0, 1)
z = piste*duck[:, None]; n = min(len(v), len(z)); z[:n] += v[:n, None]*.72
print("crête", abs(z).max().round(2), "| fin voix", FIN, "| durée", len(z)/SR); fini(z, ".b.wav")
