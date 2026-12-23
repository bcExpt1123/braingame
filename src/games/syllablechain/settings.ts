export const START_LENGTHS = [2, 3, 4, 5, 6] as const;
export const MAX_LENGTH = 10;
export const ROUNDS = 10;

export const SETS = [
  { id: 'open', label: 'Open (ba, mo, ki…)', hint: 'Easy to tell apart: different consonants and vowels' },
  { id: 'a', label: 'All with "a"', hint: 'Only the consonant changes: ba, da, ka, ma…' },
  { id: 'close', label: 'Sound-alikes', hint: 'Pairs that sound close: ba / pa, da / ta, ga / ka…' },
] as const;
export type SetId = (typeof SETS)[number]['id'];

export const SPEEDS = [
  { id: 'slow', label: 'Slow', gapMs: 1150 },
  { id: 'normal', label: 'Normal', gapMs: 900 },
  { id: 'fast', label: 'Fast', gapMs: 700 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

export interface SyllableChainSettings {
  startLength: number;
  set: SetId;
  speed: SpeedId;
}

export const DEFAULT_SETTINGS: SyllableChainSettings = { startLength: 3, set: 'open', speed: 'normal' };

export function normalizeSettings(raw: unknown): SyllableChainSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof SyllableChainSettings, unknown>>;
  const len = Number(r.startLength);
  return {
    startLength: (START_LENGTHS as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.startLength,
    set: SETS.some((s) => s.id === r.set) ? (r.set as SetId) : DEFAULT_SETTINGS.set,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
  };
}

export const speedOf = (id: SpeedId) => SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
export const setOf = (id: SetId) => SETS.find((s) => s.id === id) ?? SETS[0];

export function describeSettings(s: SyllableChainSettings): string {
  return `from ${s.startLength} · ${s.set === 'open' ? 'open' : s.set === 'a' ? '"a" set' : 'sound-alikes'} · ${speedOf(s.speed).label.toLowerCase()}`;
}
