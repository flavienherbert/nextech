import { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { useActifs } from "./actifs";
import { Instances } from "./Instances";

/** Matrice à partir d'une position, d'un cap (radians autour de y, 0 = +x) et d'un basculement local. */
export const mat4 = (x: number, y: number, z: number, cap = 0, roulis = 0, tangage = 0, pivot = 0, ech = 1) => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(roulis, cap, tangage, "YZX"));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + pivot, z), q, new THREE.Vector3(ech, ech, ech));
  return pivot ? m.multiply(new THREE.Matrix4().makeTranslation(0, -pivot, 0)) : m;
};
export type Voiture = { modele: "citadine" | "monospace" | "fourgon" | "suv"; couleur: string; m: THREE.Matrix4 };
const PEINTURES = ["#d9dadb", "#23262b", "#6d7378", "#b9bcc0", "#1d2f4a", "#7c1f1f", "#101214", "#8f8a80", "#345047", "#e9e8e4"];
export const choixVoiture = (g: string): Pick<Voiture, "modele" | "couleur"> => {
  const r = random(g), modele = r < 0.34 ? "suv" : r < 0.72 ? "citadine" : r < 0.9 ? "monospace" : "fourgon";
  return { modele, couleur: modele === "fourgon" ? ["#ececea", "#d3d5d6", "#8d9398", "#2a2d31"][Math.floor(random(g + "c") * 4)] : PEINTURES[Math.floor(random(g + "c") * PEINTURES.length)] };
};
export const Voitures = ({ liste, ombre = true }: { liste: Voiture[]; ombre?: boolean }) => {
  const a = useActifs();
  const mats = useMemo(() => Object.fromEntries(Object.entries(a.vehicules).map(([k, ps]) => [k, ps.map(({ mat, nom, geo }) => {
    const m = mat.clone(); m.side = THREE.DoubleSide; if (m.map) m.map.anisotropy = 8;
    if (nom.includes("peinture")) { m.vertexColors = !!geo.attributes.color; m.color.set("#fff"); m.roughness = 0.28; m.metalness = 0.25; m.envMapIntensity = 1.3; }
    else if (nom.includes("vitre")) { m.color.set("#0b0e11"); m.roughness = 0.06; m.metalness = 0.4; m.transparent = false; m.opacity = 1; m.envMapIntensity = 1.6; }
    else { m.vertexColors = !!geo.attributes.color; m.roughness = 0.6; m.metalness = 0.15; }
    return m;
  })])), [a]);
  return <>{Object.entries(a.vehicules).map(([k, ps]) => {
    const l = liste.filter((v) => v.modele === k), M = l.map((v) => v.m), C = l.map((v) => new THREE.Color(v.couleur));
    return ps.map((p, i) => <Instances key={k + i} geo={p.geo} mat={mats[k][i]} m={M} coul={p.nom.includes("peinture") ? C : undefined} ombre={ombre} />);
  })}</>;
};

export type Passant = { pose: string; m: THREE.Matrix4; graine: string; haut?: string };
const HAUTS = ["#2c3440", "#6b5a48", "#8c8f8b", "#1f2022", "#7a3b32", "#4d5a45", "#b8ad98", "#37475c", "#5b4a5e"], BAS = ["#1c222c", "#2b3646", "#3a3632", "#191a1c", "#6d6557"];
const PEAUX = ["#c99a7c", "#a87352", "#e0b698", "#7a4e36", "#d2a688"], CHEVEUX = ["#1d1713", "#3a2a1d", "#0f0d0c", "#6b4d2c", "#77716b"];
const choix = (t: string[], g: string) => new THREE.Color(t[Math.floor(random(g) * t.length)]);
export const Foule = ({ liste }: { liste: Passant[] }) => {
  const { humains } = useActifs();
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iPeau, iCheveux, iHaut, iBas;")
        .replace("#include <color_vertex>", "float zone = floor(color.r * 5.1 + .5); vColor = vec4(zone < .5 ? iPeau : zone < 1.5 ? iCheveux : zone < 2.5 ? iHaut : zone < 3.5 ? iBas : vec3(.022,.02,.02), 1.);");
    };
    return m;
  }, []);
  const groupes = useMemo(() => { const g: Record<string, Passant[]> = {}; for (const p of liste) (g[p.pose + (random(p.graine + "sexe") > 0.5 ? "h" : "f")] ??= []).push(p); return g; }, [liste]);
  return <>{Object.entries(groupes).map(([k, l]) => {
    const g = humains[k].clone(), att = (n: string, t: string[]) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap((p) => choix(t, p.graine + n).toArray())), 3));
    att("iPeau", PEAUX); att("iCheveux", CHEVEUX); att("iHaut", HAUTS); l.forEach((p, i) => p.haut && (g.attributes.iHaut as THREE.InstancedBufferAttribute).setXYZ(i, ...(new THREE.Color(p.haut).toArray() as [number, number, number]))); att("iBas", BAS);
    return <Instances key={k + l.map((p) => p.graine).join()} geo={g} mat={mat} m={l.map((p) => p.m)} />;
  })}</>;
};
