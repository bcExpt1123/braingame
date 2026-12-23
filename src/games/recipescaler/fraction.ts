/** A positive rational number n/d in lowest terms. */
export interface Frac {
  n: number;
  d: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function frac(n: number, d = 1): Frac {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}

export function mul(a: Frac, b: Frac): Frac {
  return frac(a.n * b.n, a.d * b.d);
}

export function value(f: Frac): number {
  return f.n / f.d;
}

const GLYPH: Record<string, string> = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' };

/** "1 ½", "¾", "3". */
export function formatFraction(f: Frac): string {
  const whole = Math.floor(f.n / f.d);
  const rest = f.n % f.d;
  if (rest === 0) return String(whole);
  const part = GLYPH[`${rest}/${f.d}`] ?? `${rest}/${f.d}`;
  return whole ? `${whole} ${part}` : part;
}

/** "1.5", "0.25", "3". */
export function formatDecimal(f: Frac): string {
  return String(Math.round(value(f) * 1000) / 1000);
}

const FROM_GLYPH: Record<string, string> = Object.fromEntries(Object.entries(GLYPH).map(([k, v]) => [v, ` ${k}`]));

/**
 * Reads what was typed: "1 1/2", "1½", "3/2", "1.5", "1,5" or "2". Returns null when it isn't a
 * number.
 */
export function parseAmount(text: string): number | null {
  let t = text.trim().replace(/,/g, '.');
  for (const [g, s] of Object.entries(FROM_GLYPH)) t = t.split(g).join(s);
  t = t.trim().replace(/\s+/g, ' ');
  if (!t) return null;
  let m = /^(\d+) (\d+)\/(\d+)$/.exec(t);
  if (m) return Number(m[3]) === 0 ? null : Number(m[1]) + Number(m[2]) / Number(m[3]);
  m = /^(\d+)\/(\d+)$/.exec(t);
  if (m) return Number(m[2]) === 0 ? null : Number(m[1]) / Number(m[2]);
  m = /^(\d+(?:\.\d+)?|\.\d+)$/.exec(t);
  if (m) return Number(m[1]);
  return null;
}

/** Does the typed amount equal the fraction (to a thousandth, so 0.33 is not ⅓ but 0.333 is)? */
export function sameAmount(typed: number, f: Frac): boolean {
  return Math.abs(typed - value(f)) < 0.0015 + (f.d === 3 ? 0.0005 : 0);
}
