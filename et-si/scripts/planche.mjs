/** Images de contrôle : node scripts/planche.mjs <paquet> <dossier> <échelle> <parallèle> <image,image,...> */
import { mkdirSync } from "node:fs";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
const [, , serveUrl, dossier, ech, par, liste, comp = "Video"] = process.argv; mkdirSync(dossier, { recursive: true });
const commun = { serveUrl, browserExecutable: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 120000, logLevel: "error" };
const composition = await selectComposition({ ...commun, id: comp, inputProps: { son: false } });
const file = liste.split(",").map(Number); let ko = 0;
await Promise.all(Array.from({ length: Number(par) }, async () => {
  const puppeteerInstance = await openBrowser("chrome", { browserExecutable: commun.browserExecutable, chromiumOptions: commun.chromiumOptions, logLevel: "error" });
  while (file.length) { const frame = file.shift(), t = Date.now(); try { await renderStill({ ...commun, puppeteerInstance, composition, frame, scale: Number(ech), imageFormat: "jpeg", jpegQuality: 88, inputProps: { son: false }, output: `${dossier}/${String(frame).padStart(4, "0")}.jpg` }); console.log(frame, ((Date.now() - t) / 1000).toFixed(1) + "s"); } catch (e) { ko++; console.log("ECHEC", frame, String(e.message).slice(0, 300)); } }
  await puppeteerInstance.close({ silent: true });
}));
process.exit(ko ? 1 : 0);
