import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { AbsoluteFill, cancelRender, continueRender, delayRender, Easing, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Eiffel } from "./Eiffel";
import { construireVille, textureFacade } from "./ville";

const SOLEIL = new THREE.Vector3(-0.75, 0.42, 0.5).normalize();
type Ressources = { ciel: THREE.DataTexture; sol: THREE.Texture };

const cam = (getInputProps().cam as number[]) ?? [430, 55, 60, 0, 105, 0];

const Scene = ({ ciel, sol }: Ressources) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const { murs, toits } = useMemo(construireVille, []);
  const facade = useMemo(textureFacade, []);
  useMemo(() => {
    ciel.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = ciel; scene.environment = ciel; scene.environmentIntensity = 0.55; scene.backgroundIntensity = 0.75;
    scene.fog = new THREE.Fog("#c9c3b8", 250, 1500);
  }, [ciel, scene]);
  const t = interpolate(f, [0, 89], [0, 1], { easing: Easing.inOut(Easing.cubic) });
  camera.position.set(cam[0] - 30 * t, cam[1] - 5 * t, cam[2]);
  camera.lookAt(cam[3], cam[4], cam[5]);
  camera.updateMatrixWorld();
  return (
    <>
      <directionalLight castShadow position={SOLEIL.clone().multiplyScalar(500).toArray()} intensity={4.2} color="#ffdcb0"
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.6}
        shadow-camera-left={-380} shadow-camera-right={380} shadow-camera-top={380} shadow-camera-bottom={-380} shadow-camera-far={1100} />
      <mesh geometry={murs} castShadow receiveShadow><meshStandardMaterial color="#b3a58f" vertexColors map={facade} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={toits} castShadow receiveShadow><meshStandardMaterial color="#8d9196" vertexColors roughness={0.6} metalness={0.3} side={THREE.DoubleSide} /></mesh>
      <Eiffel />
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[4000, 4000]} /><meshStandardMaterial map={sol} color="#a8a196" roughness={0.95} /></mesh>
    </>
  );
};

export const Test3D = () => {
  const [r, setR] = useState<Ressources | null>(null);
  const [h] = useState(() => delayRender("ciel et textures"));
  useEffect(() => {
    Promise.all([new RGBELoader().loadAsync(staticFile("hdri/qwantani_late_afternoon_puresky.hdr")), new THREE.TextureLoader().loadAsync(staticFile("textures/asphalt.jpg"))])
      .then(([ciel, sol]) => {
        sol.wrapS = sol.wrapT = THREE.RepeatWrapping; sol.repeat.set(700, 700); sol.colorSpace = THREE.SRGBColorSpace; sol.anisotropy = 8;
        setR({ ciel, sol }); continueRender(h);
      }).catch(cancelRender);
  }, [h]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {r && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 48, near: 1, far: 4000 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 }}>
          <Scene {...r} />
        </ThreeCanvas>
      )}
      <div style={{ position: "absolute", left: 60, bottom: 410, color: "#fff", font: "500 24px sans-serif", textShadow: "0 1px 4px #000" }}>© OpenStreetMap</div>
    </AbsoluteFill>
  );
};
