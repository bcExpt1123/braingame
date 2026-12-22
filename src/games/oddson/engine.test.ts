import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, chance, COLORS, createGame, currentRound, GAP, gapFits, isDone, LIMIT_MS, makeRound, MAX_TOTAL, MIN_TOTAL, oddsText, pct, speedBonus, summarize } from './engine';
import { CLOSENESS, describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ display: 'bags', closeness: 'normal', rounds: 15 });
    expect(normalizeSettings({ display: 'dice', closeness: 'x', rounds: 9 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ display: 'mixed', closeness: 'hard', rounds: '20' })).toEqual({ display: 'mixed', closeness: 'hard', rounds: 20 });
    expect(describeSettings(normalizeSettings({}))).toBe('bags · normal · 15 rounds');
  });
});

describe('odds', () => {
  it('works out chances and gaps from exact fractions', () => {
    expect(chance({ hits: 3, total: 4 })).toBe(0.75);
    expect(pct({ hits: 2, total: 3 })).toBe(67);
    expect(oddsText({ hits: 2, total: 3 })).toBe('2/3');
    expect(gapFits({ hits: 1, total: 2 }, { hits: 3, total: 10 }, 'easy')).toBe(true); // 20 points
    expect(gapFits({ hits: 1, total: 2 }, { hits: 3, total: 5 }, 'normal')).toBe(true); // 10
    expect(gapFits({ hits: 1, total: 2 }, { hits: 3, total: 5 }, 'hard')).toBe(false);
  });
});

describe('makeRound', () => {
  it('builds two options with the target count and gap in range, and the answer is the better chance', () => {
    const rng = seededRng(6);
    for (const c of CLOSENESS) {
      for (const trap of [true, false]) {
        for (let i = 0; i < 60; i++) {
          const r = makeRound('bags', c.id, trap, rng);
          for (const o of r.options) {
            expect(o.items.length).toBe(o.total);
            expect(o.items.filter((x) => x === r.target).length).toBe(o.hits);
            expect(o.total).toBeGreaterThanOrEqual(MIN_TOTAL);
            expect(o.total).toBeLessThanOrEqual(MAX_TOTAL);
            expect(o.hits).toBeGreaterThan(0);
            expect(o.hits).toBeLessThan(o.total);
            expect(new Set(o.items).size).toBeLessThanOrEqual(3);
          }
          const [a, b] = r.options;
          expect(chance(r.options[r.answer])).toBeGreaterThan(chance(r.options[1 - r.answer]));
          const gap = Math.abs(chance(a) - chance(b)) * 100;
          expect(gap).toBeGreaterThanOrEqual(GAP[c.id][0] - 1e-9);
          expect(gap).toBeLessThanOrEqual(GAP[c.id][1] + 1e-9);
          expect(r.trap).toBe(trap);
          expect(r.trap).toBe(r.options[r.answer].hits <= r.options[1 - r.answer].hits);
        }
      }
    }
  });
  it('uses every color as a target and both sides for the answer', () => {
    const rng = seededRng(2);
    const targets = new Set<string>();
    let left = 0;
    for (let i = 0; i < 200; i++) {
      const r = makeRound('cards', 'normal', i % 2 === 0, rng);
      targets.add(r.target);
      if (r.answer === 0) left++;
    }
    expect(targets.size).toBe(COLORS.length);
    expect(left).toBeGreaterThan(70);
    expect(left).toBeLessThan(130);
  });
});

describe('game', () => {
  it('has half the rounds as traps and rotates displays when mixed', () => {
    const s = createGame(normalizeSettings({ display: 'mixed', rounds: 10 }), seededRng(4));
    expect(s.rounds.filter((r) => r.trap).length).toBe(5);
    expect(new Set(s.rounds.slice(0, 3).map((r) => r.display)).size).toBe(3);
    for (let i = 3; i < 10; i++) expect(s.rounds[i].display).toBe(s.rounds[i - 3].display);
  });
  it('scores picks, timeouts and traps', () => {
    let s = createGame(normalizeSettings({ rounds: 10 }), seededRng(5));
    expect(answer(s, 2, 10)).toBeNull();
    let r = answer(s, currentRound(s)!.answer, 2500)!;
    expect(r.record).toMatchObject({ correct: true, speedBonus: 38 });
    r = answer(r.state, 1 - currentRound(r.state)!.answer, 2000)!;
    expect(r.record.correct).toBe(false);
    r = answer(r.state, null, LIMIT_MS)!;
    s = r.state;
    while (!isDone(s)) s = answer(s, currentRound(s)!.answer, 5000)!.state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ answered: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, speedBonus: 38 + 7 * 25, medianRtMs: 5000, trapTotal: 5 });
    expect(speedBonus(0)).toBe(50);
    expect(speedBonus(LIMIT_MS)).toBe(0);
  });
});
