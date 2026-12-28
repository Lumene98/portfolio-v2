import type { ReactNode } from 'react';

export const bones = { thigh: .5, shin: .46, upper: .37, fore: .42, chest: .74 };
export type Bone = 'hips' | 'chest' | 'head' | 'thigh' | 'shin' | 'foot' | 'upper' | 'fore' | 'hand';
export type Parts = Partial<Record<Bone, ReactNode>>;
