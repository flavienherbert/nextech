/** Physique du sujet. Unités SI. t = secondes depuis la disparition de la gravité. */
import { random } from "remotion";
export const G = 9.80665, DUREE = 5, A_ROT = 0.01466; // accélération verticale due à la rotation à Paris
export const V_SAUT = Math.sqrt(2 * G * 0.287);
/** Hauteur d'un corps parti à v0 (m/s), pendant l'apesanteur puis après le retour de la gravité (sans rebond). */
export const hauteur = (t: number, v0: number) => {
  if (t <= 0) return 0;
  const a = Math.min(t, DUREE), h = v0 * a + (A_ROT * a * a) / 2; if (t <= DUREE) return h;
  const d = t - DUREE; return Math.max(0, h + (v0 + A_ROT * DUREE) * d - (G * d * d) / 2);
};
// Rue de Monttessuy : s = mètres depuis l'avenue de la Bourdonnais, o = écart à l'axe (positif : côté sud)
export const A = [232, -103] as const, DIR = [0.9571, -0.2897] as const, NOR = [0.2897, 0.9571] as const;
export const rue = (s: number, o: number): [number, number] => [A[0] + DIR[0] * s + NOR[0] * o, A[1] + DIR[1] * s + NOR[1] * o];
export const CAP = Math.atan2(-DIR[1], DIR[0]); // cap qui s'éloigne de la tour
export type Garee = { s: number; o: number; g: string; cap: number; v: number; tangage: number; roulis: number; lacet: number };
export const garees: Garee[] = (() => {
  const l: Garee[] = [];
  for (const o of [-3.15, 3.15]) for (let s = 14; s < 205; s += 5.75) {
    const g = `v${o}${s}`; if (random(g + "vide") < 0.14 || (o < 0 && s > 96 && s < 106)) continue;
    l.push({ s: s + (random(g + "s") - 0.5) * 0.6, o: o + (random(g + "o") - 0.5) * 0.15, g, cap: CAP + (o > 0 ? Math.PI : 0) + (random(g + "c") - 0.5) * 0.04,
      v: 0.76 * (0.88 + random(g + "v") * 0.24), tangage: 0.035 + random(g + "t") * 0.075, roulis: (random(g + "r") - 0.5) * 0.12, lacet: (random(g + "l") - 0.5) * 0.06 });
  }
  return l;
})();
