import { createContext, useContext } from 'react';
import * as THREE from 'three';
import { moves, nothing, type Moment, type MoveId } from './moves';
import { Spray } from './spray';
import { logos } from '../kit/tech';

export const fov = 28, rows = 12, logoCount = logos.length, rowGap = 1.2;
/** The surfer roams between these rows of water; `home` is where the camera expects them. */
const near = 2.1, home = 3.2, far = 5.4;
export const depth = { home: -home * rowGap, logos: -9, sun: -15 };
const follow = .5, trim = 1.7;
const archSlots = Math.min(8, logoCount);

export type Frame = { view: number; distance: number; half: number; narrow: boolean; sun: { y: number; r: number }; arch: { gap: number; size: number }; look: number };

/** Fits the scene to any aspect: a fixed height on wide screens, a fixed width on tall ones, closer up in a gallery tile. */
export function frame(aspect: number, close = false): Frame {
  const narrow = aspect < 1, view = close ? Math.max(8.8, 7.6 / aspect) : Math.max(12, 8.6 / aspect), half = view * aspect / 2;
  const sun = close ? { y: .9, r: 2.7 } : narrow ? { y: 1, r: 3 } : { y: .8, r: 3.5 };
  return { view, distance: view / 2 / Math.tan(fov * Math.PI / 360), half, narrow, sun, arch: close ? { gap: .95, size: 1.15 } : { gap: 1.32, size: narrow ? 1.25 : 1.3 }, look: close ? .1 : 0 };
}

/** Same swell as `surface` in shaders.ts. */
export function surface(x: number, row: number, time: number) {
  const back = row / (rows - 1);
  return -4.7 + 4 * Math.pow(back, .75) + Math.sin(x * .46 - time * 1.05 + row * .5) * (.95 - back * .5) + Math.sin(x * 1.07 - time * 1.7 + row * 1.9) * .2 + Math.sin(x * .19 + time * .4 + row) * .3;
}

const eye = new THREE.Vector3(), tail = new THREE.Vector3(), away = new THREE.Vector3();
const { clamp, damp, lerp } = THREE.MathUtils, wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Everything that moves: the surfer, the camera circling them, the sun behind them, and the logos arching over it. */
export class Ride {
  time = 0;
  delta = 0;
  x = 0; y = 0; row = home; tilt = 0;
  /** Direction of the nose around the vertical axis; 0 points right. */ heading = 0;
  /** Turning, toes positive and heels negative. */ carve = 0;
  /** Weight over the nose (1, speeding up) or over the tail (-1, slowing down). */ weight = 0;
  speed = 0;
  /** Where you point, each -1 to 1; null lets the surfer find their own line. */ goal: THREE.Vector2 | null = null;
  move: { id: MoveId; t: number; side: number } | null = null;
  moment: Moment = nothing;
  pointer = new THREE.Vector2();
  /** Camera angles around the surfer. */ orbit = 0; rise = .1;
  camera = new THREE.Vector3(); target = new THREE.Vector3();
  sun = new THREE.Vector3();
  logos = Array.from({ length: logoCount }, () => new THREE.Vector4());
  ring = new THREE.Vector4(0, 0, -99, 0);
  spray = new Spray();
  private heat = new Float32Array(logoCount);
  private pace = new THREE.Vector2();
  private base = home;
  private next: number;
  private turn = 0;
  private drift = 0;
  private tour = 0;
  private focus = 0;
  private initialized = false;

  /** `start` picks the moment on the wave where the ride begins. */
  constructor(private repertoire: MoveId[], start = 0) { this.time = start; this.next = start + 1.6; }

  get z() { return -this.row * rowGap + .5; }

  /** Starts the next move in the surfer's repertoire. */
  perform() {
    if (this.move) return;
    this.move = { id: this.repertoire[this.turn++ % this.repertoire.length], t: 0, side: Math.cos(this.heading) < 0 ? -1 : 1 };
    this.ring.set(this.x, this.y + 1, this.time, 1);
  }

  update(delta: number, layout: Frame, auto: boolean) {
    this.delta = delta;
    this.time += delta;
    const wandering = auto || !this.goal;
    if (delta && wandering && this.time > this.next) { this.next = this.time + 5.4; this.perform(); }
    this.act(delta);
    const reach = this.steer(delta, layout, wandering);
    this.float(delta);
    this.throw(delta);
    this.film(delta, layout, reach);
    this.arch(delta, layout);
  }

  private act(delta: number) {
    if (!this.move) { this.moment = nothing; return; }
    const { span, sided, at } = moves[this.move.id], side = sided ? this.move.side : 1;
    this.move.t += delta / span;
    if (this.move.t >= 1) { this.move = null; this.moment = nothing; return; }
    const moment = { ...nothing, ...at(this.move.t) };
    this.moment = { ...moment, yaw: moment.yaw * side, roll: moment.roll * side };
  }

  /** Pulls towards the goal: gaining speed moves the weight over the nose, losing it moves the weight over the tail, and the path sets where the nose points. */
  private steer(delta: number, { half, narrow }: Frame, wandering: boolean) {
    const { time, pace } = this, reach = half / (1 - follow) * .8, share = narrow ? .52 : .8;
    const wantX = (wandering ? Math.sin(time * .5) * .85 : clamp(this.goal!.x / .8, -1, 1)) * reach * share, wantRow = wandering ? home + .3 + Math.sin(time * 1.25 + .5) * 1.2 : clamp(lerp(near, far, this.goal!.y * .5 + .5), near, far);
    const pull = clamp((wantX - this.x) * 2.6 - pace.x * 2.3, -11, 11), climb = clamp((wantRow - this.base) * 5 - pace.y * 3.4, -9, 9);
    pace.x += pull * delta; pace.y += climb * delta;
    this.x += pace.x * delta; this.base = clamp(this.base + pace.y * delta, near, far);
    this.row = clamp(this.base + this.moment.line, 1.6, 6.6);
    const along = pace.x + trim, deep = pace.y * rowGap * 1.5, bias = along < .6 ? -.35 : 0, want = Math.atan2(deep + bias, along), error = wrap(want - this.heading), rate = clamp(error * 4.4, -4.2, 4.2);
    this.heading = wrap(this.heading + rate * delta);
    const speed = Math.hypot(along, deep), gain = delta ? (speed - this.speed) / delta : 0;
    this.speed = speed;
    this.carve = damp(this.carve, clamp(-rate * .34 * Math.min(1.4, .4 + this.speed * .22), -1, 1), 6, delta);
    this.weight = damp(this.weight, clamp(gain * .3, -1, 1), 7, delta);
    return reach * share;
  }

  private float(delta: number) {
    const at = (x: number) => surface(x, this.row, this.time), slope = Math.atan((at(this.x + .9) - at(this.x - .9)) / 1.8);
    this.y = Math.max(at(this.x), (at(this.x - .8) + at(this.x + .8)) / 2);
    this.tilt = this.initialized ? damp(this.tilt, slope, 8, delta) : slope;
  }

  /** Spray leaves the tail, on the outside of the turn. */
  private throw(delta: number) {
    const nose = this.heading + this.moment.yaw, power = Math.max(this.moment.spray, Math.max(0, Math.abs(this.carve) - .3) * .6, Math.max(0, -this.weight - .5) * .3);
    tail.set(this.x - Math.cos(nose) * 1.7, this.y + .2, this.z + Math.sin(nose) * 1.7);
    const side = Math.sign(this.carve + this.moment.roll * 2 || 1);
    away.set(-Math.cos(nose) * .7 - Math.sin(nose) * side * .7, 0, Math.sin(nose) * .7 - Math.cos(nose) * side * .7);
    if (delta && power > .04) this.spray.emit(tail, away, power, Math.sin(nose) > .1 ? .42 : 1, delta);
    this.spray.update(delta);
  }

  /** The camera trails the surfer and swings around them, so near and far layers slide apart like the cards of a paper theatre. */
  private film(delta: number, { distance, look, narrow, half }: Frame, reach: number) {
    const ease = this.initialized ? 1 - Math.exp(-2.4 * delta) : 1, swing = narrow ? .32 : .38;
    this.tour += (this.x - this.tour) * ease;
    this.orbit += (clamp(this.x / reach, -1.2, 1.2) * swing + this.pointer.x * .04 - this.orbit) * ease;
    this.rise += (.1 + this.pointer.y * .05 - (this.row - home) * .012 - this.rise) * ease;
    // Leave room for the nose even at full steering lock or after a resize.
    const centre = this.x - (this.z - depth.home) * Math.tan(this.orbit);
    const margin = Math.max(.55, half * .89 - 3.15);
    const targetX = clamp(this.tour * follow + this.orbit * 1.2, centre - margin, centre + margin);
    this.focus += (Math.min(0, this.y + 3.1) * .58 - this.focus) * ease;
    this.target.set(targetX, look + this.focus, depth.home);
    this.initialized = true;
    eye.set(Math.sin(this.orbit) * Math.cos(this.rise), Math.sin(this.rise), Math.cos(this.orbit) * Math.cos(this.rise)).multiplyScalar(distance - depth.home * .4);
    this.camera.copy(this.target).add(eye);
  }

  /** Keeps the sun behind the surfer. Logos rise on one side, pass over the sun and set on the other. Measured from the sun as the camera sees it, so they never touch. */
  private arch(delta: number, { sun, half, narrow, arch: { gap, size } }: Frame) {
    // Advance by slots so adding technologies preserves the spacing and speed.
    this.drift = (this.drift + delta * .034 * archSlots) % logoCount;
    // Intersect the vertical screen line through the rider with the sun plane.
    const dx = this.x - this.camera.x, dy = this.y - this.camera.y, dz = this.z - this.camera.z;
    const sin = Math.sin(this.orbit), cos = Math.cos(this.orbit);
    const horizontal = dx * cos - dz * sin;
    const range = -(dx * eye.x + dy * eye.y + dz * eye.z);
    const scale = horizontal / range;
    const shift = (depth.sun - this.z) * (sin - scale * eye.z) - (sun.y - this.y) * scale * eye.y;
    this.sun.set(this.x + shift / (cos + scale * eye.x), sun.y, sun.r);
    const share = (depth.logos - this.camera.z) / (depth.sun - this.camera.z), x = lerp(this.camera.x, this.sun.x, share), y = lerp(this.camera.y, sun.y, share), high = sun.r * 1.05 * share + gap, wave = (this.time - this.ring.z) * 6;
    const reach = (depth.logos - this.camera.z) / (this.target.z - this.camera.z), middle = lerp(this.camera.x, this.target.x, reach), edge = half * reach * (narrow ? 1.05 : .9), right = Math.max(high, edge + middle - x), left = Math.max(high, edge - middle + x), arcs = right + left + high;
    this.logos.forEach((logo, i) => {
      const slot = (this.drift + i) % logoCount;
      if (slot >= archSlots) {
        logo.set(0, -100, 0, 0);
        this.heat[i] = 0;
        return;
      }
      const along = slot / archSlots;
      const walk = (along * 1.24 - .12) * arcs - right - high / 2, wide = walk < 0 ? right : left, angle = Math.PI / 2 * (1 + walk / (wide + high / 2)), at = x + Math.cos(angle) * wide, up = y + Math.sin(angle) * high;
      if (along < .02) this.heat[i] = 0;
      if (wave < 7 && Math.abs(Math.hypot(at - this.ring.x, up - this.ring.y) - wave) < .4) this.heat[i] = 1;
      this.heat[i] *= Math.exp(-delta * 1.3);
      logo.set(at, up, size, this.heat[i]);
    });
  }
}

export const RideContext = createContext<Ride | null>(null);
export const useRide = () => useContext(RideContext)!;
