import type { V3 } from './heat';

/** Real boards in inches, measured from the tail. */
export type BoardShape = {
  /** Half its length in the scene. The rest scales with it. */ length: number;
  inches: number; /** Half widths: distance from the tail, half width. */ outline: [from: number, half: number][];
  thick: number; /** How far nose and tail lift off a flat floor. */ rocker: [tail: number, nose: number];
  /** A swallow tail: how far apart the tips are and how deep the cut goes. */ swallow?: [wide: number, deep: number];
  fins: Fin[]; pad?: boolean;
};
/** `from` and `rail` place the back corner of the base; toe is inches over the base, cant is degrees from upright. */
export type Fin = { from: number; rail?: number; base: number; depth: number; /** Degrees. */ sweep: number; toe?: number; cant?: number; keel?: boolean };

const side: Fin = { from: 11.25, rail: 1.25, base: 4.37, depth: 4.55, sweep: 33.7, toe: .25, cant: 6 }, middle: Fin = { from: 3.25, base: 4.37, depth: 4.55, sweep: 33.7 };
export const shapes = {
  /** 6'1" x 18 7/8" x 2 3/8" performance shortboard: squash tail, three fins. */
  short: { length: 1.36, inches: 73, thick: 2.375, rocker: [2.1, 4.5], outline: [[0, 2.2], [.35, 2.85], [1.2, 3.35], [4, 4.75], [8, 6.1], [12, 7], [20, 8.4], [30, 9.3], [38, 9.44], [46, 9.05], [54, 7.85], [61, 5.75], [66, 3.95], [70, 2.15], [72, 1], [73, .12]], fins: [{ ...side, rail: 1.25 }, middle], pad: true },
} satisfies Record<string, BoardShape>;

/** Smooth curve through the measurements that never overshoots between them. */
function through(points: [number, number][]) {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0])), turn = points.map((_, i) => { const a = slope[i - 1] ?? slope[0], b = slope[i] ?? slope[slope.length - 1]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  return (at: number) => {
    const i = Math.max(0, points.findIndex(([x], n) => n > 0 && at <= x) - 1), [x, y] = points[i], [nx, ny] = points[i + 1], long = nx - x, s = Math.min(1, Math.max(0, (at - x) / long)), t = s * s, c = t * s;
    return (2 * c - 3 * t + 1) * y + (c - 2 * t + s) * long * turn[i] + (3 * t - 2 * c) * ny + (c - t) * long * turn[i + 1];
  };
}

/** Everything about a board as functions of inches from the tail and inches from the stringer. Deck height is 0 in the middle. */
export function shaped({ length, inches, outline, thick, rocker: [tail, nose], swallow }: BoardShape) {
  const unit = length * 2 / inches, half = through(outline), flat = inches * .46;
  const rise = (from: number) => from > flat ? nose * ((from - flat) / (inches - flat)) ** 2.5 : tail * ((flat - from) / flat) ** 2.2;
  const deep = (from: number) => { const way = from / inches * 2 - 1; return thick * (1 - (way > 0 ? .62 : .5) * Math.abs(way) ** 3.2); };
  const inner = (from: number) => swallow && from < swallow[1] ? swallow[0] / 2 * (1 - from / swallow[1]) ** .85 : 0;
  /** Rails sit low: most of the foam is above them, the bottom is nearly flat. */
  const top = (from: number, out: number) => rise(from) - thick * .5 + deep(from) * (-.12 + .62 * (1 - Math.min(1, Math.abs(out) / half(from)) ** 2.5) ** .5), bottom = (from: number, out: number) => rise(from) - thick * .5 + deep(from) * (-.12 - .38 * (1 - Math.min(1, Math.abs(out) / half(from)) ** 5) ** .5);
  const place = (from: number, up: number, out: number): V3 => [from * unit - length, up * unit, out * unit];
  return { unit, half, inner, top, bottom, place, thick };
}
export type Shaped = ReturnType<typeof shaped>;
