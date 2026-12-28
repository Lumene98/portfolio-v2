import { techCanvas } from '../kit/techGeometry';
import { logos } from '../kit/tech';

const columns = 34, sample = 256;

/** Every lit vertical run of every logo: logo index, x, centre, half length, in logo units. */
export function logoRuns() {
  const runs: number[] = [];
  logos.forEach((id, logo) => {
    const { data } = techCanvas(id, { size: sample, pad: 0 }).getContext('2d')!.getImageData(0, 0, sample, sample);
    for (let column = 0; column < columns; column++) {
      const x = Math.floor((column + .5) / columns * sample);
      for (let y = 0, start = -1; y <= sample; y++) {
        const filled = y < sample && data[(y * sample + x) * 4 + 3] > 127;
        if (filled && start < 0) start = y;
        if (!filled && start >= 0) { if (y - start > 4) runs.push(logo, (column + .5) / columns - .5, .5 - (start + y) / 2 / sample, (y - start) / 2 / sample); start = -1; }
      }
    }
  });
  return new Float32Array(runs);
}
