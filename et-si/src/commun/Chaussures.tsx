import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Surface tendue entre des sections successives (anneaux de même nombre de points). */
const loft = (S: THREE.Vector3[][]) => {
  const n = S[0].length, p: number[] = [], ix: number[] = []; S.forEach((r) => r.forEach((v) => p.push(v.x, v.y, v.z)));
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; ix.push(a, b, c, b, d, c); }
  for (const [i, s] of [[0, 1], [S.length - 1, -1]] as const) { const c = S[i].reduce((a, v) => a.clone().add(v), new THREE.Vector3()).divideScalar(n), k = p.length / 3; p.push(c.x, c.y, c.z); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); s > 0 ? ix.push(k, b, a) : ix.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const L = 0.29, lerp = (t: [number, number][], x: number) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = [t[i - 1], t[i]], k = (x - a[0]) / (b[0] - a[0]), e = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * e; } return t[t.length - 1][1]; };
const largeur: [number, number][] = [[0, 0.018], [0.06, 0.031], [0.25, 0.034], [0.45, 0.035], [0.7, 0.047], [0.88, 0.042], [0.97, 0.026], [1, 0.008]];
const dessus: [number, number][] = [[0, 0.075], [0.08, 0.098], [0.3, 0.1], [0.45, 0.088], [0.7, 0.056], [0.9, 0.044], [1, 0.03]];
const sections = (y0: (u: number) => number, y1: (u: number) => number, e: number, rond: number) => Array.from({ length: 40 }, (_, i) => { const u = i / 39, w = lerp(largeur, u) + e, a = y0(u), b = y1(u); return Array.from({ length: 28 }, (_, j) => { const t = (j / 28) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), P = 2 / rond; return new THREE.Vector3(u * L - 0.09, (a + b) / 2 + ((b - a) / 2) * Math.sign(s) * Math.abs(s) ** P, w * Math.sign(c) * Math.abs(c) ** P); }); });

/** Deux jambes de pantalon et une paire de baskets, pour les gros plans. Avant = +x, semelle à y=0. */
export const Jambes = ({ m }: { m: THREE.Matrix4 }) => {
  const g = useMemo(() => {
    const deux = (x: THREE.BufferGeometry) => mergeGeometries([x.clone().rotateY(-0.12).translate(0, 0, 0.105), x.clone().scale(1, 1, 1).rotateY(0.12).translate(0.03, 0, -0.105)])!;
    const semelle = loft(sections((u) => 0.004 + 0.012 * Math.max(0, u - 0.85) * 6, () => 0.03, 0.006, 5)), tige = loft(sections(() => 0.022, (u) => lerp(dessus, u), 0, 2.6));
    const bout = loft(sections(() => 0.02, (u) => (u > 0.8 ? lerp(dessus, u) - 0.004 : 0.034), 0.0035, 2.6));
    const lacets = mergeGeometries([0, 1, 2, 3, 4].map((k) => { const u = 0.44 + k * 0.062; return new THREE.CapsuleGeometry(0.0034, lerp(largeur, u) * 0.95, 4, 8).rotateX(Math.PI / 2).rotateY(k % 2 ? 0.25 : -0.25).translate(u * L - 0.09, lerp(dessus, u) + 0.002, 0); }))!;
    const jambe = loft(Array.from({ length: 60 }, (_, i) => { const h = i / 59, y = 0.062 + h * 0.95, r = 0.072 + 0.03 * h; return Array.from({ length: 40 }, (_, j) => { const t = (-j / 40) * Math.PI * 2, pli = 0.0055 * Math.exp(-h * 5) * Math.sin(y * 95 + 2.2 * Math.sin(t + 1)) + 0.003 * Math.sin(3 * t + y * 14), R = r + pli; return new THREE.Vector3(-0.012 + R * Math.cos(t) * 1.06, y + 0.006 * Math.cos(t) * (1 - h), R * Math.sin(t) * 0.92); }); }));
    return { semelle: deux(semelle), tige: deux(tige), bout: deux(bout), lacets: deux(lacets), jambe: deux(jambe) };
  }, []);
  return <group matrix={m} matrixAutoUpdate={false}>
    {([["semelle", "#e9e4da", 0.7], ["bout", "#e9e4da", 0.7], ["tige", "#8e1c22", 0.9], ["lacets", "#efebe2", 0.9], ["jambe", "#26344a", 0.95]] as const).map(([k, c, r]) => <mesh key={k} geometry={g[k]} castShadow receiveShadow><meshStandardMaterial color={c} roughness={r} side={THREE.DoubleSide} /></mesh>)}
  </group>;
};
