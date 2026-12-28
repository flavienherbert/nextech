import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CtxActifs, useActifs, useChargement } from "../../src/commun/actifs";
import { choixVoiture, Foule, mat4, Passant, Voiture, Voitures } from "../../src/commun/Acteurs";
import { construireVille, P } from "../../src/commun/batiments";
import { Bouffee, EauProche, matFissures, Planete, Poussiere } from "../../src/commun/Effets";
import { Chiffre, Chrono, GrosChiffre, instant, Mentions, Pellicule, Question, SousTitres, usePolices } from "../../src/commun/Habillage";
import { Jambes } from "../../src/commun/Chaussures";
import { Roue } from "../../src/commun/Roue";
import { Instances } from "../../src/commun/Instances";
import { Ciel, Immeubles, Lumiere, Quartier, useMatieres } from "../../src/commun/Ville";
import ville from "../../src/donnees/ville.json";
import chute from "./chute.json";
import { CAP, DIR, DUREE, garees, hauteur, NOR, rue, V_SAUT } from "./physique";

type V3 = [number, number, number];
type Vue = { p: V3; c: V3; fov: number };
type Plan = { id: string; de: number; a: number; cam: [Vue, Vue]; sim: (t: number) => number; sujet?: string; lum?: Partial<Lumiere>; doux?: boolean; decor?: "rue" | "avenue" | "seine" | "espace" | "ciel"; secousse?: number };
const R = (s: number, o: number, y: number): V3 => { const [x, z] = rue(s, o); return [x, y, z]; };
// Avenue de la Bourdonnais, tronçon rectiligne
const AV: P = [298, -39], DA: P = [0.7185, 0.6955], NA: P = [-0.6955, 0.7185];
const av = (s: number, o: number): P => [AV[0] + DA[0] * s + NA[0] * o, AV[1] + DA[1] * s + NA[1] * o];
const Av = (s: number, o: number, y: number): V3 => { const [x, z] = av(s, o); return [x, y, z]; };
const CAPA = Math.atan2(-DA[1], DA[0]);
export const HEROS = 69045127;
const JS = 137, JO = -5.75; // le sauteur, au pied d'une façade
const RAPIDE = { s0: 48, v: 50 / 3.6, o: 1.7 };
const reel = (t0: number, k = 1) => (t: number) => (t - t0) * k;
const lent = (t1: number, s1: number, t2: number, s2: number) => (t: number) => s1 + ((t - t1) * (s2 - s1)) / (t2 - t1);

export const PLANS: Plan[] = [
  { id: "ouverture", de: 0, a: 2.9, sim: lent(0, 3.3, 2.9, 4.5), cam: [{ p: R(121, 0.7, 1.25), c: R(60, -4, 13), fov: 66 }, { p: R(115, 0.3, 1.7), c: R(60, -4, 13), fov: 62 }] },
  { id: "plongee", de: 2.9, a: 4.9, sim: lent(2.9, 4.55, 4.9, 5.5), sujet: undefined, cam: [{ p: R(100, 1.2, 15), c: R(82, 0, 0), fov: 58 }, { p: R(97, 0.6, 11.5), c: R(82, 0, 0), fov: 60 }] },
  { id: "paris", de: 4.9, a: 7.25, sim: () => -9, lum: { rayon: 330, cible: [180, 0, 0] }, decor: "ciel", cam: [{ p: [455, 82, 95], c: [30, 92, -20], fov: 54 }, { p: [415, 66, 60], c: [20, 96, -20], fov: 54 }] },
  { id: "rue-normale", de: 7.25, a: 10.5, sim: (t) => t - 10.56, cam: [{ p: R(158, 0.6, 1.65), c: R(110, -1.6, 5.2), fov: 60 }, { p: R(151, 0.2, 1.65), c: R(105, -1.6, 5.6), fov: 60 }] },
  { id: "declencheur", de: 10.5, a: 13.2, sim: reel(10.56), sujet: "Gravité coupée", cam: [{ p: R(111, 0.2, 1.1), c: R(99, -5, 1.7), fov: 56 }, { p: R(109.5, 0, 1.35), c: R(99, -4.8, 2.5), fov: 56 }] },
  { id: "chaussures", de: 13.2, a: 18.5, sim: reel(13.3), sujet: "Toi, immobile", lum: { rayon: 22, cible: R(122, -5, 0) }, cam: [{ p: R(120.75, -4.86, 0.4), c: R(122, -5.6, 0.2), fov: 44 }, { p: R(120.9, -4.95, 0.34), c: R(122, -5.6, 0.24), fov: 42 }] },
  { id: "saut", de: 18.5, a: 20.7, sim: reel(18.95), sujet: "Toi, en plein saut", cam: [{ p: R(131.6, -5.0, 1.25), c: R(JS, JO, 1.5), fov: 52 }, { p: R(131.4, -4.9, 1.0), c: R(JS, JO, 4.6), fov: 58 }] },
  { id: "saut-facade", de: 20.7, a: 23.95, sim: reel(18.95), sujet: "Toi, en plein saut", cam: [{ p: R(143.5, -0.6, 5.2), c: R(JS, JO, 5.6), fov: 52 }, { p: R(144, 0.2, 13.4), c: R(JS, JO, 12.6), fov: 54 }] },
  { id: "roue", de: 23.95, a: 25.9, sim: reel(24.75), sujet: "Voiture garée", lum: { rayon: 25, cible: R(120, -3, 0), azimut: 1.75, hauteur: 1.05 }, cam: [{ p: R(0, 0, 0.42), c: R(0, 0, 0.5), fov: 44 }, { p: R(0, 0, 0.42), c: R(0, 0, 0.75), fov: 44 }] },
  { id: "file", de: 25.9, a: 30.2, sim: reel(24.75), sujet: "Voitures garées", cam: [{ p: R(74, 1.3, 1.5), c: R(125, -1.5, 3.4), fov: 60 }, { p: R(82, 0.3, 2.1), c: R(125, -1.5, 5.2), fov: 62 }] },
  { id: "roule", de: 30.2, a: 32.25, sim: reel(30.2, 1.04), sujet: "Voiture à 50 km/h", decor: "avenue", doux: false, cam: [{ p: [0, 0, 0], c: [0, 0, 0], fov: 50 }, { p: [0, 0, 0], c: [0, 0, 0], fov: 50 }] },
  { id: "survol", de: 32.25, a: 34.95, sim: reel(30.2, 1.04), sujet: "Voiture à 50 km/h", decor: "avenue", cam: [{ p: Av(122, 0.4, 9), c: Av(82, 1.2, 0.5), fov: 54 }, { p: Av(131, 0.4, 11), c: Av(92, 1.2, 0.5), fov: 54 }] },
  { id: "seine", de: 34.95, a: 37.9, sim: reel(35.6), sujet: "La Seine", decor: "seine", lum: { rayon: 260, cible: [-160, 0, -120] }, cam: [{ p: [-352, 23, -165], c: [-60, 34, -80], fov: 58 }, { p: [-318, 14, -160], c: [-55, 36, -75], fov: 58 }] },
  { id: "vagues", de: 37.9, a: 41.1, sim: reel(35.6), sujet: "La Seine", decor: "seine", lum: { rayon: 90, cible: [-200, 0, -90] }, cam: [{ p: [-246, -5.9, -108], c: [-120, 8, -52], fov: 62 }, { p: [-241, -6.1, -105], c: [-120, 10, -52], fov: 62 }] },
  { id: "foule", de: 41.1, a: 42.8, sim: reel(41.0), sujet: "L'air", cam: [{ p: R(78, -15.5, 1.5), c: R(56, -12, 3.6), fov: 56 }, { p: R(75.5, -15, 1.8), c: R(54, -12, 4), fov: 56 }] },
  { id: "espace", de: 42.8, a: 46.35, sim: reel(41.0), sujet: "L'air", decor: "espace", cam: [{ p: [1.75, 1.62, 0.85], c: [-0.05, 0.86, -0.1], fov: 46 }, { p: [1.42, 1.4, 0.68], c: [-0.05, 0.98, -0.1], fov: 46 }] },
  { id: "suspendu", de: 46.35, a: 48.85, sim: (t) => (t < 48.1 ? lent(46.35, 3.9, 48.1, 5)(t) : 5), sujet: "La gravité revient", lum: { rayon: 130, cible: R(95, 0, 0) }, cam: [{ p: R(152, 0.8, 26), c: R(20, -1, 22), fov: 56 }, { p: R(143, 0.5, 21), c: R(20, -1, 22), fov: 56 }] },
  { id: "retombee", de: 48.85, a: 51.2, sim: (t) => (t < 49.55 ? 5 + (t - 48.85) * 0.03 : 5.021 + (t - 49.55)), sujet: "La gravité revient", secousse: 5.96, cam: [{ p: R(110, 0.4, 1.2), c: R(80, -0.6, 5.2), fov: 66 }, { p: R(108, 0.2, 1.35), c: R(80, -0.6, 3.6), fov: 66 }] },
  { id: "impact", de: 51.2, a: 53.72, sim: reel(46.9), sujet: "Toi, en plein saut", cam: [{ p: R(128.6, -4.7, 1.3), c: R(JS, -7.6, 10.5), fov: 62 }, { p: R(128.9, -4.7, 1.3), c: R(JS, -7.4, 6), fov: 62 }] },
  { id: "silence", de: 53.72, a: 57.1, sim: lent(53.72, 4.7, 57.1, 4.85), sujet: "Les immeubles", lum: { azimut: 0.42, hauteur: 0.6 }, cam: [{ p: R(98, 0.4, 6), c: R(27, -9, 9), fov: 56 }, { p: R(90, -1.5, 5), c: R(27, -11, 11), fov: 54 }] },
  { id: "contre-plongee", de: 57.1, a: 60.55, sim: lent(57.1, 4.85, 59.78, 5), sujet: "Les immeubles", secousse: 5.0, lum: { azimut: 0.42, hauteur: 0.6 }, cam: [{ p: R(40, -18, 1.4), c: R(27, -12.5, 13.5), fov: 66 }, { p: R(41.5, -15, 1.7), c: R(27, -13.5, 14.5), fov: 66 }] },
  { id: "charge", de: 60.55, a: 63.6, sim: lent(60.55, 5.05, 63.6, 5.4), sujet: "Les immeubles", lum: { azimut: 0.42, hauteur: 0.6 }, cam: [{ p: R(74, -20, 11), c: R(22, -14, 25), fov: 46 }, { p: R(70, -12, 12), c: R(22, -14, 25.5), fov: 46 }] },
  { id: "double", de: 63.6, a: 66.35, sim: lent(63.6, 5.4, 66.35, 5.8), sujet: "Les immeubles", secousse: 5.72, lum: { azimut: 0.42, hauteur: 0.6 }, cam: [{ p: R(88, -7, 9), c: R(20, -14, 30), fov: 62 }, { p: R(84, -8, 9), c: R(20, -14, 24), fov: 60 }] },
  { id: "fissures", de: 66.35, a: 68.2, sim: lent(66.35, 5.8, 68.2, 6.1), sujet: "Les immeubles", lum: { azimut: 0.42, hauteur: 0.6, rayon: 45, cible: R(30, -14, 6) }, cam: [{ p: R(47, -17, 5), c: R(27, -13.5, 9), fov: 56 }, { p: R(44.5, -15.5, 5.2), c: R(27, -13.8, 9.5), fov: 56 }] },
  { id: "apres", de: 68.2, a: 70.35, sim: lent(68.2, 6.1, 70.35, 8.25), sujet: "Après le retour", decor: "ciel", lum: { rayon: 330, cible: [180, 0, 0] }, cam: [{ p: [405, 60, -95], c: [40, 82, -40], fov: 58 }, { p: [440, 88, -100], c: [40, 82, -40], fov: 58 }] },
  { id: "boucle", de: 70.35, a: 72.2, sim: lent(70.35, 2.55, 72.2, 3.3), cam: [{ p: R(125.5, 1.0, 1.0), c: R(60, -4, 13), fov: 68 }, { p: R(121, 0.7, 1.25), c: R(60, -4, 13), fov: 66 }] },
];
export const DUREE_VIDEO = 72.2;
const planA = (t: number) => PLANS.find((p) => t < p.a) ?? PLANS[PLANS.length - 1];

// ---------- acteurs ----------
const fourchette = (g: string, a: number, b: number) => a + (b - a) * random(g);
const voituresRue = (t: number): Voiture[] => {
  const f = Math.min(chute.images.length - 1, Math.max(0, (t - DUREE) * chute.ips)), i0 = Math.floor(f), i1 = Math.min(chute.images.length - 1, i0 + 1), k = f - i0;
  return garees.map((g, i) => {
    let m: THREE.Matrix4;
    if (t <= DUREE) { const [x, z] = rue(g.s, g.o), a = Math.max(0, t); m = mat4(x, hauteur(t, g.v), z, g.cap + g.lacet * a, g.roulis * a, g.tangage * a, 0.55); } else {
      const A = chute.images[i0], B = chute.images[i1], j = i * 7, l = (n: number) => A[j + n] + (B[j + n] - A[j + n]) * k;
      const q = new THREE.Quaternion(A[j + 3], A[j + 4], A[j + 5], A[j + 6]).slerp(new THREE.Quaternion(B[j + 3], B[j + 4], B[j + 5], B[j + 6]), k);
      m = new THREE.Matrix4().compose(new THREE.Vector3(l(0), l(1), l(2)), q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -chute.pivot, 0));
    }
    return { ...choixVoiture(g.g), m };
  });
};
/** Voitures qui roulent dans la rue avant et pendant l'apesanteur (30 km/h). */
const circulation = (t: number): Voiture[] => [[113, "r2"], [96, "r3"]].filter(() => t < 3 && t > -8).map(([s, g]) => {
  const x = (s as number) - 8.3 * (t + 1.2), [a, b] = rue(x, -0.2), k = Math.max(0, t); return { ...choixVoiture(g as string), m: mat4(a, hauteur(t, 0.66), b, CAP + Math.PI, 0, 0.05 * k, 0.55) };
});
const V_DEBOUT = 0.17;
type Quidam = { s: number; o: number; marche: number; g: string };
const QUIDAMS: Quidam[] = [
  ...Array.from({ length: 26 }, (_, i) => ({ s: 28 + i * 6.9 + fourchette(`qs${i}`, -2, 2), o: i % 4 === 3 ? 4.85 : fourchette(`qo${i}`, -6.1, -4.95), marche: random(`qm${i}`) < 0.72 ? (random(`qd${i}`) < 0.5 ? 1 : -1) * fourchette(`qv${i}`, 1.15, 1.5) : 0, g: `q${i}` })).filter((q) => Math.abs(q.s - 122) > 4 && Math.abs(q.s - JS) > 5 && Math.abs(q.s - 101) > 5.5),
  ...Array.from({ length: 15 }, (_, i) => ({ s: fourchette(`ps${i}`, 44, 74), o: fourchette(`po${i}`, -19, -8.5), marche: random(`pm${i}`) < 0.5 ? fourchette(`pv${i}`, -1.4, 1.4) : 0, g: `p${i}` })),
  { s: 104.2, o: -5.1, marche: 0, g: "t1" }, { s: 97.6, o: -5.4, marche: 0, g: "t2" }, { s: 95.2, o: -4.8, marche: 1.2, g: "t3" }, { s: 107.4, o: -5.5, marche: -1.25, g: "t4" },
];
const passantsRue = (t: number): Passant[] => QUIDAMS.map((q) => {
  const marche = q.marche !== 0, s = q.s + q.marche * (t + 1), [x, z] = rue(s, q.o), v0 = marche ? fourchette(q.g + "w", 0.1, 0.3) : fourchette(q.g + "w", 0.13, 0.21), cap = marche ? CAP + (q.marche < 0 ? Math.PI : 0) : CAP + fourchette(q.g + "c", 0, 6.28);
  const y = 0.14 + hauteur(t, v0), a = Math.max(0, Math.min(t, DUREE)), auSol = t > DUREE && y < 0.16;
  const phase = Math.floor((((s * (q.marche < 0 ? -1 : 1)) / 1.42 + random(q.g) + 1000) % 1) * 12), pose = t > 0.7 && !auSol ? `flotte${Math.floor(random(q.g + "f") * 3)}` : auSol ? "accroupi" : marche ? `marche${String(phase).padStart(2, "0")}` : `debout${Math.floor(random(q.g + "d") * 3)}`;
  const b = t > DUREE ? 0.25 : 1;
  return { pose, graine: q.g, m: mat4(x, y, z, cap + a * fourchette(q.g + "y", -0.05, 0.05), a * fourchette(q.g + "r", -0.05, 0.05) * b, -a * fourchette(q.g + "t", -0.02, 0.07) * b, 0.95) };
});
const sauteur = (t: number): Passant => {
  const y = 0.14 + hauteur(t, V_SAUT), [x, z] = rue(JS, JO), a = Math.max(0, Math.min(t, DUREE + 0.4));
  return { pose: t < -0.12 ? "accroupi" : t < 1.5 ? "saut0" : t < DUREE + 0.15 ? "saut1" : "chute0", graine: "moi7", haut: "#c4161f", m: mat4(x, y, z, CAP + Math.PI - 0.5 + a * 0.1, 0.03 * a, -0.05 * a, 0.95) };
};
/** Feuilles et papiers soulevés du sol. */
const useDebris = (t: number, centre: P, rayon: number, n: number) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1.35), []), mats = useMemo(() => ["#8a6a34", "#b98d3f", "#e8e3d6"].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 })), []);
  return <>{mats.map((mat, k) => <Instances key={k} geo={geo} mat={mat} m={Array.from({ length: n }, (_, i) => {
    const g = `d${k}-${i}`, a = random(g + "a") * 6.283, r = Math.sqrt(random(g + "r")) * rayon, v = 0.04 + random(g + "v") ** 2 * 0.55, d = Math.max(0, Math.min(t, DUREE)), e = k === 2 ? 0.17 : 0.07;
    const x = centre[0] + r * Math.cos(a) + d * fourchette(g + "x", -0.12, 0.12), z = centre[1] + r * Math.sin(a) + d * fourchette(g + "z", -0.12, 0.12);
    return new THREE.Matrix4().compose(new THREE.Vector3(x, 0.165 + hauteur(t, v), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.57 + d * fourchette(g + "p", -0.9, 0.9), d * fourchette(g + "q", -0.9, 0.9), random(g + "s") * 6)), new THREE.Vector3(e, e, e));
  })} />)}</>;
};
const Terrasse = ({ t }: { t: number }) => {
  const { mobilier } = useActifs();
  return <>{mobilier.table.map((p, k) => <Instances key={k} geo={p.geo} mat={p.mat} m={[99.2, 101.6].map((s, i) => { const [x, z] = rue(s, -5.35), a = Math.max(0, Math.min(t, 5)), chaise = p.nom.includes("chair"), v = chaise ? 0.2 + i * 0.07 : 0.11 + i * 0.05; return mat4(x, 0.14 + hauteur(t, v), z, CAP + 0.3 + i + a * 0.04, a * (chaise ? 0.07 : -0.03), a * (chaise ? -0.05 : 0.04), 0.4); })} />)}</>;
};
const garesAvenue = Array.from({ length: 34 }, (_, i) => ({ s: 6 + Math.floor(i / 2) * 9.6 + fourchette(`as${i}`, -1, 1), o: i % 2 ? 5.35 : -5.35, g: `av${i}` })).filter((v) => random(v.g + "x") > 0.18 && !(v.o < 0 && v.s < 92));
const VoituresAvenue = ({ t }: { t: number }) => {
  const a = Math.max(0, t), s = RAPIDE.s0 + RAPIDE.v * t, [x, z] = av(s, RAPIDE.o);
  const l: Voiture[] = garesAvenue.map((v) => { const [p, q] = av(v.s, v.o); return { ...choixVoiture(v.g), m: mat4(p, hauteur(t, fourchette(v.g + "v", 0.67, 0.85)), q, CAPA + (v.o > 0 ? 0 : Math.PI), a * fourchette(v.g + "r", -0.05, 0.05), a * fourchette(v.g + "t", 0.02, 0.08), 0.55) }; });
  l.push({ modele: "suv", couleur: "#9e1b22", m: mat4(x, hauteur(t, 0.66), z, CAPA, 0.012 * a, 0.035 * a, 0.55) });
  return <Voitures liste={l} />;
};
/** Trace rouge au sol : la distance parcourue sans freins. */
const Trace = ({ t }: { t: number }) => {
  const L = Math.max(0.01, RAPIDE.v * Math.min(t, DUREE)), [x, z] = av(RAPIDE.s0 + L / 2, RAPIDE.o), m = <meshBasicMaterial color="#E5202B" toneMapped={false} />;
  return <group>
    <mesh position={[x, 0.03, z]} rotation={[0, CAPA, 0]}><boxGeometry args={[L, 0.02, 0.32]} />{m}</mesh>
    {[0, 10, 20, 30, 40, 50, 60].filter((d) => d <= L).map((d) => { const [a, b] = av(RAPIDE.s0 + d, RAPIDE.o); return <mesh key={d} position={[a, 0.03, b]} rotation={[0, CAPA, 0]}><boxGeometry args={[0.28, 0.02, 1.7]} />{m}</mesh>; })}
  </group>;
};
/** Mire de 18 cm à côté des chaussures. */
const Mire = ({ h }: { h: number }) => {
  const P0 = (d: number) => rue(121.9 + 0.51 * d, -5.62 + 0.86 * d), m = <meshBasicMaterial color="#E5202B" toneMapped={false} />, H = Math.max(0.004, h), cap = CAP - 1.035, [x, z] = P0(0.27), [xb, zb] = P0(0.06);
  return <group>
    <mesh position={[x, 0.142 + H / 2, z]} rotation={[0, cap, 0]}><boxGeometry args={[0.012, H, 0.012]} />{m}</mesh>
    {[0, H].map((y, i) => <mesh key={i} position={[xb, 0.144 + y, zb]} rotation={[0, cap, 0]}><boxGeometry args={[0.52, 0.006, 0.006]} />{m}</mesh>)}
  </group>;
};
/** Flèches de charge sur le toit : 1 fois le poids, puis 2 fois. */
const Fleches = ({ tv }: { tv: number }) => {
  const T = instant(26, "deux"), k = interpolate(tv, [60.7, 61.1, T - 0.3, T + 0.1], [0, 1, 1, 2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), y = hero.h + 1.2;
  if (k < 0.08) return null;
  return <>{[0.1, 0.3, 0.5, 0.7, 0.9].map((u) => { const x = face.a[0] + (face.b[0] - face.a[0]) * u - face.n[0] * 3, z = face.a[1] + (face.b[1] - face.a[1]) * u - face.n[1] * 3, L = 2.6 * k + 0.01; return <group key={u} position={[x, y, z]}><mesh position={[0, 0.7, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.75 * Math.min(1, k), 1.4, 24]} /><meshBasicMaterial color="#E5202B" toneMapped={false} /></mesh><mesh position={[0, 1.3 + L / 2, 0]}><boxGeometry args={[0.5, L, 0.5]} /><meshBasicMaterial color="#E5202B" toneMapped={false} /></mesh></group>; })}</>;
};

// ---------- immeuble vedette ----------
const hero = (ville.batiments as unknown as { id: number; h: number; p: P[] }[]).find((b) => b.id === HEROS)!;
const face = (() => { let best = { a: hero.p[0], b: hero.p[1], k: -9 }; hero.p.forEach((a, i) => { const b = hero.p[(i + 1) % hero.p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], k = (n[0] * DIR[0] + n[1] * DIR[1]) * Math.min(1, l / 6); if (k > best.k) best = { a, b, k }; }); const l = Math.hypot(best.b[0] - best.a[0], best.b[1] - best.a[1]); return { ...best, l, n: [(best.b[1] - best.a[1]) / l, -(best.b[0] - best.a[0]) / l] as P, m: [(best.a[0] + best.b[0]) / 2, (best.a[1] + best.b[1]) / 2] as P }; })();
const Hero = ({ mat, tv, id }: { mat: ReturnType<typeof useMatieres>; tv: number; id: string }) => {
  const v = useMemo(() => construireVille([[face.m[0], face.m[1], 60]], (b) => b.id === HEROS), []);
  const fis = useMemo(matFissures, []);
  const T1 = instant(26, "deux"), T2 = instant(27, "tombait"), T3 = instant(28, "craquent");
  // Charge = 1 − cos : deux fois le poids au pic (tassement visuel exagéré)
  const osc = (t0: number, a: number) => { const d = tv - t0; return d <= 0 ? 0 : a * Math.exp(-2.2 * d) * Math.sin(Math.min(d * 9, 60)); };
  const charge = id === "contre-plongee" ? osc(59.78, 0.02) : id === "charge" ? 0.022 * interpolate(tv, [T1 - 0.5, T1 + 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) }) : id === "double" ? osc(T2 + 0.35, 0.03) + (tv > T2 + 0.35 ? 0.012 : 0) : 0.012;
  fis.seuil.value = id === "fissures" ? interpolate(tv, [T3 - 0.6, T3 + 0.5], [0, 1.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const fantome = useMemo(() => new THREE.MeshBasicMaterial({ color: "#E5202B", transparent: true, opacity: 0.34, depthWrite: false, side: THREE.FrontSide, toneMapped: false }), []);
  const aretes = useMemo(() => new THREE.EdgesGeometry(v.toits, 28), [v]), murs = useMemo(() => { const g: number[] = []; hero.p.forEach((a, i) => { const b = hero.p[(i + 1) % hero.p.length]; for (const y of [0, 4.3, 7.4, 10.5, 13.6, 16.7, 21.4]) g.push(a[0], y, a[1], b[0], y, b[1]); g.push(a[0], 0, a[1], a[0], 21.4, a[1]); }); return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(g, 3)); }, []);
  const bloc = useMemo(() => { const s = new THREE.Shape(hero.p.map(([x, z]) => new THREE.Vector2(x, -z))); return new THREE.ExtrudeGeometry(s, { depth: 21.4, bevelEnabled: false }).rotateX(-Math.PI / 2); }, []);
  const yf = hero.h + 0.2 + 34 * (1 - interpolate(tv, [63.75, T2 + 0.38], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) }));
  return <>
    <group scale={[1, 1 - charge, 1]}><Immeubles v={v} mat={mat} /></group>
    {id === "fissures" && <mesh material={fis.m} position={[face.m[0] + face.n[0] * 0.04, 10.8, face.m[1] + face.n[1] * 0.04]} rotation={[0, Math.atan2(face.n[0], face.n[1]), 0]}><planeGeometry args={[face.l, 21.2]} /></mesh>}
    {id === "double" && <group position={[0, yf, 0]}>{[bloc, v.toits].map((g, i) => <mesh key={i} geometry={g} material={fantome} />)}{([[v.etages, mat.etages.map], [v.rdc, mat.rdc.map]] as const).map(([g, m], i) => <mesh key={"f" + i} geometry={g} renderOrder={2}><meshBasicMaterial map={m} color="#ff5058" transparent opacity={0.6} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} /></mesh>)}{[aretes, murs].map((g, i) => <lineSegments key={i} geometry={g}><lineBasicMaterial color="#ff5a62" transparent opacity={0.95} toneMapped={false} /></lineSegments>)}</group>}
  </>;
};
const Eclats = ({ t, t0 }: { t: number; t0: number }) => {
  const geo = useMemo(() => { const g = new THREE.IcosahedronGeometry(0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.2, p.getY(i) * 0.75, p.getZ(i)); g.computeVertexNormals(); return g; }, []), mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b9ab92", roughness: 1 }), []);
  const m = Array.from({ length: 90 }, (_, i) => {
    const g = `ec${i}`, d = t - t0 - random(g + "t") * 0.8; if (d < 0) return null; const k = random(g + "k") * 0.96 + 0.02, y0 = 4 + random(g + "y") * 17, y = y0 - 4.9 * d * d; const s = 0.05 + random(g + "s") ** 3 * 0.42, o = 0.15 + d * fourchette(g + "o", 0.3, 1.9);
    return new THREE.Matrix4().compose(new THREE.Vector3(face.a[0] + (face.b[0] - face.a[0]) * k + face.n[0] * o, Math.max(0.14 + s * 0.3, y), face.a[1] + (face.b[1] - face.a[1]) * k + face.n[1] * o), new THREE.Quaternion().setFromEuler(new THREE.Euler(d * 5 * random(g + "1"), d * 4 * random(g + "2"), d * 6 * random(g + "3"))), new THREE.Vector3(s, s, s));
  }).filter((x): x is THREE.Matrix4 => !!x);
  return <Instances geo={geo} mat={mat} m={m} max={90} />;
};

const bouffees = (id: string): Bouffee[] => {
  const l: Bouffee[] = [], add = (x: number, y: number, z: number, t0: number, r: number, g: string, o: Partial<Bouffee> = {}) => l.push({ x, y, z, t0, r, vx: fourchette(g + "x", -1.3, 1.3), vz: fourchette(g + "z", -1.3, 1.3), vy: fourchette(g + "y", 0.2, 1.1), ...o });
  if (id === "retombee") garees.filter((g) => g.s > 40 && g.s < 106).forEach((g, i) => { for (let k = 0; k < 3; k++) { const [x, z] = rue(g.s + fourchette(`b${i}${k}`, -2.2, 2.2), g.o * 0.8); add(x, 0.35, z, 5.94 + random(`bt${i}`) * 0.08, 2.4, `bo${i}${k}`, { op: 0.42 }); } });
  if (id === "impact") for (let k = 0; k < 14; k++) { const [x, z] = rue(JS + fourchette(`i${k}`, -1.6, 1.6), JO + fourchette(`j${k}`, -0.3, 1.8)); add(x, 0.3, z, 6.88, 2.2, `im${k}`, { vy: fourchette(`iy${k}`, 0.6, 3.6), op: 0.5 }); }
  return l;
};
const poussiereMurs = (id: string, tv: number) => {
  const l: Bouffee[] = [], pied = (n: number, t0: number, r: number, y1: number, op: number) => { for (let k = 0; k < n; k++) { const u = random(`mu${id}${k}`), y = random(`my${id}${k}`) * y1; l.push({ x: face.a[0] + (face.b[0] - face.a[0]) * u + face.n[0] * 0.8, z: face.a[1] + (face.b[1] - face.a[1]) * u + face.n[1] * 0.8, y, t0: t0 + random(`mt${id}${k}`) * 0.5, r: r * fourchette(`mr${id}${k}`, 0.6, 1.3), vx: face.n[0] * 2.4, vz: face.n[1] * 2.4, vy: -0.6, vie: 3.2, op }); } };
  if (id === "contre-plongee") pied(16, 59.78, 2.6, 20, 0.3); if (id === "double") pied(24, instant(27, "tombait") + 0.38, 4.2, 26, 0.42); if (id === "fissures") pied(22, instant(28, "craquent") - 0.35, 3.2, 20, 0.6);
  if (id === "silence") for (let k = 0; k < 14; k++) { const [x, z] = rue(fourchette(`sx${k}`, 34, 78), fourchette(`so${k}`, -20, 4)); l.push({ x, z, y: 1.2, t0: 53.2, r: 9, vy: 1.5, vie: 6, op: 0.2 }); }
  if (id === "apres") for (let k = 0; k < 46; k++) { const g = garees[Math.floor(random(`ax${k}`) * garees.length)], [x, z] = k % 2 ? rue(g.s, g.o) : av(fourchette(`aa${k}`, -80, 170), fourchette(`ab${k}`, -6, 6)); l.push({ x, z, y: 14, t0: 66 + random(`at${k}`) * 1.2, r: 30, vy: 22, vie: 9, op: 0.5 }); }
  return <Poussiere liste={l} t={tv} />;
};

// ---------- scène ----------
const PRES: [number, number, number][] = [[337, -135, 105], [255, -100, 45], [362, 24, 75]];
const Scene = ({ plan, tv }: { plan: Plan; tv: number }) => {
  const t = plan.sim(tv), { camera } = useThree(), mat = useMatieres(), c = camera as THREE.PerspectiveCamera, d = plan.decor ?? "rue";
  const k0 = Math.min(1, Math.max(0, (tv - plan.de) / (plan.a - plan.de))), k = plan.doux === false ? k0 : 0.35 * k0 + 0.65 * Easing.inOut(Easing.sin)(k0), mix = (a: V3, b: V3) => a.map((v, i) => v + (b[i] - v) * k) as V3;
  let p = mix(plan.cam[0].p, plan.cam[1].p), q = mix(plan.cam[0].c, plan.cam[1].c); const fov = plan.cam[0].fov + (plan.cam[1].fov - plan.cam[0].fov) * k;
  if (plan.id === "roue") { const g = garees.find((x) => x.o < 0 && x.s > 118)!; p = R(g.s - 3.1 + k * 0.4, -0.45, 0.36 + k * 0.1); q = R(g.s - 1.3, -2.6, 0.42 + hauteur(t, g.v) * 0.75); }
  if (plan.id === "roule") { const s = RAPIDE.s0 + RAPIDE.v * t; p = Av(s + 4.4 - k * 2.6, -4.7, 0.7); q = Av(s + 0.1, RAPIDE.o, 0.75 + hauteur(t, 0.66) * 0.72); }
  if (plan.secousse !== undefined) { const e = (t - plan.secousse) / (plan.id === "contre-plongee" || plan.id === "double" ? 0.0625 * 0.9 : 0.4), dur = plan.id === "contre-plongee" ? (tv - 59.78) / 0.4 : plan.id === "double" ? (tv - instant(27, "tombait") - 0.38) / 0.4 : e; if (dur > 0 && dur < 1) { const f = Math.round(tv * 30), A = 0.2 * (1 - dur) ** 2; p = [p[0] + (random(`s1${f}`) - 0.5) * A, p[1] + (random(`s2${f}`) - 0.5) * A, p[2] + (random(`s3${f}`) - 0.5) * A]; q = [q[0] + (random(`s4${f}`) - 0.5) * A * 4, q[1] + (random(`s5${f}`) - 0.5) * A * 4, q[2]]; } }
  c.fov = fov; c.near = d === "espace" ? 0.01 : d === "ciel" ? 3 : 0.12; c.far = 6500; c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...q); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const soleil = useMemo(() => new THREE.Vector3(0.62, 0.42, 0.66).normalize(), []);
  const cr = useMemo(() => rue(110, 0), []), debris = useDebris(t, plan.id === "chaussures" ? rue(122, -5) : plan.id === "foule" ? rue(62, -13) : rue(104, -3), plan.id === "chaussures" ? 3.2 : 17, plan.id === "chaussures" ? 9 : 75);
  const { scene } = useThree();
  const lum: Lumiere = { azimut: 2.72, hauteur: 0.42, cible: d === "avenue" ? Av(95, 0, 0) : R(96, -3, 0), rayon: d === "avenue" ? 95 : 85, ...plan.lum };
  if (d === "espace") { scene.background = new THREE.Color("#000"); scene.fog = null; scene.environment = null; return <Planete rot={[0, tv]} gonfle={Easing.inOut(Easing.quad)(Math.min(1, Math.max(0, (tv - 43.3) / 2.6)))} soleil={soleil} />; }
  return <>
    <Ciel {...lum} />
    <Quartier pres={PRES} centre={d === "seine" ? [-140, -60] : d === "avenue" ? [362, 24] : [285, -110]} arbresPres={d === "ciel" ? 90 : 120} sauf={HEROS} mat={mat} />
    <Hero mat={mat} tv={tv} id={plan.id} />
    {d === "avenue" ? <><VoituresAvenue t={t} /><Trace t={t} /></> : d === "seine" ? <EauProche t={t} centre={plan.id === "vagues" ? [-216, -94] : [-245, -130]} taille={plan.id === "vagues" ? 64 : 110} y={-7.32} /> : <>
      <Voitures liste={[...voituresRue(plan.id === "silence" || plan.id === "contre-plongee" || plan.id === "charge" || plan.id === "double" || plan.id === "fissures" || plan.id === "apres" ? 7.9 : t), ...(plan.id === "file" ? [] : circulation(t))]} />
      {!["silence", "contre-plongee", "charge", "double", "fissures", "apres"].includes(plan.id) && <>{plan.id === "chaussures" && <Jambes m={mat4(rue(122, -5.6)[0], 0.14 + hauteur(t, 0), rue(122, -5.6)[1], CAP + 2.52, 0.004 * t)} />}<Foule liste={plan.id === "chaussures" ? [] : plan.id.startsWith("saut") || plan.id === "impact" ? [sauteur(t)] : passantsRue(t)} />{d !== "ciel" && <Terrasse t={t} />}{d !== "ciel" && debris}</>}
      {plan.id === "chaussures" && <Mire h={hauteur(t, 0)} />}
      {(plan.id === "retombee" || plan.id === "impact") && <Poussiere liste={bouffees(plan.id)} t={t} />}
      {plan.id === "fissures" && <Eclats t={tv} t0={instant(28, "craquent") - 0.2} />}
      {plan.id === "roue" && (() => { const i = garees.findIndex((x) => x.o < 0 && x.s > 118), M = voituresRue(t)[i].m; return [-1.565, 1.65].flatMap((x) => [1, -1].map((c) => <Roue key={`${x}${c}`} m={M.clone().multiply(new THREE.Matrix4().makeRotationY(c > 0 ? 0 : Math.PI).setPosition(x, 0.359, c * 0.835))} R={0.378} l={0.3} />)); })()}
      {plan.id === "charge" && <Fleches tv={tv} />}
      {poussiereMurs(plan.id, tv)}
    </>}
    <mesh position={[cr[0], -50, cr[1]]}><boxGeometry args={[0.01, 0.01, 0.01]} /></mesh>
  </>;
};

// ---------- habillage ----------
const CHIFFRES: Chiffre[] = [
  { de: 15.6, fige: instant(7, "18"), a: 18.5, val: 18, unite: "cm", note: "effet de la rotation seule" },
  { de: 21.1, fige: instant(9, "12"), a: 23.95, val: 12, unite: "m" },
  { de: 27.2, fige: instant(11, "4"), a: 30.2, val: 4, avant: "≈ ", unite: "m" },
  { de: 32.4, fige: instant(13, "69"), a: 34.95, val: 69, unite: "m", note: "sans freins" },
  { de: 38.1, fige: instant(16, "8"), a: 41.1, val: 8, unite: "t/m²", note: "pression de l'air" },
  { de: 44.0, fige: instant(18, "18"), a: 46.35, val: 18, avant: "−", unite: "%", note: "atmosphère exagérée à l'écran" },
  { de: 51.9, fige: instant(22, "55"), a: 54.35, val: 55, unite: "km/h" },
  { de: 60.8, fige: instant(26, "deux"), a: 63.6, val: 2, avant: "× ", unite: "", note: "leur propre poids" },
];
export const Video = ({ son = true }: { son?: boolean }) => {
  usePolices(); const f = useCurrentFrame(), { fps } = useVideoConfig(), a = useChargement(), tv = (f + 0.5) / fps, plan = planA(tv), s = plan.sim(tv);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {a && <ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}><CtxActifs.Provider value={a}><Scene plan={plan} tv={tv} /></CtxActifs.Provider></ThreeCanvas>}
      <Pellicule />
      <Question lignes={["Et si la gravité disparaissait", "pendant 5 secondes ?"]} fin={2.95} />
      {plan.sujet && <Chrono valeur={s} sujet={plan.sujet} alerte={s >= DUREE} />}
      {CHIFFRES.map((c, i) => <GrosChiffre key={i} c={c} />)}
      <SousTitres /><Mentions pseudo="@flavhbt1" osm={plan.decor !== "espace"} />
      {son && <Audio src={staticFile("voix.mp3")} />}
    </AbsoluteFill>
  );
};
void NOR; void interpolate;
