import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Mimique, texVisage } from "./Visage";

/** Personnage en blocs arrondis, haut de 2 unités, tourné vers +z, mis à l'échelle à `h` mètres. */
export type Look = { peau: string; haut: string; manche?: string; bas: string; pieds: string; cheveux: string; coupe: Coupe; visage?: Mimique; motif?: Motif; jupe?: boolean };
export type Coupe = "tufs" | "couettes" | "banane" | "court" | "long" | "chignon" | "frise" | "toque" | "casquette" | "chauve" | "capuchon";
export type Motif = "capuche" | "salopette" | "medaille" | "cravate" | "rayures" | "etoile" | "boutons" | "coeur";
/** Angles en radians : bras/jambes [avant, écart], buste, tete [bas, tourne, penche]. */
export type Pose = { bg?: [number, number]; bd?: [number, number]; jg?: number; jd?: number; buste?: number; tete?: [number, number, number]; coude?: [number, number]; y?: number; roulis?: number };
const boite = (() => { const c = new Map<string, THREE.BufferGeometry>(); return (l: number, h: number, p: number, r = 0.06) => { const k = [l, h, p, r].join(); if (!c.has(k)) c.set(k, new RoundedBoxGeometry(l, h, p, 4, r)); return c.get(k)!; }; })();
export const matiere = (() => { const c = new Map<string, THREE.MeshStandardMaterial>(); return (coul: string, rug = 0.72, em = 0) => { const k = coul + rug + em; if (!c.has(k)) { const m = new THREE.MeshStandardMaterial({ color: coul, roughness: rug, emissive: em ? coul : "#000", emissiveIntensity: em }); if (!em) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float lis = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.2); outgoingLight += (diffuseColor.rgb * 0.55 + vec3(0.16, 0.13, 0.09)) * lis * (0.45 + 0.55 * clamp(normal.y + 0.4, 0.0, 1.0));\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "lisere"; } c.set(k, m); } return c.get(k)!; }; })();
const matVisage = (() => { const c = new Map<THREE.Texture, THREE.MeshStandardMaterial>(); return (t: THREE.Texture) => { if (!c.has(t)) c.set(t, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); return c.get(t)!; }; })();
const R = 0.4, HT = 0.68;
const geoTete = (() => { const p: THREE.Vector2[] = [new THREE.Vector2(0, -HT / 2)], r = 0.14; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(R - r + r * Math.cos(a), -HT / 2 + r + r * Math.sin(a))); } for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(R - r + r * Math.cos(a), HT / 2 - r + r * Math.sin(a))); } p.push(new THREE.Vector2(0, HT / 2)); return new THREE.LatheGeometry(p, 40); })();
const geoVisage = new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.62, 40, 1, true, -0.9, 1.8);
const boule = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz).translate(x, y, z);
/** Fusion tolérante : géométries indexées ou non. */
export const fusion = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;
/** Casque de cheveux ouvert sur le visage (phi = ouverture). */
const calotte = (r: number, h: number, phi = 1.9) => fusion([new THREE.SphereGeometry(r, 36, 14, 0, 6.2832, 0, Math.PI / 2).scale(1, h, 1).translate(0, 0.19, 0), new THREE.CylinderGeometry(r, r, 0.42, 36, 1, true, phi / 2, 6.2832 - phi).translate(0, -0.02, 0)]);
const pic = (x: number, y: number, z: number, rx: number, rz: number, h = 0.3, r = 0.13) => new THREE.ConeGeometry(r, h, 10).translate(0, h / 2, 0).rotateX(rx).rotateZ(rz).translate(x, y, z);
const COUPES: Record<Coupe, () => THREE.BufferGeometry> = {
  tufs: () => fusion([calotte(0.425, 0.52), ...[[-0.24, 0.3, 0.18, 0.7, 0.7], [0, 0.35, 0.22, 0.75, 0.1], [0.24, 0.3, 0.18, 0.7, -0.6], [-0.3, 0.28, -0.1, -0.2, 0.9], [0.3, 0.28, -0.1, -0.2, -0.9], [-0.12, 0.38, 0, 0.1, 0.35], [0.14, 0.38, -0.02, -0.1, -0.35], [0, 0.32, -0.26, -0.8, 0.1], [-0.2, 0.2, -0.32, -1.3, 0.3], [0.2, 0.2, -0.32, -1.3, -0.3]].map((a) => pic(...(a as [number, number, number, number, number]))), ...[-0.2, -0.02, 0.17].map((x, i) => pic(x, 0.3, 0.33, 2.5, 0.3 - i * 0.3, 0.2, 0.1))]),
  couettes: () => fusion([calotte(0.43, 0.55, 1.75), ...[-1, 1].flatMap((k) => [[0.5, 0.2, 0, 0.15], [0.6, 0.1, 0.05, 0.13], [0.6, 0.24, -0.07, 0.13], [0.67, 0.0, -0.02, 0.13], [0.7, 0.14, -0.02, 0.13], [0.66, -0.12, 0, 0.11]].map(([a, b, c, r]) => boule(r, k * a, b, c))), ...[-0.24, -0.09, 0.07, 0.22].map((x) => boule(0.12, x, 0.25, 0.345, 1, 0.75, 0.5))]),
  banane: () => fusion([calotte(0.425, 0.42), boule(0.27, 0.05, 0.38, 0.22, 1.25, 0.72, 0.85), boule(0.2, -0.16, 0.38, 0.2, 1.2, 0.7, 0.8), boule(0.17, 0.27, 0.4, 0.24, 0.9, 0.8, 0.8), boule(0.36, 0, 0.3, -0.02, 1.08, 0.7, 1.05)]),
  court: () => fusion([calotte(0.425, 0.45), boule(0.16, -0.17, 0.3, 0.3, 1.4, 0.5, 0.6), boule(0.16, 0.14, 0.31, 0.3, 1.4, 0.45, 0.6)]),
  long: () => fusion([calotte(0.435, 0.5, 1.8), new RoundedBoxGeometry(0.8, 0.75, 0.24, 4, 0.11).translate(0, -0.18, -0.3), boule(0.2, -0.16, 0.3, 0.28, 1.4, 0.45, 0.6), boule(0.2, 0.18, 0.3, 0.28, 1.2, 0.45, 0.6)]),
  chignon: () => fusion([calotte(0.425, 0.48), boule(0.2, 0, 0.5, -0.1), boule(0.2, -0.15, 0.3, 0.27, 1.4, 0.4, 0.6), boule(0.2, 0.15, 0.3, 0.27, 1.4, 0.4, 0.6)]),
  frise: () => fusion([calotte(0.42, 0.5), ...Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, y = 0.14 + 0.4 * ((i * 0.618) % 1), r = 0.4 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.14) / 0.5) ** 2)); return Math.cos(a) > 0.4 && y < 0.28 ? boule(0.1, 0, 0.3, 0) : boule(0.13, r * Math.sin(a), y, r * Math.cos(a)); })]),
  toque: () => fusion([new THREE.CylinderGeometry(0.4, 0.42, 0.26, 32).translate(0, 0.38, 0), ...Array.from({ length: 7 }, (_, i) => boule(0.23, 0.26 * Math.sin(i * 0.9), 0.6, 0.26 * Math.cos(i * 0.9))), boule(0.3, 0, 0.66, 0)]),
  casquette: () => fusion([new THREE.SphereGeometry(0.435, 32, 12, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.34, 0.34, 0.05, 28, 1, false, -1.2, 2.4).scale(1, 1, 1.1).translate(0, 0.21, 0.32)]),
  chauve: () => boule(0.01, 0, 0, 0),
  /** Capuche relevée : le visage reste dégagé, un bourrelet marque le bord. */
  capuchon: () => { const o = 1.78, bord: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24), x = -Math.cos(a), y = Math.sin(a); bord.push(new THREE.Vector3(0.47 * Math.sin(o / 2) * x, i === 0 || i === 24 ? -0.28 : 0.1 + 0.28 * y, 0.47 * Math.cos(o / 2) + 0.12 * y)); }
    return fusion([calotte(0.475, 0.72, o), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bord), 60, 0.05, 10), boule(0.2, 0, 0.36, -0.3, 0.9, 0.9, 1)]); },
};
const coupes = new Map<Coupe, THREE.BufferGeometry>(); const geoCoupe = (c: Coupe) => { if (!coupes.has(c)) coupes.set(c, COUPES[c]()); return coupes.get(c)!; };
const motifs = new Map<string, THREE.CanvasTexture>();
const texMotif = (m: Motif, haut: string) => {
  const k = m + haut; if (motifs.has(k)) return motifs.get(k)!; const cv = document.createElement("canvas"); cv.width = cv.height = 256; const x = cv.getContext("2d")!; x.lineCap = "round";
  const etoile = (cx: number, cy: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); } x.fill(); };
  if (m === "capuche") { x.strokeStyle = "#fff"; x.lineWidth = 9; x.beginPath(); x.moveTo(98, 8); x.lineTo(94, 92); x.moveTo(158, 8); x.lineTo(162, 78); x.stroke(); x.strokeStyle = "rgba(0,0,0,.25)"; x.lineWidth = 7; x.beginPath(); x.moveTo(60, 240); x.lineTo(78, 168); x.lineTo(178, 168); x.lineTo(196, 240); x.stroke(); }
  if (m === "salopette") { x.fillStyle = "#3f6fc4"; x.fillRect(46, 96, 164, 160); x.fillRect(56, 0, 30, 110); x.fillRect(170, 0, 30, 110); x.fillStyle = "#ffd23f"; for (const a of [71, 185]) { x.beginPath(); x.arc(a, 112, 13, 0, 7); x.fill(); } x.strokeStyle = "#2c529a"; x.lineWidth = 6; x.strokeRect(92, 150, 72, 62); }
  if (m === "medaille") { x.strokeStyle = "#d8262f"; x.lineWidth = 24; x.beginPath(); x.moveTo(62, 0); x.lineTo(128, 128); x.lineTo(194, 0); x.stroke(); x.fillStyle = "#f7b916"; x.beginPath(); x.arc(128, 156, 50, 0, 7); x.fill(); x.fillStyle = "#ffdc62"; x.beginPath(); x.arc(128, 156, 38, 0, 7); x.fill(); etoile(128, 158, 27, "#e79a0c"); }
  if (m === "cravate") { x.fillStyle = "#fff"; x.beginPath(); x.moveTo(74, 0); x.lineTo(182, 0); x.lineTo(128, 150); x.fill(); x.fillStyle = "#e23b3b"; x.beginPath(); x.moveTo(112, 0); x.lineTo(144, 0); x.lineTo(138, 28); x.lineTo(156, 150); x.lineTo(128, 184); x.lineTo(100, 150); x.lineTo(118, 28); x.fill(); }
  if (m === "rayures") { x.fillStyle = "#fff"; for (let i = 0; i < 5; i++) x.fillRect(0, 18 + i * 50, 256, 22); } if (m === "etoile") etoile(128, 124, 62, "#ffd23f");
  if (m === "boutons") { x.strokeStyle = "rgba(0,0,0,.22)"; x.lineWidth = 6; x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.stroke(); x.fillStyle = "#fff"; for (const y of [50, 112, 174]) { x.beginPath(); x.arc(144, y, 9, 0, 7); x.fill(); } }
  if (m === "coeur") { x.fillStyle = "#ff5d7a"; x.beginPath(); x.moveTo(128, 186); x.bezierCurveTo(20, 116, 74, 46, 128, 96); x.bezierCurveTo(182, 46, 236, 116, 128, 186); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; motifs.set(k, t); return t;
};
const Mesh = ({ g, m, p, r }: { g: THREE.BufferGeometry; m: THREE.Material; p?: [number, number, number]; r?: [number, number, number] }) => <mesh geometry={g} material={m} position={p} rotation={r} castShadow receiveShadow />;
const nuance = (() => { const c = new Map<string, string>(); return (coul: string, k: number) => { const q = coul + k; if (!c.has(q)) c.set(q, "#" + new THREE.Color(coul).multiplyScalar(k).getHexString()); return c.get(q)!; }; })();
const memo = (() => { const c = new Map<string, THREE.BufferGeometry>(); return (k: string, f: () => THREE.BufferGeometry) => { if (!c.has(k)) c.set(k, f()); return c.get(k)!; }; })();
const caps = (r: number, h: number, x: number, y: number, z: number, rx = 0, rz = 0) => new THREE.CapsuleGeometry(r, h, 5, 12).rotateX(rx).rotateZ(rz).translate(x, y, z);
/** Main : paume ronde vers l'avant, quatre doigts courts et serrés (jamais un doigt isolé, de face comme de côté), pouce écarté vers le corps. */
const main = (s: number) => memo("main" + s, () => fusion([new RoundedBoxGeometry(0.2, 0.15, 0.17, 5, 0.07).translate(0, -0.06, 0), ...[-0.069, -0.023, 0.023, 0.069].map((x, i) => caps(0.034, 0.012 + (i === 1 || i === 2 ? 0.012 : 0), x, -0.135, 0.0).scale(1, 1, 1.75)), caps(0.034, 0.035, -s * 0.108, -0.06, 0.03, 0, -s * 0.75)]));
const Bras = ({ s, a, l, coude }: { s: number; a: [number, number]; l: Look; coude: number }) => { const c = l.manche ?? l.haut; return <group position={[s * 0.4, 1.16, 0]} rotation={[-a[0], 0, s * a[1]]}><Mesh g={boite(0.215, 0.3, 0.24, 0.095)} m={matiere(c)} p={[0, -0.07, 0]} /><group position={[0, -0.18, 0]} rotation={[-coude, 0, 0]}><Mesh g={boite(0.205, 0.3, 0.228, 0.085)} m={matiere(c)} p={[0, -0.055, 0]} /><Mesh g={boite(0.208, 0.05, 0.228, 0.022)} m={matiere(nuance(c, 0.82))} p={[0, -0.2, 0]} /><group position={[0, -0.2, 0]}><Mesh g={main(s)} m={matiere(l.peau, 0.6)} /></group></group></group>; };
const lacets = () => memo("lacets", () => fusion([0, 1, 2].map((i) => new RoundedBoxGeometry(0.15, 0.022, 0.03, 2, 0.01).rotateX(0.42 - i * 0.12).translate(0, -0.475 - i * 0.022, 0.13 + i * 0.05))));
const Jambe = ({ s, a, l }: { s: number; a: number; l: Look }) => { const g = a < 0 ? -a * 0.95 : a * 0.18, c = l.jupe ? l.peau : l.bas; return <group position={[s * 0.16, 0.64, 0]} rotation={[-a, 0, 0]}><Mesh g={boite(0.28, 0.4, 0.31, 0.055)} m={matiere(c)} p={[0, -0.13, 0]} /><group position={[0, -0.26, 0]} rotation={[g, 0, 0]}><group position={[0, 0.26, 0]}><Mesh g={boite(0.274, 0.4, 0.302, 0.055)} m={matiere(c)} p={[0, -0.31, 0]} />{!l.jupe && <Mesh g={boite(0.285, 0.055, 0.31, 0.024)} m={matiere(nuance(c, 0.82))} p={[0, -0.455, 0]} />}
  <Mesh g={boite(0.29, 0.15, 0.42, 0.072)} m={matiere(l.pieds, 0.5)} p={[0, -0.54, 0.05]} /><Mesh g={boite(0.285, 0.1, 0.15, 0.05)} m={matiere(nuance(l.pieds, l.pieds === "#ffffff" ? 0.88 : 1.12), 0.5)} p={[0, -0.565, 0.2]} /><Mesh g={lacets()} m={matiere(l.pieds === "#ffffff" ? "#ff8fab" : "#ffffff", 0.7)} /><Mesh g={boite(0.31, 0.055, 0.46, 0.024)} m={matiere("#ffffff", 0.6)} p={[0, -0.612, 0.05]} /></group></group></group>; };
/** Relief des tenues : col, poches, bretelles, médaille. */
const Tenue = ({ l }: { l: Look }) => { const h = nuance(l.haut, 0.82); return <>
  <Mesh g={memo("cou", () => new THREE.CylinderGeometry(0.15, 0.17, 0.14, 24).translate(0, 1.25, 0))} m={matiere(nuance(l.peau, 0.86), 0.6)} />
  <Mesh g={memo("col", () => new THREE.TorusGeometry(0.2, 0.034, 10, 30).rotateX(Math.PI / 2).scale(1.12, 1, 0.82).translate(0, 1.243, 0))} m={matiere(l.motif === "cravate" ? "#ffffff" : h)} />
  {l.motif !== "salopette" && !l.jupe && <Mesh g={boite(0.655, 0.07, 0.4, 0.03)} m={matiere(h)} p={[0, 0.735, 0]} />}
  {l.motif === "capuche" && <><Mesh g={memo("poche", () => fusion([new RoundedBoxGeometry(0.34, 0.17, 0.05, 4, 0.022).translate(0, 0.86, 0.195)]))} m={matiere(nuance(l.haut, 0.93))} /><Mesh g={memo("cordons", () => fusion([-1, 1].flatMap((k) => [caps(0.012, 0.17, k * 0.075, 1.12, 0.203), caps(0.018, 0.03, k * 0.075, 1.015, 0.206)])))} m={matiere("#ffffff", 0.7)} /></>}
  {l.motif === "salopette" && <><Mesh g={memo("bavette", () => fusion([new RoundedBoxGeometry(0.4, 0.34, 0.06, 4, 0.025).translate(0, 0.86, 0.185), ...[-1, 1].flatMap((k) => [new RoundedBoxGeometry(0.075, 0.32, 0.04, 3, 0.015).translate(k * 0.16, 1.1, 0.188), new RoundedBoxGeometry(0.075, 0.05, 0.36, 3, 0.015).translate(k * 0.16, 1.25, 0)])]))} m={matiere(l.bas)} /><Mesh g={memo("pochette", () => new RoundedBoxGeometry(0.18, 0.13, 0.03, 3, 0.014).translate(0, 0.87, 0.217))} m={matiere(nuance(l.bas, 0.85))} /><Mesh g={memo("boutonsS", () => fusion([-1, 1].map((k) => new THREE.CylinderGeometry(0.032, 0.032, 0.025, 18).rotateX(Math.PI / 2).translate(k * 0.16, 0.985, 0.222))))} m={matiere("#ffd23f", 0.3)} /></>}
  {l.motif === "medaille" && <><Mesh g={memo("ruban", () => fusion([-1, 1].map((k) => new RoundedBoxGeometry(0.06, 0.34, 0.018, 2, 0.008).rotateZ(-k * 0.48).translate(k * 0.085, 1.09, 0.2))))} m={matiere("#d8262f")} /><Mesh g={memo("medaille", () => new THREE.CylinderGeometry(0.105, 0.105, 0.035, 36).rotateX(Math.PI / 2).translate(0, 0.9, 0.215))} m={matiere("#f7b916", 0.28)} /><Mesh g={memo("etoile", () => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.032 : 0.07; f[i ? "lineTo" : "moveTo"](q * Math.cos(a), q * Math.sin(a)); } return new THREE.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false }).translate(0, 0.9, 0.23); })} m={matiere("#ffe58a", 0.3)} /></>}
</>; };
const oreilles = () => memo("oreilles", () => fusion([-1, 1].map((k) => boule(0.075, k * 0.415, -0.03, -0.02, 0.5, 1, 0.8)))), nez = () => memo("nez", () => boule(0.042, 0, -0.025, R + 0.012, 1.05, 0.8, 0.8));
export type Acteur = { l: Look; h: number; p: [number, number, number]; cap?: number; pose?: Pose; m?: Mimique; pale?: number };
export const Perso = ({ l, h, p, cap = 0, pose = {}, m = {}, pale = 0 }: Acteur) => {
  const peau = pale ? "#" + new THREE.Color(l.peau).lerp(new THREE.Color("#f4f7ff"), Math.round(pale * 10) / 10).getHexString() : l.peau, L = pale ? { ...l, peau } : l, t = pose.tete ?? [0, 0, 0], v = { poil: l.cheveux, ...l.visage, ...m };
  return <group position={p} rotation={[0, cap, 0]} scale={h / 2}><group position={[0, pose.y ?? 0, 0]} rotation={[0, 0, pose.roulis ?? 0]}>
    <Jambe s={-1} a={pose.jd ?? 0} l={L} /><Jambe s={1} a={pose.jg ?? 0} l={L} />
    <group position={[0, 0.62, 0]} rotation={[pose.buste ?? 0, 0, 0]}><group position={[0, -0.62, 0]}>
      <Mesh g={boite(0.64, 0.64, 0.38, 0.09)} m={matiere(l.haut)} p={[0, 0.93, 0]} />
      {l.jupe ? <Mesh g={new THREE.CylinderGeometry(0.31, 0.44, 0.34, 24).scale(1, 1, 0.75)} m={matiere(l.bas)} p={[0, 0.62, 0]} /> : <Mesh g={boite(0.65, 0.14, 0.385, 0.06)} m={matiere(l.bas)} p={[0, 0.65, 0]} />}
      <Tenue l={L} />{l.motif && !["capuche", "salopette", "medaille"].includes(l.motif) && <mesh position={[0, 0.94, 0.194]} material={matVisage(texMotif(l.motif, l.haut))}><planeGeometry args={[0.54, 0.58]} /></mesh>}
      {l.motif === "capuche" && l.coupe !== "capuchon" && <Mesh g={boite(0.56, 0.2, 0.4, 0.1)} m={matiere(l.haut)} p={[0, 1.24, -0.09]} />}
      <Bras s={-1} a={pose.bd ?? [0, 0.08]} coude={pose.coude?.[1] ?? 0.22} l={L} /><Bras s={1} a={pose.bg ?? [0, 0.08]} coude={pose.coude?.[0] ?? 0.22} l={L} />
      <group position={[0, 1.24, 0]} rotation={[t[0], t[1], t[2]]}><group position={[0, HT / 2, 0]}><Mesh g={geoTete} m={matiere(peau, 0.6)} />{l.coupe !== "long" && l.coupe !== "capuchon" && <Mesh g={oreilles()} m={matiere(peau, 0.6)} />}<Mesh g={nez()} m={matiere(nuance(peau, 0.95), 0.55)} /><mesh geometry={geoVisage} material={matVisage(texVisage(v))} /><Mesh g={geoCoupe(l.coupe)} m={matiere(l.coupe === "toque" ? "#fbfbf7" : l.coupe === "casquette" || l.coupe === "capuchon" ? l.haut : l.cheveux, 0.62)} />{l.coupe === "capuchon" && <Mesh g={memo("meches", () => fusion([-0.2, -0.02, 0.17].map((x, i) => pic(x, 0.27, 0.36, 2.55, 0.3 - i * 0.3, 0.2, 0.1))))} m={matiere(l.cheveux, 0.62)} />}</group></group>
    </group></group>
  </group></group>;
};
// ---------- poses ----------
const { sin } = Math;
export const POSE = {
  repos: (t: number, g = 0): Pose => ({ y: 0.006 * sin(t * 2.6 + g), coude: [0.28 + 0.05 * sin(t * 1.3 + g), 0.24], buste: 0.012 * sin(t * 2.6 + g), bg: [0.06 * sin(t * 2 + g), 0.12], bd: [-0.06 * sin(t * 2 + g), 0.12], tete: [0.03 * sin(t * 1.7 + g), 0.06 * sin(t * 1.1 + g), 0] }),
  marche: (t: number, f = 5): Pose => ({ bg: [0.6 * sin(t * f), 0.12], bd: [-0.6 * sin(t * f), 0.12], jg: -0.6 * sin(t * f), jd: 0.6 * sin(t * f), coude: [0.5, 0.5], y: 0.05 * Math.abs(Math.cos(t * f)) }),
  course: (t: number, f = 15): Pose => ({ bg: [1.25 * sin(t * f), 0.22], bd: [-1.25 * sin(t * f), 0.22], jg: -1.05 * sin(t * f), jd: 1.05 * sin(t * f), coude: [1.35, 1.35], buste: 0.2, y: 0.12 * Math.abs(Math.cos(t * f)), tete: [-0.12, 0, 0.05 * sin(t * f)] }),
  joie: (t: number, g = 0): Pose => ({ bg: [2.7 + 0.25 * sin(t * 13 + g), 0.3], bd: [2.7 + 0.25 * sin(t * 13 + g + 1), 0.3], y: 0.32 * Math.abs(sin(t * 6.5 + g)), tete: [-0.15, 0, 0.08 * sin(t * 6 + g)] }),
  hanches: (t: number): Pose => ({ bg: [-0.25, 0.75], bd: [-0.25, 0.75], tete: [0, 0.05 * sin(t * 2), 0] }),
  peur: (t: number): Pose => ({ bg: [2.1, -0.25 + 0.04 * sin(t * 40)], bd: [2.1, -0.25 + 0.04 * sin(t * 40)], tete: [0, 0, 0.03 * sin(t * 40)] }),
};
