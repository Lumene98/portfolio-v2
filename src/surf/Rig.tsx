import { useEffect, useLayoutEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { fov, type Ride } from './ride';

export function Rig({ ride, still }: { ride: Ride; still: boolean }) {
  const camera = useThree(state => state.camera) as THREE.PerspectiveCamera;
  const canvas = useThree(state => state.gl.domElement);
  useLayoutEffect(() => {
    camera.fov = fov;
    camera.near = 1;
    camera.far = 200;
    camera.updateProjectionMatrix();
  }, [camera]);
  useEffect(() => {
    if (still) return;
    let idle: number;
    const release = () => {
      clearTimeout(idle);
      ride.goal = null;
      ride.pointer.set(0, 0);
    };
    const steer = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      const box = canvas.getBoundingClientRect();
      ride.pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
      ride.goal = ride.pointer;
      clearTimeout(idle);
      idle = window.setTimeout(release, 2200);
    };
    const act = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return;
      steer(event);
      ride.perform();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat || event.target !== document.body) return;
      event.preventDefault();
      ride.perform();
    };
    canvas.style.cursor = 'pointer';
    canvas.style.touchAction = 'pinch-zoom';
    canvas.addEventListener('pointermove', steer);
    canvas.addEventListener('pointerdown', act);
    canvas.addEventListener('pointerleave', release);
    canvas.addEventListener('pointercancel', release);
    window.addEventListener('keydown', key);
    return () => {
      release();
      canvas.style.cursor = '';
      canvas.removeEventListener('pointermove', steer);
      canvas.removeEventListener('pointerdown', act);
      canvas.removeEventListener('pointerleave', release);
      canvas.removeEventListener('pointercancel', release);
      window.removeEventListener('keydown', key);
    };
  }, [canvas, ride, still]);
  useFrame(() => { camera.position.copy(ride.camera); camera.lookAt(ride.target); }, -2);
  return null;
}
