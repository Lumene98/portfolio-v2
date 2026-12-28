import { useMemo } from 'react';
import { Heat } from '../surf/heat';
import { carve, type Finish, type Shape } from './field';

export function Sculpt({ shapes, ...finish }: { shapes: Shape[] } & Finish) {
  const parts = useMemo(() => carve(shapes, finish), [shapes, JSON.stringify(finish)]);
  return <>{parts.map(({ t, geometry }) => <mesh key={t} geometry={geometry}><Heat t={t} /></mesh>)}</>;
}
