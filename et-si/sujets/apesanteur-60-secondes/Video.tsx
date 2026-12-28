import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CtxActifs, useActifs, useChargement } from "../../src/commun/actifs";
import { choixVoiture, Foule, mat4, Passant, Voiture, Voitures } from "../../src/commun/Acteurs";
import { Bouffee, Poussiere } from "../../src/commun/Effets";
import { Chrono, Mentions, Pellicule, POLICE, Question, usePolices } from "../../src/commun/Habillage";
import { Instances } from "../../src/commun/Instances";
import { geoBateau, geoParasol, geoPlaque, geoPot, geoPoubelle, geoVelo, geoVoitureLoin, matObjets } from "../../src/commun/Objets";
import { Ciel, Quartier, useMatieres } from "../../src/commun/Ville";
import ville from "../../src/donnees/ville.json";
import { airPerdu, CAP, DEBUT, DUREE, FIN_VIDEO, garees, hauteur, impact, rouge, rue, V_VOITURE } from "./physique";

export const DUREE_VIDEO = FIN_VIDEO;
const f2 = (g: string, a: number, b: number) => a + (b - a) * random(g), borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Un seul long plan : t (s depuis la coupure), caméra (s, o, y), cible (s, o, y), focale. */
const CAMERA: number[][] = [
  [-2, 113, -1.4, 1.55, 100, -3.6, 1.9, 60], [0, 111.5, -1.5, 1.15, 100, -3.4, 1.7, 60], [3, 110, -1.1, 1.0, 100, -0.6, 2.4, 60], [6.5, 109.3, -0.6, 2.8, 100, 0.4, 5.2, 62],
  [9.5, 108.4, -0.8, 7.2, 99.5, -4.6, 2.6, 62], [10.7, 108.3, -0.7, 8.3, 99.5, -4.4, 3.4, 62], [14.3, 108.4, -1.6, 11.2, 101, 5, 11.6, 64], [17.5, 107.6, 0.2, 17.5, 98, 0.2, 2, 66], [19, 107.8, 0.1, 18.5, 97.5, 0.2, 4, 66],
  [23, 109.6, -0.6, 19, 98, 1, 23, 62], [26, 110, -0.5, 25, 98, 1.5, 26, 62], [31, 113, -1, 38, 85, 3, 32, 62], [36, 122, -5, 55, 60, 2, 37, 64], [41, 118, -9, 57, 45, -9, 42, 60], [46, 110.5, -10, 51, 95, 4, 49, 58], [50.5, 109.8, 0.4, 56, 92, 5.4, 57.5, 60], [54, 109.8, -0.6, 63.5, 90, 4, 62.5, 60], [58, 110, -2, 74, 94, 2.4, 70, 60],
  [60, 109.5, -0.6, 77, 91, 2, 66, 60], [61.6, 109.2, -0.4, 78, 82, 0, 44, 64], [63.8, 109, -0.3, 78, 74, -1, 30, 66], [65.3, 109.5, -0.3, 80, 40, 0, 45, 66], [68, 112, -0.3, 88, 0, 4, 66, 66],
];
/** Hermite monotone : passe par chaque clé sans dépasser. */
const camera = (t: number) => {
  const K = CAMERA, n = K.length, x = Math.min(K[n - 1][0], Math.max(K[0][0], t)); let i = 0; while (i < n - 2 && x > K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0], u = (x - K[i][0]) / h, pente = (j: number, c: number) => { if (j <= 0 || j >= n - 1) return 0; const a = (K[j][c] - K[j - 1][c]) / (K[j][0] - K[j - 1][0]), b = (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  return [1, 2, 3, 4, 5, 6, 7].map((c) => (2 * u ** 3 - 3 * u * u + 1) * K[i][c] + (u ** 3 - 2 * u * u + u) * h * pente(i, c) + (3 * u * u - 2 * u ** 3) * K[i + 1][c] + (u ** 3 - u * u) * h * pente(i + 1, c));
};
/** Basculement accumulé : s'arrête au sol, avec un reste d'inclinaison après le choc. */
const tours = (t: number, v: number) => (t < impact(v) ? Math.max(0, Math.min(t, DUREE + 4)) : 0);
const flotte = (g: string, s: number, o: number, y0: number, t: number, v: number, w = 0.12, cap = 0, pivot = 0.4, derive = 0.04) => {
  const a = tours(t, v), [x, z] = rue(s + a * f2(g + "ds", -derive, derive), o + a * f2(g + "do", -derive, derive) * 0.6); return mat4(x, y0 + hauteur(t, v), z, CAP + cap + a * f2(g + "a", -w, w), a * f2(g + "b", -w, w), a * f2(g + "c", -w, w), pivot);
};
const voituresRue = (t: number): Voiture[] => garees.map((g) => { const [x, z] = rue(g.s, g.o), a = tours(t, g.v), r = t >= impact(g.v) ? 1 : 0; return { ...(g === rouge ? { modele: "citadine" as const, couleur: "#c4161f" } : Math.abs(g.s - rouge.s) < 12 && g.o > 0 ? { modele: "monospace" as const, couleur: g.s < rouge.s ? "#d9dadb" : "#1d2f4a" } : choixVoiture(g.g)), m: mat4(x, hauteur(t, g.v), z, g.cap + g.lacet * a + r * f2(g.g + "z", -0.4, 0.4), g.roulis * a, g.tangage * a, 0.55) }; });

const QUIDAMS = Array.from({ length: 30 }, (_, i) => ({ s: 52 + i * 2.05 + f2(`s${i}`, -0.8, 0.8), o: i % 3 === 2 ? f2(`o${i}`, 4.7, 5.6) : f2(`o${i}`, -6, -4.8), marche: random(`m${i}`) < 0.7 ? (random(`d${i}`) < 0.5 ? 1 : -1) * f2(`v${i}`, 1.1, 1.45) : 0, g: `n${i}` }));
QUIDAMS.push(...([[105.2, -4.9, 0, "p1"], [103.2, -5.6, 0, "p2"], [107.4, -5.3, -1.2, "p3"], [101.6, -4.5, 1.1, "p4"], [98.3, -4.6, 0, "p5"], [104, 5, -1.2, "p6"], [96, 5.2, 1.2, "p7"], ...[[101.5, -1.6], [99.8, 0.9], [97.4, -0.5], [95.6, 1.4], [93.2, -1.9], [91, 0.3], [102.6, 1.9]].map(([a, b], i) => [a, b, i % 3 ? (i % 2 ? 0.9 : -0.9) : 0, `c${i}`] as const)] as const).map(([s, o, marche, g]) => ({ s, o, marche, g })));
const passants = (t: number): Passant[] => t > 45 ? [] : QUIDAMS.map((q) => {
  const v = q.marche ? f2(q.g + "w", 0.18, 0.42) : f2(q.g + "w", 0.12, 0.24), s = q.s + q.marche * Math.min(t, 14) * (t > 0 ? 0.55 : 1), a = Math.max(0, t), [x, z] = rue(s, q.o), ph = Math.floor((((s * (q.marche < 0 ? -1 : 1)) / 1.42 + random(q.g) + 1000) % 1) * 12);
  return { graine: q.g, pose: t > 0.7 ? `flotte${Math.floor(random(q.g + "f") * 3)}` : q.marche ? `marche${String(ph).padStart(2, "0")}` : `debout${Math.floor(random(q.g + "d") * 3)}`, m: mat4(x, 0.14 + hauteur(t, v), z, (q.marche ? CAP + (q.marche < 0 ? Math.PI : 0) : f2(q.g + "c", 0, 6.28)) + a * f2(q.g + "y", -0.06, 0.06), a * f2(q.g + "r", -0.07, 0.07), a * f2(q.g + "t", -0.07, 0.07), 0.95) };
});
const Petits = ({ t }: { t: number }) => {
  const { mobilier } = useActifs(), m = useMemo(matObjets, []), g = useMemo(() => ({ velo: geoVelo(), pot: geoPot(), poubelle: geoPoubelle(), parasol: geoParasol(), plaque: geoPlaque(), papier: new THREE.PlaneGeometry(1, 1.35) }), []);
  const papiers = useMemo(() => ["#8a6a34", "#b98d3f", "#e8e3d6"].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 })), []);
  const pots = Array.from({ length: 84 }, (_, i) => { const e = i % 5, k = `pot${i}`, c = i % 4 ? 1 : -1, v = f2(k, 0.05, 0.4); return flotte(k, c > 0 ? 82 + i * 0.27 : 101 + i * 0.12, c > 0 ? 5.3 : -6.05, 7.65 + e * 3.15, t, v, 0.25, 0, 0.2, 0.05); });
  return <>
    <Instances geo={g.velo} mat={m} m={[106.6, 104.9, 100.6, 98.6, 94.5, 92, 76].map((s, i) => flotte(`ve${i}`, s, [-4.6, -4.6, 0.2, -0.9, 0.6, -0.4, 4.7][i], 0.14, t, f2(`vv${i}`, 0.3, 0.55), 0.09, f2(`vc${i}`, -0.3, 0.3), 0.5))} />
    <Instances geo={g.pot} mat={m} m={pots} />
    <Instances geo={g.poubelle} mat={m} m={[103.4, 88, 73, 60].map((s, i) => flotte(`pb${i}`, s, i % 2 ? 4.7 : -4.55, 0.14, t, 0.16 + i * 0.05, 0.1, 0, 0.5))} />
    <Instances geo={g.parasol} mat={m} m={[99.6, 96.4, 93.4].map((s, i) => flotte(`pa${i}`, s, -5.2, 0.14, t, 0.5 - i * 0.1, 0.05, 0, 1.2))} />
    <Instances geo={g.plaque} mat={m} m={[106, 95, 85, 72].map((s, i) => flotte(`pl${i}`, s, i % 2 ? -0.7 : 0.6, 0.01, t, 0.2 + i * 0.07, 0.12, 0, 0.03))} />
    {mobilier.table.map((p, k) => <Instances key={k} geo={p.geo} mat={p.mat} m={[100.2, 97.4, 94.4, 91.6].map((s, i) => flotte(`tb${i}${p.nom.includes("chair")}`, s, -5.3, 0.14, t, (p.nom.includes("chair") ? 0.24 : 0.14) + i * 0.05, 0.07, i))} />)}
    {papiers.map((mat, k) => <Instances key={k} geo={g.papier} mat={mat} m={Array.from({ length: 150 }, (_, i) => { const q = `d${k}-${i}`, e = k === 2 ? 0.2 : 0.085, M = flotte(q, f2(q + "s", 70, 112), f2(q + "o", -6, 6), 0.17, t, 0.08 + random(q + "v") ** 1.6 * 1.05, 0.7, f2(q + "k", 0, 6), 0, 0.1); return M.multiply(new THREE.Matrix4().makeRotationX(-1.57)).scale(new THREE.Vector3(e, e, e)); })} />)}
  </>;
};
/** Voitures garées le long de toutes les rues du quartier. */
const LOIN = (() => {
  const l: { x: number; z: number; cap: number; v: number; g: string }[] = [], ref = rue(100, 0);
  (ville.axes as number[][]).forEach((a, k) => { const larg = a[a.length - 1]; for (let i = 0; i + 3 < a.length - 1; i += 2) { const dx = a[i + 2] - a[i], dz = a[i + 3] - a[i + 1], L = Math.hypot(dx, dz); if (L < 6) continue; for (let d = 3; d < L - 2; d += 6.2) for (const c of [-1, 1]) {
    const g = `l${k}-${i}-${d.toFixed(0)}${c}`, w = c * Math.max(1.4, larg / 2 - 1.1), x = a[i] + (dx * d) / L - (dz / L) * w, z = a[i + 1] + (dz * d) / L + (dx / L) * w, s = (x - 232) * 0.9571 - (z + 103) * 0.2897, o = (x - 232) * 0.2897 + (z + 103) * 0.9571;
    const r = Math.hypot(x - ref[0], z - ref[1]); if ((s > 5 && s < 212 && Math.abs(o) < 9) || r > 850 || random(g) < (r > 420 ? 0.55 : 0.3)) continue; l.push({ x, z, cap: Math.atan2(-dz, dx) + (c > 0 ? Math.PI : 0), v: V_VOITURE * f2(g + "v", 0.88, 1.12), g });
  } } });
  return l;
})();
const TEINTES = ["#d9dadb", "#23262b", "#6d7378", "#b9bcc0", "#1d2f4a", "#7c1f1f", "#101214", "#8f8a80", "#e9e8e4"].map((c) => new THREE.Color(c));
const Lointaines = ({ t }: { t: number }) => {
  const geo = useMemo(geoVoitureLoin, []), mat = useMemo(matObjets, []), coul = useMemo(() => LOIN.map((v) => TEINTES[Math.floor(random(v.g + "c") * TEINTES.length)]), []);
  return <Instances geo={geo} mat={mat} coul={coul} ombre={false} m={LOIN.map((v) => { const a = tours(t, v.v); return mat4(v.x, hauteur(t, v.v), v.z, v.cap + a * f2(v.g + "y", -0.02, 0.02), a * f2(v.g + "r", -0.03, 0.03), a * f2(v.g + "t", -0.05, 0.05), 0.6); })} />;
};
const Bateaux = ({ t }: { t: number }) => { const geo = useMemo(geoBateau, []), mat = useMemo(matObjets, []); return <Instances geo={geo} mat={mat} m={([[-215, -60, 0.9], [-60, -260, 0.8], [90, -400, 0.75], [-330, 60, 1]] as const).map(([x, z, c], i) => { const v = 0.2 + i * 0.05, a = tours(t, v); return mat4(x, -7.2 + hauteur(t, v), z, c + a * 0.004, a * f2(`br${i}`, -0.008, 0.008), a * f2(`bt${i}`, 0.002, 0.007)); })} />; };

const BOUFFEES: Bouffee[] = [
  ...garees.filter((g) => g.s > 20 && g.s < 125).map((g, i): Bouffee => { const [x, z] = rue(g.s, g.o * 0.7); return { x, y: 1, z, t0: impact(g.v) - 0.03, r: 17, vx: f2(`bx${i}`, -2, 2), vz: f2(`bz${i}`, -2, 2), vy: f2(`by${i}`, 4, 17), vie: 12, op: 0.7 }; }),
  ...LOIN.filter((v) => v.x < 330 && random(v.g + "p") < 0.16).map((v, i): Bouffee => ({ x: v.x, y: 5, z: v.z, t0: impact(v.v), r: 34, vy: f2(`ly${i}`, 18, 42), vie: 16, op: 0.72 })),
];
const PRES: [number, number, number][] = [[318, -129, 75]];
const Scene = ({ t }: { t: number }) => {
  const c = useThree().camera as THREE.PerspectiveCamera, mat = useMatieres(), [s, o, y, cs, co, cy, fov] = camera(t), choc = t - impact(V_VOITURE), A = choc > 0 && choc < 0.9 ? 0.5 * (1 - choc / 0.9) ** 2 : 0, n = Math.round(t * 30), b = (k: string) => (random(k + n) - 0.5) * A;
  // léger flottement de caméra portée
  const w = (p: number, q: number) => 0.05 * Math.sin(t * p + q) + 0.03 * Math.sin(t * p * 2.3 + q * 3), [px, pz] = rue(s, o), [qx, qz] = rue(cs, co);
  c.fov = fov; c.near = 0.1; c.far = 6500; c.position.set(px + w(0.7, 1) + b("x"), y + w(0.9, 2) + b("y"), pz + w(0.6, 3)); c.up.set(0, 1, 0); c.lookAt(qx, cy + b("c") * 6, qz + b("d") * 6); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const haut = interpolate(t, [18, 34], [0, 1], borne), cible = rue(100 - 30 * haut, 0);
  return <>
    <Ciel azimut={2.72} hauteur={0.42} cible={[cible[0], 8 + y * 0.5, cible[1]]} rayon={60 + 110 * haut} />
    <Quartier pres={PRES} centre={[318, -129]} arbresPres={110} mat={mat} />
    <Voitures liste={voituresRue(t)} /><Lointaines t={t} /><Bateaux t={t} />
    {t < 62 && <Petits t={t} />}<Foule liste={passants(t)} /><Poussiere liste={BOUFFEES} t={t} />
  </>;
};

// ---------- habillage : presque aucun texte ----------
const ETIQUETTES: [number, number, string][] = [[0, 1.4, "Plus de gravité"], [1.4, 3, "Feuilles et papiers"], [3, 5.5, "Voitures"], [5.5, 8.5, "Passants"], [8.5, 13, "Vélos et terrasses"], [13, 15.6, "Pots de fleurs"], [16.2, 19.5, "Toute la rue"], [26, 30, "Au-dessus des toits"], [30, 35, "Tout Paris"], [36, 41, "air"], [50.9, 55, "1er étage de la tour Eiffel"], [60, 61.6, "La gravité revient"]];
const OMBRE = "0 3px 14px rgba(0,0,0,.75), 0 1px 3px rgba(0,0,0,.9)";
const Altitude = ({ t }: { t: number }) => {
  const o = interpolate(t, [3, 3.4, impact(V_VOITURE), impact(V_VOITURE) + 0.4], [0, 1, 1, 0], borne); if (!o) return null;
  return <div style={{ position: "absolute", left: 60, top: 398, opacity: o, fontFamily: POLICE, fontWeight: 800, color: "#fff", textShadow: OMBRE }}><span style={{ fontSize: 170, lineHeight: 0.95, letterSpacing: -6, fontVariantNumeric: "tabular-nums" }}>{Math.floor(hauteur(t, V_VOITURE))}</span><span style={{ fontSize: 64, marginLeft: 14 }}>m</span><div style={{ fontWeight: 600, fontSize: 32 }}>Voiture rouge</div></div>;
};
export const Video = ({ son = true }: { son?: boolean }) => {
  usePolices(); const f = useCurrentFrame(), { fps } = useVideoConfig(), a = useChargement(), t = (f + 0.5) / fps - DEBUT, e = ETIQUETTES.find((x) => t >= x[0] && t < x[1]), reb = Math.ceil(DUREE - t);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {a && <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}><CtxActifs.Provider value={a}><Scene t={t} /></CtxActifs.Provider></ThreeCanvas>}
      <Pellicule />
      <Question lignes={["Et si la gravité disparaissait", "pendant 60 secondes ?"]} fin={DEBUT} />
      {t >= 0 && <Chrono valeur={Math.min(t, DUREE)} duree={DUREE} sujet="" alerte={t >= DUREE} />}
      <Altitude t={t} />
      {reb >= 1 && reb <= 5 ? <div style={{ position: "absolute", left: 0, right: 0, top: 1180, textAlign: "center", fontFamily: POLICE, fontWeight: 800, fontSize: 330, lineHeight: 1, color: "#fff", textShadow: OMBRE, transform: `scale(${1 + 0.12 * Math.max(0, 1 - (t - (DUREE - reb)) * 6)})` }}>{reb}</div>
        : e && <div style={{ position: "absolute", left: 60, right: 150, top: 1370, textAlign: "center", fontFamily: POLICE, fontWeight: 800, fontSize: 66, color: "#fff", textShadow: OMBRE, opacity: interpolate(t, [e[0], e[0] + 0.12, e[1] - 0.2, e[1]], [0, 1, 1, 0], borne) }}>{e[2] === "air" ? `Air : −${Math.round(airPerdu(t) * 100)} %` : e[2]}</div>}
      <Mentions pseudo="@flavhbt1" osm />
      {son && <Audio src={staticFile("mix.wav")} />}
    </AbsoluteFill>
  );
};
