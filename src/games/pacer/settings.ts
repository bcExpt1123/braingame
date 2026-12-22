import { PASSAGE_LENGTHS, type PassageLength } from './passages';

/** highlight: a band moves along the lines; fade: lines already read fade out; free: no guide, press Done. */
export type Guide = 'highlight' | 'fade' | 'free';
export const GUIDES: { id: Guide; label: string }[] = [
  { id: 'highlight', label: 'Highlight' },
  { id: 'fade', label: 'Fade read lines' },
  { id: 'free', label: 'Free' },
];

/** Speed steps in words per minute; the adaptive speed moves one step at a time. */
export const SPEED_STEPS = [100, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450, 500, 600, 700] as const;
export const START_SPEEDS = [150, 200, 250, 300, 400] as const;
export const LENGTH_LABELS: Record<PassageLength, string> = { short: 'Short', medium: 'Medium', long: 'Long' };
/** Passages per game. */
export const PASSAGES_PER_GAME = 3;

export interface PacerSettings {
  guide: Guide;
  /** Words per minute of the first passage. */
  startWpm: number;
  length: PassageLength;
  /** Speed goes up a step after a perfect passage and down a step after one with more than one wrong. */
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: PacerSettings = {
  guide: 'highlight',
  startWpm: 200,
  length: 'short',
  adaptive: true,
};

export function normalizeSettings(raw: unknown): PacerSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const wpm = Number(r.startWpm);
  return {
    guide: GUIDES.some((g) => g.id === r.guide) ? (r.guide as Guide) : DEFAULT_SETTINGS.guide,
    startWpm: (START_SPEEDS as readonly number[]).includes(wpm) ? wpm : DEFAULT_SETTINGS.startWpm,
    length: PASSAGE_LENGTHS.includes(r.length as PassageLength) ? (r.length as PassageLength) : DEFAULT_SETTINGS.length,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export const guideLabel = (g: Guide) => GUIDES.find((x) => x.id === g)?.label ?? g;

export function describeSettings(s: PacerSettings): string {
  if (s.guide === 'free') return `free reading · ${s.length}`;
  return `${guideLabel(s.guide).toLowerCase()} · ${s.startWpm} wpm${s.adaptive ? ' adaptive' : ''} · ${s.length}`;
}
