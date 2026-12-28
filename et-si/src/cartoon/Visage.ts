import * as THREE from "three";
/** Visages dessinés au trait : une texture par expression, mise en cache. Repère 512 x 440, centre (256, 220). */
export type Mimique = { yeux?: "ouvert" | "grand" | "plisse" | "ferme" | "joie" | "mi"; regard?: [number, number]; sourcils?: [number, number]; bouche?: "sourire" | "dents" | "rire" | "o" | "O" | "plat" | "triste" | "vague" | "coin" | "parle" | "mi" | "cri" | "grimace"; larme?: boolean; sueur?: boolean; joues?: boolean; iris?: string; poil?: string; taches?: boolean; cils?: boolean; lunettes?: boolean; moustache?: string; barre?: number; fixe?: boolean };
export const M: Record<string, Mimique> = {
  neutre: { bouche: "plat" }, content: { bouche: "sourire", joues: true }, rire: { yeux: "joie", bouche: "rire", joues: true, sourcils: [0, 14] }, choc: { yeux: "grand", bouche: "O", sourcils: [0, 26] }, peur: { yeux: "grand", bouche: "grimace", sourcils: [-0.32, 18], sueur: true },
  triste: { yeux: "ouvert", bouche: "triste", sourcils: [-0.4, 6], regard: [0, 0.4] }, honte: { yeux: "mi", bouche: "vague", sourcils: [-0.38, 4], regard: [0.1, 1], sueur: true }, malin: { yeux: "mi", bouche: "coin", sourcils: [0.28, 0] }, dents: { yeux: "mi", bouche: "dents", sourcils: [0.2, 4] }, mechant: { yeux: "plisse", bouche: "dents", sourcils: [0.42, -8] },
  doute: { yeux: "mi", bouche: "vague", sourcils: [0.3, -4] }, serieux: { yeux: "ouvert", bouche: "plat", sourcils: [0.24, -4] }, reflechit: { yeux: "ouvert", bouche: "coin", sourcils: [0.12, 8], regard: [0.5, -0.9] }, crie: { yeux: "grand", bouche: "rire", sourcils: [-0.25, 20] }, gene: { yeux: "ouvert", bouche: "grimace", sourcils: [-0.3, 10], regard: [0.9, 0], sueur: true },
};
const cache = new Map<string, THREE.CanvasTexture>();
export const texVisage = (m: Mimique) => {
  const cle = JSON.stringify(m), deja = cache.get(cle); if (deja) return deja;
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 880; const x = cv.getContext("2d")!; x.scale(2, 2); x.translate(256, 226); x.scale(1.22, 1.22); x.translate(-256, -226); x.lineCap = "round"; x.lineJoin = "round";
  const N = "#17120f", { yeux = "ouvert", regard = [0, 0], sourcils = [0, 0], bouche = "plat", iris = "#5b3a1e" } = m, dx = 78, ye = 196, ell = (a: number, b: number, r: number, s: number, c: string) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, s, 0, 0, 7); x.fill(); };
  for (const s of [-1, 1]) { const q = x.createRadialGradient(256 + s * 126, 272, 2, 256 + s * 126, 272, 44); q.addColorStop(0, `rgba(235,80,80,${m.joues ? 0.5 : 0.24})`); q.addColorStop(1, "rgba(235,80,80,0)"); x.fillStyle = q; x.beginPath(); x.arc(256 + s * 126, 272, 44, 0, 7); x.fill(); }
  if (m.taches) for (const s of [-1, 1]) for (const [a, b] of [[0, 0], [17, 9], [-16, 10]]) ell(256 + s * 112 + a, 256 + b, 4, 4, "rgba(140,70,30,.6)");
  for (const s of [-1, 1]) {
    const cx = 256 + s * dx, g = yeux === "grand", rx = g ? 54 : 47, ry = g ? 66 : 56;
    x.strokeStyle = N; x.lineWidth = 11;
    if (yeux === "joie") { x.beginPath(); x.arc(cx, ye + 20, 38, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } else if (yeux === "ferme") { x.beginPath(); x.arc(cx, ye - 12, 38, Math.PI * 0.12, Math.PI * 0.88); x.stroke(); } else {
      x.save(); x.beginPath(); x.ellipse(cx, ye, rx, ry, 0, 0, 7); x.fillStyle = "#fff"; x.fill(); x.clip();
      const ri = g ? 23 : 32, px = cx + regard[0] * (rx - ri * 0.8), py = ye + regard[1] * (ry - ri * 0.8); ell(px, py, ri, ri * 1.12, iris); { const q = x.createRadialGradient(px, py + ri * 0.5, ri * 0.2, px, py, ri * 1.12); q.addColorStop(0, "rgba(255,255,255,.42)"); q.addColorStop(0.6, "rgba(255,255,255,0)"); q.addColorStop(1, "rgba(0,0,0,.5)"); x.fillStyle = q; x.beginPath(); x.ellipse(px, py, ri, ri * 1.12, 0, 0, 7); x.fill(); } ell(px, py, ri * 0.58, ri * 0.68, "#0c0806"); ell(px - ri * 0.34, py - ri * 0.42, ri * 0.3, ri * 0.34, "#fff"); ell(px + ri * 0.36, py + ri * 0.4, ri * 0.14, ri * 0.16, "rgba(255,255,255,.85)");
      { const q = x.createLinearGradient(0, ye - ry, 0, ye - ry * 0.25); q.addColorStop(0, "rgba(60,50,80,.42)"); q.addColorStop(1, "rgba(60,50,80,0)"); x.fillStyle = q; x.fillRect(cx - 80, ye - ry, 160, ry); } const t = yeux === "mi" ? 0.62 : yeux === "plisse" ? 0.95 : 0; if (t) { x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; x.fillRect(cx - 80, ye - ry - 4, 160, ry * t + 4); if (yeux === "plisse") x.fillRect(cx - 80, ye + ry * 0.62, 160, ry); }
      x.restore(); const haut = ye - ry + (yeux === "mi" ? ry * 0.62 : yeux === "plisse" ? ry * 0.95 : 0);
      x.save(); x.beginPath(); x.rect(cx - 90, haut - 1, 180, yeux === "plisse" ? ry * 0.7 : 200); x.clip(); x.lineWidth = 8; x.beginPath(); x.ellipse(cx, ye, rx, ry, 0, 0, 7); x.stroke(); x.restore();
      x.lineWidth = 14; x.beginPath(); if (yeux === "ouvert" || g) x.ellipse(cx, ye, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); else { const w = rx * Math.sqrt(Math.max(0, 1 - ((haut - ye) / ry) ** 2)); x.moveTo(cx - w - 4, haut); x.lineTo(cx + w + 4, haut); } x.stroke();
      if (m.cils) { x.lineWidth = 8; for (const k of [0, 1, 2]) { const a = -0.42 - k * 0.3; x.beginPath(); x.moveTo(cx + s * rx * Math.cos(a), ye + ry * Math.sin(a)); x.lineTo(cx + s * (rx + 19) * Math.cos(a), ye + (ry + 19) * Math.sin(a)); x.stroke(); } }
    }
    x.save(); x.translate(cx, ye - (g ? 88 : 80) - sourcils[1]); x.rotate(s * sourcils[0]); x.strokeStyle = m.poil ?? "#3a2415"; x.lineWidth = 17; x.beginPath(); x.moveTo(-36, 3); x.quadraticCurveTo(0, -11, 36, 3); x.stroke(); x.restore();
    if (m.larme) { ell(cx + s * 18, 282, 13, 20, "#7fd0f5"); ell(cx + s * 14, 276, 4, 6, "#fff"); }
  }
  if (m.sueur) { x.fillStyle = "#8fd8f8"; x.beginPath(); x.moveTo(432, 100); x.quadraticCurveTo(458, 142, 432, 148); x.quadraticCurveTo(406, 142, 432, 100); x.fill(); }
  x.strokeStyle = N; x.lineWidth = 11; const by = 326, B = () => { x.beginPath(); };
  const ouvre = (w: number, h: number, dents = true, coin = 18) => { const c = new Path2D(); c.moveTo(256 - w, by - coin); c.quadraticCurveTo(256, by - (coin > 8 ? 6 : coin < 0 ? 52 : 26), 256 + w, by - coin); c.quadraticCurveTo(256 + w * 0.9, by + h, 256, by + h); c.quadraticCurveTo(256 - w * 0.9, by + h, 256 - w, by - coin); c.closePath(); x.save(); x.fillStyle = "#6b1420"; x.fill(c); x.clip(c); ell(256, by + h, w * 0.62, h * 0.55, "#e8616b"); if (dents) { x.fillStyle = "#fff"; x.fillRect(256 - w, by - (coin < 0 ? 40 : 24), 2 * w, coin < 0 ? 30 : 25); } x.restore(); x.stroke(c); };
  if (bouche === "sourire") { B(); x.arc(256, by - 40, 58, 0.45, Math.PI - 0.45); x.stroke(); } else if (bouche === "plat") { B(); x.moveTo(226, by); x.lineTo(286, by); x.stroke(); } else if (bouche === "triste") { B(); x.arc(256, by + 44, 48, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); }
  else if (bouche === "coin") { B(); x.moveTo(214, by + 4); x.quadraticCurveTo(262, by + 16, 304, by - 20); x.stroke(); } else if (bouche === "vague") { B(); x.moveTo(208, by + 6); x.bezierCurveTo(228, by - 18, 244, by + 24, 262, by); x.bezierCurveTo(278, by - 18, 290, by + 16, 306, by - 2); x.stroke(); }
  else if (bouche === "rire") ouvre(74, 62); else if (bouche === "parle") ouvre(42, 38, true, 6); else if (bouche === "mi") ouvre(36, 14, false, 6); else if (bouche === "cri") ouvre(50, 66, true, -14); else if (bouche === "o") { ell(256, by, 18, 22, "#6b1420"); B(); x.ellipse(256, by, 18, 22, 0, 0, 7); x.stroke(); } else if (bouche === "O") { ell(256, by + 14, 34, 50, "#6b1420"); ell(256, by + 44, 20, 16, "#e8616b"); B(); x.ellipse(256, by + 14, 34, 50, 0, 0, 7); x.stroke(); }
  else {
    const h = bouche === "dents" ? 50 : 36, w = bouche === "dents" ? 86 : 62, y = by - 20, c = new Path2D();
    if (bouche === "dents") { c.moveTo(256 - w, y - 10); c.quadraticCurveTo(256, y + 14, 256 + w, y - 10); c.quadraticCurveTo(256 + w * 0.72, y + h + 12, 256, y + h + 12); c.quadraticCurveTo(256 - w * 0.72, y + h + 12, 256 - w, y - 10); } else c.roundRect(256 - w, y, 2 * w, h, 14);
    c.closePath(); x.fillStyle = "#fff"; x.fill(c); x.save(); x.clip(c); x.lineWidth = 4; x.strokeStyle = "rgba(20,15,10,.38)"; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(256 + k * 25, y - 14); x.lineTo(256 + k * 25, y + 80); x.stroke(); } x.beginPath(); x.moveTo(150, y + h * 0.56); x.lineTo(362, y + h * 0.56); x.stroke(); x.restore(); x.stroke(c);
  }
  if (m.moustache) { x.fillStyle = m.moustache; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256, 280); x.quadraticCurveTo(256 + s * 50, 268, 256 + s * 92, 306); x.quadraticCurveTo(256 + s * 44, 314, 256, 298); x.fill(); } }
  if (m.lunettes) { x.strokeStyle = "#22252b"; x.lineWidth = 11; for (const s of [-1, 1]) { x.beginPath(); x.roundRect(256 + s * dx - 66, ye - 62, 132, 124, 40); x.stroke(); } x.beginPath(); x.moveTo(244, ye - 8); x.lineTo(268, ye - 8); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(cle, t); return t;
};
