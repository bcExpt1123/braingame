export type Layout = 'grid' | 'free';

export const OBJECT_COUNTS = [3, 4, 5, 6, 8, 10, 12] as const;
export const MIN_OBJECTS = 3;
export const MAX_OBJECTS = 12;
/** Study time, in seconds per object (at least 2 s in all). */
export const STUDY_PER_OBJECT = [0.6, 1, 1.5] as const;
export const ROUND_COUNTS = [3, 5, 8] as const;

export interface WhereWasItSettings {
  /** Objects in the first round. */
  objects: number;
  layout: Layout;
  studyPerObject: number;
  rounds: number;
  /** One more object after a perfect round, one fewer after two or more misses. */
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: WhereWasItSettings = { objects: 5, layout: 'grid', studyPerObject: 1, rounds: 5, adaptive: true };

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): WhereWasItSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    objects: pickNum(r.objects, OBJECT_COUNTS, DEFAULT_SETTINGS.objects),
    layout: r.layout === 'grid' || r.layout === 'free' ? r.layout : DEFAULT_SETTINGS.layout,
    studyPerObject: pickNum(r.studyPerObject, STUDY_PER_OBJECT, DEFAULT_SETTINGS.studyPerObject),
    rounds: pickNum(r.rounds, ROUND_COUNTS, DEFAULT_SETTINGS.rounds),
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export const studyMs = (count: number, perObject: number) => Math.max(2000, Math.round(count * perObject * 1000));

export function describeSettings(s: WhereWasItSettings): string {
  return `${s.objects} objects${s.adaptive ? ' adaptive' : ''} · ${s.layout === 'grid' ? 'grid' : 'free placement'} · ${s.studyPerObject} s each · ${s.rounds} rounds`;
}
