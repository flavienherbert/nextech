import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "remotion";
import ville from "../donnees/ville.json";

export type P = [number, number];
type Bat = { id: number; h: number; b: number; p: P[]; f: string };
const RDC = 4.3, ETAGE = 3.15, TRAVEE = 2.75;

class Tampon {
  pos: number[] = []; uv: number[] = []; col: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], t: number[][], ca: THREE.Color, cb = ca) {
    const V = [a, b, c, d], C = [ca, ca, cb, cb];
    for (const k of [0, 2, 1, 0, 3, 2]) { this.pos.push(...V[k]); this.uv.push(...t[k]); this.col.push(C[k].r, C[k].g, C[k].b); }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}
const normales = (p: P[]) => p.map((a, i): P => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
/** Décale le contour de d mètres vers l'extérieur (négatif : intérieur). */
const decale = (p: P[], n: P[], d: number): P[] => p.map((c, i) => {
  const m = n[(i + p.length - 1) % p.length], q = n[i], k = Math.max(0.45, 1 + m[0] * q[0] + m[1] * q[1]);
  return [c[0] + ((m[0] + q[0]) / k) * d, c[1] + ((m[1] + q[1]) / k) * d];
});

export type Pose = { m: THREE.Matrix4 };
export type Ville = ReturnType<typeof construireVille>;

/** pres : zones (x, z, rayon) où les façades reçoivent des fenêtres et balcons en relief. */
export const construireVille = (pres: [number, number, number][], garder: (b: Bat) => boolean = () => true) => {
  const etages = new Tampon(), rdc = new Tampon(), toits = new Tampon(), pierre = new Tampon();
  const fenetres: THREE.Matrix4[] = [], balcons: THREE.Matrix4[] = [], lucarnes: THREE.Matrix4[] = [], cheminees: THREE.Matrix4[] = [];
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const base = (x: number, y: number, z: number, n: P, sx = 1, sy = 1, sz = 1) => {
    Z.set(n[0], 0, n[1]); X.crossVectors(Y, Z);
    return new THREE.Matrix4().makeBasis(X, Y, Z).scale(new THREE.Vector3(sx, sy, sz)).setPosition(x, y, z);
  };
  for (const b of (ville.batiments as unknown as Bat[]).filter(garder)) {
    const p = b.p, r = (k: string) => random(`${b.id}-${k}`), N = normales(p);
    const surface = Math.abs(p.reduce((s, a, i) => { const c = p[(i + 1) % p.length]; return s + a[0] * c[1] - c[0] * a[1]; }, 0) / 2);
    const teinte = new THREE.Color().setHSL(0.082 + r("h") * 0.028, 0.24 + r("s") * 0.2, 0.58 + r("l") * 0.18);
    const sale = teinte.clone().multiplyScalar(0.62), blanc = new THREE.Color(1, 1, 1);
    const zinc = new THREE.Color().setHSL(0.58, 0.05 + r("zs") * 0.07, 0.42 + r("zl") * 0.2);
    const comble = b.h > 11 && surface > 90 ? 3.3 : 0, hMur = b.h - comble, haut = hMur > 7;
    const nE = haut ? Math.max(1, Math.round((hMur - RDC) / ETAGE)) : 0, eE = haut ? (hMur - RDC) / nE : 0;
    const u0 = Math.floor(r("u") * 4), v0 = Math.floor(r("v") * 4);
    p.forEach((a, i) => {
      if (b.f[i] === "0" && b.h < 40) return;
      const c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < 0.05) return;
      const n = N[i], nT = Math.round(l / TRAVEE), aveugle = nT < 1, u1 = u0 + (aveugle ? 0.12 : nT);
      const w = (q: P, y: number) => [q[0], y, q[1]], yb = b.b, yr = haut ? Math.max(yb, RDC) : hMur;
      if (yb < RDC) rdc.quad(w(a, yb), w(c, yb), w(c, yr), w(a, yr), [[u0 / 4, 0], [u1 / 4, 0], [u1 / 4, 1], [u0 / 4, 1]], sale, teinte);
      if (haut) etages.quad(w(a, yr), w(c, yr), w(c, hMur), w(a, hMur), [[u0 / 4, v0 / 4], [u1 / 4, v0 / 4], [u1 / 4, (v0 + nE) / 4], [u0 / 4, (v0 + nE) / 4]], teinte.clone().multiplyScalar(0.93), teinte);
      const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      if (haut && !aveugle && pres.some((q) => Math.hypot(mx - q[0], mz - q[1]) < q[2] + l / 2)) {
        for (let e = 0; e < nE; e++) for (let t = 0; t < nT; t++) {
          const k = (t + 0.5) / nT, x = a[0] + (c[0] - a[0]) * k, z = a[1] + (c[1] - a[1]) * k, y = RDC + e * eE;
          fenetres.push(base(x, y, z, n, (l / nT) / TRAVEE, eE / ETAGE, 1));
          if (e === 1 || e === nE - 1) balcons.push(base(x, y, z, n, l / nT, 1, 1.5));
          else balcons.push(base(x, y, z, n, 1.35, 1, 0.45));
        }
      }
      if (comble && !aveugle && l > 4) for (let t = 0; t < nT; t += 1 + (nT > 7 ? 1 : 0)) {
        const k = (t + 0.5) / nT; lucarnes.push(base(a[0] + (c[0] - a[0]) * k - n[0] * 0.35, hMur + 0.45, a[1] + (c[1] - a[1]) * k - n[1] * 0.35, n));
      }
    });
    // Corniches : bandeau d'entresol, corniche haute
    if (haut) for (const [y, e, s] of [[RDC - 0.15, 0.3, 0.22], [hMur - 0.35, 0.5, 0.42]] as const) {
      const o = decale(p, N, s);
      p.forEach((a, i) => {
        if (b.f[i] === "0") return;
        const j = (i + 1) % p.length, c = p[j];
        const q = (z: P, h: number) => [z[0], h, z[1]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
        pierre.quad(q(o[i], y), q(o[j], y), q(o[j], y + e), q(o[i], y + e), uv, teinte);
        pierre.quad(q(o[i], y + e), q(o[j], y + e), q(c, y + e), q(a, y + e), uv, blanc.clone().multiplyScalar(0.6));
        pierre.quad(q(a, y), q(c, y), q(o[j], y), q(o[i], y), uv, sale);
      });
    }
    // Toit : brisis puis terrasson de zinc
    let sommet = p;
    if (comble) {
      sommet = decale(p, N, -1.15); let u = 0;
      p.forEach((a, i) => {
        const j = (i + 1) % p.length, c = p[j], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        toits.quad([a[0], hMur, a[1]], [c[0], hMur, c[1]], [sommet[j][0], b.h, sommet[j][1]], [sommet[i][0], b.h, sommet[i][1]], [[u / 5, 0], [(u + l) / 5, 0], [(u + l) / 5, 0.7], [u / 5, 0.7]], zinc.clone().multiplyScalar(0.72), zinc.clone().multiplyScalar(0.8)); u += l;
      });
    }
    const V = sommet.map((q) => new THREE.Vector2(q[0], q[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(V, [])) {
      const s = (V[t[1]].x - V[t[0]].x) * (V[t[2]].y - V[t[0]].y) - (V[t[1]].y - V[t[0]].y) * (V[t[2]].x - V[t[0]].x) > 0 ? [t[0], t[2], t[1]] : t;
      const ang = N[0], cs = ang[0], sn = ang[1];
      for (const k of s) { toits.pos.push(V[k].x, b.h, V[k].y); toits.uv.push((V[k].x * -sn + V[k].y * cs) / 5, (V[k].x * cs + V[k].y * sn) / 5); toits.col.push(zinc.r, zinc.g, zinc.b); }
    }
    if (comble) p.forEach((a, i) => {
      if (r(`c${i}`) > 0.45) return; const c = p[(i + 1) % p.length]; if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 6) return;
      const k = 0.15 + r(`k${i}`) * 0.7, n = N[i], d = 2.4 + r(`d${i}`) * 1.5;
      cheminees.push(base(a[0] + (c[0] - a[0]) * k - n[0] * d, b.h, a[1] + (c[1] - a[1]) * k - n[1] * d, n, 1, 0.8 + r(`y${i}`) * 0.7, 0.8 + r(`z${i}`) * 1.4));
    });
  }
  return { etages: etages.geo(), rdc: rdc.geo(), toits: toits.geo(), pierre: pierre.geo(), fenetres, balcons, lucarnes, cheminees };
};

const boite = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
/** Encadrement en saillie d'une fenêtre (module d'une travée x un étage). */
export const geoFenetre = () => mergeGeometries([
  boite(0.16, 2.2, 0.14, -0.62, 1.42, 0.07), boite(0.16, 2.2, 0.14, 0.62, 1.42, 0.07), boite(1.56, 0.16, 0.2, 0, 2.58, 0.1), boite(1.72, 0.1, 0.3, 0, 2.72, 0.15), boite(1.5, 0.1, 0.2, 0, 0.3, 0.1),
])!;
/** Garde-corps en fer d'un mètre de large et 0,5 m de profondeur, étiré selon le besoin. */
export const geoBalcon = () => {
  const g = [boite(1, 0.05, 0.05, 0, 1.12, 0.5), boite(1, 0.04, 0.04, 0, 0.32, 0.5), boite(1, 0.04, 0.04, 0, 0.95, 0.5)];
  for (let k = 0; k < 11; k++) g.push(boite(0.018, 0.85, 0.03, -0.5 + (k + 0.5) / 11, 0.7, 0.5));
  return mergeGeometries(g)!;
};
export const geoDalle = () => boite(1, 0.13, 0.54, 0, 0.21, 0.27);
export const geoLucarne = () => mergeGeometries([boite(1.25, 1.75, 1.2, 0, 0.9, -0.45), boite(1.5, 0.14, 1.4, 0, 1.82, -0.4), boite(1.3, 0.12, 1.3, 0, 1.94, -0.4)])!;
export const geoVitreLucarne = () => new THREE.PlaneGeometry(0.85, 1.35).translate(0, 0.92, 0.16);
export const geoCheminee = () => {
  const g: THREE.BufferGeometry[] = [boite(0.6, 1.7, 2.2, 0, 0.85, 0), boite(0.72, 0.12, 2.34, 0, 1.72, 0)];
  for (let k = 0; k < 5; k++) g.push(new THREE.CylinderGeometry(0.1, 0.13, 0.55, 7).translate(0, 2.05, -0.88 + k * 0.44));
  return mergeGeometries(g.map((x) => x.index ? x.toNonIndexed() : x))!;
};
