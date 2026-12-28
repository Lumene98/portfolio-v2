import * as THREE from 'three';
import type { V3 } from './heat';

/** Pose in board space: nose +x, toes +z, up +y. Hands are measured from the bottom of the ribcage. */
export class Pose {
  hips = new THREE.Vector3(); front = new THREE.Vector3(); back = new THREE.Vector3();
  yaw = 0; lean = 0; roll = 0; gaze = 0; nod = 0;
  static of(hips: V3, front: V3, back: V3, yaw: number, lean: number, roll: number, gaze: number, nod = 0) { const pose = new Pose(); pose.hips.set(...hips); pose.front.set(...front); pose.back.set(...back); return Object.assign(pose, { yaw, lean, roll, gaze, nod }); }
  clear() { this.hips.setScalar(0); this.front.setScalar(0); this.back.setScalar(0); this.yaw = this.lean = this.roll = this.gaze = this.nod = 0; return this; }
  add(pose: Pose, weight: number, hands = weight) {
    this.hips.addScaledVector(pose.hips, weight); this.front.addScaledVector(pose.front, hands); this.back.addScaledVector(pose.back, hands);
    this.yaw += pose.yaw * weight; this.lean += pose.lean * weight; this.roll += pose.roll * weight; this.gaze += pose.gaze * weight; this.nod += pose.nod * weight;
    return this;
  }
  follow(goal: Pose, body: number, hands: number) {
    this.hips.lerp(goal.hips, body); this.front.lerp(goal.front, hands); this.back.lerp(goal.back, hands);
    for (const key of ['yaw', 'lean', 'roll', 'gaze', 'nod'] as const) this[key] += (goal[key] - this[key]) * body;
  }
}
