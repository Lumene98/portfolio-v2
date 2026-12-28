import * as THREE from 'three';
import type { V3 } from '../surf/heat';
import type { Shape } from './field';

export const both = (make: (side: number) => Shape | Shape[]): Shape[] => [-1, 1].flatMap(make);
/** A tapering lock of hair through a few points: full at the root, pointed at the end. */
export function lock(t: number, points: V3[], r: number, k = .012, steps = 16): Shape {
  const at = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), false, 'centripetal').getSpacedPoints(steps).map(point => point.toArray() as V3), full = (i: number) => { const s = i / steps; return r * Math.max(.09, Math.min(1, .72 + s) * Math.sqrt(1 - Math.max(0, (s - .4) / .6) ** 1.8)); };
  return { t, k, strand: at, radii: at.map((_, i) => full(i)) };
}

/** The same shapes, stretched. */
export const grow = (shapes: Shape[], by: V3 | number): Shape[] => {
  const [x, y, z] = typeof by === 'number' ? [by, by, by] : by, size = (x + y + z) / 3, move = ([a, b, c]: V3): V3 => [a * x, b * y, c * z];
  return shapes.map(shape => 'strand' in shape ? { ...shape, strand: shape.strand.map(move), radii: shape.radii.map(r => r * size) } : 'limb' in shape ? { ...shape, limb: move(shape.limb), to: move(shape.to), r: shape.r * size, end: (shape.end ?? shape.r) * size } : 'box' in shape ? { ...shape, box: move(shape.box), size: move(shape.size) } : { ...shape, ball: move(shape.ball), r: typeof shape.r === 'number' ? shape.r * size : move(shape.r) });
};
