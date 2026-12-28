"""Tous les chiffres de la vidéo. Lancer : python3 calculs.py (aucune dépendance).
Hypothèse : la pesanteur disparaît 5 s pour tout ce qui est posé sur la Terre ;
le sol et le globe restent rigides."""
from math import cos, exp, pi, radians, sin, sqrt

T, G = 5.0, 9.80665
kmh = lambda v: v * 3.6
def titre(s): print("\n## " + s)

titre("1. Rotation de la Terre (personne immobile, Paris 48,86° N)")
w = 2 * pi / (23.9345 * 3600)
R, lat = 6371.0e3, radians(48.86)
a_c = w * w * R * cos(lat) ** 2
h_rot = a_c * T * T / 2
print(f"accélération verticale {a_c*1000:.2f} mm/s2 ; hauteur en 5 s = {h_rot*100:.1f} cm ; retombée à {kmh(sqrt(2*G*h_rot)):.1f} km/h")

titre("1b. Mais le corps est aussi un ressort (résonance verticale 5 à 6 Hz)")
def detente(f, z, dt=1e-5):
    k, c = (2*pi*f)**2, 2*z*2*pi*f
    x, v = -G/k, 0.0
    while -k*x - c*v > 0:
        v += (-k*x - c*v)*dt; x += v*dt
    return v
for f, z in ((5, .3), (5, .5), (6, .3), (6, .5)):
    v = detente(f, z); print(f"f={f} Hz amorti={z}: v={v:.2f} m/s -> {v*T+h_rot:.2f} m en 5 s")

titre("2. Marche et saut")
for f in (1.7, 1.9, 2.0):
    v = 0.025*2*pi*f; print(f"marche {f} pas/s, 5 cm crête à crête : v max {v:.2f} m/s -> {v*T+h_rot:.2f} m")
for h in (0.287, 0.30, 0.383):
    v = sqrt(2*G*h); y = v*T+h_rot
    # retombée avec traînée (75 kg, CxA = 0,7 m2)
    yy, vv, t, haut = y, v + a_c*T, 0.0, y
    while yy > 0:
        vv += (-G - 0.5*1.2*0.7*abs(vv)*vv/75)*1e-4; yy += vv*1e-4; t += 1e-4; haut = max(haut, yy)
    print(f"saut de {h*100:.0f} cm : départ {v:.2f} m/s -> {y:.1f} m à 5 s, sommet {haut:.1f} m, impact {kmh(-vv):.0f} km/h après {t:.1f} s")

titre("3. Voiture garée : quart de véhicule, 2 masses (pneu + suspension)")
def voiture(ms, mu, ks, kt, z, dt=1e-5):
    c = z*2*sqrt(ks*ms)
    xu = -(ms+mu)*G/kt; xs = xu - ms*G/ks; vs = vu = 0.0; t = 0
    while xu < 0 and t < 2:
        F = ks*(xu-xs) + c*(vu-vs)          # force vers le haut sur la caisse
        vs += F/ms*dt; vu += (-F - kt*xu)/mu*dt; xs += vs*dt; xu += vu*dt; t += dt
    return (ms*vs+mu*vu)/(ms+mu)
for nom, ms, ks in (("Brookes 250 kg, 30 kN/m", 250, 3e4), ("souple 350 kg, 1,1 Hz", 350, 350*(2*pi*1.1)**2), ("ferme 350 kg, 1,5 Hz", 350, 350*(2*pi*1.5)**2)):
    for z in (.2, .3, .4):
        v = voiture(ms, 40, ks, 2e5, z); h = v*T+h_rot; H = h+(v+a_c*T)**2/2/G
        print(f"{nom}, amorti {z}: v={v:.2f} m/s -> {h:.1f} m ; impact {kmh(sqrt(2*G*H)):.0f} km/h")

titre("4. Voiture qui roule à 50 km/h : plus d'appui, plus d'adhérence")
print(f"distance en 5 s : {50/3.6*T:.0f} m")

titre("5. Air : simulation 1D (sol fixe, atmosphère standard, gaz adiabatique)")
def p_std(z): return 101325*(1-0.0065*z/288.15)**5.2559
def atmosphere(duree, grav, dz=50, H=10500, dt=0.05):
    n = int(H/dz); zf = [i*dz for i in range(n+1)]
    p0 = [p_std(z+dz/2) for z in zf[:-1]]; m = [(p_std(a)-p_std(a+dz))/G for a in zf[:-1]]
    v = [0.0]*(n+1); top = p_std(H); p = p0[:]; t = 0; out = []
    while t < duree:
        for i in range(1, n+1):
            pa = p[i] if i < n else top; mi = (m[i-1]+m[i])/2 if i < n else m[-1]/2+top/G
            v[i] += ((p[i-1]-pa)/mi - grav(t))*dt
        for i in range(1, n+1): zf[i] += v[i]*dt
        p = [p0[i]*(dz/(zf[i+1]-zf[i]))**1.4 for i in range(n)]
        t += dt; out.append((t, p[0], v[2]*10/100))
    return out
o = atmosphere(5, lambda t: 0.0); p5 = o[-1][1]
alt = (1-(p5/101325)**(1/5.2559))*288.15/0.0065
print(f"pression au sol à 5 s : {p5/100:.0f} hPa ({(1-p5/101325)*100:.0f} % de moins) = altitude {alt:.0f} m ; vent vertical à 10 m : {o[-1][2]:.2f} m/s")
print(f"contrôle (gravité normale) : {atmosphere(5, lambda t: G)[-1][1]/100:.0f} hPa")

titre("6. Seine : qui gagne, la rotation ou la pression de l'air ?")
print(f"air : {p5/G/1000:.1f} tonnes/m2 vers le bas ; rotation sur 5 m d'eau : {1000*a_c*5/G:.1f} kg/m2 vers le haut")

titre("7. Retour brutal : charge appliquée d'un coup sur une structure élastique")
def pic(z, dt=1e-4):
    x = v = t = m = 0.0; wn = 2*pi
    while t < 3:
        v += (wn*wn*(1-x) - 2*z*wn*v)*dt; x += v*dt; t += dt; m = max(m, x)
    return m
for z in (0, .02, .05): print(f"amorti {z:.0%} : pic = {pic(z):.2f} x le poids")

titre("8. Si le globe aussi perdait sa gravité (hors hypothèse)")
print(f"le sol accélérerait à g vers le haut (gradient de pression intact) : {G*T*T/2:.0f} m en 5 s")
L, n, c = 200e3, 400, 8000.0; dx = L/n; dt = .02
u = [-(G/c**2)*(L*(i*dx)-(i*dx)**2/2) for i in range(n+1)]; u0 = u[-1]; v = [0.0]*(n+1); t = 0
while t < T-1e-9:
    for i in range(1, n+1): v[i] += dt*c*c/dx/dx*((u[i+1]-2*u[i]+u[i-1]) if i < n else 2*(u[i-1]-u[i]))
    for i in range(1, n+1): u[i] += v[i]*dt
    t += dt
print(f"contrôle par simulation d'une colonne de roche : {u[-1]-u0:.0f} m")
