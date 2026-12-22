import { median } from '../../core/trials/stats';
import { pickUnique, shuffle, type Rng } from '../../core/utils/random';
import { FEATURE_KEYS, randomFace, type Face } from '../facerecall/engine';
import { JOBS, NAMES } from './people';
import type { NameTagsSettings } from './settings';

export const ROUNDS = 3;
export const NAME_POINTS = 30;
export const JOB_POINTS = 20;
export const WRONG_PENALTY = 10;
/** Faces in one round differ in at least this many features, so nobody looks like a twin. */
export const MIN_FACE_DIFF = 3;

export interface Person {
  face: Face;
  glasses: boolean;
  name: string;
  job: string | null;
}

export interface Round {
  people: Person[];
  /** Order the people come back in for the test: a shuffle that never starts with the first person met. */
  order: number[];
}

export interface Answer {
  round: number;
  person: number;
  givenName: string;
  givenJob: string | null;
  nameRight: boolean;
  /** null when jobs are not asked. */
  jobRight: boolean | null;
  points: number;
  rtMs: number;
}

export interface NameTagsState {
  settings: NameTagsSettings;
  rounds: Round[];
  answers: Answer[];
}

export const faceDiff = (a: Face, b: Face) => FEATURE_KEYS.filter((k) => a[k] !== b[k]).length;

function distinctFaces(count: number, rng: Rng): Face[] {
  const faces: Face[] = [];
  for (let tries = 0; faces.length < count; tries++) {
    const f = randomFace(rng);
    if (tries < 2000 && faces.some((g) => faceDiff(f, g) < MIN_FACE_DIFF)) continue;
    faces.push(f);
  }
  return faces;
}

export function createGame(settings: NameTagsSettings, rng: Rng = Math.random): NameTagsState {
  const n = settings.people;
  const names = pickUnique(NAMES, n * ROUNDS, rng);
  const rounds: Round[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    const faces = distinctFaces(n, rng);
    const jobs = settings.details === 'job' ? pickUnique(JOBS, n, rng) : null;
    const people = faces.map((face, i) => ({ face, glasses: rng() < 0.25, name: names[r * n + i], job: jobs ? jobs[i] : null }));
    let order: number[];
    do order = shuffle(
      people.map((_, i) => i),
      rng,
    );
    while (n > 1 && order[0] === 0);
    rounds.push({ people, order });
  }
  return { settings, rounds, answers: [] };
}

export const totalTests = (s: NameTagsState) => s.rounds.length * s.settings.people;
export const isDone = (s: NameTagsState) => s.answers.length >= totalTests(s);
export const roundIndex = (s: NameTagsState) => Math.min(Math.floor(s.answers.length / s.settings.people), s.rounds.length - 1);
/** Position within the current round's test (0 when the round has not been tested yet). */
export const testIndex = (s: NameTagsState) => s.answers.length % s.settings.people;

/** The person being asked about now. */
export function currentPerson(s: NameTagsState): { round: number; index: number; person: Person } | null {
  if (isDone(s)) return null;
  const round = roundIndex(s);
  const index = s.rounds[round].order[testIndex(s)];
  return { round, index, person: s.rounds[round].people[index] };
}

/** Names (and jobs) to choose from in a round, in alphabetical order so the order is no clue. */
export function options(round: Round): { names: string[]; jobs: string[] } {
  return {
    names: round.people.map((p) => p.name).sort((a, b) => a.localeCompare(b)),
    jobs: round.people
      .map((p) => p.job)
      .filter((j): j is string => j != null)
      .sort((a, b) => a.localeCompare(b)),
  };
}

export function answer(s: NameTagsState, givenName: string, givenJob: string | null, rtMs: number) {
  const cur = currentPerson(s);
  if (!cur) return null;
  const { person } = cur;
  const nameRight = givenName === person.name;
  const jobRight = person.job == null ? null : givenJob === person.job;
  const points =
    (nameRight ? NAME_POINTS : -WRONG_PENALTY) + (jobRight == null ? 0 : jobRight ? JOB_POINTS : -WRONG_PENALTY);
  const record: Answer = { round: cur.round, person: cur.index, givenName, givenJob, nameRight, jobRight, points, rtMs: Math.round(rtMs) };
  const next = { ...s, answers: [...s.answers, record] };
  return { state: next, record, person, done: isDone(next), roundDone: next.answers.length % s.settings.people === 0 };
}

export interface NameTagsSummary {
  names: number;
  jobs: number;
  /** Wrong names plus wrong jobs. */
  wrong: number;
  tests: number;
  /** Percent of names right. */
  nameAccuracy: number;
  /** Everyone fully right (name, and job when asked). */
  perfect: number;
  medianRtMs: number;
}

export function summarize(s: NameTagsState): NameTagsSummary {
  const a = s.answers;
  const names = a.filter((x) => x.nameRight).length;
  const jobs = a.filter((x) => x.jobRight === true).length;
  const wrong = a.filter((x) => !x.nameRight).length + a.filter((x) => x.jobRight === false).length;
  return {
    names,
    jobs,
    wrong,
    tests: a.length,
    nameAccuracy: a.length ? Math.round((names / a.length) * 100) : 0,
    perfect: a.filter((x) => x.nameRight && x.jobRight !== false).length,
    medianRtMs: Math.round(median(a.map((x) => x.rtMs))),
  };
}
