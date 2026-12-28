/** 60 secondes sans gravité. t = secondes depuis la coupure. Unités SI. */
import { random } from "remotion";
import { A_ROT, G, garees as rangee } from "../gravite-5-secondes/physique";
export { CAP, rue } from "../gravite-5-secondes/physique";
export const DUREE = 60, DEBUT = 2, FIN_VIDEO = 70;
/** Hauteur gagnée ; après DUREE, chute libre jusqu'au niveau de départ. */
export const hauteur = (t: number, v: number) => {
  if (t <= 0) return 0; const a = Math.min(t, DUREE), h = v * a + (A_ROT * a * a) / 2; if (t <= DUREE) return h;
  const d = t - DUREE; return Math.max(0, h + (v + A_ROT * DUREE) * d - (G * d * d) / 2);
};
export const impact = (v: number) => { const V = v + A_ROT * DUREE, H = v * DUREE + (A_ROT * DUREE ** 2) / 2; return DUREE + (V + Math.sqrt(V * V + 2 * G * H)) / G; };
export const V_VOITURE = 0.76;
/** Baisse de pression au sol (colonne d'air 1D adiabatique, voir calculs.py). */
const AIR: [number, number][] = [[0, 0], [5, 0.178], [10, 0.316], [20, 0.51], [30, 0.636], [40, 0.721], [60, 0.821]];
export const airPerdu = (t: number) => { const x = Math.min(60, Math.max(0, t)); for (let i = 1; i < AIR.length; i++) if (x <= AIR[i][0]) { const [a, b] = [AIR[i - 1], AIR[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return 0.821; };
export const ROUGE_S = 100;
export const garees = rangee.filter((g) => !(g.o < 0 && g.s > 92 && g.s < 118) && !(g.o > 0 && g.s > 103 && g.s < 117)).map((g) => ({ ...g, lacet: g.lacet * 0.2, tangage: g.tangage * 0.55 * (random(g.g + "sens") > 0.5 ? 1 : -1), roulis: g.roulis * 0.6, v: V_VOITURE * (0.9 + random(g.g + "v") * 0.2) }));
export const rouge = garees.reduce((m, g) => (g.o > 0 && Math.abs(g.s - ROUGE_S) < Math.abs(m.s - ROUGE_S) ? g : m), garees[garees.length - 1]);
rouge.v = V_VOITURE; rouge.tangage = 0.045; rouge.roulis = 0.02; rouge.lacet = 0.012;
