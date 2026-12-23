export type GridSize = 'small' | 'medium' | 'large';
export type MoveSlack = 'tight' | 'normal' | 'roomy';

export const GRID_SIZES: readonly GridSize[] = ['small', 'medium', 'large'];
export const PATROL_COUNTS = [1, 2, 3, 4] as const;
export const MOVE_SLACKS: readonly MoveSlack[] = ['tight', 'normal', 'roomy'];

export interface HarborRouteSettings {
  size: GridSize;
  patrols: number;
  /** Moves allowed: the fewest possible, or that plus 2 or 4. */
  moves: MoveSlack;
}

export const DEFAULT_SETTINGS: HarborRouteSettings = { size: 'medium', patrols: 2, moves: 'normal' };

export function normalizeSettings(raw: unknown): HarborRouteSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = Number(r.patrols);
  return {
    size: GRID_SIZES.includes(r.size as GridSize) ? (r.size as GridSize) : DEFAULT_SETTINGS.size,
    patrols: (PATROL_COUNTS as readonly number[]).includes(n) ? n : DEFAULT_SETTINGS.patrols,
    moves: MOVE_SLACKS.includes(r.moves as MoveSlack) ? (r.moves as MoveSlack) : DEFAULT_SETTINGS.moves,
  };
}

export function describeSettings(s: HarborRouteSettings): string {
  return `${s.size} harbor · ${s.patrols} patrol${s.patrols === 1 ? '' : 's'} · ${s.moves} moves`;
}
