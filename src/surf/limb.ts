import * as THREE from 'three';

const along = new THREE.Vector3(), bend = new THREE.Vector3(), hang = new THREE.Vector3(0, -1, 0);

/** Two-bone reach: writes the joint position to `middle` and pulls `end` back within range. */
export function solveLimb(start: THREE.Vector3, end: THREE.Vector3, pole: THREE.Vector3, upper: number, lower: number, middle: THREE.Vector3) {
  along.copy(end).sub(start);
  const distance = THREE.MathUtils.clamp(along.length(), .12, upper + lower - .006);
  along.normalize();
  end.copy(start).addScaledVector(along, distance);
  const reach = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  bend.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
  middle.copy(start).addScaledVector(along, reach).addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - reach * reach)));
}

/** Aims a part modelled hanging down -y from its joint. */
export function placeBone(part: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  part.position.copy(from);
  part.quaternion.setFromUnitVectors(hang, along.copy(to).sub(from).normalize());
}
