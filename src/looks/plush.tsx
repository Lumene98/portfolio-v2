import type { Shape } from './field';
import { both, grow, lock } from './hair';
import { shapes } from '../surf/Board';
import { wear } from './paints';
import { parts } from './parts';
import { body } from './surfer';

const { skin, hair, dark, legs, top, extra, brow, light, fin } = wear, { thigh, shin, upper, fore, chest } = body({ arm: .1, leg: .125, waist: .25, chest: .2, outfit: 'suit' });
const plain = (shapes: Shape[], t: number) => shapes.map(shape => ({ ...shape, t }));

/** Full cheeks and big eyes set a little low keep the face young. */
const face: Shape[] = [
  { t: skin, ball: [0, .34, -.01], r: [.232, .22, .215] }, { t: skin, ball: [0, .22, .02], r: [.212, .165, .195], k: .08 }, { t: skin, ball: [0, .205, .19], r: [.078, .05, .045], k: .05 },
  ...both(side => [{ t: skin, ball: [side * .23, .28, -.01], r: [.042, .054, .042] }, { t: dark, ball: [side * .1, .292, .206], r: [.032, .04, .026] }, { t: light, ball: [side * .1 + .012, .308, .23], r: .0095 }, { t: extra, ball: [side * .155, .218, .171], rot: [0, side * .75, 0], r: [.034, .02, .012] }]),
  { t: dark, ball: [0, .254, .243], r: [.025, .018, .02] }, ...both((side): Shape => ({ t: brow, k: .012, strand: [[side * .004, .219, .256], [side * .03, .21, .251], [side * .056, .211, .238], [side * .078, .226, .222]], radii: [.015, .0165, .012, .004] })),
];
/** Short and soft: pushed over to one side, clear of the ears, ending at the nape. */
const crop: Shape[] = [
  { t: hair, ball: [0, .435, -.045], r: [.228, .16, .212] }, { t: hair, ball: [0, .32, -.12], r: [.186, .135, .12], k: .05 },
  lock(hair, [[.05, .575, .06], [-.03, .605, .12], [-.13, .56, .155], [-.205, .47, .125]], .05, .03), lock(hair, [[.05, .57, .08], [.12, .575, .12], [.19, .51, .11], [.225, .43, .06]], .042, .03), lock(hair, [[.05, .585, .09], [.02, .6, .165], [-.045, .555, .205], [-.1, .49, .2]], .036, .02),
  ...both(side => lock(hair, [[side * .1, .34, -.19], [side * .105, .25, -.195], [side * .12, .185, -.2]], .046, .03)), lock(hair, [[0, .34, -.215], [0, .24, -.22], [.01, .165, -.24]], .05, .03),
];

/** Luca's character: a young plush surfer. */
export const plushie = {
  board: { shape: shapes.short, t: light, tip: extra, end: extra, line: brow, fins: fin, pad: dark, slide: .3 }, build: { leg: .76, torso: .7, arm: .72, shoulders: .215, hips: .115, head: 1.44, neck: .01 },
  swap: parts({ head: [...face, ...crop], chest: grow(plain(chest, top).map(shape => 'limb' in shape && shape.limb[1] < 0 ? { ...shape, hem: -.04 } : shape), [1, .74, 1]), hips: [{ t: legs, ball: [0, .02, 0], r: [.285, .17, .27] }], thigh: [...plain(thigh, skin), { t: legs, hem: -.42, limb: [0, .02, 0], to: [0, -.6, 0], r: .165, end: .188 }], shin: plain(shin, skin), foot: [{ t: skin, ball: [0, -.02, .06], r: [.108, .09, .155] }], upper: plain(upper, top), fore: plain(fore, top), hand: [{ t: skin, ball: [0, -.05, 0], r: .102 }] }, { cell: .024, blend: .05 }, { head: { cell: .0125, blend: .03 } }),
};
