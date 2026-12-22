export type Directions = 'all' | 'lr';

export const LETTER_COUNTS = [4, 5, 6, 8] as const;
/** Starting distance: a level of the ring. */
export const START_LEVELS: { level: number; label: string }[] = [
  { level: 0, label: 'Near' },
  { level: 3, label: 'Middle' },
  { level: 6, label: 'Far' },
];
export const DIRECTION_MODES: { id: Directions; label: string }[] = [
  { id: 'all', label: 'All around' },
  { id: 'lr', label: 'Left and right' },
];
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface RingReaderSettings {
  letters: number;
  startLevel: number;
  directions: Directions;
  trials: number;
}

export const DEFAULT_SETTINGS: RingReaderSettings = { letters: 6, startLevel: 0, directions: 'all', trials: 30 };

export function normalizeSettings(raw: unknown): RingReaderSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = Number(r.letters);
  const l = Number(r.startLevel);
  const t = Number(r.trials);
  return {
    letters: (LETTER_COUNTS as readonly number[]).includes(n) ? n : DEFAULT_SETTINGS.letters,
    startLevel: START_LEVELS.some((s) => s.level === l) ? l : DEFAULT_SETTINGS.startLevel,
    directions: DIRECTION_MODES.some((d) => d.id === r.directions) ? (r.directions as Directions) : DEFAULT_SETTINGS.directions,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: RingReaderSettings): string {
  const start = START_LEVELS.find((x) => x.level === s.startLevel)?.label.toLowerCase() ?? 'near';
  return `${s.letters} letters · ${start} · ${s.directions === 'lr' ? 'left and right' : 'all around'} · ${s.trials} trials`;
}
