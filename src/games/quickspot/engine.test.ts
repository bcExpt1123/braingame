import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, createGame, currentRound, GAP_MAX, GAP_MIN, isDone, makeRound, questionText, redeal, sameItem, scrollMs, summarize, VIEW_W } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ speed: 'x', length: 3, questions: 'all', rounds: 9 })).toEqual({ speed: 'normal', length: 'medium', questions: 'mixed', rounds: 12 });
    expect(normalizeSettings({ speed: 'fast', length: 'long', questions: 'count', rounds: 16 })).toEqual({ speed: 'fast', length: 'long', questions: 'count', rounds: 16 });
    expect(describeSettings(normalizeSettings({}))).toBe('normal · medium strip · mixed · 12 rounds');
  });
});

describe('makeRound', () => {
  it('lays out the strip with uneven gaps', () => {
    const r = makeRound(normalizeSettings({ length: 'long' }), 'seen', seededRng(1));
    expect(r.items).toHaveLength(30);
    for (let i = 1; i < r.items.length; i++) {
      const gap = r.items[i].x - r.items[i - 1].x;
      expect(gap).toBeGreaterThanOrEqual(GAP_MIN);
      expect(gap).toBeLessThanOrEqual(GAP_MAX);
      expect(Math.abs(r.items[i].y)).toBeLessThanOrEqual(15);
    }
    expect(scrollMs(r, normalizeSettings({ speed: 'slow' }))).toBe(Math.round(((VIEW_W + r.length + 60) / 240) * 1000));
  });
  it('asks seen-it questions with a fair answer and look-alike "no" probes', () => {
    let yes = 0;
    for (let seed = 0; seed < 60; seed++) {
      const r = makeRound(normalizeSettings({ length: ['short', 'medium', 'long'][seed % 3] }), 'seen', seededRng(seed));
      const q = r.question;
      if (q.kind !== 'seen') throw new Error('kind');
      const on = r.items.some((it) => sameItem(it, q.probe));
      expect(on).toBe(q.answer);
      if (q.answer) yes++;
      else expect(r.items.some((it) => it.shape === q.probe.shape || it.color === q.probe.color)).toBe(true);
      expect(new Set(r.items.map((it) => `${it.shape}${it.color}`)).size).toBeLessThanOrEqual(12);
    }
    expect(yes).toBeGreaterThan(15);
    expect(yes).toBeLessThan(45);
  });
  it('asks how-many questions with the exact count among four options', () => {
    for (let seed = 0; seed < 60; seed++) {
      const r = makeRound(normalizeSettings({ length: ['short', 'medium', 'long'][seed % 3] }), 'count', seededRng(seed));
      const q = r.question;
      if (q.kind !== 'count') throw new Error('kind');
      const n = r.items.filter((it) => (q.by === 'shape' ? it.shape : it.color) === q.value).length;
      expect(n).toBe(q.answer);
      expect(q.answer).toBeGreaterThanOrEqual(2);
      expect(q.options).toContain(q.answer);
      expect(q.options).toHaveLength(4);
      expect(q.options[0]).toBeGreaterThanOrEqual(0);
      expect(questionText(q)).toMatch(/^How many /);
    }
  });
});

describe('createGame and answer', () => {
  it('mixes question kinds half and half', () => {
    const g = createGame(normalizeSettings({ rounds: 12 }), seededRng(3));
    expect(g.rounds.filter((r) => r.question.kind === 'seen')).toHaveLength(6);
    expect(createGame(normalizeSettings({ questions: 'count' }), seededRng(3)).rounds.every((r) => r.question.kind === 'count')).toBe(true);
  });
  it('scores answers and ends after the rounds', () => {
    let s = createGame(normalizeSettings({ rounds: 8 }), seededRng(4));
    const r1 = answer(s, currentRound(s)!.question.answer, 1234.4)!;
    expect(r1.record).toMatchObject({ correct: true, rtMs: 1234 });
    const q2 = currentRound(r1.state)!.question;
    const wrong = q2.kind === 'seen' ? !q2.answer : q2.answer + 1;
    const r2 = answer(r1.state, wrong, 900)!;
    expect(r2.record.correct).toBe(false);
    const r3 = answer(r2.state, null, 10000)!;
    expect(r3.record.correct).toBe(false);
    s = r3.state;
    while (!isDone(s)) s = answer(s, currentRound(s)!.question.answer, 2000)!.state;
    expect(answer(s, true, 1)).toBeNull();
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 6, wrong: 1, timeouts: 1, accuracy: 75 });
    expect(sum.seenTotal + sum.countTotal).toBe(8);
  });

  it('deals a new strip with the same kind of question after a pause', () => {
    const s0 = createGame(normalizeSettings({ questions: 'mixed', rounds: 8 }), seededRng(5));
    const s1 = redeal(s0, seededRng(6));
    expect(currentRound(s1)).not.toEqual(currentRound(s0));
    expect(currentRound(s1)!.question.kind).toBe(currentRound(s0)!.question.kind);
    expect(s1.rounds.slice(1)).toEqual(s0.rounds.slice(1));
  });
});
