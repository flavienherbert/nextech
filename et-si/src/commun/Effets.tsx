import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { random } from "remotion";
import { useActifs } from "./actifs";

/** Surface d'eau animée : houle avant t=0, puis chaque point garde sa vitesse (les vagues ne retombent plus). */
export const EauProche = ({ t, centre, taille = 70, y }: { t: number; centre: [number, number]; taille?: number; y: number }) => {
  const { tex } = useActifs(); const N = 200;
  const { g, ondes, mat } = useMemo(() => {
    const g = new THREE.PlaneGeometry(taille, taille, N, N).rotateX(-Math.PI / 2);
    const ondes = Array.from({ length: 26 }, (_, i) => { const L = 2.4 + 11 * random(`oL${i}`) ** 2, a = (random(`oa${i}`) - 0.5) * 2.4 + 0.8, k = 6.283 / L; return { kx: k * Math.cos(a), kz: k * Math.sin(a), w: Math.sqrt(9.81 * k), p: random(`op${i}`) * 6.28, a: 0.0022 * L ** 0.8 }; });
    const n = tex.eauN.clone(); n.repeat.set(taille / 5, taille / 5); n.needsUpdate = true;
    return { g, ondes, mat: new THREE.MeshStandardMaterial({ color: "#28332b", roughness: 0.07, metalness: 0.12, normalMap: n, normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 1.35 }) };
  }, [taille]);
  const P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), X = x + centre[0], Z = z + centre[1]; let h = 0, v = 0;
    for (const o of ondes) { const f = o.kx * X + o.kz * Z - o.w * Math.min(t, 0) + o.p; h += o.a * Math.sin(f); if (t > 0) v -= o.a * o.w * Math.cos(f); }
    // Crêtes qui s'étirent en doigts, creux qui s'élargissent (volume conservé en gros)
    const e = v * Math.max(0, t), bord = Math.min(1, (taille / 2 - Math.max(Math.abs(x), Math.abs(z))) / 9);
    P.setY(i, (h + (e > 0 ? e * (1 + 0.5 * e) : e * 0.5)) * Math.max(0, bord));
  }
  P.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} material={mat} position={[centre[0], y, centre[1]]} receiveShadow />;
};

export type Bouffee = { x: number; y: number; z: number; t0: number; r: number; vx?: number; vy?: number; vz?: number; vie?: number; op?: number };
const texFumee = () => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; for (let k = 0; k < 46; k++) { const a = random(`fa${k}`) * 6.28, d = random(`fd${k}`) * 62, r = 26 + random(`fr${k}`) * 44, g = x.createRadialGradient(128 + d * Math.cos(a), 128 + d * Math.sin(a), 0, 128 + d * Math.cos(a), 128 + d * Math.sin(a), r); g.addColorStop(0, "rgba(255,255,255,.17)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } return new THREE.CanvasTexture(c); };
/** Nuages de poussière : panneaux face caméra, taille et opacité calculées à partir du temps. */
export const Poussiere = ({ liste, t, couleur = "#cfc2ae" }: { liste: Bouffee[]; t: number; couleur?: string }) => {
  const { camera } = useThree(); const map = useMemo(texFumee, []); const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  return <>{liste.map((b, i) => {
    const d = t - b.t0, vie = b.vie ?? 3; if (d <= 0 || d >= vie) return null;
    const e = 1 - Math.exp(-2.4 * d), s = b.r * (0.35 + 1.25 * e), o = (b.op ?? 0.55) * Math.min(1, d / 0.09) * (1 - d / vie) ** 1.3;
    return <mesh key={i} geometry={geo} position={[b.x + (b.vx ?? 0) * e, b.y + (b.vy ?? 0.5) * e, b.z + (b.vz ?? 0) * e]} quaternion={camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * 1.7 + d * 0.12))} scale={[s, s, 1]}><meshBasicMaterial map={map} color={couleur} transparent opacity={o} depthWrite={false} /></mesh>;
  })}</>;
};

/** Terre vue de l'espace, `gonfle` de 0 à 1 : dilatation (exagérée) de l'atmosphère. */
export const Planete = ({ rot, gonfle, soleil }: { rot: [number, number]; gonfle: number; soleil: THREE.Vector3 }) => {
  const { tex } = useActifs();
  const m = useMemo(() => ({
    terre: new THREE.ShaderMaterial({ uniforms: { jour: { value: tex.terre }, nuages: { value: tex.nuages }, s: { value: soleil }, dn: { value: 0 } }, vertexShader: "varying vec2 u;varying vec3 n;varying vec3 p;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
      fragmentShader: `uniform sampler2D jour,nuages;uniform vec3 s;uniform float dn;varying vec2 u;varying vec3 n;varying vec3 p;
      void main(){vec3 N=normalize(n),V=normalize(cameraPosition-p);float l=dot(N,s);float j=smoothstep(-.08,.35,l);vec3 c=texture2D(jour,u).rgb;float mer=smoothstep(.02,.12,c.b-c.r);
      float sp=pow(max(dot(reflect(-s,N),V),0.),40.)*mer*.6;float nu=smoothstep(.22,.85,texture2D(nuages,u+vec2(dn,0.)).r);float om=smoothstep(.22,.85,texture2D(nuages,u+vec2(dn-.0012,.0012)).r);
      c=c*1.5*(1.-om*.4)+sp*vec3(1.,.85,.65);c=mix(c,vec3(1.),nu*.92);c*=j*1.15+.004;float fr=pow(1.-max(dot(N,V),0.),3.2);c+=vec3(.16,.4,.95)*fr*j*1.15;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }),
    air: new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { s: { value: soleil }, e: { value: 0.03 }, k: { value: 0 } }, vertexShader: "varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
      fragmentShader: `uniform vec3 s;uniform float e;uniform float k;varying vec3 p;void main(){vec3 d=normalize(p-cameraPosition);float tt=-dot(cameraPosition,d);float b=length(cameraPosition+d*tt)-1.;float a=exp(-max(b,0.)/(e*.24));vec3 q=normalize(cameraPosition+d*tt);float l=smoothstep(-.25,.45,dot(q,s));
      a*=smoothstep(e*1.9,e*1.2,b);vec3 c=mix(vec3(.22,.5,1.),vec3(.75,.88,1.),a);gl_FragColor=vec4(c*a*l*(1.25+.5*k),a);}` }),
    etoiles: (() => { const v: number[] = [], c: number[] = []; for (let i = 0; i < 1500; i++) { const u = random(`eu${i}`) * 2 - 1, a = random(`ea${i}`) * 6.283, s = Math.sqrt(1 - u * u), b = random(`eb${i}`) ** 4 * 0.9 + 0.08; v.push(60 * s * Math.cos(a), 60 * u, 60 * s * Math.sin(a)); c.push(b, b, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; })(),
  }), [tex, soleil]);
  m.air.uniforms.e.value = 0.026 + 0.05 * gonfle; m.air.uniforms.k.value = gonfle; m.terre.uniforms.dn.value = 0.0005 * rot[1];
  return <group><mesh rotation={[0, rot[0], 0]} material={m.terre}><sphereGeometry args={[1, 160, 100]} /></mesh><mesh material={m.air}><sphereGeometry args={[1.2, 96, 64]} /></mesh><points geometry={m.etoiles}><pointsMaterial vertexColors size={0.13} /></points></group>;
};

/** Fissures : texture dessinée une fois, révélée par un seuil. */
export const matFissures = () => {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!; x.lineCap = "round";
  const branche = (X: number, Y: number, a: number, L: number, w: number, d0: number, g: string, n: number) => {
    let d = d0; const pas = 13;
    for (let k = 0; k * pas < L; k++) {
      const b = a + (random(`${g}a${k}`) - 0.5) * 2.1 * (random(`${g}h${k}`) > 0.35 ? 1 : 0.25), X2 = X + Math.cos(b) * pas, Y2 = Y + Math.sin(b) * pas, l = w * (1 - (k * pas) / L) * (0.6 + 0.8 * random(`${g}w${k}`)) + 0.8;
      d = d0 + (k * pas) / N; const v = Math.min(255, Math.round(d * 255)); x.strokeStyle = `rgba(${v},0,0,1)`; x.lineWidth = l; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke(); X = X2; Y = Y2;
      if (n > 0 && random(`${g}b${k}`) < 0.085) branche(X, Y, a + (random(`${g}s${k}`) > 0.5 ? 1 : -1) * (0.5 + random(`${g}q${k}`) * 0.6), (L - k * pas) * 0.62, l * 0.7, d, `${g}.${k}`, n - 1);
    }
  };
  for (let i = 0; i < 5; i++) branche(N * (0.12 + i * 0.19), N * (0.99 - random(`fy${i}`) * 0.25), -1.57 + (random(`fa${i}`) - 0.5) * 0.9, 1000, 5.5, random(`f0${i}`) * 0.2, `F${i}`, 2);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ color: "#16110d", alphaMap: null, map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 });
  const seuil = { value: 0 }; m.onBeforeCompile = (s) => { s.uniforms.seuil = seuil; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float seuil;").replace("#include <map_fragment>", "vec4 fz=texture2D(map,vMapUv); if(fz.a<.35||fz.r/max(fz.a,.01)>seuil)discard; diffuseColor=vec4(diffuse,.9);"); };
  return { m, seuil };
};
