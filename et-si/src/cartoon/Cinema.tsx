import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
/** Passe finale : flou de profondeur, ombre de contact, halo, courbe « Neutral » et étalonnage. Rend toute la scène en flottant puis la développe. */
export type Rendu2 = { mise?: number; flou?: number; ao?: number; halo?: number; froid?: number; vignette?: number };
const VS = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const FS = `varying vec2 v; uniform sampler2D c, z; uniform vec2 px; uniform float near, far, mise, flou, ao, halo, froid, vign, foc;
float dist(vec2 p){ float d = texture2D(z, p).r; return near * far / (far - d * (far - near)); }
float coc(float d){ return clamp(abs(1.0 / mise - 1.0 / d) * flou, 0.0, 1.0); }
vec3 neutre(vec3 k){ float s = 0.8 - 0.04, x = min(k.r, min(k.g, k.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; k -= o; float p = max(k.r, max(k.g, k.b)); if (p < s) return k; float d = 1.0 - s, n = 1.0 - d * d / (p + d - s); k *= n / p; float g = 1.0 - 1.0 / (0.15 * (p - n) + 1.0); return mix(k, vec3(n), g); }
void main(){
  float d0 = dist(v), r0 = coc(d0), rot = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 s = texture2D(c, v).rgb, base = s; float w = 1.0; vec3 h = vec3(0.0);
  if (flou > 0.0) for (int i = 1; i < 34; i++) { float f = sqrt(float(i) / 33.0), a = float(i) * 2.39996; vec2 p = v + vec2(cos(a), sin(a)) * f * 26.0 * px; float d = dist(p), r = coc(d); if (d > d0) r = min(r, r0 * 1.3); float k = smoothstep(f - 0.12, f + 0.06, r); s += min(texture2D(c, p).rgb, vec3(2.5)) * k; w += k; }
  s /= w;
  if (ao > 0.0 && d0 < 90.0) { float o = 0.0, R = 0.34 * min(1.0, 0.25 + d0 * 0.12) * (d0 > 12.0 ? d0 / 12.0 : 1.0); for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, a = float(i) * 2.39996 + rot; vec2 q = vec2(cos(a), sin(a)) * f * min(0.11, R * foc / d0) * vec2(px.x / px.y, 1.0); float g = d0 - 0.5 * (dist(v + q) + dist(v - q)); o += smoothstep(0.012 * R, 0.35 * R, g) * (1.0 - smoothstep(0.8 * R, 2.2 * R, g)); } s *= 1.0 - ao * (1.0 - r0 * 0.7) * o / 12.0; }
  if (halo > 0.0) { for (int i = 1; i < 17; i++) { float a = float(i) * 2.39996, f = sqrt(float(i) / 16.0); vec3 k = texture2D(c, v + vec2(cos(a), sin(a)) * f * 70.0 * px).rgb; h += max(k - 0.85, 0.0) * (1.0 - 0.6 * f); } s += h / 16.0 * halo; }
  s = neutre(s); float l = dot(s, vec3(0.25, 0.65, 0.1));
  s = mix(s, s * mix(vec3(0.80, 0.93, 1.18), vec3(1.08, 1.0, 0.90), smoothstep(0.05, 0.6, l)), froid);
  s = mix(s, s * s * (3.0 - 2.0 * s), 0.22);
  vec2 e = (v - 0.5) * vec2(0.85, 1.0); s *= 1.0 - vign * smoothstep(0.16, 0.62, dot(e, e) * 1.55);
  gl_FragColor = linearToOutputTexel(vec4(clamp(s, 0.0, 1.0), 1.0)); }`;
export const Cinema = ({ mise = 0, flou = 0, ao = 0.75, halo = 0.6, froid = 0, vignette = 0.45 }: Rendu2) => {
  const { gl, scene, camera } = useThree();
  const o = useMemo(() => { const v = gl.getDrawingBufferSize(new THREE.Vector2()), rt = new THREE.WebGLRenderTarget(v.x, v.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(v.x, v.y, THREE.UnsignedIntType) }), m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { c: { value: rt.texture }, z: { value: rt.depthTexture }, px: { value: new THREE.Vector2(1 / 1080, 1 / 1920) }, near: { value: 0.05 }, far: { value: 1500 }, mise: { value: 3 }, flou: { value: 0 }, ao: { value: 0 }, halo: { value: 0 }, froid: { value: 0 }, vign: { value: 0 }, foc: { value: 1 } } }), s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { rt, m, s, k: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; }, [gl]);
  useEffect(() => () => { o.rt.dispose(); o.m.dispose(); }, [o]);
  useFrame(() => { const p = camera as THREE.PerspectiveCamera, u = o.m.uniforms; u.near.value = p.near; u.far.value = p.far; u.mise.value = mise || 3; u.flou.value = mise ? flou : 0; u.ao.value = ao; u.halo.value = halo; u.froid.value = froid; u.vign.value = vignette; u.foc.value = 0.5 / Math.tan((p.fov * Math.PI) / 360); gl.setRenderTarget(o.rt); gl.render(scene, p); gl.setRenderTarget(null); gl.render(o.s, o.k); }, 1);
  return null;
};
