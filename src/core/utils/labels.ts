const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** 0 → A, 25 → Z, 26 → AA, 27 → AB … */
export function letterLabel(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = LETTERS[rem] + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}
