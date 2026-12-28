import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Beffroi, Chambre, Ville } from "../../src/cartoon/Decor";
import { Perso } from "../../src/cartoon/Perso";
import { usePolices } from "../../src/commun/Habillage";
import { Cam, DUREE, PLANS, Rendu } from "./plans";
import T from "./timeline.json";
export const DUREE_VIDEO = DUREE;
const ciel = () => { const c = document.createElement("canvas"); c.width = 4; c.height = 512; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#4fb0f2"); g.addColorStop(0.7, "#a9dcfa"); g.addColorStop(1, "#dff3fd"); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const Scene = ({ r, u, q, t }: { r: Rendu; u: number; q: number; t: number }) => {
  const { camera, scene } = useThree(), c = camera as THREE.PerspectiveCamera, fond = useMemo(ciel, []), couleur = useMemo(() => new THREE.Color(), []), n = Math.round(t * 30), S = (k: string) => (random(k + n) - 0.5) * 2 * (r.secousse ?? 0);
  const k = u * 0.6 + 0.4 * u * (2 - u), v = typeof r.cam === "function" ? r.cam(u, q) : (r.cam[0].map((a, i) => a + ((r.cam as [Cam, Cam])[1][i] - a) * k) as Cam);
  c.fov = v[6]; c.near = 0.05; c.far = 1500; c.position.set(v[0] + S("a"), v[1] + S("b"), v[2] + S("c")); c.up.set(0, 1, 0); c.lookAt(v[3] + S("d"), v[4] + S("e"), v[5]); if (Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]) < 2.4) c.setViewOffset(1080, 1920, 0, 140, 1080, 1920); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const lieu = r.lieu ?? "ville", o = r.ombre ?? 13, d = Math.min(o * 0.75, Math.hypot(v[3] - v[0], v[5] - v[2])), a = Math.atan2(v[5] - v[2], v[3] - v[0]), cx = v[0] + d * Math.cos(a), cz = v[2] + d * Math.sin(a);
  scene.background = lieu === "ville" ? fond : couleur.set(r.fond ?? "#8fc7e8"); scene.fog = lieu === "ville" ? new THREE.Fog("#cfeafb", 90, 420) : null;
  return <>
    <hemisphereLight args={["#e6f4ff", "#cdb596", 1.75]} />
    <directionalLight key={o} position={[cx - 0.35 * 200, 200, cz + 0.62 * 200]} intensity={2.5} color="#fff3dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-o} shadow-camera-right={o} shadow-camera-top={o} shadow-camera-bottom={-o} shadow-camera-near={20} shadow-camera-far={420} shadow-normalBias={o / 500} shadow-bias={-0.0002} ref={(l) => { if (l) { l.target.position.set(cx, 0, cz); l.target.updateMatrixWorld(); } }} />
    <group visible={lieu === "ville"}><Ville /><Beffroi h={r.horloge ?? 11.95} /></group>{lieu === "chambre" && <Chambre t={t} />}
    {r.a.map((x, i) => <Perso key={i} {...x} />)}{r.x}
  </>;
};
const CONTOUR = [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, -4], [-4, 4], [4, 4], [0, 9]].map(([x, y]) => `${x}px ${y}px 0 #0b0b10`).join(",");
const FORTS = /mens|grand|croit|croire|mètre|trente|six|max|sauvé|rivière|petit|seul|arrive|boulangerie|tremble|midi|télé|millions|blanche|écraser|souvient|rétrécir|poisson|parler|perdu|court|menti|jamais|oui|rien|promis|fonce|œil|minus|vrai|yeux|rouge|direct|micro|moi|bruit|joie|craquer|vingt|dix/i;
const SousTitres = ({ t }: { t: number }) => { const M = T.mots, i = M.findIndex((m, k) => t >= m.d - 0.03 && t < Math.min(m.f + (M[k + 1] ? 0.3 : 0.02), (M[k + 1]?.d ?? 1e9) - 0.03)); if (i < 0) return null; const m = M[i], mot = m.t.replace(/[.,!?:]|\u00a0/g, "").toUpperCase(), k = interpolate(t - m.d + 0.03, [0, 0.07, 0.13], [0.8, 1.1, 1], { extrapolateRight: "clamp" }); return <div style={{ position: "absolute", left: 0, right: 0, top: 1270, textAlign: "center", fontFamily: "Archivo", fontWeight: 800, fontSize: 84, letterSpacing: 0, color: FORTS.test(m.t) ? "#ffe14a" : "#fff", textShadow: CONTOUR, transform: `scale(${k})` }}>{mot}</div>; };
export const Video = ({ son = true }: { son?: boolean }) => {
  usePolices(); const [pret, setPret] = useState(false), [h] = useState(() => delayRender("bulles"));
  useEffect(() => { Promise.all([new FontFace("Bulle", `url(${staticFile("polices/comic-neue-latin-700-normal.woff2")})`, { weight: "700" }).load(), new FontFace("Archivo", `url(${staticFile("polices/archivo-latin-800-normal.woff2")})`, { weight: "800" }).load()]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f)); setPret(true); continueRender(h); }).catch(cancelRender); }, [h]);
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = (f + 0.5) / fps, p = PLANS.find((x) => t < x.a) ?? PLANS[PLANS.length - 1], q = t - p.de, u = Math.min(1, Math.max(0, q / (p.a - p.de))), r = p.f(u, q, t), e = interpolate(q, [0, 0.08, 0.14], [0.7, 1.06, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#000" }}>
    {pret && <AbsoluteFill style={{ filter: r.sepia ? "sepia(.55) saturate(1.15) brightness(1.04)" : "saturate(1.08)" }}><ThreeCanvas width={1080} height={1920} shadows="soft" gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}><Scene r={r} u={u} q={q} t={t} /></ThreeCanvas></AbsoluteFill>}
    {r.sepia && <AbsoluteFill style={{ boxShadow: "inset 0 0 260px 60px rgba(70,35,5,.55)" }} />}
    {r.gros?.filter((g) => (g.s ?? 120) > 4).map((g, i) => <div key={i} style={{ position: "absolute", left: g.x - 540, width: 1080, top: g.y - (g.s ?? 120) / 2, textAlign: "center", whiteSpace: "nowrap", fontFamily: "Archivo", fontWeight: 800, fontSize: g.s ?? 120, lineHeight: 1, color: g.c ?? "#fff", textShadow: CONTOUR }}>{g.t}</div>)}
    {r.bulle && <div style={{ position: "absolute", left: r.bulle[1] - 400, width: 800, top: r.bulle[2] - 90, display: "flex", justifyContent: "center", transform: `scale(${e})` }}><div style={{ position: "relative", background: "#fff", border: "7px solid #0b0b10", borderRadius: 34, padding: "22px 38px 26px", fontFamily: "Bulle", fontWeight: 700, fontSize: 62, lineHeight: 1.12, textAlign: "center", color: "#0b0b10", maxWidth: 760 }}>{r.bulle[0]}<svg width="70" height="58" style={{ position: "absolute", left: "50%", marginLeft: -35, bottom: -56 }}><path d="M8 0 L36 50 L56 0" fill="#fff" stroke="#0b0b10" strokeWidth="7" strokeLinejoin="round" /><rect x="8" y="-8" width="50" height="10" fill="#fff" /></svg></div></div>}
    <SousTitres t={t} /><div style={{ position: "absolute", left: 60, top: 1478, fontFamily: "Archivo", fontWeight: 800, fontSize: 24, color: "rgba(255,255,255,.8)", textShadow: "0 1px 5px rgba(0,0,0,.7)" }}>@flavhbt1</div>
    {son && <Audio src={staticFile("voix-mensonge.mp3")} />}
  </AbsoluteFill>;
};
