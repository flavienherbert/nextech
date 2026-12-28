"""Synthèse de bruitages, aucun fichier externe. piste = ouvrir(durée) puis pose(son, instant, gain, panoramique)."""
import numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; R = np.random.default_rng(7); piste = None; N = 0
def ouvrir(d):
    global piste, N; N = int(SR*d); piste = np.zeros((N, 2)); return piste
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
