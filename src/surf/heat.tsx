import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';

export type V3 = [x: number, y: number, z: number];

/** Brightness of a surface on the thermal scale: 0 black, .3 violet, .5 magenta, .75 orange, 1.1 white. */
export const tones = { void: .03, night: .16, violet: .3, plum: .4, magenta: .52, rose: .62, orange: .76, amber: .88, skin: 1, tan: .9, brown: .72, deep: .62, white: 1.14 };
/** Keeps neighbouring body parts apart: a hairline gap opens wherever the number changes. */
const PartContext = createContext(0);
export const Part = ({ id, children }: { id: number; children: ReactNode }) => <PartContext.Provider value={id}>{children}</PartContext.Provider>;

const vertexShader = `
varying vec3 vNormal;
void main() {
  vec4 at = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
  at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
  #endif
  vNormal = normalize(normalMatrix * n); gl_Position = projectionMatrix * modelViewMatrix * at;
}`;
/** Stores heat, light and part number; the bars read them back. */
const fragmentShader = `
varying vec3 vNormal; uniform float uHeat, uPart;
void main() { vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(uHeat * .8, .5 + .5 * dot(n, normalize(vec3(.62, .62, .5))), uPart / 24., 1.); }`;

export function Heat({ t }: { t: number }) {
  const part = useContext(PartContext);
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, uniforms: { uHeat: { value: 0 }, uPart: { value: 0 } } }), []);
  useEffect(() => () => material.dispose(), [material]);
  material.uniforms.uHeat.value = t; material.uniforms.uPart.value = part;
  return <primitive object={material} attach="material" />;
}
