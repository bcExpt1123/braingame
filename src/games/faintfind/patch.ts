import { BASE_GREY, levelAt } from './engine';

/** Pixels at most this far apart (device pixels per CSS pixel) are drawn; finer screens are drawn at 2×. */
const MAX_DPR = 2;

/** A patch laid out for one canvas: the stripe wave times the round fade at the edge, per pixel. */
export interface PatchShape {
  width: number;
  height: number;
  /** −1…1 per pixel; NaN outside the circle (left transparent). */
  amount: Float32Array;
}

/**
 * Sizes `canvas` to its box at the screen's pixel density and works out the patch: stripes of
 * `periodCssPx` per cycle at `orientationDeg`, starting at `phase` (0–1), under a Gaussian
 * fade so it has no hard edge.
 */
export function shapePatch(canvas: HTMLCanvasElement, periodCssPx: number, orientationDeg: number, phase: number): PatchShape {
  const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
  const box = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(box.width * dpr));
  const height = Math.max(1, Math.round(box.height * dpr));
  canvas.width = width;
  canvas.height = height;
  const amount = new Float32Array(width * height);
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2;
  const sigma = radius / 3;
  const period = periodCssPx * dpr;
  const th = (orientationDeg * Math.PI) / 180;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const r2 = dx * dx + dy * dy;
      const i = y * width + x;
      if (r2 > radius * radius) {
        amount[i] = NaN;
        continue;
      }
      const env = Math.exp(-r2 / (2 * sigma * sigma));
      amount[i] = env * Math.sin(2 * Math.PI * ((dx * cos + dy * sin) / period + phase));
    }
  }
  return { width, height, amount };
}

/**
 * Draws the patch at `contrastPct` × `fade`. Each pixel's level is rounded up or down at random in
 * proportion to how close it is (dither), so on average the screen shows the exact contrast, even
 * below one 8-bit step. Where the patch is flat it is exactly the field's grey.
 */
export function drawPatch(canvas: HTMLCanvasElement, shape: PatchShape, contrastPct: number, fade: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(shape.width, shape.height);
  const px = img.data;
  const { amount } = shape;
  for (let i = 0; i < amount.length; i++) {
    const a = amount[i];
    if (Number.isNaN(a)) continue; // transparent
    const v = fade === 0 || a === 0 ? BASE_GREY : Math.floor(levelAt(contrastPct, a * fade) + Math.random());
    const o = i * 4;
    px[o] = v;
    px[o + 1] = v;
    px[o + 2] = v;
    px[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

export function clearPatch(canvas: HTMLCanvasElement | null | undefined) {
  if (!canvas) return;
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
}
