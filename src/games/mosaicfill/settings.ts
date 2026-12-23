export type OutlineSize = 'small' | 'medium' | 'large';
export type Turning = 'none' | 'rotate' | 'flip';

export const OUTLINE_SIZES: readonly OutlineSize[] = ['small', 'medium', 'large'];
export const PIECE_COUNTS = [3, 4, 5, 6, 7, 8] as const;
export const TURNINGS: readonly Turning[] = ['none', 'rotate', 'flip'];

export interface MosaicFillSettings {
  size: OutlineSize;
  pieces: number;
  /** none: pieces come the right way round; rotate: turned, can be rotated; flip: also mirrored. */
  turning: Turning;
}

export const DEFAULT_SETTINGS: MosaicFillSettings = { size: 'medium', pieces: 5, turning: 'rotate' };

export function normalizeSettings(raw: unknown): MosaicFillSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const p = Number(r.pieces);
  return {
    size: OUTLINE_SIZES.includes(r.size as OutlineSize) ? (r.size as OutlineSize) : DEFAULT_SETTINGS.size,
    pieces: (PIECE_COUNTS as readonly number[]).includes(p) ? p : DEFAULT_SETTINGS.pieces,
    turning: TURNINGS.includes(r.turning as Turning) ? (r.turning as Turning) : DEFAULT_SETTINGS.turning,
  };
}

export const turningLabel = (t: Turning) => (t === 'none' ? 'no turning' : t === 'rotate' ? 'rotate' : 'rotate + flip');

export function describeSettings(s: MosaicFillSettings): string {
  return `${s.size} outline · ${s.pieces} pieces · ${turningLabel(s.turning)}`;
}
