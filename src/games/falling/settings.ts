export const OP_SETS = [
  { id: 'add', label: '+', name: 'Addition' },
  { id: 'addsub', label: '+ −', name: 'Add and subtract' },
  { id: 'muldiv', label: '× ÷', name: 'Multiply and divide' },
  { id: 'mixed', label: '+ − × ÷', name: 'All four' },
] as const;
export type OpSet = (typeof OP_SETS)[number]['id'];

/** How long a drop takes to fall the whole way at the start; it gets faster as you clear drops. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', fallMs: 12000 },
  { id: 'normal', label: 'Normal', fallMs: 9000 },
  { id: 'fast', label: 'Fast', fallMs: 7000 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

export const LIVES = [1, 3, 5] as const;
export type Lives = (typeof LIVES)[number];

export interface FallingSettings {
  ops: OpSet;
  speed: SpeedId;
  lives: Lives;
}

export const DEFAULT_SETTINGS: FallingSettings = {
  ops: 'addsub',
  speed: 'normal',
  lives: 3,
};

export function normalizeSettings(raw: unknown): FallingSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FallingSettings>;
  const lives = Number(r.lives);
  return {
    ops: OP_SETS.some((o) => o.id === r.ops) ? (r.ops as OpSet) : DEFAULT_SETTINGS.ops,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
    lives: (LIVES as readonly number[]).includes(lives) ? (lives as Lives) : DEFAULT_SETTINGS.lives,
  };
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function opSetName(id: OpSet): string {
  return OP_SETS.find((o) => o.id === id)?.name ?? id;
}

export function describeSettings(s: FallingSettings): string {
  return `${opSetName(s.ops)} · ${speedOf(s.speed).label.toLowerCase()} · ${s.lives} ${s.lives === 1 ? 'life' : 'lives'}`;
}
