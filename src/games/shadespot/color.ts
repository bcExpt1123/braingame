/*
 * OKLCH → sRGB, so that a step of the same size looks about as big for every color. OKLab
 * (Björn Ottosson, 2020) is close to perceptually even: the straight-line distance between two colors
 * (ΔE) says how different they look, whichever way they differ.
 */

export type Rgb8 = readonly [number, number, number];

export interface Oklch {
  /** Lightness, 0–1. */
  l: number;
  /** Chroma, 0 (grey) to about 0.37. */
  c: number;
  /** Hue, degrees. */
  h: number;
}

const gammaEncode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.sign(v) * Math.abs(v) ** (1 / 2.4) - 0.055);

/** Linear sRGB (may fall outside 0–1 when the color is out of gamut). */
export function oklchToLinearSrgb({ l, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** True when the color can be shown on an sRGB screen. */
export function inGamut(color: Oklch): boolean {
  return oklchToLinearSrgb(color).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
}

/** 8-bit sRGB, clamped. */
export function toRgb8(color: Oklch): Rgb8 {
  const [r, g, b] = oklchToLinearSrgb(color).map((v) => Math.round(Math.min(1, Math.max(0, gammaEncode(v))) * 255));
  return [r, g, b];
}

/** ΔE in OKLab between two OKLCH colors (0–1 scale). */
export function deltaE(x: Oklch, y: Oklch): number {
  const ax = x.c * Math.cos((x.h * Math.PI) / 180);
  const bx = x.c * Math.sin((x.h * Math.PI) / 180);
  const ay = y.c * Math.cos((y.h * Math.PI) / 180);
  const by = y.c * Math.sin((y.h * Math.PI) / 180);
  return Math.hypot(x.l - y.l, ax - ay, bx - by);
}

export const rgbCss = ([r, g, b]: Rgb8) => `rgb(${r} ${g} ${b})`;
