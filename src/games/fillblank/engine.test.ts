import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, BLANK, createGame, currentQuestion, fullSentence, isDone, makeQuestion, speedBonus, summarize } from './engine';
import { SENTENCES, type Level } from './sentences';
import { describeSettings, normalizeSettings } from './settings';

const LEVELS: Level[] = ['easy', 'medium', 'hard'];

describe('sentence bank', () => {
  it('has 30 sentences per level, each with one blank and four different words', () => {
    const seen = new Set<string>();
    for (const level of LEVELS) {
      expect(SENTENCES[level].length).toBe(30);
      for (const [sentence, ...words] of SENTENCES[level]) {
        expect(sentence.split(BLANK).length).toBe(2);
        expect(sentence).toMatch(/[.?!]$/);
        expect(new Set(words.map((w) => w.toLowerCase())).size).toBe(4);
        for (const w of words) expect(w).toMatch(/^[a-z]+$/);
        expect(seen.has(sentence)).toBe(false);
        seen.add(sentence);
      }
    }
  });
});

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ level: 'medium', questions: 15, questionSec: 12 });
    expect(normalizeSettings({ level: 'expert', questions: 12, questionSec: 5 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ level: 'mixed', questions: '20', questionSec: 8 })).toEqual({ level: 'mixed', questions: 20, questionSec: 8 });
    expect(describeSettings(normalizeSettings({}))).toBe('medium · 15 questions · 12 s');
  });
});

describe('questions', () => {
  it('splits the sentence and shuffles the choices', () => {
    const q = makeQuestion('easy', ['I need a ___ to write.', 'pen', 'spoon', 'sock', 'leaf'], seededRng(1));
    expect(q.before).toBe('I need a ');
    expect(q.after).toBe(' to write.');
    expect(q.options[q.answer]).toBe('pen');
    expect([...q.options].sort()).toEqual(['leaf', 'pen', 'sock', 'spoon']);
    expect(fullSentence(q, 'pen')).toBe('I need a pen to write.');
  });
  it('puts the answer in every position', () => {
    const rng = seededRng(2);
    const pos = new Set(Array.from({ length: 60 }, () => makeQuestion('easy', SENTENCES.easy[0], rng).answer));
    expect([...pos].sort()).toEqual([0, 1, 2, 3]);
  });
  it('deals questions from the level without repeats, and mixed takes the levels in turn', () => {
    const hard = createGame(normalizeSettings({ level: 'hard', questions: 20 }), seededRng(3));
    expect(hard.questions.every((q) => q.level === 'hard')).toBe(true);
    expect(new Set(hard.questions.map((q) => q.before + q.after)).size).toBe(20);
    const mixed = createGame(normalizeSettings({ level: 'mixed', questions: 15 }), seededRng(3));
    expect(mixed.questions.slice(0, 6).map((q) => q.level)).toEqual(['easy', 'medium', 'hard', 'easy', 'medium', 'hard']);
  });
});

describe('game', () => {
  it('scores answers with a speed bonus and counts timeouts', () => {
    let s = createGame(normalizeSettings({ questions: 10, questionSec: 12 }), seededRng(4));
    expect(answer(s, 4, 100)).toBeNull();
    const q = currentQuestion(s)!;
    let r = answer(s, q.answer, 3000)!;
    expect(r.record).toMatchObject({ correct: true, word: q.options[q.answer], rtMs: 3000, speedBonus: 38 });
    expect(r.record.sentence).toContain(BLANK);
    const q2 = currentQuestion(r.state)!;
    r = answer(r.state, (q2.answer + 1) % 4, 2000)!;
    expect(r.record).toMatchObject({ correct: false, given: q2.options[(q2.answer + 1) % 4], speedBonus: 0 });
    r = answer(r.state, null, 12000)!;
    expect(r.record.given).toBeNull();
    s = r.state;
    while (!isDone(s)) s = answer(s, currentQuestion(s)!.answer, 6000)!.state;
    expect(summarize(s)).toEqual({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 25, medianRtMs: 6000 });
    expect(speedBonus(0, 8000)).toBe(50);
    expect(speedBonus(9000, 8000)).toBe(0);
  });
});
