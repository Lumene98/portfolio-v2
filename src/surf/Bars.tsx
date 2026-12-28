import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { logoRuns } from './logos';
import { frame, rows, type Ride } from './ride';
import { airVertex, fragment, logoVertex, riderFragment, riderVertex, seaVertex, sprayVertex, sunVertex } from './shaders';
import { stageSize, type Shot } from './Studio';

const plane = new THREE.PlaneGeometry(1, 1);
function bars(name: string, data: Float32Array, size: number) {
  const geometry = new THREE.InstancedBufferGeometry(); geometry.index = plane.index; geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute(name, new THREE.InstancedBufferAttribute(data, size)); geometry.instanceCount = data.length / size; return geometry;
}
const fill = (count: number, write: (i: number) => [number, number, number]) => { const data = new Float32Array(count * 3); for (let i = 0; i < count; i++) data.set(write(i), i * 3); return data; };
const chance = (n: number) => { const value = Math.sin(n * 127.1) * 43758.5453; return value - Math.floor(value); };
/** Far things first; a row of water hides whatever surfs behind it. */
const order = (row: number) => 10 - row;

type Props = { ride: Ride; shot: Shot; /** Pixel size of a blocky surfer, 0 for a smooth one. */ block: number; preview: boolean; still: boolean };

/** The whole picture, back to front: loose light, sun, logos, water, and the surfer somewhere between its rows. */
export function Bars({ ride, shot, block, preview, still }: Props) {
  const { width, height } = useThree(state => state.size), dpr = useThree(state => state.viewport.dpr), layout = useMemo(() => frame(width / height, preview), [width, height, preview]), { view, half } = layout;
  const dot = view / height / dpr, pitch = Math.max(.1, dot * 3.4), columns = Math.ceil((half * 3.4 + 12) / pitch / 2) * 2, surfer = useRef<THREE.Mesh>(null), splash = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uPixel: { value: .01 }, uRing: { value: ride.ring }, uRider: { value: new THREE.Vector3() }, uOrigin: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uGrid: { value: new THREE.Vector3() }, uShift: { value: 0 }, uCentre: { value: 0 },
    uSun: { value: ride.sun }, uHalf: { value: 10 }, uLogos: { value: ride.logos }, uMap: { value: shot.texture }, uFrame: { value: new THREE.Vector2(stageSize.reach, stageSize.middle) }, uColumn: { value: .06 }, uBlock: { value: block },
  }), [ride, shot, block]);
  const materials = useMemo(() => {
    const make = (vertexShader: string, kind: number, fragmentShader = fragment) => new THREE.ShaderMaterial({ uniforms: { ...uniforms, uKind: { value: kind } }, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    return { sea: make(seaVertex, 0), rider: make(riderVertex, 1, riderFragment), logo: make(logoVertex, 1), sun: make(sunVertex, 2), air: make(airVertex, 1), spray: make(sprayVertex, 1) };
  }, [uniforms]);
  const fixed = useMemo(() => ({ sun: bars('aBar', fill(54, i => [(i + .5) / 27 - 1, 0, chance(i)]), 3), air: bars('aBar', fill(190, i => [chance(i), chance(i + 400), chance(i + 800)]), 3), logo: bars('aRun', logoRuns(), 4) }), []);
  const spray = useMemo(() => { const geometry = bars('aDrop', ride.spray.data, 4); (geometry.getAttribute('aDrop') as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage); return geometry; }, [ride]);
  const water = useMemo(() => Array.from({ length: rows }, (_, row) => bars('aBar', fill(columns, i => [i, row, 0]), 3)), [columns]);
  useEffect(() => () => Object.values(materials).forEach(material => material.dispose()), [materials]);
  useEffect(() => () => Object.values(fixed).forEach(geometry => geometry.dispose()), [fixed]);
  useEffect(() => () => spray.dispose(), [spray]);
  useEffect(() => () => water.forEach(geometry => geometry.dispose()), [water]);
  uniforms.uGrid.value.set(columns, pitch, pitch * .27); uniforms.uPixel.value = dot * .75; uniforms.uHalf.value = half; uniforms.uColumn.value = block ? block / 2 : Math.max(.06, dot * 3.4);

  useFrame((_, delta) => {
    ride.update(still ? 0 : Math.min(delta, 1 / 30), layout, preview);
    const { time, x, y, z, row, heading, speed, orbit, target, moment } = ride;
    uniforms.uTime.value = time; uniforms.uOrigin.value.set(x, y + .12, z); uniforms.uRider.value.set(x, row, Math.cos(heading) * Math.min(1, speed * .3)); uniforms.uRight.value.set(Math.cos(orbit), 0, -Math.sin(orbit));
    uniforms.uCentre.value = target.x; uniforms.uShift.value = Math.round(target.x / pitch / 2) * 2;
    spray.getAttribute('aDrop').needsUpdate = true;
    if (surfer.current && splash.current) { surfer.current.renderOrder = order(row) - .01; splash.current.renderOrder = order(row) + (Math.sin(heading + moment.yaw) > -.2 ? .4 : -.02); }
  }, -3);
  const layer = (geometry: THREE.BufferGeometry, material: THREE.Material, renderOrder: number, key: string) => <mesh key={key} geometry={geometry} material={material} frustumCulled={false} renderOrder={renderOrder} />;
  return <>
    {layer(fixed.air, materials.air, -9, 'air')}{layer(fixed.sun, materials.sun, -8, 'sun')}{layer(fixed.logo, materials.logo, -7, 'logo')}
    {water.map((geometry, row) => layer(geometry, materials.sea, order(row), `${row}`))}
    <mesh ref={surfer} geometry={plane} material={materials.rider} frustumCulled={false} /><mesh ref={splash} geometry={spray} material={materials.spray} frustumCulled={false} />
  </>;
}
