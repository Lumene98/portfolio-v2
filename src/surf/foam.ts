import * as THREE from 'three';
import type { V3 } from './heat';
import type { Fin, Shaped } from './boards';

/** Skins a grid of points. `close` joins the last row of each ring to the first. */
function grid(rings: V3[][], close: boolean, caps = false) {
  const around = rings[0].length, geometry = new THREE.BufferGeometry(), faces: number[] = [], points = rings.flat();
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < (close ? around : around - 1); k++) { const a = i * around + k, b = i * around + (k + 1) % around; faces.push(a, b, a + around, b, b + around, a + around); }
  if (caps) for (const [ring, way] of [[0, 1], [rings.length - 1, -1]]) { const start = points.length; points.push(...rings[ring]); const middle = points.length; points.push(rings[ring].reduce<V3>((sum, [x, y, z]) => [sum[0] + x / around, sum[1] + y / around, sum[2] + z / around], [0, 0, 0])); for (let k = 0; k < around; k++) { const a = start + k, b = start + (k + 1) % around; faces.push(...way > 0 ? [middle, b, a] : [middle, a, b]); } }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); geometry.setIndex(faces); geometry.computeVertexNormals();
  return geometry;
}
const spread = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);

/** One side of the board between two distances from the tail: deck, rail, bottom, and the wall of a swallow tail. */
export function foam({ half, inner, top, bottom, place }: Shaped, from: number, to: number, side: 1 | -1) {
  const across = 14, steps = Math.max(6, Math.round((to - from) * .9)), ends = spread(0, 1, steps).map(s => from + (to - from) * (.5 - .5 * Math.cos(Math.PI * s)));
  return grid(ends.map(at => {
    const start = inner(at), wide = Math.max(start + .02, half(at)), out = spread(0, 1, across).map(s => start + (wide - start) * Math.sin(s * Math.PI / 2)), ring = [...out.map(x => place(at, top(at, x), x * side)), ...out.slice(0, -1).reverse().map(x => place(at, bottom(at, x), x * side))];
    return side > 0 ? ring : ring.reverse();
  }), true, true);
}

/** A strip lying on the deck or under the bottom, `high` inches thick. */
export function strip({ top, bottom, half, place }: Shaped, [from, to]: [number, number], [left, right]: [number, number], high: (share: number) => number, under = false) {
  const steps = Math.max(8, Math.round((to - from) * .7)), across = 8;
  return grid(spread(0, 1, steps).map(share => {
    const at = from + (to - from) * share, edge = half(at) * .93, out = spread(Math.max(-edge, left), Math.min(edge, right), across), face = under ? bottom : top, way = under ? -1 : 1;
    const ring = [...out.map(x => place(at, face(at, x) + high(share) * way, x)), ...[...out].reverse().map(x => place(at, face(at, x) - .12 * way, x))];
    return under ? ring.reverse() : ring;
  }), true, true);
}

/** A foiled fin: thickest near the front, thin at the back, swept and pointed. Base on y 0, hanging down, front towards +x. */
export function fin({ base, depth, sweep, keel }: Fin, unit: number) {
  const lean = Math.tan(sweep * Math.PI / 180) * depth, around = 9;
  return grid(spread(-.06, 1, 22).map(raw => {
    const down = Math.max(0, raw), chord = base * Math.max(.02, keel ? (1 - down ** 2.6) ** .62 : (1 - down ** 1.9) ** .72 * (1 - .16 * Math.sin(down * Math.PI))), middle = base / 2 - lean * (keel ? .75 : 1) * down ** 1.35, body = .085 * chord * (1 - .35 * down) + .06;
    const profile = spread(0, 1, around).map(s => [s, Math.sqrt(s) * (1 - s) ** .9 * 2.1 * body / 2] as const);
    return [...profile.map(([s, w]): V3 => [(middle + chord / 2 - s * chord) * unit, -raw * depth * unit, w * unit]), ...profile.slice(1, -1).reverse().map(([s, w]): V3 => [(middle + chord / 2 - s * chord) * unit, -raw * depth * unit, -w * unit])];
  }), true, true);
}
