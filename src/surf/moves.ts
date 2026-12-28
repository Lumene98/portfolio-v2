import { Pose } from './pose';

type Keys = [at: number, value: number][];
const smooth = (t: number) => t * t * (3 - 2 * t);
const key = (t: number, keys: Keys) => { const next = keys.findIndex(([at]) => at > t); if (next === 0) return keys[0][1]; if (next < 0) return keys[keys.length - 1][1]; const [from, a] = keys[next - 1], [to, b] = keys[next]; return a + (b - a) * smooth((t - from) / (to - from)); };

/** What a move adds to the ride at one instant. */
export type Moment = { yaw: number; roll: number; pitch: number; /** Body leaning away from the board. */ lean: number; /** Metres up the face, counted in rows of water. */ line: number; spray: number; blend: number; /** Front foot slides this far to the nose. */ step: number };
export const nothing: Moment = { yaw: 0, roll: 0, pitch: 0, lean: 0, line: 0, spray: 0, blend: 0, step: 0 };
type Move = { span: number; pose: Pose; /** Mirrored when the board points the other way. */ sided: boolean; at: (t: number) => Partial<Moment> };
const hold = (t: number, rise = .25, fall = .72) => key(t, [[0, 0], [rise, 1], [fall, 1], [1, 0]]);

export const moves = {
  /** Up to the lip, then whip the tail round. */
  snap: { span: 1.35, sided: true, pose: Pose.of([-.26, .54, -.08], [.55, .05, .95], [-.5, 1.12, .3], 1.05, .34, -.1, 1.25), at: t => ({ yaw: key(t, [[0, 0], [.27, .8], [.54, -1.55], [.72, -1.2], [1, 0]]), roll: key(t, [[0, 0], [.22, -.3], [.5, .62], [.78, .25], [1, 0]]), pitch: key(t, [[0, 0], [.3, .28], [.55, .1], [1, 0]]), line: key(t, [[0, 0], [.36, 1.3], [.68, .8], [1, 0]]), spray: key(t, [[.3, 0], [.44, 1], [.68, .85], [.84, 0]]), blend: hold(t, .3) }) },
  /** A full circle drawn on the rail. */
  carve: { span: 2, sided: true, pose: Pose.of([-.04, .46, .06], [.92, .35, .66], [-.42, -.3, .92], .6, .58, 0, 1.15), at: t => ({ yaw: -Math.PI * 2 * smooth(t), roll: .62 * hold(t, .22, .78), line: key(t, [[0, 0], [.3, -.8], [.7, .9], [1, 0]]), spray: .75 * hold(t, .3, .8), blend: hold(t, .2, .8) }) },
  /** Thrown back against the wave, one hand in it. */
  layback: { span: 1.8, sided: false, pose: Pose.of([.02, .4, -.36], [.75, .95, .12], [-.62, -.2, -.72], -.15, -.3, .1, .75), at: t => ({ yaw: key(t, [[0, 0], [.3, -.5], [.7, -.35], [1, 0]]), roll: -.3 * hold(t, .3), lean: -.2 * hold(t, .3), spray: .8 * hold(t, .32, .7), blend: hold(t, .3) }) },
  /** Five toes over the nose. */
  five: { span: 2.6, sided: false, pose: Pose.of([.6, .72, -.12], [.95, .4, .3], [-.88, .66, -.12], .75, .02, .04, 1.1), at: t => ({ pitch: -.05 * hold(t), step: hold(t, .28, .74), blend: hold(t, .28, .74) }) },
  /** Sit on the tail, let the wave catch up, drop back in. */
  stall: { span: 1.9, sided: false, pose: Pose.of([-.44, .58, -.16], [.95, 1, .3], [-.85, -.15, .3], .3, .08, .24, .75), at: t => ({ pitch: key(t, [[0, 0], [.3, .36], [.55, .3], [.75, -.12], [1, 0]]), line: key(t, [[0, 0], [.5, .8], [.8, -.7], [1, 0]]), spray: key(t, [[.1, 0], [.3, .45], [.55, .35], [.7, 0]]), blend: hold(t, .28, .55) }) },
  /** Hips out, arms down, no hurry. */
  arch: { span: 2.6, sided: false, pose: Pose.of([.08, .92, .04], [.36, -.36, -.3], [-.46, -.3, -.36], .35, -.4, 0, .6, -.22), at: t => ({ roll: -.12 * hold(t), blend: hold(t, .3, .7) }) },
} satisfies Record<string, Move>;
export type MoveId = keyof typeof moves;
