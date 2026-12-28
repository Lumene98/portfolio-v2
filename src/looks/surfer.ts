import type { Bone } from '../surf/Body';
import type { Shape } from './field';
import { both } from './hair';
import { wear } from './paints';

const { skin, hair, top, legs, dark } = wear;
export type Bones = Record<Bone, Shape[]>;

type Shape3 = { arm?: number; leg?: number; chest?: number; waist?: number; outfit?: 'tee' | 'suit' | 'trunks' | 'tank' };
/** A body of smooth tubes: every joint is as thick on one side as on the other. */
export function body({ arm = .078, leg = .1, chest = .24, waist = .22, outfit = 'tee' }: Shape3 = {}): Omit<Bones, 'head'> {
  const suit = outfit === 'suit', bare = outfit === 'trunks', shirt = bare ? skin : top, sleeve = suit ? top : skin, trouser = suit ? top : skin;
  return {
    chest: [{ t: shirt, hem: bare || suit ? undefined : -.1, limb: [0, -.2, 0], to: [0, .32, 0], r: waist, end: chest, k: .1 }, { t: shirt, limb: [-.24, .58, 0], to: [.24, .58, 0], r: .13, k: .14 }, ...(bare ? [...both(side => ({ t: skin, ball: [side * .125, .5, .155], r: [.15, .085, .075], k: .1 })), { t: skin, limb: [0, .6, 0], to: [0, .78, 0], r: .1, k: .08 } as Shape] : [{ t: skin, limb: [0, .69, .02], to: [0, .8, 0], r: .1 } as Shape])],
    hips: [{ t: suit ? top : legs, ball: [0, 0, 0], r: [waist, .15, waist * .8] }],
    thigh: [{ t: trouser, limb: [0, 0, 0], to: [0, -.5, 0], r: leg * 1.25, end: leg }, ...(suit ? [] : [{ t: legs, hem: -.32, limb: [0, 0, 0], to: [0, -.5, 0], r: leg * 1.55, end: leg * 1.78 } as Shape])],
    shin: [{ t: trouser, limb: [0, 0, 0], to: [0, suit ? -.36 : -.44, 0], r: leg, end: leg * .74 }, ...(suit ? [{ t: skin, limb: [0, -.36, 0], to: [0, -.45, 0], r: leg * .66 } as Shape] : [])],
    foot: [{ t: skin, limb: [0, -.02, -.02], to: [0, -.03, .16], r: .07, end: .075 }],
    upper: [{ t: sleeve, limb: [0, 0, 0], to: [0, -.37, 0], r: arm * 1.12, end: arm }, ...(outfit === 'tee' ? [{ t: top, hem: -.25, limb: [0, 0, 0], to: [0, -.4, 0], r: arm * 1.45, end: arm * 1.75 } as Shape] : bare || outfit === 'tank' ? [{ t: skin, ball: [0, -.01, 0], r: arm * 1.5, k: .05 } as Shape] : [])],
    fore: [{ t: sleeve, limb: [0, 0, 0], to: [0, suit ? -.33 : -.4, 0], r: arm, end: arm * .78 }, ...(suit ? [{ t: skin, limb: [0, -.33, 0], to: [0, -.42, 0], r: arm * .7 } as Shape] : [])],
    hand: [{ t: skin, ball: [0, -.075, 0], r: [.052, .095, .075] }, { t: skin, limb: [0, -.03, .05], to: [0, -.1, .1], r: .028, end: .024, k: .03 }],
  };
}
