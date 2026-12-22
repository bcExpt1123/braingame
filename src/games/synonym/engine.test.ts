import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, createGame, currentQuestion, isDone, makeQuestion, speedBonus, summarize } from './engine';
import { describeSettings, normalizeSettings } from './settings';
import { WORDS } from './words';

describe('word list', () => {
  it('has enough distinct entries, each with six different words', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(WORDS.map((e) => e[0])).size).toBe(WORDS.length);
    for (const e of WORDS) {
      expect(new Set(e).size).toBe(6);
      for (const w of e) expect(w).toMatch(/^[a-z]+$/);
    }
  });
});

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ questions: 15, options: 4, questionSec: 10 });
    expect(normalizeSettings({ questions: 7, options: 6, questionSec: 1 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ questions: '20', options: 5, questionSec: 6 })).toEqual({ questions: 20, options: 5, questionSec: 6 });
    expect(describeSettings(normalizeSettings({}))).toBe('15 words · 4 options · 10 s');
  });
});

describe('questions', () => {
  it('offers the synonym and the set number of traps from the entry', () => {
    const rng = seededRng(1);
    for (const n of [3, 4, 5]) {
      for (const e of WORDS) {
        const q = makeQuestion(e, n, rng);
        expect(q.word).toBe(e[0]);
        expect(q.options.length).toBe(n);
        expect(new Set(q.options).size).toBe(n);
        expect(q.options[q.answer]).toBe(e[1]);
        expect(q.kinds.filter((k) => k === 'synonym').length).toBe(1);
        for (const o of q.options) expect(e.slice(1)).toContain(o);
      }
    }
  });
  it('labels the traps and puts the synonym in every position', () => {
    const q = makeQuestion(['rapid', 'quick', 'slow', 'vapid', 'race', 'motor'], 5, seededRng(2));
    const kind = (w: string) => q.kinds[q.options.indexOf(w)];
    expect([kind('slow'), kind('vapid'), kind('race'), kind('motor')]).toEqual(['antonym', 'lookalike', 'related', 'related']);
    const rng = seededRng(3);
    expect(new Set(Array.from({ length: 80 }, () => makeQuestion(WORDS[0], 4, rng).answer)).size).toBe(4);
  });
  it('deals distinct words', () => {
    const s = createGame(normalizeSettings({ questions: 20 }), seededRng(4));
    expect(new Set(s.questions.map((q) => q.word)).size).toBe(20);
  });
});

describe('game', () => {
  it('scores answers, names the trap picked and counts timeouts', () => {
    let s = createGame(normalizeSettings({ questions: 10, questionSec: 10, options: 5 }), seededRng(5));
    expect(answer(s, 5, 1)).toBeNull();
    let r = answer(s, currentQuestion(s)!.answer, 2500)!;
    expect(r.record).toMatchObject({ correct: true, trap: null, speedBonus: 38 });
    const q = currentQuestion(r.state)!;
    const antonym = q.kinds.indexOf('antonym');
    r = answer(r.state, antonym, 1000)!;
    expect(r.record).toMatchObject({ correct: false, trap: 'antonym', speedBonus: 0 });
    r = answer(r.state, null, 10000)!;
    expect(r.record).toMatchObject({ given: null, trap: null });
    s = r.state;
    while (!isDone(s)) s = answer(s, currentQuestion(s)!.answer, 5000)!.state;
    expect(summarize(s)).toEqual({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 25, medianRtMs: 5000, traps: { antonym: 1, lookalike: 0, related: 0 } });
    expect(speedBonus(0, 6000)).toBe(50);
  });
});
