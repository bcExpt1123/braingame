import { pickUnique, randomInt, shuffle, type Rng } from '../../core/utils/random';
import { randomFace, type Face, type View } from '../facerecall/engine';
import { faceDiff, MIN_FACE_DIFF } from '../nametags/engine';
import { JOBS, NAMES } from '../nametags/people';
import { HOBBIES, TOWNS } from './facts';
import type { FaceProfilesSettings } from './settings';

export type FactKey = 'job' | 'town' | 'hobby';
export const FACT_KEYS: readonly FactKey[] = ['job', 'town', 'hobby'];
export const FACT_LISTS: Record<FactKey, readonly string[]> = { job: JOBS, town: TOWNS, hobby: HOBBIES };
export const FACT_LABEL: Record<FactKey, string> = { job: 'Job', town: 'From', hobby: 'Hobby' };

export interface Person {
  name: string;
  face: Face;
  view: View;
  facts: Partial<Record<FactKey, string>>;
}

/**
 * Question kinds. The target of the question is always one person; what is shown and what is asked vary.
 * - name-from-face: a face, "What is their name?"
 * - face-from-name: a name, pick the face
 * - fact-from-face: a face, "What is their job?"
 * - fact-from-name: "Where is Ada from?"
 * - face-from-fact: "Who is the pilot?" pick the face
 * - fact-from-fact: "The person from Oslo: what is their hobby?"
 */
export type Kind = 'name-from-face' | 'face-from-name' | 'fact-from-face' | 'fact-from-name' | 'face-from-fact' | 'fact-from-fact';

export interface Question {
  kind: Kind;
  person: number;
  /** The fact asked about (for fact-* kinds). */
  ask?: FactKey;
  /** The fact used as the clue (face-from-fact, fact-from-fact). */
  clue?: FactKey;
  /** Text options, or person indexes for face options. */
  options: string[] | number[];
  answer: number;
}

export const isFaceQuestion = (q: Question) => q.kind === 'face-from-name' || q.kind === 'face-from-fact';
export const OPTION_COUNT = 4;

function distinctFaces(count: number, rng: Rng): Face[] {
  const faces: Face[] = [];
  for (let tries = 0; faces.length < count; tries++) {
    const f = randomFace(rng);
    if (tries < 3000 && faces.some((g) => faceDiff(f, g) < MIN_FACE_DIFF)) continue;
    faces.push(f);
  }
  return faces;
}

/** A group of people with different names, clearly different faces, and different values for each fact. */
export function makePeople(s: FaceProfilesSettings, rng: Rng = Math.random): Person[] {
  const names = pickUnique(NAMES, s.people, rng);
  const faces = distinctFaces(s.people, rng);
  const keys = FACT_KEYS.slice(0, s.facts);
  const values = Object.fromEntries(keys.map((k) => [k, pickUnique(FACT_LISTS[k], s.people, rng)])) as Record<FactKey, string[]>;
  return names.map((name, i) => ({
    name,
    face: faces[i],
    view: { turn: 0, glasses: rng() < 0.25, smile: rng() < 0.5 },
    facts: Object.fromEntries(keys.map((k) => [k, values[k][i]])),
  }));
}

/** Four text options: the answer, the other people's values first (they're the real confusions), then other values from the list. */
function textOptions(right: string, others: readonly string[], pool: readonly string[], rng: Rng): { options: string[]; answer: number } {
  const near = shuffle(others.filter((o) => o !== right), rng).slice(0, OPTION_COUNT - 1);
  const far = shuffle(pool.filter((p) => p !== right && !near.includes(p)), rng).slice(0, OPTION_COUNT - 1 - near.length);
  const options = shuffle([right, ...near, ...far], rng);
  return { options, answer: options.indexOf(right) };
}

/** Face options: the person and up to three others from the group. */
function faceOptions(person: number, count: number, rng: Rng): { options: number[]; answer: number } {
  const others = shuffle([...Array(count).keys()].filter((i) => i !== person), rng).slice(0, OPTION_COUNT - 1);
  const options = shuffle([person, ...others], rng);
  return { options, answer: options.indexOf(person) };
}

export function makeQuestion(people: readonly Person[], person: number, kind: Kind, ask: FactKey | undefined, rng: Rng = Math.random): Question {
  const p = people[person];
  if (kind === 'name-from-face')
    return { kind, person, ...textOptions(p.name, people.map((x) => x.name), NAMES, rng) };
  if (kind === 'face-from-name') return { kind, person, ...faceOptions(person, people.length, rng) };
  const keys = FACT_KEYS.filter((k) => p.facts[k] != null);
  if (kind === 'face-from-fact') return { kind, person, clue: ask, ...faceOptions(person, people.length, rng) };
  const value = p.facts[ask!]!;
  const opts = textOptions(value, people.map((x) => x.facts[ask!]!), FACT_LISTS[ask!], rng);
  if (kind === 'fact-from-fact') {
    const clues = keys.filter((k) => k !== ask);
    return { kind, person, ask, clue: clues[randomInt(clues.length, rng)], ...opts };
  }
  return { kind, person, ask, ...opts };
}

/**
 * One question for each person's name and one for each fact, in varied forms, shuffled so the same person
 * never comes twice in a row (when there are at least two people).
 */
export function makeQuiz(people: readonly Person[], facts: number, rng: Rng = Math.random): Question[] {
  const plan: { person: number; ask?: FactKey }[] = [];
  people.forEach((_, i) => {
    plan.push({ person: i });
    for (const k of FACT_KEYS.slice(0, facts)) plan.push({ person: i, ask: k });
  });
  let order = shuffle(plan, rng);
  for (let tries = 0; tries < 200 && people.length > 1 && order.some((x, i) => i > 0 && order[i - 1].person === x.person); tries++) order = shuffle(plan, rng);
  return order.map(({ person, ask }) => {
    if (!ask) return makeQuestion(people, person, rng() < 0.5 ? 'name-from-face' : 'face-from-name', undefined, rng);
    const kinds: Kind[] = ['fact-from-face', 'fact-from-name', 'face-from-fact'];
    if (facts > 1) kinds.push('fact-from-fact');
    return makeQuestion(people, person, kinds[randomInt(kinds.length, rng)], ask, rng);
  });
}

const ASK_TEXT: Record<FactKey, string> = { job: 'What is their job?', town: 'Where are they from?', hobby: 'What is their hobby?' };
const clueText = (k: FactKey, v: string) => (k === 'job' ? `the ${v}` : k === 'town' ? `the person from ${v}` : `the person whose hobby is ${v}`);

/** The question as text (a face, when shown, appears with it). */
export function questionText(q: Question, people: readonly Person[]): string {
  const p = people[q.person];
  switch (q.kind) {
    case 'name-from-face':
      return 'What is this person’s name?';
    case 'face-from-name':
      return `Which one is ${p.name}?`;
    case 'fact-from-face':
      return ASK_TEXT[q.ask!];
    case 'fact-from-name':
      return q.ask === 'job' ? `What is ${p.name}’s job?` : q.ask === 'town' ? `Where is ${p.name} from?` : `What is ${p.name}’s hobby?`;
    case 'face-from-fact':
      return `Who is ${clueText(q.clue!, p.facts[q.clue!]!)}?`;
    case 'fact-from-fact': {
      const c = clueText(q.clue!, p.facts[q.clue!]!);
      return `${c[0].toUpperCase()}${c.slice(1)}: ${ASK_TEXT[q.ask!].toLowerCase()}`;
    }
  }
}

/** The right answer in words, for feedback and the log. */
export function answerText(q: Question, people: readonly Person[]): string {
  return isFaceQuestion(q) ? people[q.person].name : (q.options as string[])[q.answer];
}

export interface Answer {
  n: number;
  kind: Kind;
  correct: boolean;
}

export interface ProfilesSummary {
  questions: number;
  correct: number;
  accuracy: number;
  names: string;
  facts: string;
}

export function summarize(quiz: readonly Question[], answers: readonly Answer[]): ProfilesSummary {
  const nameQs = answers.filter((a) => a.kind === 'name-from-face' || a.kind === 'face-from-name');
  const factQs = answers.filter((a) => !(a.kind === 'name-from-face' || a.kind === 'face-from-name'));
  const frac = (xs: Answer[]) => `${xs.filter((a) => a.correct).length}/${xs.length}`;
  const correct = answers.filter((a) => a.correct).length;
  return { questions: quiz.length, correct, accuracy: answers.length ? Math.round((correct / answers.length) * 100) : 0, names: frac(nameQs), facts: frac(factQs) };
}
