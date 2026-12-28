import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Beffroi, Chambre, Ville } from "../../src/cartoon/Decor";
import { Acteur, Perso } from "../../src/cartoon/Perso";
import { Cinema } from "../../src/cartoon/Cinema";
import { usePolices } from "../../src/commun/Habillage";
import { Cam, V3, DUREE, PLANS, Rendu } from "./plans";
import T from "./timeline.json";
export const DUREE_VIDEO = DUREE;
const ciel = () => { const c = document.createElement("canvas"); c.width = 4; c.height = 512; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#4fb0f2"); g.addColorStop(0.7, "#a9dcfa"); g.addColorStop(1, "#dff3fd"); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const Spot = ({ s }: { s: [V3, V3, string, number, number] }) => { const o = useMemo(() => new THREE.Object3D(), []); o.position.set(...s[1]); o.updateMatrixWorld(); return <><primitive object={o} /><spotLight position={s[0]} color={s[2]} intensity={s[3]} angle={s[4]} penumbra={0.8} decay={0} target={o} /></>; };
/** Vie permanente : clignements irréguliers, respiration, petits regards. */
const vivant = (x: Acteur, i: number, t: number): Acteur => { const g = `vie${i}`, T0 = 2.4 + 1.8 * random(g), k = (t + 7 * random(g + "b")) % T0, y = x.m?.yeux ?? "ouvert", cligne = !x.m?.fixe && k < 0.12 && (y === "ouvert" || y === "mi" || (y === "grand" && x.h < 3)), n = Math.floor(t / 0.7 + 9 * random(g + "c")), sx = 0.14 * (random(g + n) - 0.5), r = x.m?.regard ?? [0, 0]; return { ...x, m: cligne ? { ...x.m, yeux: "ferme" } : { ...x.m, regard: [Math.round((r[0] + sx) * 20) / 20, r[1]] }, pose: { ...x.pose, buste: (x.pose?.buste ?? 0) + 0.014 * Math.sin(t * 2.4 + i * 2), roulis: (x.pose?.roulis ?? 0) + 0.008 * Math.sin(t * 1.1 + i * 3) } }; };
const Scene = ({ r, u, q, t }: { r: Rendu; u: number; q: number; t: number }) => {
  const { camera, scene } = useThree(), c = camera as THREE.PerspectiveCamera, fond = useMemo(ciel, []), couleur = useMemo(() => new THREE.Color(), []), n = Math.round(t * 30), S = (k: string) => (random(k + n) - 0.5) * 2 * (r.secousse ?? 0);
  const k = u * 0.6 + 0.4 * u * (2 - u), v = typeof r.cam === "function" ? r.cam(u, q) : (r.cam[0].map((a, i) => a + ((r.cam as [Cam, Cam])[1][i] - a) * k) as Cam);
  c.fov = v[6]; c.near = 0.05; c.far = r.loin ?? 1500; c.position.set(v[0] + S("a"), v[1] + S("b"), v[2] + S("c")); c.up.set(0, 1, 0); c.lookAt(v[3] + S("d"), v[4] + S("e"), v[5]); if (Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]) < 2.4) c.setViewOffset(1080, 1920, 0, 140, 1080, 1920); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const lieu = r.lieu ?? "ville", o = r.ombre ?? 13, d = Math.min(o * 0.75, Math.hypot(v[3] - v[0], v[5] - v[2])), a = Math.atan2(v[5] - v[2], v[3] - v[0]), cx = v[0] + d * Math.cos(a), cz = v[2] + d * Math.sin(a);
  const I = r.lum ?? {}, dir = I.dir ?? [-0.35, 1, 0.62]; scene.backgroundIntensity = I.ciel ?? 1; scene.background = lieu === "ville" ? fond : couleur.set(r.fond ?? "#8fc7e8"); scene.fog = lieu === "ville" ? new THREE.Fog(couleur.set("#cfeafb").multiplyScalar(I.ciel ?? 1), r.loin ? 300 : 60, r.loin ?? 420) : null;
  return <>
    <hemisphereLight args={[I.ambC ?? "#e6f4ff", I.solC2 ?? "#cdb596", I.amb ?? 1.5]} />
    <directionalLight key={o} position={[cx + dir[0] * 200, dir[1] * 200, cz + dir[2] * 200]} intensity={I.sol ?? 2.6} color={I.solC ?? "#ffeccb"} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-o} shadow-camera-right={o} shadow-camera-top={o} shadow-camera-bottom={-o} shadow-camera-near={20} shadow-camera-far={420} shadow-normalBias={o / 500} shadow-bias={-0.0002} ref={(l) => { if (l) { l.target.position.set(cx, 0, cz); l.target.updateMatrixWorld(); } }} />
    {I.spots?.map((s, i) => <Spot key={i} s={s} />)}
    <group visible={lieu === "ville"}><Ville /><Beffroi h={r.horloge ?? (t < 45 ? 11.8 : 11.997)} /></group>{lieu === "chambre" && <Chambre t={t} />}
    {r.a.map((x, i) => <Perso key={i} {...vivant(x, i, t)} />)}{r.x}<Cinema {...(r.cine ?? { mise: Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]), flou: 1 })} />
  </>;
};
const CONTOUR = [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, -4], [-4, 4], [4, 4], [0, 9]].map(([x, y]) => `${x}px ${y}px 0 #0b0b10`).join(",");
/** Sous-titres : trois mots au plus, le mot dit en couleur ; le nom du personnage dès qu'il parle à l'image. */
const QUI: Record<string, [string, string]> = { tom: ["TOM", "#ffd23f"], zoe: ["ZOÉ", "#ff9db4"], max: ["MAX", "#4fe0d6"], boulanger: ["LE BOULANGER", "#ffffff"] }, DIRECT = [19, 22, 23, 25, 36, 37];
const GROUPES = (() => { const g: (typeof T.mots)[] = []; for (const m of T.mots) { const d = g.at(-1), n = d?.at(-1); if (!d || !n || n.p !== m.p || /[.,!?]$/.test(n.t) || d.length >= 3 || d.map((x) => x.t).join(" ").length + m.t.length > 15) g.push([m]); else d.push(m); } return g; })();
const SousTitres = ({ t }: { t: number }) => { const i = GROUPES.findIndex((g, k) => t >= g[0].d - 0.03 && t < Math.min(g.at(-1)!.f + 0.25, (GROUPES[k + 1]?.[0].d ?? 1e9) - 0.03)); if (i < 0) return null; const g = GROUPES[i], q = g[0].q, direct = q !== "tom" || DIRECT.includes(g[0].p), k = interpolate(t - g[0].d + 0.03, [0, 0.07, 0.13], [0.88, 1.05, 1], { extrapolateRight: "clamp" }), [nom, c] = QUI[q];
  return <div style={{ position: "absolute", left: 0, right: 0, top: 1250, textAlign: "center", fontFamily: "Archivo", fontWeight: 800 }}>{direct && <div style={{ display: "inline-block", background: c, color: "#14121c", fontSize: 34, letterSpacing: 2, padding: "5px 20px 3px", borderRadius: 10, marginBottom: 12 }}>{nom}</div>}<div style={{ fontSize: 76, lineHeight: 1.05, textShadow: CONTOUR, transform: `scale(${k})`, whiteSpace: "nowrap" }}>{g.map((m, n) => <span key={n} style={{ color: t >= m.d - 0.03 && t < (g[n + 1]?.d ?? 1e9) - 0.03 ? (direct ? c : "#ffe14a") : "#fff" }}>{n ? " " : ""}{m.t.replace(/[.,]$|\.\.\.$/g, "").toUpperCase()}</span>)}</div></div>; };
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
