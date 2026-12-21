export const ITEM_COUNTS = [2, 3, 4, 5, 6, 7, 8] as const;
export const GRID_SIZES = [4, 5, 6] as const;
export const ROTATIONS = [
  { id: 'quarter', label: '90° steps', hint: 'The map turns by 90°, 180° or 270°' },
  { id: 'any', label: 'Any angle', hint: 'The map turns by any angle from 20° to 340°' },
] as const;
export type RotationMode = (typeof ROTATIONS)[number]['id'];
export const ROUND_COUNTS = [6, 10, 15] as const;

export interface TurnedMapSettings {
  items: number;
  grid: number;
  rotation: RotationMode;
  rounds: number;
}

export const DEFAULT_SETTINGS: TurnedMapSettings = {
  items: 4,
  grid: 5,
  rotation: 'quarter',
  rounds: 10,
};

function pick<T extends number>(list: readonly T[], v: unknown, fallback: T): T {
  const n = Number(v);
  return (list as readonly number[]).includes(n) ? (n as T) : fallback;
}

export function normalizeSettings(raw: unknown): TurnedMapSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TurnedMapSettings>;
  return {
    items: pick(ITEM_COUNTS, r.items, DEFAULT_SETTINGS.items),
    grid: pick(GRID_SIZES, r.grid, DEFAULT_SETTINGS.grid),
    rotation: ROTATIONS.some((m) => m.id === r.rotation) ? (r.rotation as RotationMode) : DEFAULT_SETTINGS.rotation,
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
  };
}

export function rotationName(mode: RotationMode): string {
  return mode === 'any' ? 'any angle' : '90° steps';
}

export function describeSettings(s: TurnedMapSettings): string {
  return `${s.items} items · ${s.grid}×${s.grid} · ${rotationName(s.rotation)} · ${s.rounds} rounds`;
}
