import { useMemo } from 'react';
import type * as THREE from 'three';
import { shaped, shapes, type BoardShape, type Fin, type Shaped } from './boards';
import { fin, foam, strip } from './foam';
import { Heat, Part, tones, type V3 } from './heat';

export { shapes };
export type BoardLook = { shape: BoardShape; t?: number; /** Nose and tail colours. */ tip?: number; end?: number; /** Stringer. */ line?: number; fins?: number; pad?: number; /** Slides the board under the feet. */ slide?: number };
const Piece = ({ geometry, t }: { geometry: THREE.BufferGeometry; t: number }) => <mesh geometry={geometry}><Heat t={t} /></mesh>;
const both = [1, -1] as const, rad = Math.PI / 180;

/** Set into the bottom at its real spot, square to the curve of the board there. */
function Fins({ board, fins, t }: { board: Shaped; fins: Fin[]; t: number }) {
  const placed = useMemo(() => fins.flatMap(spec => (spec.rail === undefined ? [0] : both).map(side => {
    const { from, base, rail = 0, toe = 0, cant = 0 } = spec, at = from + base / 2, out = side * (board.half(at) - rail), slope = Math.atan2(board.bottom(from + base, out) - board.bottom(from, out), base);
    return { geometry: fin(spec, board.unit), position: board.place(from, board.bottom(from, out) + .1, out), rotation: [side * -cant * rad, side * Math.atan2(toe, base), slope] as V3 };
  })), [board, fins]);
  return <>{placed.map(({ geometry, position, rotation }, i) => <group key={i} position={position} rotation={rotation}><Piece geometry={geometry} t={t} /></group>)}</>;
}

/** Grip under the back foot: two sides, an arch bar and a kick at the tail. */
function Pad({ board, t }: { board: Shaped; t: number }) {
  const pieces = useMemo(() => { const kick = (share: number) => .22 + 1.05 * Math.max(0, 1 - share * 4.5) ** 1.4; return [strip(board, [3.4, 14.3], [-5.9, -1.75], kick), strip(board, [3.4, 15.2], [-1.45, 1.45], share => kick(share) + .16), strip(board, [3.4, 14.3], [1.75, 5.9], kick)]; }, [board]);
  return <>{pieces.map((geometry, i) => <Piece key={i} geometry={geometry} t={t} />)}</>;
}

/** Where the leash ties on. */
const Plug = ({ board, from, t }: { board: Shaped; from: number; t: number }) => <mesh position={board.place(from, board.top(from, 0), 0)}><cylinderGeometry args={[.62 * board.unit, .62 * board.unit, .26 * board.unit, 24]} /><Heat t={t} /></mesh>;

/** Top of the deck at y = 0, nose towards +x. */
export function Board({ shape, t = tones.white, tip = t, end = t, line, fins = end, pad, slide = 0 }: BoardLook) {
  const board = useMemo(() => shaped(shape), [shape]), { inches } = shape;
  const { skins, wood } = useMemo(() => ({
    skins: [[0, .17], [.17, .8], [.8, 1]].map(([from, to]) => both.map(side => foam(board, from * inches, to * inches, side))),
    wood: [false, true].map(under => strip(board, [inches * (shape.swallow ? .09 : .012), inches * .975], [-.22, .22], () => .05, under)),
  }), [board, inches, shape.swallow]);
  return <Part id={1}><group position={[slide, 0, 0]}>
    {skins.map((sides, i) => sides.map((geometry, k) => <Piece key={`${i}${k}`} geometry={geometry} t={[end, t, tip][i]} />))}
    {line !== undefined && wood.map((geometry, i) => <Piece key={i} geometry={geometry} t={line} />)}
    {shape.pad && pad !== undefined && <Pad board={board} t={pad} />}{pad !== undefined && <Plug board={board} from={shape.swallow ? shape.swallow[1] + 2 : 2} t={pad} />}<Fins board={board} fins={shape.fins} t={fins} />
  </group></Part>;
}
