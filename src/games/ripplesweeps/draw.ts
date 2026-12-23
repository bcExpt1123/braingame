import { CONTRAST_COLORS, ringBands, ringOffset, type Dir } from './engine';
import type { Contrast } from './settings';

/** Ring spacing as a share of the disc radius. */
export const SPACING = 0.28;

/** Sizes the canvas backing store for the device pixel ratio and returns the 2D context in CSS pixels. */
function prepare(canvas: HTMLCanvasElement): { g: CanvasRenderingContext2D; size: number } | null {
  const g = canvas.getContext('2d');
  if (!g) return null;
  const size = canvas.clientWidth || 280;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Check both sides: a fresh canvas is 300 × 150, so at a 300 px width only the height is wrong.
  const px = Math.round(size * dpr);
  if (canvas.width !== px || canvas.height !== px) {
    canvas.width = px;
    canvas.height = px;
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size, size);
  return { g, size };
}

/** Rings at the position they reach after `ms` of moving in `dir`. */
export function drawRipple(canvas: HTMLCanvasElement, contrast: Contrast, dir: Dir, ms: number): void {
  drawRings(canvas, CONTRAST_COLORS[contrast], dir, ms);
}

/**
 * Rings in any two colors ([dark, light]) and spacing (a share of the disc radius), after `ms` of moving in `dir`.
 * Shared with Sweep Order, which needs more patterns than the two directions.
 */
export function drawRings(canvas: HTMLCanvasElement, colors: readonly [string, string], dir: Dir, ms: number, spacingShare = SPACING): void {
  const p = prepare(canvas);
  if (!p) return;
  const { g, size } = p;
  const R = size / 2 - 2;
  const spacing = R * spacingShare;
  g.save();
  g.translate(size / 2, size / 2);
  for (const band of ringBands(R, spacing, ringOffset(dir, ms, spacing))) {
    g.beginPath();
    g.arc(0, 0, band.r, 0, Math.PI * 2);
    g.fillStyle = colors[band.color];
    g.fill();
  }
  g.restore();
}

/** The empty disc between patterns, with a small fixation dot. */
export function drawBlank(canvas: HTMLCanvasElement, contrast: Contrast): void {
  drawBlankWith(canvas, CONTRAST_COLORS[contrast]);
}

/** The empty disc in the mean color of a [dark, light] pair, with a small dark fixation dot. */
export function drawBlankWith(canvas: HTMLCanvasElement, [dark, light]: readonly [string, string]): void {
  const p = prepare(canvas);
  if (!p) return;
  const { g, size } = p;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  g.fillStyle = mix(dark, light);
  g.fill();
  g.beginPath();
  g.arc(size / 2, size / 2, 4, 0, Math.PI * 2);
  g.fillStyle = dark;
  g.fill();
}

/** Average of two #rrggbb colors: the mean brightness of the rings, so the blank doesn't flash. */
function mix(a: string, b: string): string {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round((n(a, i) + n(b, i)) / 2)).join(',')})`;
}
