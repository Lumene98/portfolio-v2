import type { Bone, Parts } from '../surf/Body';
import { Sculpt } from './Sculpt';
import type { Finish, Shape } from './field';

export const parts = (shapes: Partial<Record<Bone, Shape[]>>, finish: Finish, only: Partial<Record<Bone, Finish>> = {}): Parts => Object.fromEntries(Object.entries(shapes).map(([bone, list]) => [bone, <Sculpt shapes={list} {...finish} {...only[bone as Bone]} />]));
