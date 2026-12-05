/**
 * Paints the grain map onto a canvas: one colour per grain, a neutral colour
 * for untransformed material. Colours come from the golden angle, so
 * neighbouring grains rarely look alike.
 */
import type { GrainSimulation } from '@/lib/simulation/grains';

/** Colour of untransformed material, RGB. */
const EMPTY_RGB: [number, number, number] = [51, 65, 85];

/**
 * Converts HSL (h in degrees, s and l in 0…1) to RGB bytes.
 * @param h hue in degrees
 * @param s saturation 0…1
 * @param l lightness 0…1
 */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}

/**
 * Draws the simulation's grain map at one pixel per cell. The canvas is
 * scaled up by CSS with `image-rendering: pixelated`, so the boundaries stay sharp.
 *
 * @param canvas target canvas; its size is set to the grid size
 * @param sim simulation to draw
 */
export function drawGrains(canvas: HTMLCanvasElement, sim: GrainSimulation): void {
  const n = sim.size;
  if (canvas.width !== n || canvas.height !== n) {
    canvas.width = n;
    canvas.height = n;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(n, n);
  const data = image.data;
  for (let i = 0; i < sim.owner.length; i++) {
    const g = sim.owner[i];
    const [r, gg, b] = g < 0 ? EMPTY_RGB : hslToRgb(g * 137.508, 0.6, 0.55);
    const o = i * 4;
    data[o] = r;
    data[o + 1] = gg;
    data[o + 2] = b;
    data[o + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}
