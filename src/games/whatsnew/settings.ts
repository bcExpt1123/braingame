export const STARTS = [3, 5, 7] as const;
export const STUDY_TIMES = [
  { id: 'long', label: 'Long', perObjectMs: 600 },
  { id: 'normal', label: 'Normal', perObjectMs: 400 },
  { id: 'short', label: 'Short', perObjectMs: 250 },
] as const;
export type StudyTime = (typeof STUDY_TIMES)[number]['id'];
export const ROUND_COUNTS = [10, 15, 20] as const;

export interface WhatsNewSettings {
  start: number;
  study: StudyTime;
  rounds: number;
}

export const DEFAULT_SETTINGS: WhatsNewSettings = { start: 5, study: 'normal', rounds: 15 };

export function normalizeSettings(raw: unknown): WhatsNewSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<WhatsNewSettings>;
  const start = Number(r.start);
  const rounds = Number(r.rounds);
  return {
    start: (STARTS as readonly number[]).includes(start) ? start : DEFAULT_SETTINGS.start,
    study: STUDY_TIMES.some((s) => s.id === r.study) ? (r.study as StudyTime) : DEFAULT_SETTINGS.study,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
  };
}

export const perObjectMs = (s: StudyTime) => STUDY_TIMES.find((x) => x.id === s)?.perObjectMs ?? 400;

export function describeSettings(s: WhatsNewSettings): string {
  return `start ${s.start} · ${s.study} study · ${s.rounds} rounds`;
}
