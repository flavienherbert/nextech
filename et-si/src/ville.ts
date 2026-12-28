import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "remotion";
import ville from "./donnees/ville.json";

type P = [number, number];
const aire = (p: P[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Décale le contour vers l'intérieur de d mètres (pour le brisis du toit). */
const retrait = (p: P[], d: number): P[] => p.map((c, i) => {
  const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
  const n = (u: P, v: P): P => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; };
  const m = n(a, c), q = n(c, b), k = Math.max(0.5, 1 + m[0] * q[0] + m[1] * q[1]);
  return [c[0] + ((m[0] + q[0]) / k) * d, c[1] + ((m[1] + q[1]) / k) * d];
});

const ruban = (bas: P[], haut: P[], y0: number, y1: number, col: THREE.Color) => {
  const pos: number[] = [], uv: number[] = [], cols: number[] = [];
  let u = 0;
  bas.forEach((a, i) => {
    const j = (i + 1) % bas.length, b = bas[j], c = haut[j], e = haut[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const v = [[a[0], y0, a[1]], [e[0], y1, e[1]], [c[0], y1, c[1]], [b[0], y0, b[1]]];
    const t = [[u, y0], [u, y1], [u + l, y1], [u + l, y0]];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...v[k]); uv.push(...t[k]); cols.push(col.r, col.g, col.b); }
    u += l;
  });
  return geo(pos, uv, cols);
};
const geo = (pos: number[], uv: number[], cols: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
};
const dalle = (p: P[], y: number, col: THREE.Color) => {
  const v = p.map((q) => new THREE.Vector2(q[0], q[1]));
  const pos: number[] = [], uv: number[] = [], cols: number[] = [];
  for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const k of [t[0], t[2], t[1]]) {
    pos.push(v[k].x, y, v[k].y); uv.push(v[k].x, v[k].y); cols.push(col.r, col.g, col.b);
  }
  return geo(pos, uv, cols);
};

export const construireVille = () => {
  const murs: THREE.BufferGeometry[] = [], toits: THREE.BufferGeometry[] = [];
  for (const b of ville.batiments) {
    let p = b.p as P[];
    if (aire(p) < 0) p = [...p].reverse();
    const r = (k: string) => random(`${b.id}-${k}`);
    if (b.acier) continue; // tour Eiffel : voir Eiffel.tsx
    const pierre = new THREE.Color().setHSL(0.095 + r("h") * 0.025, 0.16 + r("s") * 0.16, 0.6 + r("l") * 0.17);
    const zinc = new THREE.Color().setHSL(0.58, 0.05 + r("zs") * 0.05, 0.3 + r("zl") * 0.12);
    const mansarde = b.h > 11 && aire(p) > 90;
    const y = mansarde ? b.h - 3.4 : b.h;
    murs.push(ruban(p, p, b.b, y, pierre));
    const haut = mansarde ? retrait(p, 1.3) : p;
    if (mansarde) toits.push(ruban(p, haut, y, b.h, zinc));
    toits.push(dalle(haut, b.h, zinc));
  }
  return { murs: mergeGeometries(murs)!, toits: mergeGeometries(toits)! };
};

/** Façade haussmannienne dessinée : 4 travées x 4 étages = 12 x 12,8 m. */
export const textureFacade = () => {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, N, N);
  const L = N / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const X = i * L, Y = j * L, s = `f${i}${j}`;
    x.fillStyle = "rgba(90,75,55,.28)"; for (let k = 0; k < 6; k++) x.fillRect(X, Y + k * L / 6, L, 2);
    x.fillStyle = "#cfc6b6"; x.fillRect(X + L * .27, Y + L * .12, L * .46, L * .76);
    x.fillStyle = "#e9e2d4"; x.fillRect(X + L * .25, Y + L * .08, L * .5, L * .05);
    const v = x.createLinearGradient(0, Y + L * .16, 0, Y + L * .86), n = 25 + random(s) * 40;
    v.addColorStop(0, `rgb(${n + 25},${n + 32},${n + 42})`); v.addColorStop(1, `rgb(${n * .5},${n * .5},${n * .55})`);
    x.fillStyle = v; x.fillRect(X + L * .32, Y + L * .16, L * .36, L * .7);
    x.fillStyle = "#d8d2c6"; x.fillRect(X + L * .49, Y + L * .16, L * .02, L * .7); x.fillRect(X + L * .32, Y + L * .38, L * .36, L * .015);
    if (random(s + "volet") > .7) { x.fillStyle = "rgba(225,220,208,.85)"; x.fillRect(X + L * .32, Y + L * .16, L * .36, L * .7 * random(s + "v")); }
    x.fillStyle = "#26272a"; for (let k = 0; k < 13; k++) x.fillRect(X + L * (.25 + k * .0405), Y + L * .66, 3, L * .21);
    x.fillRect(X + L * .24, Y + L * .65, L * .52, 5); x.fillRect(X + L * .24, Y + L * .87, L * .52, 6);
  }
  for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(60,50,38,${.03 + random(`s${k}`) * .07})`; x.fillRect(random(`x${k}`) * N, random(`y${k}`) * N, 3 + random(`w${k}`) * 16, 60 + random(`t${k}`) * 320); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 12, 1 / 12.8); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
