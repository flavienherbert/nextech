import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";

/** InstancedMesh piloté par une liste de matrices (et de couleurs facultatives), recalculée à chaque image. */
export const Instances = ({ geo, mat, m, coul, ombre = true, recoit = true, max }: { geo: THREE.BufferGeometry; mat: THREE.Material; m: THREE.Matrix4[]; coul?: THREE.Color[]; ombre?: boolean; recoit?: boolean; max?: number }) => {
  const ref = useRef<THREE.InstancedMesh>(null); const n = max ?? m.length;
  useLayoutEffect(() => {
    const i = ref.current; if (!i) return; i.count = m.length;
    m.forEach((x, k) => { i.setMatrixAt(k, x); if (coul) i.setColorAt(k, coul[k]); });
    i.instanceMatrix.needsUpdate = true; if (i.instanceColor) i.instanceColor.needsUpdate = true;
  }, [m, coul]);
  return n ? <instancedMesh key={n} ref={ref} args={[geo, mat, n]} castShadow={ombre} receiveShadow={recoit} frustumCulled={false} /> : null;
};
