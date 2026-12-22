export const PEOPLE_COUNTS = [3, 4, 6, 8, 10] as const;
export const STUDY_TIMES = [
  { id: 'long', label: 'Long', ms: 5000 },
  { id: 'normal', label: 'Normal', ms: 3500 },
  { id: 'short', label: 'Short', ms: 2000 },
] as const;
export type StudyTime = (typeof STUDY_TIMES)[number]['id'];
export type Details = 'name' | 'job';

export interface NameTagsSettings {
  people: number;
  study: StudyTime;
  /** name: remember names; job: remember a name and a job for each person. */
  details: Details;
}

export const DEFAULT_SETTINGS: NameTagsSettings = { people: 4, study: 'normal', details: 'name' };

export function normalizeSettings(raw: unknown): NameTagsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<NameTagsSettings>;
  const people = Number(r.people);
  return {
    people: (PEOPLE_COUNTS as readonly number[]).includes(people) ? people : DEFAULT_SETTINGS.people,
    study: STUDY_TIMES.some((s) => s.id === r.study) ? (r.study as StudyTime) : DEFAULT_SETTINGS.study,
    details: r.details === 'job' || r.details === 'name' ? r.details : DEFAULT_SETTINGS.details,
  };
}

export const studyMs = (s: StudyTime) => STUDY_TIMES.find((x) => x.id === s)?.ms ?? 3500;

export function describeSettings(s: NameTagsSettings): string {
  return `${s.people} people · ${s.study} study · ${s.details === 'job' ? 'name + job' : 'names'}`;
}
