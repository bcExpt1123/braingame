import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { buildStory, POOLS, shown, TEMPLATES, type Fact, type FactKind, type Length, type Story } from './stories';
import { QUESTIONS_FOR } from './settings';

export interface Question {
  kind: FactKind;
  q: string;
  /** The right answer as shown. */
  answer: string;
  /** Pick mode (and every order question): the options as shown, the answer among them. */
  options: string[];
  /** Type mode: the bare value to compare with. */
  bare: string;
  /** Order questions are always answered by picking. */
  pickOnly: boolean;
}

/** Numbers near `n`, all positive and different from it. */
export function nearNumbers(n: number, count: number, rng: Rng = Math.random): number[] {
  const steps = shuffle([1, -1, 2, -2, 3, -3, 5, -5, 10, -10].map((d) => n + d).filter((x) => x > 0 && x !== n), rng);
  return steps.slice(0, count);
}

/** Wrong options: other details of the same kind from the same story first, then the pool. */
export function distractors(fact: Fact, story: Story, count: number, rng: Rng = Math.random): string[] {
  if (fact.cat === 'num') return nearNumbers(Number(fact.answer), count, rng).map(String);
  const own = (story.used[fact.cat] ?? []).filter((v) => v !== fact.answer);
  const rest = POOLS[fact.cat].filter((v) => v !== fact.answer && !own.includes(v));
  return [...shuffle(own, rng), ...shuffle(rest, rng)].slice(0, count);
}

export function factQuestion(fact: Fact, story: Story, rng: Rng = Math.random): Question {
  const options = shuffle([fact.answer, ...distractors(fact, story, 3, rng)], rng).map((v) => shown(fact, v));
  return { kind: fact.kind, q: fact.q, answer: shown(fact, fact.answer), options, bare: fact.answer, pickOnly: false };
}

/** "Which came right after …?": the next event, against other events of the story. */
export function orderQuestion(story: Story, rng: Rng = Math.random): Question | null {
  const events = story.parts.map((p) => p.event).filter((e): e is string => !!e);
  if (events.length < 3) return null;
  const i = randomInt(events.length - 1, rng);
  const answer = events[i + 1];
  const others = shuffle(
    events.filter((_, k) => k !== i && k !== i + 1),
    rng,
  ).slice(0, 3);
  return { kind: 'order', q: `Which came right after “${events[i]}”?`, answer, options: shuffle([answer, ...others], rng), bare: answer, pickOnly: true };
}

/**
 * The questions for one story: up to the length's count, one of them about order (except in short
 * stories), and the rest spread over the kinds of detail (who, where, when, how many, what).
 */
export function makeQuestions(story: Story, length: Length, rng: Rng = Math.random): Question[] {
  const want = QUESTIONS_FOR[length];
  const out: Question[] = [];
  const order = length === 'short' ? null : orderQuestion(story, rng);
  if (order) out.push(order);
  const facts = shuffle(
    story.parts.flatMap((p) => p.facts),
    rng,
  );
  const byKind = new Map<FactKind, Fact[]>();
  for (const fc of facts) byKind.set(fc.kind, [...(byKind.get(fc.kind) ?? []), fc]);
  const kinds = shuffle([...byKind.keys()], rng);
  while (out.length < want && kinds.some((k) => byKind.get(k)!.length)) {
    for (const k of kinds) {
      const list = byKind.get(k)!;
      if (out.length < want && list.length) out.push(factQuestion(list.shift()!, story, rng));
    }
  }
  return shuffle(out, rng);
}

// ---------- typed answers ----------

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** Lower case, no punctuation, no "a", "the", "by", "o'clock", number words as digits. */
export function normalizeAnswer(s: string): string {
  let t = s.toLowerCase().replace(/[’']/g, "'").replace(/o'clock/g, ' ');
  t = t.replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const words = t.split(/\s+/).filter((w) => w && !['a', 'an', 'the', 'by', 'at', 'hill', 'park', 'street', 'school'].includes(w));
  return words.map((w) => (NUMBER_WORDS.includes(w) ? String(NUMBER_WORDS.indexOf(w)) : w)).join(' ');
}

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}

/** A typed answer is right if it matches after normalizing, or is one letter off in a word of five letters or more. */
export function checkTyped(typed: string, bare: string): boolean {
  const t = normalizeAnswer(typed);
  const a = normalizeAnswer(bare);
  if (!t) return false;
  if (t === a) return true;
  if (/^\d+$/.test(a)) return false;
  return a.length >= 5 && editDistance(t, a) <= 1;
}

// ---------- game ----------

export interface StoryRound {
  story: Story;
  questions: Question[];
}

export function dealStories(count: number, length: Length, rng: Rng = Math.random): StoryRound[] {
  return shuffle(TEMPLATES, rng)
    .slice(0, count)
    .map((t) => {
      const story = buildStory(t, length, rng);
      return { story, questions: makeQuestions(story, length, rng) };
    });
}

export const storyText = (s: Story) => s.parts.map((p) => p.text).join(' ');
export const wordCount = (s: Story) => storyText(s).split(/\s+/).filter(Boolean).length;

// ---------- filler sums ----------

export interface Sum {
  a: number;
  b: number;
  options: number[];
}

export function makeSum(rng: Rng = Math.random): Sum {
  const a = 2 + randomInt(8, rng);
  const b = 2 + randomInt(8, rng);
  const answer = a + b;
  return { a, b, options: shuffle([answer, ...shuffle([answer - 2, answer - 1, answer + 1, answer + 2], rng).slice(0, 2)], rng) };
}

export interface RecallSummary {
  right: number;
  questions: number;
  byKind: Record<string, { right: number; of: number }>;
}

export function summarize(answers: readonly { kind: FactKind; correct: boolean }[]): RecallSummary {
  const byKind: Record<string, { right: number; of: number }> = {};
  for (const a of answers) {
    const k = (byKind[a.kind] ??= { right: 0, of: 0 });
    k.of++;
    if (a.correct) k.right++;
  }
  return { right: answers.filter((a) => a.correct).length, questions: answers.length, byKind };
}
