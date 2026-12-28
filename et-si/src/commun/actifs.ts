import { createContext, useContext, useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

export type Piece = { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial; nom: string };
export type Actifs = {
  ciel: THREE.DataTexture; tex: Record<string, THREE.Texture>; sol: Record<string, THREE.BufferGeometry>;
  vehicules: Record<string, Piece[]>; humains: Record<string, THREE.BufferGeometry>; mobilier: Record<string, Piece[]>;
};
const TEX: [string, string, boolean][] = [["asphalte", "asphalt.jpg", true], ["asphalteN", "asphalt_n.jpg", false], ["trottoir", "trottoir.jpg", true], ["trottoirN", "trottoir_n.jpg", false], ["herbe", "herbe.jpg", true], ["beton", "beton.jpg", true], ["feuilles", "feuilles.png", true], ["eauN", "eau_n.jpg", false], ["terre", "terre.jpg", true], ["nuages", "nuages.jpg", false]];

const pieces = (g: THREE.Object3D): Piece[] => {
  const out: Piece[] = []; g.updateMatrixWorld(true);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) out.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat: m.material as THREE.MeshStandardMaterial, nom: ((m.material as THREE.Material).name || m.name).toLowerCase() }); });
  return out;
};
const parNom = (g: THREE.Object3D) => {
  const r: Record<string, THREE.BufferGeometry> = {}; g.updateMatrixWorld(true);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) r[m.name || m.parent!.name] = m.geometry.clone().applyMatrix4(m.matrixWorld); });
  return r;
};
const charger = async (): Promise<Actifs> => {
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), G = (f: string) => gl.loadAsync(staticFile(f)).then((x) => x.scene);
  const tex: Record<string, THREE.Texture> = {};
  await Promise.all(TEX.map(async ([n, f, s]) => { const t = await tl.loadAsync(staticFile(`textures/${f}`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; tex[n] = t; }));
  const [ciel, sol, humains, citadine, monospace, fourgon, suv, table, lampe] = await Promise.all([
    new RGBELoader().loadAsync(staticFile("hdri/ciel.hdr")), G("ville/sol.glb"), G("modeles/humains.glb"), G("modeles/citadine.glb"), G("modeles/monospace.glb"), G("modeles/fourgon.glb"), G("modeles/suv.glb"),
    G("modeles/outdoor_table_chair_set_01/outdoor_table_chair_set_01.gltf"), G("modeles/street_lamp_01/street_lamp_01.gltf"),
  ]);
  const s = parNom(sol);
  for (const [n, g] of Object.entries(s)) { // UV = mètres
    const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const mur = n.startsWith("quai"); uv[2 * i] = mur ? p.getX(i) - p.getZ(i) : p.getX(i); uv[2 * i + 1] = mur ? p.getY(i) : p.getZ(i); }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
  }
  const h = parNom(humains); for (const g of Object.values(h)) { g.computeVertexNormals(); }
  return { ciel, tex, sol: s, humains: h, vehicules: { citadine: pieces(citadine), monospace: pieces(monospace), fourgon: pieces(fourgon), suv: pieces(suv) }, mobilier: { table: pieces(table), lampe: pieces(lampe) } };
};
let promesse: Promise<Actifs> | null = null;
export const useChargement = () => {
  const [a, setA] = useState<Actifs | null>(null); const [h] = useState(() => delayRender("Chargement des actifs 3D", { timeoutInMilliseconds: 110000 }));
  useEffect(() => { (promesse ??= charger()).then((x) => { setA(x); continueRender(h); }).catch(cancelRender); }, [h]);
  return a;
};
export const CtxActifs = createContext<Actifs | null>(null);
export const useActifs = () => useContext(CtxActifs)!;
