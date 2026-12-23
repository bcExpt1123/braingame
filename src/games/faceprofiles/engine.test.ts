import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { faceDiff, MIN_FACE_DIFF } from '../nametags/engine';
import { FACT_KEYS, isFaceQuestion, makePeople, makeQuestion, makeQuiz, questionText, summarize } from './engine';
import { describeSettings, FACT_COUNTS, normalizeSettings, PEOPLE_COUNTS } from './settings';

describe('makePeople', () => {
  it('gives distinct names, faces and fact values', () => {
    const rng = seededRng(5);
    for (const people of PEOPLE_COUNTS)
      for (const facts of FACT_COUNTS) {
        const ps = makePeople({ people, facts, studyS: 10 }, rng);
        expect(ps).toHaveLength(people);
        expect(new Set(ps.map((p) => p.name)).size).toBe(people);
        for (let i = 0; i < people; i++) for (let j = 0; j < i; j++) expect(faceDiff(ps[i].face, ps[j].face)).toBeGreaterThanOrEqual(MIN_FACE_DIFF);
        for (const k of FACT_KEYS.slice(0, facts)) expect(new Set(ps.map((p) => p.facts[k])).size).toBe(people);
        for (const k of FACT_KEYS.slice(facts)) expect(ps.every((p) => p.facts[k] == null)).toBe(true);
      }
  });
});

describe('makeQuiz', () => {
  it('asks one question per name and fact, never the same person twice in a row', () => {
    const rng = seededRng(9);
    for (const people of PEOPLE_COUNTS)
      for (const facts of FACT_COUNTS) {
        const ps = makePeople({ people, facts, studyS: 10 }, rng);
        const quiz = makeQuiz(ps, facts, rng);
        expect(quiz).toHaveLength(people * (facts + 1));
        for (let i = 1; i < quiz.length; i++) expect(quiz[i].person).not.toBe(quiz[i - 1].person);
        for (const q of quiz) {
          expect(q.options.length).toBe(isFaceQuestion(q) ? Math.min(4, people) : 4);
          expect(new Set(q.options as unknown[]).size).toBe(q.options.length);
          if (isFaceQuestion(q)) expect((q.options as number[])[q.answer]).toBe(q.person);
          else if (q.ask) expect((q.options as string[])[q.answer]).toBe(ps[q.person].facts[q.ask]);
          else expect((q.options as string[])[q.answer]).toBe(ps[q.person].name);
          if (q.kind === 'fact-from-fact') expect(q.clue).not.toBe(q.ask);
          expect(questionText(q, ps).length).toBeGreaterThan(5);
        }
      }
  });
  it('words questions', () => {
    const ps = makePeople({ people: 3, facts: 3, studyS: 10 }, seededRng(1));
    const p = ps[0];
    expect(questionText(makeQuestion(ps, 0, 'fact-from-name', 'town', seededRng(1)), ps)).toBe(`Where is ${p.name} from?`);
    expect(questionText(makeQuestion(ps, 0, 'face-from-fact', 'job', seededRng(1)), ps)).toBe(`Who is the ${p.facts.job}?`);
    expect(questionText(makeQuestion(ps, 0, 'face-from-name', undefined, seededRng(1)), ps)).toBe(`Which one is ${p.name}?`);
  });
  it('summarizes names and facts', () => {
    const s = summarize(new Array(4), [
      { n: 1, kind: 'name-from-face', correct: true },
      { n: 2, kind: 'fact-from-name', correct: false },
      { n: 3, kind: 'face-from-name', correct: false },
      { n: 4, kind: 'fact-from-fact', correct: true },
    ]);
    expect(s).toEqual({ questions: 4, correct: 2, accuracy: 50, names: '1/2', facts: '1/2' });
    expect(describeSettings(normalizeSettings({ facts: 1 }))).toBe('4 people · 1 fact each · 10 s per person');
  });
});
