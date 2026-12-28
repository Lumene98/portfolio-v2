import * as THREE from 'three';
import type { V3 } from '../surf/heat';

/** Soft shapes that melt into each other. `t` is the colour; shapes of one colour form one surface. */
type Common = { t: number; /** How far it melts into its neighbours. */ k?: number; /** Cut straight across at this height, like a hem. */ hem?: number };
export type Ball = Common & { ball: V3; r: number | V3; rot?: V3 };
export type Limb = Common & { limb: V3; to: V3; r: number; end?: number };
export type Slab = Common & { box: V3; size: V3; round?: number; rot?: V3 };
/** A tube through many points, as thick as each point says. */
export type Strand = Common & { strand: V3[]; radii: number[] };
export type Shape = Ball | Limb | Slab | Strand;
export type Finish = { cell?: number; blend?: number; /** Fingerprints and dents. */ lumps?: number; /** Cuts the shape into layers this far apart. */ layers?: number };

type Solid = { near: (x: number, y: number, z: number) => number; middle: THREE.Vector3; reach: number; k?: number };
const spin = (rot?: V3) => rot && new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))).transpose().elements;

function solid(shape: Shape): Solid {
  if ('strand' in shape) {
    const { strand, radii, k } = shape, pieces = strand.slice(1).map((to, i) => solid({ t: 0, limb: strand[i], to, r: radii[i], end: radii[i + 1] })), box = new THREE.Box3().setFromPoints(strand.map(point => new THREE.Vector3(...point))), middle = box.getCenter(new THREE.Vector3());
    return { k, middle, reach: box.max.distanceTo(middle) + Math.max(...radii), near: (x, y, z) => { let near = 9; for (const piece of pieces) { const next = piece.near(x, y, z); if (next < near) near = next; } return near; } };
  }
  if ('limb' in shape) {
    const { limb: [ax, ay, az], to, r, end = r } = shape, bx = to[0] - ax, by = to[1] - ay, bz = to[2] - az, long = bx * bx + by * by + bz * bz || 1e-6;
    return { k: shape.k, middle: new THREE.Vector3(ax + bx / 2, ay + by / 2, az + bz / 2), reach: Math.sqrt(long) / 2 + Math.max(r, end), near: (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az, h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / long)); return Math.sqrt((px - bx * h) ** 2 + (py - by * h) ** 2 + (pz - bz * h) ** 2) - (r + (end - r) * h); } };
  }
  const box = 'box' in shape, [cx, cy, cz] = box ? shape.box : shape.ball, turn = spin(shape.rot), size = box ? shape.size : shape.r, [w, h, d] = typeof size === 'number' ? [size, size, size] : size, round = box ? Math.min(shape.round ?? .02, w / 2, h / 2, d / 2) : 0;
  return { k: shape.k, middle: new THREE.Vector3(cx, cy, cz), reach: box ? Math.hypot(w, h, d) / 2 : Math.max(w, h, d), near: (px, py, pz) => {
    let x = px - cx, y = py - cy, z = pz - cz;
    if (turn) [x, y, z] = [turn[0] * x + turn[3] * y + turn[6] * z, turn[1] * x + turn[4] * y + turn[7] * z, turn[2] * x + turn[5] * y + turn[8] * z];
    if (box) { const qx = Math.abs(x) - w / 2 + round, qy = Math.abs(y) - h / 2 + round, qz = Math.abs(z) - d / 2 + round; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round; }
    const a = Math.hypot(x / w, y / h, z / d), b = Math.hypot(x / w / w, y / h / h, z / d / d); return b < 1e-6 ? -Math.min(w, h, d) : a * (a - 1) / b;
  } };
}

function finished(near: number, x: number, y: number, z: number, lumps: number, layers: number) {
  if (lumps) near += (Math.sin(x * 23 + y * 9) * Math.sin(y * 19 + z * 11) * Math.sin(z * 21 + x * 7) + .5 * Math.sin(x * 47 + z * 31) * Math.sin(y * 53)) * lumps;
  return layers ? Math.max(near, Math.abs(((y / layers) % 1 + 1) % 1 - .5) * layers - layers * .41) : near;
}

/** Signed distance to a group of shapes: negative inside. */
export function field(shapes: Shape[], { blend = .04, lumps = 0, layers = 0 }: Finish) {
  const solids = shapes.map(shape => ({ ...solid(shape), hem: shape.hem }));
  return (x: number, y: number, z: number) => {
    let near = 9;
    for (const { near: distance, middle, reach, hem = -9, k = blend } of solids) {
      if (Math.hypot(x - middle.x, y - middle.y, z - middle.z) - reach > near + k + .05) continue;
      const side = distance(x, y, z), turn = Math.max(.035 - Math.abs(side - hem + y), 0), next = Math.max(side, hem - y) + turn * turn / .14, mix = Math.max(k - Math.abs(near - next), 0) / k; near = Math.min(near, next) - mix * mix * k * .25;
    }
    return finished(near, x, y, z, lumps, layers);
  };
}

const corners = Array.from({ length: 8 }, (_, i) => [i & 1, i >> 1 & 1, i >> 2 & 1]), edges = corners.flatMap((_, a) => [1, 2, 4].filter(bit => !(a & bit)).map(bit => [a, a | bit]));
export function bounds(shapes: Shape[], room: number) { const box = new THREE.Box3(); shapes.map(solid).forEach(({ middle, reach }) => { box.expandByPoint(middle.clone().addScalar(reach)); box.expandByPoint(middle.clone().addScalar(-reach)); }); return box.expandByScalar(room); }

/** Surface nets: one vertex per cell the surface passes through. Each shape only fills the cells around itself. */
function skin(shapes: Shape[], finish: Finish) {
  const { cell = .024, blend = .04, lumps = 0, layers = 0 } = finish, { min, max } = bounds(shapes, cell * 3), steps: V3 = [cell, layers ? Math.min(cell, layers / 5) : cell, cell], low = min.toArray();
  const [nx, ny, nz] = steps.map((step, i) => Math.ceil((max.getComponent(i) - low[i]) / step) + 1), at = (x: number, y: number, z: number) => x + nx * (y + ny * z), values = new Float32Array(nx * ny * nz).fill(9);
  for (const shape of shapes) {
    const { near, k = blend, middle, reach } = solid(shape), room = k + cell * 3, ends = 'strand' in shape ? shape.strand.map((end, i) => ({ end, r: shape.radii[i] })) : 'limb' in shape ? [shape.limb, shape.to].map((end, i) => ({ end, r: i ? shape.end ?? shape.r : shape.r })) : [{ end: middle.toArray(), r: reach }], hem = shape.hem ?? -9;
    const [from, to] = [-1, 1].map(way => [nx, ny, nz].map((count, i) => Math.min(count - 1, Math.max(0, Math[way < 0 ? 'floor' : 'ceil']((Math[way < 0 ? 'min' : 'max'](...ends.map(({ end, r }) => end[i] + way * (r + room))) - low[i]) / steps[i])))));
    for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) {
      const py = low[1] + y * steps[1], side = near(low[0] + x * steps[0], py, low[2] + z * steps[2]), turn = Math.max(.035 - Math.abs(side - hem + py), 0), next = Math.max(side, hem - py) + turn * turn / .14, i = at(x, y, z), mix = Math.max(k - Math.abs(values[i] - next), 0) / k;
      values[i] = Math.min(values[i], next) - mix * mix * k * .25;
    }
  }
  if (lumps || layers) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) values[at(x, y, z)] = finished(values[at(x, y, z)], low[0] + x * steps[0], low[1] + y * steps[1], low[2] + z * steps[2], lumps, layers);
  const read = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, row = (b: number, c: number) => values[at(i, b, c)] * (1 - u) + values[at(i + 1, b, c)] * u; return (row(j, k) * (1 - v) + row(j + 1, k) * v) * (1 - w) + (row(j, k + 1) * (1 - v) + row(j + 1, k + 1) * v) * w; };
  const place = new Int32Array(values.length).fill(-1), points: number[] = [], normals: number[] = [], faces: number[] = [], normal = new THREE.Vector3(), e = .8;
  for (let z = 1; z < nz - 2; z++) for (let y = 1; y < ny - 2; y++) for (let x = 1; x < nx - 2; x++) {
    const corner = corners.map(([i, j, k]) => values[at(x + i, y + j, z + k)]), inside = corner.filter(value => value < 0).length;
    if (!inside || inside === 8) continue;
    let count = 0; const sum = [0, 0, 0];
    for (const [a, b] of edges) if (corner[a] < 0 !== corner[b] < 0) { const share = corner[a] / (corner[a] - corner[b]); count++; for (let i = 0; i < 3; i++) sum[i] += corners[a][i] + (corners[b][i] - corners[a][i]) * share; }
    const [px, py, pz] = [x + sum[0] / count, y + sum[1] / count, z + sum[2] / count];
    place[at(x, y, z)] = points.length / 3; points.push(low[0] + px * steps[0], low[1] + py * steps[1], low[2] + pz * steps[2]);
    normal.set((read(px + e, py, pz) - read(px - e, py, pz)) / steps[0], (read(px, py + e, pz) - read(px, py - e, pz)) / steps[1], (read(px, py, pz + e) - read(px, py, pz - e)) / steps[2]).normalize(); normals.push(normal.x, normal.y, normal.z);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const here = values[at(x, y, z)] < 0;
    for (const [there, a, b, c, d] of [[at(x + 1, y, z), at(x, y - 1, z - 1), at(x, y, z - 1), at(x, y, z), at(x, y - 1, z)], [at(x, y + 1, z), at(x - 1, y, z - 1), at(x - 1, y, z), at(x, y, z), at(x, y, z - 1)], [at(x, y, z + 1), at(x - 1, y - 1, z), at(x, y - 1, z), at(x, y, z), at(x - 1, y, z)]])
      if (here !== values[there] < 0) { const [p, q, r, s] = [a, b, c, d].map(i => place[i]); faces.push(...here ? [p, q, r, p, r, s] : [p, r, q, p, s, r]); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); geometry.setIndex(faces);
  return geometry;
}

export const byColour = (shapes: Shape[]) => [...new Set(shapes.map(({ t }) => t))].map(t => ({ t, shapes: shapes.filter(shape => shape.t === t) }));
const made = new Map<string, { t: number; geometry: THREE.BufferGeometry }[]>();
/** One surface per colour. Kept for the life of the page: tiles wake and sleep all the time. */
export function carve(shapes: Shape[], finish: Finish) {
  const key = JSON.stringify([shapes, finish]), ready = made.get(key) ?? byColour(shapes).map(group => ({ t: group.t, geometry: skin(group.shapes, finish) }));
  made.set(key, ready); return ready;
}
