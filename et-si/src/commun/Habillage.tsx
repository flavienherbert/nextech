import { useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timeline from "../timeline.json";

export const ROUGE = "#E5202B", POLICE = "Archivo";
export type Mot = { t: string; p: number; d: number; f: number };
export const MOTS = timeline.mots as Mot[];
export const usePolices = () => {
  const [h] = useState(() => delayRender("polices"));
  useEffect(() => { Promise.all([800, 600].map((w) => new FontFace(POLICE, `url(${staticFile(`polices/archivo-latin-${w}-normal.woff2`)})`, { weight: `${w}` }).load().then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f)))).then(() => continueRender(h)).catch(cancelRender); }, [h]);
};
/** Début (s) du mot n° k (0 = premier) contenant `txt` dans la phrase p. */
export const instant = (p: number, txt: string, k = 0) => {
  const m = MOTS.filter((x) => x.p === p && x.t.toLowerCase().includes(txt.toLowerCase()))[k]; if (!m) throw new Error(`mot introuvable : ${p} ${txt}`); return m.d;
};
const OMBRE = "0 3px 14px rgba(0,0,0,.75), 0 1px 3px rgba(0,0,0,.9)";

const GROUPES = (() => {
  const g: Mot[][] = [];
  MOTS.forEach((m, i) => {
    const c = g[g.length - 1], av = MOTS[i - 1];
    const plein = !c || c[0].p !== m.p || /[.,:?!]$/.test(av.t) || c.length >= 4 || c.map((x) => x.t).join(" ").length + m.t.length > 21;
    if (plein) g.push([m]); else c.push(m);
  });
  return g.flatMap((x) => [x]);
})();
export const SousTitres = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps;
  const i = GROUPES.findIndex((g, k) => t >= g[0].d - 0.04 && t < (GROUPES[k + 1] ? Math.min(GROUPES[k + 1][0].d - 0.04, g[g.length - 1].f + 0.35) : 1e9));
  if (i < 0) return null; const g = GROUPES[i]; const cour = g.reduce((a, m, k) => (t >= m.d - 0.03 ? k : a), 0);
  return (
    <div style={{ position: "absolute", left: 50, right: 140, top: 1352, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px 12px", fontFamily: POLICE, fontWeight: 800, fontSize: 62, lineHeight: 1.05 }}>
      {g.map((m, k) => <span key={k} style={{ padding: "8px 14px 10px", borderRadius: 10, background: k === cour ? "#fff" : "transparent", color: k === cour ? "#000" : "#fff", textShadow: k === cour ? "none" : OMBRE, whiteSpace: "nowrap" }}>{m.t}</span>)}
    </div>
  );
};
export const Question = ({ lignes, fin }: { lignes: string[]; fin: number }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(); const o = interpolate(f / fps, [fin - 0.2, fin], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return o ? <div style={{ position: "absolute", left: 60, right: 150, top: 186, opacity: o, fontFamily: POLICE, fontWeight: 800, fontSize: 56, lineHeight: 1.08, whiteSpace: "nowrap", letterSpacing: -1.5, color: "#fff", textShadow: OMBRE }}>{lignes.map((l, i) => <div key={i}>{l}</div>)}</div> : null;
};
/** Chronomètre : `valeur` en secondes ; `alerte` = la gravité est revenue. */
export const Chrono = ({ valeur, sujet, alerte, duree = 5 }: { valeur: number; sujet: string; alerte?: boolean; duree?: number }) => {
  const v = Math.max(0, valeur), k = Math.min(1, v / duree);
  return (
    <div style={{ position: "absolute", left: 60, top: 172, width: 560, fontFamily: POLICE, color: "#fff", textShadow: OMBRE }}>
      <div style={{ display: "flex", alignItems: "baseline", fontVariantNumeric: "tabular-nums", fontWeight: 800 }}>
        <span style={{ fontSize: 104, lineHeight: 1, letterSpacing: -3, color: alerte ? "#ff3b45" : "#fff" }}>{v.toFixed(2).replace(".", ",")}</span><span style={{ fontSize: 44, marginLeft: 10 }}>s</span>
      </div>
      <div style={{ height: 8, width: 400, background: "rgba(255,255,255,.32)", marginTop: 8, borderRadius: 4, overflow: "hidden" }}><div style={{ height: 8, width: 400 * k, background: ROUGE }} /></div>
      <div style={{ fontWeight: 800, fontSize: 34, marginTop: 12, letterSpacing: 0.5 }}>{sujet}</div>
    </div>
  );
};
export type Chiffre = { de: number; fige: number; a: number; val: number; dec?: number; avant?: string; unite: string; note?: string };
export const GrosChiffre = ({ c }: { c: Chiffre }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = f / fps; if (t < c.de || t >= c.a) return null;
  const k = interpolate(t, [c.de, c.fige], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.quad) }), s = interpolate(t - c.fige, [0, 0.08, 0.26], [1, 1.09, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = interpolate(t, [c.de, c.de + 0.15, c.a - 0.15, c.a], [0, 1, 1, 0]);
  return (
    <div style={{ position: "absolute", left: 60, top: 398, opacity: o, transform: `scale(${s})`, transformOrigin: "left center", fontFamily: POLICE, color: "#fff", textShadow: OMBRE }}>
      <div style={{ display: "flex", alignItems: "baseline", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}><span style={{ fontSize: 210, lineHeight: 0.95, letterSpacing: -8 }}>{c.avant}{(Math.floor(c.val * k * 10 ** (c.dec ?? 0) + 1e-6) / 10 ** (c.dec ?? 0)).toFixed(c.dec ?? 0).replace(".", ",")}</span><span style={{ fontSize: 72, marginLeft: 16 }}>{c.unite}</span></div>
      {c.note && <div style={{ fontWeight: 600, fontSize: 32, marginTop: 8, background: ROUGE, display: "inline-block", padding: "6px 14px", borderRadius: 6, textShadow: "none" }}>{c.note}</div>}
    </div>
  );
};
export const Mentions = ({ osm, pseudo }: { osm?: boolean; pseudo: string }) => (
  <div style={{ position: "absolute", left: 60, top: 1478, display: "flex", gap: 22, fontFamily: POLICE, fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,.72)", textShadow: "0 1px 5px rgba(0,0,0,.8)" }}><span>{pseudo}</span>{osm && <span>© OpenStreetMap</span>}</div>
);
/** Vignettage + grain déterministe, sous les textes. */
export const Pellicule = () => {
  const f = useCurrentFrame();
  return <><AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 68% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,.3) 100%), linear-gradient(rgba(0,0,0,.3), rgba(0,0,0,0) 28%, rgba(0,0,0,0) 64%, rgba(0,0,0,.22) 84%)" }} />
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile("textures/grain.png")})`, backgroundPosition: `${Math.floor(random(`gx${f}`) * 512)}px ${Math.floor(random(`gy${f}`) * 512)}px`, opacity: 0.09, mixBlendMode: "overlay" }} /></>;
};
