import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, buildTrials, cardText, createGame, currentTrial, drawCard, matchPile, PILES, RULES, speedBonus, summarize, targetPile, type CardShiftState } from './engine';
import { describeSettings, normalizeSettings, REVERSAL_SHARE, SWITCH_RATES, TRIAL_COUNTS } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(null)).toEqual({ trials: 50, switchRate: 'medium', reversals: true });
    expect(normalizeSettings({ trials: 40, switchRate: 'always', reversals: 'yes' })).toEqual({ trials: 50, switchRate: 'medium', reversals: true });
    expect(normalizeSettings({ trials: '80', switchRate: 'high', reversals: false })).toEqual({ trials: 80, switchRate: 'high', reversals: false });
    expect(describeSettings(normalizeSettings({ trials: 30, switchRate: 'low' }))).toBe('30 cards · switches sometimes · reversals');
  });
});

describe('cards and piles', () => {
  it('has piles that differ in every way', () => {
    expect(PILES).toEqual([
      { shape: 0, color: 0, count: 1 },
      { shape: 1, color: 1, count: 2 },
      { shape: 2, color: 2, count: 3 },
      { shape: 3, color: 3, count: 4 },
    ]);
  });
  it('deals cards that point to a different pile under every rule, never the same card twice in a row', () => {
    const rng = seededRng(4);
    let prev = drawCard(undefined, rng);
    for (let i = 0; i < 500; i++) {
      const c = drawCard(prev, rng);
      expect(new Set(RULES.map((r) => matchPile(c, r))).size).toBe(3);
      expect(c.shape === prev.shape && c.color === prev.color && c.count === prev.count).toBe(false);
      prev = c;
    }
  });
  it('sends a reversed card to the opposite pile', () => {
    const c = { shape: 0, color: 2, count: 2 };
    expect([targetPile(c, 'shape', false), targetPile(c, 'color', false), targetPile(c, 'count', false)]).toEqual([0, 2, 1]);
    expect([targetPile(c, 'shape', true), targetPile(c, 'color', true), targetPile(c, 'count', true)]).toEqual([3, 1, 2]);
    expect(cardText(c)).toBe('2 green circles');
    expect(cardText({ shape: 3, color: 1, count: 1 })).toBe('1 orange diamond');
  });
});

describe('trials', () => {
  it('switches the cue on exactly the set share of cards, always to another rule', () => {
    for (const trials of TRIAL_COUNTS) {
      for (const rate of SWITCH_RATES) {
        const ts = buildTrials({ trials, switchRate: rate.id, reversals: false }, seededRng(trials + rate.share * 100));
        expect(ts).toHaveLength(trials);
        expect(ts[0].switched).toBe(false);
        expect(ts.filter((t) => t.switched)).toHaveLength(Math.round((trials - 1) * rate.share));
        ts.forEach((t, i) => {
          if (i > 0) expect(t.switched).toBe(t.rule !== ts[i - 1].rule);
        });
        expect(ts.some((t) => t.reversed)).toBe(false);
      }
    }
  });
  it('reverses a quarter of the cards (never the first) when reversals are on', () => {
    const ts = buildTrials({ trials: 80, switchRate: 'medium', reversals: true }, seededRng(9));
    expect(ts[0].reversed).toBe(false);
    expect(ts.filter((t) => t.reversed)).toHaveLength(80 * REVERSAL_SHARE);
  });
  it('uses all three rules over a game', () => {
    const ts = buildTrials({ trials: 50, switchRate: 'medium', reversals: true }, seededRng(2));
    expect(new Set(ts.map((t) => t.rule)).size).toBe(3);
  });
});

describe('answers', () => {
  const settings = normalizeSettings({ trials: 30 });
  /** Answers the current card right (or with the given pile). */
  const play = (s: CardShiftState, ok: boolean, rt = 600) => {
    const t = currentTrial(s)!;
    const right = targetPile(t.card, t.rule, t.reversed);
    return answer(s, ok ? right : (right + 1) % 4, rt).state;
  };

  it('scores the right pile with a speed bonus, and nothing for a wrong one or no answer', () => {
    let s = createGame(settings, seededRng(1));
    const t = currentTrial(s)!;
    const right = targetPile(t.card, t.rule, t.reversed);
    const r = answer(s, right, 500);
    expect(r.answer).toEqual({ pile: right, correct: true, rtMs: 500, bonus: 8 });
    s = r.state;
    expect(answer(s, (targetPile(currentTrial(s)!.card, currentTrial(s)!.rule, currentTrial(s)!.reversed) + 2) % 4, 400).answer).toMatchObject({ correct: false, bonus: 0 });
    expect(answer(s, null, null).answer).toEqual({ pile: null, correct: false, rtMs: null, bonus: 0 });
    expect(answer(s, 7, 100).answer).toBeUndefined();
  });
  it('gives a speed bonus of 10 falling to 0 at 2.5 s', () => {
    expect([0, 500, 1000, 1250, 2500, 3000].map(speedBonus)).toEqual([10, 8, 6, 5, 0, 0]);
  });
  it('stops at the end of the deck', () => {
    let s = createGame(settings, seededRng(3));
    for (let i = 0; i < 30; i++) s = play(s, true);
    expect(currentTrial(s)).toBeUndefined();
    expect(answer(s, 0, 100).answer).toBeUndefined();
  });
  it('sums accuracy, switch cost and reversals', () => {
    let s = createGame(normalizeSettings({ trials: 80, switchRate: 'medium', reversals: true }), seededRng(5));
    // Right on everything, slower after a switch; reversed cards wrong by matching (forgetting to reverse).
    for (let i = 0; i < 80; i++) {
      const t = currentTrial(s)!;
      if (t.reversed) s = answer(s, matchPile(t.card, t.rule), 700).state;
      else s = answer(s, targetPile(t.card, t.rule, false), t.switched ? 900 : 600).state;
    }
    const sum = summarize(s);
    expect(sum.sorted).toBe(80);
    expect(sum.correct).toBe(60);
    expect(sum.wrong).toBe(20);
    expect(sum.missed).toBe(0);
    expect(sum.accuracy).toBe(75);
    expect(sum.reversedAccuracy).toBe(0);
    expect(sum.normalAccuracy).toBe(100);
    expect(sum.forgotReverse).toBe(20);
    expect(sum.switchCostMs).toBe(300);
    expect(sum.speedBonus).toBe(s.answers.reduce((a, x) => a + x.bonus, 0));
  });
  it('has no switch cost or reversal numbers without the data', () => {
    const sum = summarize(createGame(settings, seededRng(6)));
    expect(sum).toMatchObject({ sorted: 0, accuracy: 0, switchCostMs: null, reversedAccuracy: null, switchAccuracy: null });
  });
});
