import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "remotion";
import ville from "../donnees/ville.json";
import { useActifs } from "./actifs";
import { construireVille, geoBalcon, geoCheminee, geoDalle, geoFenetre, geoLucarne, geoVitreLucarne } from "./batiments";
import { texturesEtages, texturePierre, texturesRdc, textureZinc } from "./textures";
import { Instances } from "./Instances";
import { Eiffel } from "./Eiffel";

const plan = (t: THREE.Texture, r: number) => { const c = t.clone(); c.repeat.set(1 / r, 1 / r); c.needsUpdate = true; return c; };

/** Matières des immeubles, partagées entre la ville et les plans rapprochés. */
export const useMatieres = () => useMemo(() => {
  const e = texturesEtages(), r = texturesRdc(), z = textureZinc();
  return {
    etages: new THREE.MeshStandardMaterial({ vertexColors: true, map: e.map, roughnessMap: e.rough, metalnessMap: e.rough, metalness: 1, roughness: 1, envMapIntensity: 1 }),
    rdc: new THREE.MeshStandardMaterial({ vertexColors: true, map: r.map, roughnessMap: r.rough, metalnessMap: r.rough, metalness: 1, roughness: 1 }),
    toits: new THREE.MeshStandardMaterial({ vertexColors: true, map: z, color: "#7f8a94", roughness: 0.6, metalness: 0.3 }),
    pierre: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    moulure: new THREE.MeshStandardMaterial({ color: "#c9bda6", roughness: 0.9 }),
    fer: new THREE.MeshStandardMaterial({ color: "#17191b", roughness: 0.55, metalness: 0.5 }),
    lucarne: new THREE.MeshStandardMaterial({ color: "#8a9097", roughness: 0.6, metalness: 0.3 }),
    vitre: new THREE.MeshStandardMaterial({ color: "#1a1e23", roughness: 0.08, metalness: 0.3 }),
    cheminee: new THREE.MeshStandardMaterial({ color: "#a5735a", roughness: 0.95 }),
  };
}, []);
export const Immeubles = ({ v, mat }: { v: ReturnType<typeof construireVille>; mat: ReturnType<typeof useMatieres> }) => {
  const g = useMemo(() => ({ f: geoFenetre(), b: geoBalcon(), d: geoDalle(), l: geoLucarne(), vl: geoVitreLucarne(), c: geoCheminee() }), []);
  return (<>
    <mesh geometry={v.etages} material={mat.etages} castShadow receiveShadow /><mesh geometry={v.rdc} material={mat.rdc} castShadow receiveShadow />
    <mesh geometry={v.toits} material={mat.toits} castShadow receiveShadow /><mesh geometry={v.pierre} material={mat.pierre} castShadow receiveShadow />
    <Instances geo={g.f} mat={mat.moulure} m={v.fenetres} /><Instances geo={g.b} mat={mat.fer} m={v.balcons} /><Instances geo={g.d} mat={mat.moulure} m={v.balcons} />
    <Instances geo={g.l} mat={mat.lucarne} m={v.lucarnes} /><Instances geo={g.vl} mat={mat.vitre} m={v.lucarnes} ombre={false} /><Instances geo={g.c} mat={mat.cheminee} m={v.cheminees} />
  </>);
};

const geoArbre = (n: number, t: number) => {
  const F: THREE.BufferGeometry[] = [], c = new THREE.Vector3(0, 7.6, 0);
  for (let k = 0; k < n; k++) {
    const u = random(`au${k}`) * 2 - 1, a = random(`aa${k}`) * 6.283, r = 0.55 + 0.45 * Math.sqrt(random(`ar${k}`)), s = Math.sqrt(1 - u * u);
    const d = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a)), p = d.clone().multiply(new THREE.Vector3(3.1, 4, 3.1)).multiplyScalar(r).add(c);
    const g = new THREE.PlaneGeometry(t, t).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(random(`e1${k}`) * 6, random(`e2${k}`) * 6, random(`e3${k}`) * 6))).translate(p.x, p.y, p.z);
    const N = g.attributes.normal; for (let i = 0; i < 4; i++) { const w = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i).sub(c).normalize(); N.setXYZ(i, w.x, w.y * 0.8 + 0.25, w.z); }
    const o = 0.5 + 0.5 * r * (0.65 + 0.35 * u); g.setAttribute("color", new THREE.Float32BufferAttribute([o, o, o, o, o, o, o, o, o, o, o, o], 3)); F.push(g);
  }
  return mergeGeometries(F)!;
};
export const Arbres = ({ centre, pres = 130 }: { centre: [number, number]; pres?: number }) => {
  const { tex } = useActifs();
  const o = useMemo(() => {
    const tronc = mergeGeometries([new THREE.CylinderGeometry(0.13, 0.24, 5.5, 8).translate(0, 2.75, 0), ...[0, 1, 2, 3].map((k) => new THREE.CylinderGeometry(0.05, 0.11, 4, 6).translate(0, 2, 0).rotateZ(0.5).rotateY(k * 1.6).translate(0, 5, 0))])!;
    const feuille = new THREE.MeshStandardMaterial({ map: tex.feuilles, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8, color: "#b9c08a" });
    return { tronc, feuille, ecorce: new THREE.MeshStandardMaterial({ color: "#6d6250", roughness: 1 }), hd: geoArbre(210, 1.9), bd: geoArbre(26, 4.2) };
  }, [tex]);
  const [A, B] = useMemo(() => {
    const A: THREE.Matrix4[] = [], B: THREE.Matrix4[] = [];
    (ville.arbres as [number, number][]).forEach(([x, z], i) => {
      const d = Math.hypot(x - centre[0], z - centre[1]), s = 0.8 + random(`as${i}`) * 0.55; if (d > pres && random(`g${i}`) > 0.72) return;
      (d < pres ? A : B).push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random(`ac${i}`) * 6.28), new THREE.Vector3(s, s, s)));
    });
    return [A, B];
  }, [centre[0], centre[1], pres]);
  return <><Instances geo={o.hd} mat={o.feuille} m={A} /><Instances geo={o.tronc} mat={o.ecorce} m={A} /><Instances geo={o.bd} mat={o.feuille} m={B} /><Instances geo={o.tronc} mat={o.ecorce} m={B} ombre={false} /></>;
};

/** Pont en pierre à arches entre deux points des quais. */
const Pont = ({ a, b, l, mat }: { a: number[]; b: number[]; l: number; mat: THREE.Material }) => {
  const g = useMemo(() => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(L / 30)), s = new THREE.Shape(); s.moveTo(0, 0.1); s.lineTo(0, -9);
    for (let k = 0; k < n; k++) { const x0 = (k * L) / n + 1.6, x1 = ((k + 1) * L) / n - 1.6, m = (x0 + x1) / 2; s.lineTo(x0, -9); s.lineTo(x0, -6.8); s.quadraticCurveTo(x0 + 1, -1.9, m, -1.7); s.quadraticCurveTo(x1 - 1, -1.9, x1, -6.8); s.lineTo(x1, -9); }
    s.lineTo(L, -9); s.lineTo(L, 0.1); s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -l / 2);
    const p = [e, boite2(L, 1, 0.4, L / 2, 0.6, l / 2 - 0.2), boite2(L, 1, 0.4, L / 2, 0.6, -l / 2 + 0.2)].map((x) => { const y = x.index ? x.toNonIndexed() : x; return y; });
    return mergeGeometries(p)!.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(a[0], 0, a[1]));
  }, [a, b, l]);
  return <mesh geometry={g} material={mat} castShadow receiveShadow />;
};
const boite2 = (x: number, y: number, z: number, a: number, b: number, c: number) => new THREE.BoxGeometry(x, y, z).translate(a, b, c);

export const Sols = ({ eau = true }: { eau?: boolean }) => {
  const { sol, tex } = useActifs();
  const m = useMemo(() => ({
    chaussee: new THREE.MeshStandardMaterial({ map: plan(tex.asphalte, 4), normalMap: plan(tex.asphalteN, 4), color: "#ffffff", roughness: 0.86 }),
    trottoir: new THREE.MeshStandardMaterial({ map: plan(tex.trottoir, 2), normalMap: plan(tex.trottoirN, 2), color: "#ffffff", roughness: 0.9 }),
    herbe: new THREE.MeshStandardMaterial({ map: plan(tex.herbe, 5), color: "#ffffff", roughness: 1 }),
    allee: new THREE.MeshStandardMaterial({ map: plan(tex.beton, 6), color: "#d9cfbf", roughness: 1 }),
    pierre: new THREE.MeshStandardMaterial({ map: plan(tex.beton, 5), color: "#c4b9a6", roughness: 0.95, side: THREE.DoubleSide }),
    quai: new THREE.MeshStandardMaterial({ map: texturePierre(), color: "#e6dfd2", roughness: 0.95, side: THREE.DoubleSide }),
    bordure: new THREE.MeshStandardMaterial({ color: "#a9a49b", roughness: 0.9, side: THREE.DoubleSide }),
    bassin: new THREE.MeshStandardMaterial({ color: "#2c3a38", roughness: 0.08, metalness: 0.2 }),
    eau: new THREE.MeshStandardMaterial({ color: "#2f3a30", roughness: 0.12, metalness: 0.1, normalMap: plan(tex.eauN, 26), normalScale: new THREE.Vector2(0.55, 0.55) }),
  }), [tex]);
  const M = (g: string, k: keyof typeof m) => sol[g] && <mesh geometry={sol[g]} material={m[k]} receiveShadow />;
  return (<>
    {M("chaussee", "chaussee")}{M("trottoir", "trottoir")}{M("herbe", "herbe")}{M("allee", "allee")}{M("bordure", "bordure")}{M("quai", "quai")}{M("bassin", "bassin")}{eau && M("eau", "eau")}{M("pont", "chaussee")}
    <Pont a={[-121, -113]} b={[-233, -222]} l={35} mat={m.pierre} />
    <Pont a={[210.6, -409]} b={[145.3, -533]} l={8} mat={m.pierre} /><Pont a={[542.7, -500.7]} b={[534, -635]} l={40} mat={m.pierre} />
    <mesh position={[50, -9.2, 50]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[9000, 9000]} /><meshStandardMaterial color="#8a8172" roughness={1} /></mesh>
  </>);
};

/** Quartier complet. `pres` : zones où les façades sont en relief. */
export const Quartier = ({ pres, centre, arbresPres, eau, sauf, mat }: { pres: [number, number, number][]; centre: [number, number]; arbresPres?: number; eau?: boolean; sauf?: number; mat: ReturnType<typeof useMatieres> }) => {
  const v = useMemo(() => construireVille(pres, (b) => b.id !== sauf), [JSON.stringify(pres), sauf]);
  return <><Immeubles v={v} mat={mat} /><Sols eau={eau} /><Arbres centre={centre} pres={arbresPres} /><Eiffel /></>;
};

export type Lumiere = { azimut: number; hauteur: number; force?: number; cible: [number, number, number]; rayon: number; brume?: [number, number]; env?: number; teinte?: string; fond?: number; couleurBrume?: string; stable?: boolean };
export const Ciel = ({ azimut, hauteur, force = 4.4, cible, rayon, brume = [260, 1900], env = 0.62, teinte = "#ffd9a8", fond = 0.85, couleurBrume = "#c3bdb6", stable }: Lumiere) => {
  const { ciel } = useActifs(); const { scene } = useThree();
  const d = new THREE.Vector3(Math.cos(azimut) * Math.cos(hauteur), Math.sin(hauteur), Math.sin(azimut) * Math.cos(hauteur));
  ciel.mapping = THREE.EquirectangularReflectionMapping; scene.background = ciel; scene.environment = ciel;
  const rot = 0.63 - azimut; scene.environmentRotation.set(0, rot, 0); scene.backgroundRotation.set(0, rot, 0);
  scene.environmentIntensity = env; scene.backgroundIntensity = fond; scene.fog = new THREE.Fog(couleurBrume, brume[0], brume[1]);
  const c = new THREE.Vector3(...cible);
  if (stable) { // cible calée sur la grille de la carte d'ombres : pas de scintillement quand la caméra avance
    const x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), p = (2 * rayon) / 2048, u = Math.round(c.dot(x) / p) * p, v = Math.round(c.dot(y) / p) * p, w = c.dot(d); c.copy(x.multiplyScalar(u)).addScaledVector(y, v).addScaledVector(d, w);
  }
  return <directionalLight key={rayon} castShadow position={c.clone().addScaledVector(d, 700).toArray()} intensity={force} color={teinte} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={rayon / 900}
    shadow-camera-left={-rayon} shadow-camera-right={rayon} shadow-camera-top={rayon} shadow-camera-bottom={-rayon} shadow-camera-near={50} shadow-camera-far={1500} ref={(l) => { if (l) { l.target.position.copy(c); l.target.updateMatrixWorld(); } }} />;
};
