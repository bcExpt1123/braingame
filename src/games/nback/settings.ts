export const MIN_N = 1;
/** Highest N the round can climb to. */
export const MAX_N = 9;
/** Highest N you can choose to start at. */
export const MAX_START_N = 6;
export const BLOCK_COUNTS = [2, 3, 5, 8] as const;

export const STIMULI = [
  { id: 'position', label: 'Positions', hint: 'A square lights up on a 3×3 grid' },
  { id: 'letter', label: 'Letters', hint: 'A letter is shown' },
] as const;
export type StimulusKind = (typeof STIMULI)[number]['id'];

/** Time from one item to the next. Each item is visible for SHOW_MS of it. */
export const PACES = [
  { id: 'slow', label: 'Slow', intervalMs: 3000 },
  { id: 'normal', label: 'Normal', intervalMs: 2500 },
  { id: 'fast', label: 'Fast', intervalMs: 2000 },
] as const;
export type PaceId = (typeof PACES)[number]['id'];
export const SHOW_MS = 500;

export interface NBackSettings {
  /** N for the first block. */
  startN: number;
  blocks: number;
  /** When on, N goes up after a good block and down after a poor one. */
  adaptive: boolean;
  stimulus: StimulusKind;
  pace: PaceId;
}

export const DEFAULT_SETTINGS: NBackSettings = {
  startN: 2,
  blocks: 3,
  adaptive: true,
  stimulus: 'position',
  pace: 'normal',
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): NBackSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<NBackSettings>;
  const blocks = Number(r.blocks);
  return {
    startN: clampInt(r.startN, MIN_N, MAX_START_N, DEFAULT_SETTINGS.startN),
    blocks: (BLOCK_COUNTS as readonly number[]).includes(blocks) ? blocks : DEFAULT_SETTINGS.blocks,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
    stimulus: STIMULI.some((s) => s.id === r.stimulus) ? (r.stimulus as StimulusKind) : DEFAULT_SETTINGS.stimulus,
    pace: PACES.some((p) => p.id === r.pace) ? (r.pace as PaceId) : DEFAULT_SETTINGS.pace,
  };
}

export function paceOf(id: PaceId) {
  return PACES.find((p) => p.id === id) ?? PACES[1];
}

export function describeSettings(s: NBackSettings): string {
  const stim = s.stimulus === 'position' ? 'positions' : 'letters';
  return `${s.adaptive ? 'from ' : ''}${s.startN}-back · ${s.blocks} blocks · ${stim} · ${paceOf(s.pace).label.toLowerCase()}`;
}
