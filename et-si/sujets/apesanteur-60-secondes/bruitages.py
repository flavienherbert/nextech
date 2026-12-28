"""Son de « 60 secondes sans gravité » : phrase d'accroche + bruitages synthétiques -> sons/mix.wav (-14 LUFS)."""
import os, subprocess, sys, numpy as np
sys.path.insert(0, "scripts"); from synthe import *; import synthe
from scipy.io import wavfile
S = "sujets/apesanteur-60-secondes/sons/"; os.makedirs(S, exist_ok=True); piste = ouvrir(70); U = R.uniform
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "public/voix.mp3", "-t", "1.7", "-ac", "1", "-ar", str(SR), "-af", "highpass=f=70", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
e = np.sqrt(np.convolve(v**2, np.ones(480)/480, "same")); a, b = int(1.38*SR), int(1.52*SR); fin = a+int(e[a:b].argmin()); print("coupe de la voix à", round(fin/SR, 3), "s, niveau", round(float(e[fin]/e.max()), 3))
Z = 2.0; F = Z+60; C = F+3.98  # coupure, retour, choc
pose(norm(fondu(v[:fin], .005, .03)), .12, .9)
def verre(d=.5): t = T(d); return norm(sum(np.sin(2*np.pi*f*t)*np.exp(-t*U(7, 22)) for f in U(1800, 7500, 12)))
def grince(d=1.3):  # métal qui travaille
    t = T(d); f = U(170, 420)*(1+.10*np.sin(2*np.pi*U(.4, 1.2)*t)+.02*np.cumsum(R.standard_normal(len(t)))/180); p = 2*np.pi*np.cumsum(f)/SR; return norm(fondu(np.tanh(3*np.sin(p))*(.6+.4*np.sin(2*np.pi*U(17, 34)*t))*np.sin(np.pi*t/d), .02, .1))
def alarme(d, f): t = T(d); return norm(np.tanh(2*np.sin(2*np.pi*np.where((t*2.4) % 1 < .5, f, f*1.32)*t)))
# ville, puis plus rien
pose(fondu(ville(Z), .15, .012), 0, .12); pose(boum(1.8, 66, .15), Z, .5); pose(souffle(1.6, 240, 1300, .4), Z+.75, .13)
# l'air s'en va : le vent s'éteint et devient sourd
vent = fondu(filtre(bruit(59), 180, 900), 1.5, 1.2); sourd = filtre(vent, 0, 260); k = np.linspace(0, 1, len(vent)); t = T(59)
pose(norm((vent*(1-k)**1.5+sourd*1.6*k)*(1+.4*np.sin(2*np.pi*.13*t))), Z+.9, .15); pose(fondu(nappe(59, 46), 3, .05)*np.linspace(.6, 1, SR*59), Z+1, .13)
pose(fondu(nappe(57.5, 146), 4, .05)*np.linspace(.5, 1, int(SR*57.5)), Z+2.5, .045)
att = lambda x: .35+.65*np.exp(-x/22)  # sons aigus atténués avec la pression
for x in (.6, .95, 1.5, 2.2): pose(filtre(bruit(.35), 2500, 9000)/8*np.exp(-T(.35)*9), Z+x, .10, U(-.7, .7))
for x, p in ((1.5, .5), (2.1, -.4), (2.8, .2), (3.6, -.6), (4.4, .5)): pose(tole(.6), Z+x, .10, p)
for x in (5.6, 7.1, 9.0, 11.4, 14.6, 18.2, 22.5, 28, 34, 40.5, 47, 53): pose(grince(U(.9, 1.7)), Z+x, .06*att(x), U(-.7, .7))
for x in (8.7, 9.4, 10.2, 12.3, 12.8, 13.6, 14.9, 16.2, 17.5, 19.4, 21): pose(verre(), Z+x, .05*att(x), U(-.7, .7))
for x in (7.9, 13, 17.4, 23.3, 31.2, 38.3, 44.1, 49.6): pose(tole(1.2), Z+x, .11*att(x), U(-.6, .6)); pose(boum(1.1, 90, .1), Z+x, .09)
for x, g in ((3.2, .12), (12, .10), (25.3, .24), (35.6, .16), (50.4, .20)): pose(souffle(1.9, 180, 850, .6), Z+x-.7, g); pose(boum(1.8, 58, .1), Z+x+.6, g*1.4)
# cœur : de plus en plus vite
x = 41.
while x < 59.2: pose(boum(.5, 74, 0), Z+x, .10+.2*(x-41)/18); pose(boum(.4, 62, 0), Z+x+.19, .07+.13*(x-41)/18); x += 1.15-.5*(x-41)/18
for s in range(5): pose(boum(.9, 96, .3), F-5+s, .34+.04*s)
# retour, chute, choc
piste[int(F*SR)-int(.12*SR):int(F*SR)] *= np.linspace(1, 0, int(.12*SR))[:, None]; pose(boum(1.4, 82, .2), F, .55)
pose(souffle(3.98, 150, 2100, .985), F, .42); t = T(3.98); pose(norm(np.sin(2*np.pi*np.cumsum(950-160*t)/SR)*(t/4)**3), F, .035)
for p in (-.4, .4): pose(boum(3.6, 72, .9), C+U(0, .04), .8, p)
for _ in range(90): x = abs(R.normal(0, .32)); pose(tole(U(.7, 1.5)), C+x, U(.08, .26)*np.exp(-x), U(-.9, .9))
for _ in range(60): x = abs(R.normal(.2, .55)); pose(verre(U(.3, .7)), C+x, U(.02, .08), U(-.9, .9))
pose(fondu(filtre(bruit(3.9), 0, 240)/2.5*np.exp(-T(3.9)*.55), .02, 1), C+.1, .5)
for i, f in enumerate((610, 720, 505, 830)): d = 3.2-.35*i; pose(fondu(filtre(alarme(d, f), 300, 2200), .2, .5), C+.8+.35*i, .035, (-.7, .6, .2, -.3)[i])
z = piste; print("crête brute", abs(z).max().round(2)); wavfile.write(S+".b.wav", SR, (z/abs(z).max()*.89).astype(np.float32))
