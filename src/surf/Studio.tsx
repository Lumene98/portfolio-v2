import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RideContext, type Ride } from './ride';
import type { Style } from './styles';

/** Half the size of the square the surfer is filmed in, and how far its middle sits above the deck. */
export const stageSize = { reach: 5, middle: 2 };
const resolution = 1024, was = new THREE.Color();

export type Shot = THREE.WebGLRenderTarget;
export function useShot() {
  const shot = useMemo(() => new THREE.WebGLRenderTarget(resolution, resolution, { samples: 2, colorSpace: THREE.NoColorSpace }), []);
  useEffect(() => () => shot.dispose(), [shot]);
  return shot;
}

/** Films the 3D surfer off screen from wherever the main camera stands. */
export function Studio({ ride, shot, style, children }: { ride: Ride; shot: Shot; style: Style; children: ReactNode }) {
  const gl = useThree(state => state.gl), scene = useMemo(() => new THREE.Scene(), []);
  const lens = useMemo(() => { const { reach } = stageSize, camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 1, 60); camera.position.z = 30; return camera; }, []);
  const view = useRef<THREE.Group>(null), water = useRef<THREE.Group>(null), nose = useRef<THREE.Group>(null), rail = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!view.current || !water.current || !nose.current || !rail.current) return;
    const { heading, carve, weight, moment } = ride, facing = Math.cos(heading), pitch = moment.pitch - weight * (weight > 0 ? .1 : .19);
    view.current.rotation.set(ride.rise + .05, -ride.orbit, 0);
    water.current.rotation.set(.12, 0, ride.tilt);
    nose.current.rotation.y = heading * style.swing + style.turn * (style.swing < 1 ? 1 : facing) + moment.yaw * (style.swing < 1 ? .3 : 1);
    rail.current.rotation.set(carve * .42 + moment.roll, 0, pitch);
    rail.current.position.y = Math.abs(pitch) * .9;
    const target = gl.getRenderTarget(), alpha = gl.getClearAlpha(); gl.getClearColor(was);
    gl.setRenderTarget(shot); gl.setClearColor('#000000', 0); gl.clear(); gl.render(scene, lens); gl.setRenderTarget(target); gl.setClearColor(was, alpha);
  }, -1);
  return <>{createPortal(<RideContext.Provider value={ride}>
    <group position={[0, -stageSize.middle, 0]}><group ref={view}><group ref={water}><group ref={nose}><group ref={rail}>{children}</group></group></group></group></group>
  </RideContext.Provider>, scene)}</>;
}
