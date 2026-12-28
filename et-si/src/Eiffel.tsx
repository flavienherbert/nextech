import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Demi-largeur extérieure (m) de la tour selon la hauteur : 125 m au sol, étages à 57, 115 et 276 m. */
const PROFIL = [[0, 62.5], [28, 47], [57, 35], [86, 25.5], [115, 18.7], [150, 13], [195, 9], [240, 6.6], [276, 5.2]];
const PIED = [[0, 25], [57, 16], [115, 11.5]];
const lire = (t: number[][], h: number) => {
  const i = Math.max(1, t.findIndex((p) => p[0] >= h)), a = t[i - 1], b = t[i];
  return a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0]);
};

const poutres = () => {
  const L: [V, V, number][] = [];
  /** Caisson en treillis : 4 arêtes, ceintures et croix sur chaque face. */
  const caisson = (bas: V[], haut: V[], ep: number, div: number) => {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      L.push([bas[i], haut[i], ep], [bas[i], bas[j], ep * 0.6]);
      for (let k = 0; k < div; k++) {
        const a = bas[i].clone().lerp(bas[j], k / div), b = bas[i].clone().lerp(bas[j], (k + 1) / div);
        const c = haut[i].clone().lerp(haut[j], k / div), d = haut[i].clone().lerp(haut[j], (k + 1) / div);
        L.push([a, d, ep * 0.38], [b, c, ep * 0.38]);
        if (k) L.push([a, c, ep * 0.45]);
      }
    }
  };
  const niveaux = [0, 9, 18, 27, 36, 45, 57, 66, 76, 86, 96, 106, 115];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const carre = (h: number) => {
      const e = lire(PROFIL, h), i = e - lire(PIED, h);
      return [v(sx * e, h, sz * e), v(sx * i, h, sz * e), v(sx * i, h, sz * i), v(sx * e, h, sz * i)];
    };
    niveaux.slice(1).forEach((h, k) => caisson(carre(niveaux[k]), carre(h), 1.5 - h * 0.005, 3));
  }
  const flèche: number[] = []; for (let h = 115; h < 276; h += 7 + (276 - h) * 0.012) flèche.push(h);
  flèche.push(276);
  const c4 = (h: number) => { const e = lire(PROFIL, h); return [v(e, h, e), v(-e, h, e), v(-e, h, -e), v(e, h, -e)]; };
  flèche.slice(1).forEach((h, k) => caisson(c4(flèche[k]), c4(h), 1.05 - (h - 115) * 0.003, 2));
  // Arcs décoratifs et garde-corps des étages
  for (let q = 0; q < 4; q++) {
    const rot = (x: number, y: number, z: number) => v(x, y, z).applyAxisAngle(v(0, 1, 0), (q * Math.PI) / 2);
    const arc = (R: number, k: number) => { const a = Math.PI * k / 28, y = 6 + R * Math.sin(a) * 1.02; return rot(R * Math.cos(a), y, lire(PROFIL, y) - 1); };
    for (let k = 0; k < 28; k++) {
      L.push([arc(37.5, k), arc(37.5, k + 1), 0.9], [arc(41, k), arc(41, k + 1), 0.9], [arc(37.5, k), arc(41, k + 1), 0.4], [arc(41, k), arc(37.5, k + 1), 0.4]);
    }
    for (const [h, e, H] of [[52, 36, 5], [111, 20, 4]]) {
      const n = Math.round(e / 1.5);
      for (const y of [h, h + H]) L.push([rot(-e, y, e), rot(e, y, e), 0.9]);
      for (let k = 0; k < n; k++) { const a = -e + (2 * e * k) / n, b = a + (2 * e) / n; L.push([rot(a, h, e), rot(b, h + H, e), 0.35], [rot(b, h, e), rot(a, h + H, e), 0.35]); }
    }
  }
  L.push([v(0, 290, 0), v(0, 330, 0), 1.1]);
  return L;
};

export const Eiffel = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const L = useMemo(poutres, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = v(0, 1, 0);
    L.forEach(([a, b, e], i) => {
      const d = b.clone().sub(a), l = d.length();
      m.compose(a.clone().add(b).multiplyScalar(0.5), q.setFromUnitVectors(up, d.normalize()), v(e, l, e));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [L]);
  const mat = <meshStandardMaterial color="#6b4f39" roughness={0.6} metalness={0.35} />;
  return (
    <group rotation-y={Math.PI / 4 + 0.03}>
      <instancedMesh ref={ref} args={[undefined, undefined, L.length]} castShadow receiveShadow frustumCulled={false}><boxGeometry />{mat}</instancedMesh>
      {[[57, 71, 1.6], [115, 40, 1.4], [276, 17, 5]].map(([h, l, e]) => <mesh key={h} position={[0, h, 0]} castShadow receiveShadow><boxGeometry args={[l, e, l]} />{mat}</mesh>)}
      <mesh position={[0, 284, 0]} castShadow><cylinderGeometry args={[3, 5.5, 12, 12]} />{mat}</mesh>
    </group>
  );
};
