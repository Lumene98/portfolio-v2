import * as THREE from 'three';
import type { V3 } from './heat';
import { moves } from './moves';
import { Pose } from './pose';
import type { Ride } from './ride';

export type Build = { leg: number; torso: number; arm: number; shoulders: number; hips: number; head: number; /** Thickness of trunk and limbs. */ bulk: number; limb: number; /** From the shoulders to the chin. */ neck: number };
export const average: Build = { leg: 1, torso: 1, arm: 1, shoulders: .33, hips: .14, head: 1, bulk: 1, limb: 1.2, neck: .13 };

export type Style = {
  feet: [V3, V3]; toes: [number, number]; knees: [V3, V3]; elbows: [V3, V3];
  /** How far the board is turned towards the viewer at rest. */ turn: number; /** How much of the heading the board follows. */ swing: number;
  write: (goal: Pose, ride: Ride) => void;
};
type Set = { ride: Pose; heel: Pose; toe: Pose };

/** Derives the two carving versions of a stance. */
function around(ride: Pose, busy = false): Set {
  const change = (hips: V3, lean: number, roll: number, front: V3, back: V3) => { const next = new Pose().add(ride, 1); next.hips.add(new THREE.Vector3(...hips)); next.lean += lean; next.roll += roll; if (!busy) { next.front.add(new THREE.Vector3(...front)); next.back.add(new THREE.Vector3(...back)); } return next; };
  return { ride, heel: change([-.04, -.1, -.14], .06, .2, [-.1, .4, -.4], [0, -.3, .5]), toe: change([.06, -.12, .12], .2, -.14, [-.1, -.3, .1], [0, .35, -.3]) };
}

/** Arms and hips answer the weight: driving over the front foot, or sitting back on the tail. */
function shift(goal: Pose, weight: number, hands: number) {
  const drive = Math.max(0, weight), brake = Math.max(0, -weight);
  goal.hips.x += drive * .24 - brake * .26; goal.hips.y -= drive * .12 + brake * .1; goal.lean += drive * .16 - brake * .08; goal.roll += brake * .16 - drive * .2;
  goal.front.x += (drive * .12 - brake * .1) * hands; goal.front.y += (brake * .42 - drive * .3) * hands; goal.back.y += (drive * .4 - brake * .5) * hands; goal.back.x += (drive * .1 - brake * .12) * hands;
}

/** Blends a stance by what the board is doing and keeps it breathing. `hands` at 0 leaves the hands to the stance. */
const blend = (set: Set, hands = 1, life = 1) => (goal: Pose, { carve, weight, time, move, moment }: Ride) => {
  const { blend: share } = moment, free = 1 - share, side = THREE.MathUtils.clamp(carve * 1.2, -1, 1), grip = 1 - share * hands;
  goal.clear();
  goal.add(set.toe, free * Math.max(0, side), grip * Math.max(0, side)).add(set.heel, free * Math.max(0, -side), grip * Math.max(0, -side)).add(set.ride, free * (1 - Math.abs(side)), grip * (1 - Math.abs(side)));
  if (move) goal.add(moves[move.id].pose, share, share * hands);
  shift(goal, weight * free, hands);
  goal.hips.y += Math.sin(time * 2.3) * .03 * life; goal.front.y += Math.sin(time * 2.3 - .7) * .07 * life * hands; goal.back.y += Math.sin(time * 2.1 + 1.1) * .09 * life * hands;
};

const out: [V3, V3] = [[.55, .1, 1], [.5, .2, 1]], down: [V3, V3] = [[-.3, -1, -.35], [.1, -1, -.25]];
export const stance: Style = { feet: [[-.3, .1, -.03], [.32, .1, 0]], toes: [.12, .5], knees: out, elbows: down, turn: -.3, swing: 1, write: blend(around(Pose.of([-.01, .86, -.06], [1.02, .1, .36], [-.98, .4, .2], .12, .06, -.03, .06))) };
