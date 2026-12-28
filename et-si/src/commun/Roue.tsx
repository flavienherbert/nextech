import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const tour = (p: [number, number][], n = 96) => new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2);
/** Roue détaillée pour les gros plans : rayon extérieur R, face visible vers +z. */
export const Roue = ({ m, R = 0.36, l = 0.25 }: { m: THREE.Matrix4; R?: number; l?: number }) => {
  const g = useMemo(() => {
    const h = l / 2, j = R * 0.66;
    const profil: [number, number][] = [[j, -h * 0.8], [R * 0.8, -h], [R * 0.95, -h * 0.9], [R, -h * 0.68]];
    for (const z of [-0.45, -0.15, 0.15, 0.45]) profil.push([R, (z - 0.05) * h], [R - 0.009, (z - 0.035) * h], [R - 0.009, (z + 0.035) * h], [R, (z + 0.05) * h]);
    profil.push([R, h * 0.68], [R * 0.975, h * 0.82], [R * 0.93, h * 0.93], [R * 0.9, h * 0.97], [R * 0.893, h * 0.95], [R * 0.8, h], [R * 0.72, h * 0.95], [j, h * 0.82]);
    const pneu = tour(profil), jante = tour([[j + 0.004, h * 0.84], [j - 0.006, h * 0.88], [j - 0.016, h * 0.8], [j - 0.022, h * 0.5], [j - 0.03, -h * 0.7]]);
    const rayon = (a: number) => { const s = new THREE.Shape(); s.moveTo(0.035, -0.017); s.lineTo(j - 0.012, -0.011); s.lineTo(j - 0.012, 0.011); s.lineTo(0.035, 0.017); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }).translate(0, 0, h * 0.62).rotateZ(a); };
    const rayons = mergeGeometries(Array.from({ length: 5 }, (_, k) => [rayon(k * 1.2566 - 0.13), rayon(k * 1.2566 + 0.13)]).flat())!;
    const moyeu = tour([[0, h * 0.9], [0.03, h * 0.9], [0.036, h * 0.84], [0.062, h * 0.8], [0.068, h * 0.6]], 48);
    const ecrous = mergeGeometries(Array.from({ length: 5 }, (_, k) => new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6).rotateX(Math.PI / 2).translate(0.05 * Math.cos(k * 1.2566 + 0.63), 0.05 * Math.sin(k * 1.2566 + 0.63), h * 0.82)))!;
    const disque = tour([[0.05, 0.012], [j * 0.82, 0.012], [j * 0.82, -0.012], [0.05, -0.012]], 64), fond = new THREE.CircleGeometry(j, 48).translate(0, 0, -h * 0.5);
    return { pneu, jante, rayons, moyeu, ecrous, disque, fond };
  }, [R, l]);
  return <group matrix={m} matrixAutoUpdate={false}>
    {([["pneu", "#17181a", 0.92, 0], ["jante", "#b9bdc2", 0.3, 0.85], ["rayons", "#c5c9cd", 0.32, 0.8], ["moyeu", "#aeb2b7", 0.35, 0.8], ["ecrous", "#6c7075", 0.4, 0.9], ["disque", "#6a665f", 0.45, 0.8], ["fond", "#08090a", 1, 0]] as const).map(([k, c, r, me]) => <mesh key={k} geometry={g[k]} castShadow receiveShadow><meshStandardMaterial color={c} roughness={r} metalness={me} side={THREE.DoubleSide} /></mesh>)}
  </group>;
};
