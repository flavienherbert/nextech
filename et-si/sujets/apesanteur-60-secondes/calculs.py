"""Chiffres de la vidéo « 60 secondes sans gravité ». python sujets/apesanteur-60-secondes/calculs.py"""
import math, numpy as np
g, a, v0 = 9.80665, .01466, .76
h = lambda t, v=v0: v*t + a*t*t/2
print("voiture garée (m) :", {t: round(h(t), 1) for t in (5, 10, 20, 30, 40, 50, 60)}); print("objet posé, 0,15 m/s :", {t: round(h(t, .15), 1) for t in (10, 30, 60)})
for H, n in ((24.7, "toits de la rue"), (57.6, "1er étage de la tour Eiffel")): print(n, H, "m à", round((-v0+math.sqrt(v0*v0+2*a*H))/a, 1), "s")
V = v0+a*60; t = (V+math.sqrt(V*V+2*g*h(60)))/g; print("chute", round(t, 2), "s, impact", round((g*t-V)*3.6), "km/h (air négligé)")
# Colonne d'air lagrangienne 1D, adiabatique, 60 km ; témoin avec gravité
R, ga, N = 287.05, 1.4, 1500; z = np.linspace(0, 60000, N+1); T = lambda y: np.maximum(288.15-.0065*y, 216.65); zz = np.linspace(0, 60000, 60001)
lp = np.r_[0, np.cumsum(-g/(R*T(zz[:-1]+.5)))]; P0 = 101325*np.exp(np.interp(z, zz, lp)); m = -np.diff(P0)/g; r0 = m/np.diff(z); p0 = (P0[:-1]+P0[1:])/2
def colonne(gr, fin):
    x, v, t, o = z.copy(), np.zeros(N+1), 0, {}
    while t < fin:
        d = np.diff(x); r = m/d; p = p0*(r/r0)**ga; c = np.sqrt(ga*p/r); dv = np.diff(v); q = np.where(dv < 0, 2*r*dv**2-.5*r*c*dv, 0); dt = min(.35*(d/(c+abs(dv))).min(), .05); P = p+q
        A = np.zeros(N+1); A[1:-1] = -np.diff(P)/((m[1:]+m[:-1])/2)-gr; A[-1] = P[-1]*2/m[-1]-gr; v += A*dt; x += v*dt; t += dt
        for s in (5, 10, 20, 30, 40, 60):
            if t >= s and s not in o: o[s] = f"{p[0]/100:.0f} hPa ({(1-p[0]/101325)*100:.0f} % de moins), {288.15*(p[0]/101325)**.2857-273.15:.0f} °C"
    return o
print("air au sol :", colonne(0, 60)); print("témoin avec gravité :", colonne(g, 20))
