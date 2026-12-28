import * as THREE from "three";
import { random } from "remotion";

const toile = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const tex = (c: HTMLCanvasElement, srgb: boolean) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};
type C = CanvasRenderingContext2D;
/** Dessine en parallèle couleur et rugosité (vert) + métal (bleu). */
const salir = (x: C, W: number, H: number, n: number, g: string) => {
  for (let k = 0; k < n; k++) {
    const X = random(`${g}x${k}`) * W, Y = random(`${g}y${k}`) * H, l = 60 + random(`${g}l${k}`) * 380, w = 2 + random(`${g}w${k}`) * 14;
    const d = x.createLinearGradient(0, Y, 0, Y + l), a = 0.05 + random(`${g}a${k}`) * 0.12;
    d.addColorStop(0, `rgba(58,48,36,${a})`); d.addColorStop(1, "rgba(58,48,36,0)"); x.fillStyle = d; x.fillRect(X, Y, w, l);
  }
};
const vitre = (x: C, r: C, X: number, Y: number, w: number, h: number, g: string) => {
  const n = 18 + random(g) * 34, d = x.createLinearGradient(X, Y, X + w * 0.4, Y + h);
  d.addColorStop(0, `rgb(${n + 30},${n + 36},${n + 44})`); d.addColorStop(0.5, `rgb(${n},${n + 2},${n + 6})`); d.addColorStop(1, `rgb(${n * 0.5},${n * 0.5},${n * 0.5})`);
  x.fillStyle = d; x.fillRect(X, Y, w, h); r.fillStyle = "rgb(0,26,60)"; r.fillRect(X, Y, w, h);
  if (random(g + "rideau") > 0.45) { x.fillStyle = "rgba(214,206,190,.5)"; const l = w * (0.14 + random(g + "l") * 0.2); x.fillRect(X, Y, l, h); x.fillRect(X + w - l, Y, l, h); }
};

export const texturesEtages = () => {
  const N = 2048, L = N / 4, [c, x] = toile(N, N), [cr, r] = toile(N, N);
  x.fillStyle = "#fff"; x.fillRect(0, 0, N, N); r.fillStyle = "rgb(0,225,0)"; r.fillRect(0, 0, N, N);
  for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(${random(`p${k}`) > 0.5 ? "255,250,240" : "92,76,54"},${random(`q${k}`) * 0.07})`; x.fillRect(random(`px${k}`) * N, random(`py${k}`) * N, 20 + random(`pw${k}`) * 110, 10 + random(`ph${k}`) * 40); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const X = i * L, Y = j * L, s = `e${i}${j}`;
    x.fillStyle = "rgba(76,62,42,.34)"; for (let k = 0; k < 7; k++) { x.fillRect(X, Y + (k * L) / 7, L, 3); const dec = k % 2 ? L * 0.12 : L * 0.02; x.fillRect(X + dec, Y + (k * L) / 7, 3, L / 7); x.fillRect(X + L - dec - 24, Y + (k * L) / 7, 3, L / 7); }
    x.fillStyle = "rgba(60,48,32,.5)"; x.fillRect(X + L * 0.235, Y + L * 0.11, L * 0.53, L * 0.83);
    x.fillStyle = "#f4ecdc"; x.fillRect(X + L * 0.245, Y + L * 0.12, L * 0.51, L * 0.81);
    x.fillStyle = "rgba(20,16,12,.85)"; x.fillRect(X + L * 0.3, Y + L * 0.17, L * 0.4, L * 0.75);
    x.fillStyle = "#e4ddcf"; x.fillRect(X + L * 0.315, Y + L * 0.19, L * 0.37, L * 0.73);
    for (const [a, b, w, h] of [[0.335, 0.21, 0.155, 0.17], [0.51, 0.21, 0.155, 0.17], [0.335, 0.4, 0.155, 0.5], [0.51, 0.4, 0.155, 0.5]]) vitre(x, r, X + L * a, Y + L * b, L * w, L * h, s + a + b);
    if (random(s + "volet") > 0.72) { const g = Math.round(150 + random(s + "vg") * 70); x.fillStyle = `rgb(${g},${g},${g - 6})`; r.fillStyle = "rgb(0,170,0)"; const h = L * 0.7 * (0.3 + random(s + "vh") * 0.7); x.fillRect(X + L * 0.325, Y + L * 0.2, L * 0.35, h); r.fillRect(X + L * 0.325, Y + L * 0.2, L * 0.35, h); x.fillStyle = "rgba(0,0,0,.25)"; for (let k = 0; k < h; k += 9) x.fillRect(X + L * 0.325, Y + L * 0.2 + k, L * 0.35, 2); }
  }
  salir(x, N, N, 170, "e");
  return { map: tex(c, true), rough: tex(cr, false) };
};

export const texturesRdc = () => {
  const W = 2048, H = 768, L = W / 4, [c, x] = toile(W, H), [cr, r] = toile(W, H);
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); r.fillStyle = "rgb(0,215,0)"; r.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(70,56,38,.45)"; for (let k = 0; k < 9; k++) x.fillRect(0, (k * H) / 9, W, 5);
  const bois = ["#23362f", "#4a1f1d", "#1f2a3c", "#2a2622"];
  for (let i = 0; i < 4; i++) {
    const X = i * L;
    if (i === 1) { // porte cochère
      x.fillStyle = "#efe7d6"; x.fillRect(X + L * 0.2, H * 0.1, L * 0.6, H * 0.9);
      x.fillStyle = "#1e2f28"; x.beginPath(); x.moveTo(X + L * 0.26, H); x.lineTo(X + L * 0.26, H * 0.38); x.arc(X + L * 0.5, H * 0.38, L * 0.24, Math.PI, 0); x.lineTo(X + L * 0.74, H); x.fill();
      x.strokeStyle = "rgba(0,0,0,.55)"; x.lineWidth = 5; for (const a of [0.29, 0.52]) for (const b of [0.42, 0.7]) x.strokeRect(X + L * a, H * b, L * 0.19, H * 0.24); x.fillStyle = "#000"; x.fillRect(X + L * 0.497, H * 0.16, 5, H);
      r.fillStyle = "rgb(0,110,0)"; r.fillRect(X + L * 0.26, H * 0.2, L * 0.48, H * 0.8); continue;
    }
    x.fillStyle = bois[i]; x.fillRect(X + L * 0.06, H * 0.12, L * 0.88, H * 0.88); r.fillStyle = "rgb(0,105,0)"; r.fillRect(X + L * 0.06, H * 0.12, L * 0.88, H * 0.88);
    x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(X + L * 0.06, H * 0.12, L * 0.88, 6); x.fillRect(X + L * 0.06, H * 0.27, L * 0.88, 4);
    vitre(x, r, X + L * 0.12, H * 0.31, L * 0.36, H * 0.52, `r${i}a`); vitre(x, r, X + L * 0.52, H * 0.31, L * 0.36, H * 0.52, `r${i}b`);
    const g = x.createRadialGradient(X + L * 0.5, H * 0.5, 10, X + L * 0.5, H * 0.5, L * 0.4); g.addColorStop(0, "rgba(255,196,120,.5)"); g.addColorStop(1, "rgba(255,170,90,0)");
    x.fillStyle = g; x.fillRect(X + L * 0.12, H * 0.31, L * 0.76, H * 0.52); x.fillStyle = bois[i]; x.fillRect(X + L * 0.47, H * 0.3, L * 0.06, H * 0.55);
  }
  salir(x, W, H, 60, "r");
  return { map: tex(c, true), rough: tex(cr, false) };
};

/** Zinc à joints debout, un joint tous les 50 cm (tuile de 5 m). */
export const textureZinc = () => {
  const N = 1024, [c, x] = toile(N, N); x.fillStyle = "#e8e8e8"; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 10; k++) { const X = (k * N) / 10, g = 205 + random(`z${k}`) * 50; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(X, 0, N / 10, N); x.fillStyle = "rgba(20,24,30,.75)"; x.fillRect(X + 5, 0, 6, N); x.fillStyle = "rgba(255,255,255,.8)"; x.fillRect(X, 0, 5, N); }
  for (const y of [0.02, 0.41, 0.73]) { x.fillStyle = "rgba(20,24,30,.4)"; x.fillRect(0, y * N, N, 4); }
  for (let k = 0; k < 130; k++) { x.fillStyle = `rgba(${random(`zc${k}`) > 0.6 ? "120,96,70" : "40,48,58"},${random(`za${k}`) * 0.16})`; x.beginPath(); x.ellipse(random(`zx${k}`) * N, random(`zy${k}`) * N, 10 + random(`zr${k}`) * 90, 8 + random(`zs${k}`) * 60, 0, 0, 7); x.fill(); }
  return tex(c, true);
};

/** Mur de quai en gros blocs de pierre (1 motif = 4 m). */
export const texturePierre = () => {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!, R = 8, H = N / R;
  for (let r = 0; r < R; r++) for (let k = 0; k < 4; k++) {
    const g = `pq${r}-${k}`, L = N / 4, X = k * L + (r % 2 ? L / 2 : 0), l = 52 + random(g) * 16;
    for (const dx of [0, -N]) { x.fillStyle = `hsl(${36 + random(g + "h") * 6},${9 + random(g + "s") * 9}%,${l}%)`; x.fillRect(X + dx, r * H, L, H); x.fillStyle = "rgba(38,32,24,.75)"; x.fillRect(X + dx, r * H, 6, H); x.fillStyle = "rgba(255,248,232,.18)"; x.fillRect(X + dx + 6, r * H + 6, L - 6, 4); }
    x.fillStyle = "rgba(38,32,24,.75)"; x.fillRect(0, r * H, N, 6);
  }
  for (let i = 0; i < 5000; i++) { x.fillStyle = random(`pg${i}`) > 0.5 ? "rgba(30,24,16,.10)" : "rgba(255,250,235,.09)"; const s = 2 + random(`pt${i}`) * 9; x.fillRect(random(`px${i}`) * N, random(`py${i}`) * N, s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
};
