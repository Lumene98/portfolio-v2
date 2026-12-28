import { tech, type TechId } from './tech';

export type TechCanvasOptions = { size?: number; pad?: number; ink?: string; paper?: string | null };

/** Logo painted on a square canvas. `pad` is the empty margin as a fraction of the side; paper null = transparent. */
export function techCanvas(id: TechId, { size = 256, pad = .16, ink = '#fff', paper = null }: TechCanvasOptions = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  if (paper) { context.fillStyle = paper; context.fillRect(0, 0, size, size); }
  const scale = size * (1 - pad * 2) / 24;
  context.translate(size * pad, size * pad);
  context.scale(scale, scale);
  context.fillStyle = ink;
  context.fill(new Path2D(tech[id].path));
  return canvas;
}
