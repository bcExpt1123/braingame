export const PEOPLE_COUNTS = [2, 3, 4, 5, 6] as const;
/** Facts per person, in this order: job, hometown, hobby. */
export const FACT_COUNTS = [1, 2, 3] as const;
/** Seconds to study each person. */
export const STUDY_TIMES = [6, 10, 15] as const;

export interface FaceProfilesSettings {
  people: number;
  facts: number;
  studyS: number;
}

export const DEFAULT_SETTINGS: FaceProfilesSettings = { people: 4, facts: 2, studyS: 10 };

export function normalizeSettings(raw: unknown): FaceProfilesSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof FaceProfilesSettings, unknown>>;
  const pick = <T extends number>(list: readonly T[], v: unknown, d: T): T => ((list as readonly number[]).includes(Number(v)) ? (Number(v) as T) : d);
  return {
    people: pick(PEOPLE_COUNTS, r.people, DEFAULT_SETTINGS.people),
    facts: pick(FACT_COUNTS, r.facts, DEFAULT_SETTINGS.facts),
    studyS: pick(STUDY_TIMES, r.studyS, DEFAULT_SETTINGS.studyS),
  };
}

export function describeSettings(s: FaceProfilesSettings): string {
  return `${s.people} people · ${s.facts} fact${s.facts > 1 ? 's' : ''} each · ${s.studyS} s per person`;
}
