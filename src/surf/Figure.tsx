import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { shaped } from './boards';
import type { BoardLook } from './Board';
import { bones, type Parts } from './Body';
import { Part } from './heat';
import { placeBone, solveLimb } from './limb';
import { Pose } from './pose';
import { useRide } from './ride';
import { average, type Build, type Style } from './styles';

export type FigureProps = { style: Style; build?: Partial<Build>; swap: Parts; board: BoardLook; children?: ReactNode };

/** World units per unit of the skeleton. */
export const size = 1.86;
const vector = () => new THREE.Vector3();
const sides = [0, 1] as const, twist = new THREE.Quaternion(), turned = new THREE.Euler(0, 0, 0, 'YXZ');

/** A skeleton that surfs: hips and hands follow the pose, knees and elbows work themselves out. */
export function Figure({ style, build: changes, swap: wear, board, children }: FigureProps) {
  const ride = useRide(), build = useMemo(() => ({ ...average, ...changes }), [changes]);
  const deck = useMemo(() => shaped(board.shape), [board.shape]);
  const slide = board.slide ?? 0, nose = board.shape.length + slide;
  const parts = useRef<Record<string, THREE.Group | null>>({}), bone = (name: string) => (node: THREE.Group | null) => { parts.current[name] = node; };
  const rig = useMemo(() => ({ goal: new Pose(), pose: new Pose(), fresh: true, hip: [vector(), vector()], ankle: [vector(), vector()], knee: [vector(), vector()], shoulder: [vector(), vector()], hand: [vector(), vector()], elbow: [vector(), vector()], pole: vector(), waist: vector() }), []);

  useFrame(() => {
    const { goal, pose, hip, ankle, knee, shoulder, hand, elbow, pole, waist } = rig, at = parts.current, delta = ride.delta;
    if (!at.hips || !at.chest || !at.head || !at.body) return;
    style.write(goal, ride);
    pose.follow(goal, rig.fresh ? 1 : 1 - Math.exp(-9 * delta), rig.fresh ? 1 : 1 - Math.exp(-11 * delta)); rig.fresh = false;
    const { step, lean } = ride.moment;
    at.body.rotation.x = 0;
    at.hips.position.copy(pose.hips); at.hips.position.y *= build.leg; at.hips.rotation.set(pose.lean * .35, pose.yaw * .55, pose.roll * .4, 'YXZ');
    // Plant both feet first, then lower the hips if a leg would pull off the deck.
    const reach = (bones.thigh + bones.shin) * build.leg - .007;
    for (const i of sides) {
      hip[i].set((i ? 1 : -1) * build.hips, -.02, 0).applyEuler(at.hips.rotation);
      ankle[i].set(...style.feet[i]);
      ankle[i].x = Math.min(ankle[i].x + step * (i ? .72 : .95), nose - (i ? .3 : .62));
      const from = (ankle[i].x - slide + board.shape.length) / deck.unit;
      ankle[i].y = .105 + deck.top(from, ankle[i].z / deck.unit) * deck.unit;
      const dx = at.hips.position.x + hip[i].x - ankle[i].x;
      const dz = at.hips.position.z + hip[i].z - ankle[i].z;
      const height = Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz));
      at.hips.position.y = Math.min(at.hips.position.y, ankle[i].y - hip[i].y + height);
    }
    at.chest.rotation.set(pose.lean + lean, pose.yaw, pose.roll, 'YXZ'); at.chest.position.set(0, .13, 0).applyEuler(at.hips.rotation).add(at.hips.position);
    waist.copy(at.chest.position);
    at.head.position.set(0, (bones.chest + build.neck) * build.torso, .02).applyEuler(at.chest.rotation).add(waist); at.head.rotation.set(pose.nod + pose.lean * .25, pose.gaze, pose.roll * .35, 'YXZ');
    for (const i of sides) {
      const side = i ? 1 : -1;
      hip[i].add(at.hips.position);
      solveLimb(hip[i], ankle[i], pole.set(...style.knees[i]), bones.thigh * build.leg, bones.shin * build.leg, knee[i]);
      shoulder[i].set(side * build.shoulders, .6 * build.torso, 0).applyEuler(at.chest.rotation).add(waist);
      hand[i].copy(i ? pose.front : pose.back).multiplyScalar(build.arm).add(waist);
      solveLimb(shoulder[i], hand[i], pole.set(...style.elbows[i]), bones.upper * build.arm, bones.fore * build.arm, elbow[i]);
      placeBone(at[`thigh${i}`]!, hip[i], knee[i]); placeBone(at[`shin${i}`]!, knee[i], ankle[i]); placeBone(at[`upper${i}`]!, shoulder[i], elbow[i]); placeBone(at[`fore${i}`]!, elbow[i], hand[i]);
      twist.setFromEuler(turned.set(0, style.toes[i], 0)); at[`foot${i}`]!.position.copy(ankle[i]); at[`foot${i}`]!.quaternion.copy(twist);
    }
  }, -2);

  return <group scale={size}>
    {children}
    <group ref={bone('body')}>
      <Part id={6}><group ref={bone('hips')}>{wear.hips}</group></Part>
      <Part id={7}><group ref={bone('chest')}>{wear.chest}</group></Part>
      <Part id={8}><group ref={bone('head')} scale={build.head * 1.12}>{wear.head}</group></Part>
      {sides.map(i => <group key={i}>
        <Part id={i ? 4 : 2}><group ref={bone(`thigh${i}`)}><group scale={[1, build.leg, 1]}>{wear.thigh}</group></group><group ref={bone(`shin${i}`)}><group scale={[1, build.leg, 1]}>{wear.shin}</group></group></Part>
        <Part id={i ? 5 : 3}><group ref={bone(`foot${i}`)}>{wear.foot}</group></Part>
        <Part id={i ? 12 : 10}><group ref={bone(`upper${i}`)}><group scale={[1, build.arm, 1]}>{wear.upper}</group></group>
          <group ref={bone(`fore${i}`)}><group scale={[1, build.arm, 1]}>{wear.fore}</group><group position={[0, -bones.fore * build.arm, 0]} scale={[i ? 1 : -1, 1, 1]}>{wear.hand}</group></group></Part>
      </group>)}
    </group>
  </group>;
}
