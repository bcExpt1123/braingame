export const SPEEDS = [
  { id: 'slow', label: 'Slow', unitsPerSec: 240 },
  { id: 'normal', label: 'Normal', unitsPerSec: 360 },
  { id: 'fast', label: 'Fast', unitsPerSec: 520 },
] as const;
export type Speed = (typeof SPEEDS)[number]['id'];

export const LENGTHS = [
  { id: 'short', label: 'Short', items: 12 },
  { id: 'medium', label: 'Medium', items: 20 },
  { id: 'long', label: 'Long', items: 30 },
] as const;
export type Length = (typeof LENGTHS)[number]['id'];

export type QuestionMode = 'seen' | 'count' | 'mixed';
export const QUESTION_MODES: { id: QuestionMode; label: string }[] = [
  { id: 'seen', label: 'Seen it?' },
  { id: 'count', label: 'How many?' },
  { id: 'mixed', label: 'Mixed' },
];
export const ROUND_COUNTS = [8, 12, 16] as const;

export interface QuickSpotSettings {
  speed: Speed;
  length: Length;
  questions: QuestionMode;
  rounds: number;
}

export const DEFAULT_SETTINGS: QuickSpotSettings = { speed: 'normal', length: 'medium', questions: 'mixed', rounds: 12 };

export function normalizeSettings(raw: unknown): QuickSpotSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<QuickSpotSettings>;
  const rounds = Number(r.rounds);
  return {
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as Speed) : DEFAULT_SETTINGS.speed,
    length: LENGTHS.some((l) => l.id === r.length) ? (r.length as Length) : DEFAULT_SETTINGS.length,
    questions: QUESTION_MODES.some((q) => q.id === r.questions) ? (r.questions as QuestionMode) : DEFAULT_SETTINGS.questions,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
  };
}

export const speedOf = (id: Speed) => SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
export const lengthOf = (id: Length) => LENGTHS.find((l) => l.id === id) ?? LENGTHS[1];

export function describeSettings(s: QuickSpotSettings): string {
  const q = QUESTION_MODES.find((m) => m.id === s.questions)?.label.toLowerCase() ?? s.questions;
  return `${s.speed} · ${s.length} strip · ${q} · ${s.rounds} rounds`;
}
