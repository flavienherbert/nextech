/** Retombée des voitures garées, précalculée avec Rapier -> sujets/<sujet>/chute.json. Lancer : npm run chute */
import RAPIER from "@dimforge/rapier3d-compat";
import { writeFileSync } from "node:fs";
import * as THREE from "three";
import { A_ROT, DUREE, G, garees, hauteur, rue } from "../sujets/gravite-5-secondes/physique.ts";
await RAPIER.init();
const w = new RAPIER.World({ x: 0, y: -G, z: 0 }); w.timestep = 1 / 240;
w.createCollider(RAPIER.ColliderDesc.cuboid(600, 1, 600).setTranslation(300, -1, -150).setRestitution(0.12).setFriction(0.9));
const M = 0.55;
const c = garees.map((g) => {
  const [x, z] = rue(g.s, g.o), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(g.roulis * DUREE, g.cap + g.lacet * DUREE, g.tangage * DUREE, "YZX"));
  const r = new THREE.Vector3(g.roulis, g.lacet, g.tangage).applyQuaternion(q);
  const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, hauteur(DUREE, g.v) + M, z).setRotation(q).setLinvel(0, g.v + A_ROT * DUREE, 0).setAngvel(r).setAngularDamping(0.6).setCcdEnabled(true));
  w.createCollider(RAPIER.ColliderDesc.roundCuboid(1.45, 0.38, 0.62, 0.15).setDensity(300).setRestitution(0.12).setFriction(0.8), b);
  return b;
});
const N = 90, images: number[][] = [];
for (let f = 0; f < N; f++) { images.push(c.flatMap((b) => { const t = b.translation(), q = b.rotation(); return [t.x, t.y - 0, t.z, q.x, q.y, q.z, q.w].map((v) => Math.round(v * 1e4) / 1e4); })); for (let k = 0; k < 8; k++) w.step(); }
writeFileSync("sujets/gravite-5-secondes/chute.json", JSON.stringify({ ips: 30, pivot: M, images }));
const y = images.map((i) => Math.min(...c.map((_, k) => i[k * 7 + 1]))); console.log(c.length, "voitures ; plus basse :", y.filter((_, i) => i % 10 === 0).map((v) => v.toFixed(2)).join(" "));
