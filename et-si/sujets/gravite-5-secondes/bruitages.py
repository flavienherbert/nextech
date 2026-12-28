"""Bruitages synthétiques (aucun fichier externe), calés sur src/timeline.json -> sons/bruitages.wav"""
import json, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR, D = 48000, 72.2; N = int(SR*D); piste = np.zeros((N, 2)); R = np.random.default_rng(7)
mots = json.load(open("src/timeline.json"))["mots"]
def mot(p, t): return next(m["d"] for m in mots if m["p"] == p and t in m["t"].lower())
def filtre(x, a, b, o=2):
    s = butter(o, b, "low", fs=SR, output="sos") if not a else butter(o, a, "high", fs=SR, output="sos") if not b else butter(o, [a, b], "band", fs=SR, output="sos"); return sosfilt(s, x)
def norm(x): return x/max(1e-9, abs(x).max())
def pose(x, t, g, pan=0.):
    i = int(t*SR); x = x[:max(0, N-i)]; piste[i:i+len(x)] += g*x[:, None]*[np.sqrt((1-pan)/2)*1.414, np.sqrt((1+pan)/2)*1.414]
T = lambda d: np.arange(int(SR*d))/SR
bruit = lambda d: R.standard_normal(int(SR*d))
def fondu(x, a, b): n = len(x); e = np.ones(n); A, B = int(a*SR), int(b*SR); e[:A] *= np.linspace(0, 1, A); e[n-B:] *= np.linspace(1, 0, B); return x*e
def souffle(d, f0, f1, pic=.5):  # passage d'air : bande de fréquence glissante
    n = int(SR*d); x = R.standard_normal(n); y = np.zeros(n); B = 24; L = n//B
    for k in range(B+1):
        f = f0*(f1/f0)**(k/B); c = (k*L); w = np.clip(1-abs(np.arange(n)-c)/L, 0, 1); y += filtre(x, f*.7, f*1.5)*w
    t = np.linspace(0, 1, n); return norm(y*np.where(t < pic, (t/pic)**2, ((1-t)/(1-pic))**1.6))
def boum(d=2.2, f=62, sale=.35): t = T(d); return norm(np.sin(2*np.pi*(34*t+(f-34)*.09*(1-np.exp(-t/.09))))*np.exp(-t*2.6)+sale*norm(filtre(bruit(d), 0, 420))*np.exp(-t*7))
def tole(d=1.1):
    t = T(d); x = sum(np.sin(2*np.pi*f*t+R.uniform(0, 6))*np.exp(-t*R.uniform(5, 16)) for f in R.uniform(180, 2600, 22)); return norm(norm(x)+1.3*norm(filtre(bruit(d), 700, 5200))*np.exp(-t*20))
def craque(d=.16): t = T(d); return norm(filtre(bruit(d), 500, 6000)*np.exp(-t*R.uniform(35, 90)))
def ville(d): t = T(d); return norm(filtre(bruit(d), 60, 500)*(1+.35*np.sin(2*np.pi*.21*t))+.25*filtre(bruit(d), 900, 2600))
def nappe(d, f): t = T(d); return norm(sum(np.sin(2*np.pi*f*k*t+k)*(1+.4*np.sin(2*np.pi*(.11+.05*k)*t))/k for k in (1, 1.5, 2.01, 3)))
# --- avant : apesanteur de l'accroche, puis ville normale coupée net au déclencheur
G0 = mot(4, "maintenant"); pose(fondu(nappe(4.8, 55), .3, .6), 0, .10); pose(boum(), 0.02, .30); pose(souffle(.9, 300, 1800), 2.5, .10)
pose(fondu(ville(G0-4.9-.02), .25, .012), 4.9, .13); pose(souffle(1.6, 500, 160, .55), 7.6, .10, -.4)
# silence net ~1 s, puis nappe basse très douce de l'apesanteur
pose(fondu(nappe(13.1, 46), 1.6, .6), G0+1.0, .055); pose(souffle(2.2, 160, 700, .7), G0+.9, .10)
pose(souffle(1.6, 250, 900, .6), 16.0, .06); pose(souffle(1.3, 220, 1500, .35), mot(8, "sautais")-.1, .16); pose(souffle(2.6, 300, 1300, .7), 20.7, .12)
for k, t in enumerate((0, .16, .37)): pose(tole(.5), mot(10, "décollent")+t, .07, .3-.3*k)
pose(fondu(nappe(5.5, 52), .8, .8), 24.8, .06); pose(souffle(2.6, 200, 800, .7), 27.2, .09)
pose(souffle(1.9, 900, 220, .45), 30.15, .24, .3); pose(souffle(2.6, 260, 700, .5), 32.3, .12)
pose(fondu(filtre(bruit(6.3), 250, 1400)*(1+.5*np.sin(2*np.pi*.45*T(6.3)))/6, .4, .5), 34.95, .14); pose(fondu(nappe(3.3, 41), .5, .4), 37.9, .08)
pose(fondu(filtre(bruit(1.8), 300, 1200)/5, .2, .3), 41.1, .06); pose(fondu(nappe(3.7, 36.7), .7, .5), 42.75, .15); pose(souffle(1.6, 1500, 300, .3), 42.7, .10)
# --- retour de la gravité
G1 = mot(20, "gravité"); pose(souffle(1.6, 140, 900, .93), G1-1.6, .13); pose(boum(1.6, 80, .2), G1, .34)
C = 49.55+.93; pose(souffle(1.7, 260, 1700, .95), C-1.7, .22); pose(boum(3, 70, .7), C, .85)
for k in range(16): pose(tole(R.uniform(.7, 1.3)), C+abs(R.normal(0, .11)), R.uniform(.08, .2), R.uniform(-.8, .8))
pose(souffle(2.4, 420, 1900, .96), 51.35, .22)
pose(fondu(filtre(bruit(3.4), 0, 260)/4, .3, 2.2), 53.72, .10)
P = mot(25, "coup"); pose(souffle(1.2, 120, 500, .95), P-1.2, .12); pose(boum(2.2, 58, .5), P, .60)
pose(fondu(filtre(bruit(2.6), 0, 120)/3, .3, .8), 60.6, .20); pose(boum(1.4, 66, .2), mot(26, "deux"), .36)
Q = mot(27, "tombait")+.38; pose(souffle(1.3, 180, 1100, .96), Q-1.3, .18); pose(boum(2.6, 56, .8), Q, .72)
K = mot(28, "craquent")-.35
for k in range(34): pose(craque(R.uniform(.05, .2)), K+R.beta(1.3, 2)*1.3, R.uniform(.05, .24), R.uniform(-.6, .6))
for k in range(26): pose(craque(.07), K+.7+R.random()*1.6, R.uniform(.02, .07), R.uniform(-.7, .7))
pose(fondu(filtre(bruit(3.6), 0, 170)/3, .1, 2.4), K+.2, .20); pose(souffle(1.7, 200, 900, .85), 70.0, .10); pose(fondu(nappe(2.0, 55), .5, .2), 70.2, .09)
piste *= min(1, .89/abs(piste).max())
z = piste[int((G0+.05)*SR):int((G0+.85)*SR)]; print("crête", abs(piste).max().round(2), "déclencheur", round(G0, 2), "bruit pendant le silence", abs(z).max().round(5))
wavfile.write("sujets/gravite-5-secondes/sons/bruitages.wav", SR, (piste*32767).astype(np.int16))
