import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { buildTrials, makeOptions, other, respond, summarize, type Look } from './engine';
import { CONFLICT_RATES, describeSettings, normalizeSettings, TRIAL_COUNTS } from './settings';

describe('makeOptions', () => {
  it('has exactly one tile matching on the cue, one lure, and two that share nothing', () => {
    const rng = seededRng(4);
    for (let k = 0; k < 300; k++) {
      const card: Look = { color: k % 4, shape: (k >> 2) % 4 };
      const cue = k % 2 ? 'color' : 'shape';
      const { options, answer, lure } = makeOptions(card, cue, rng);
      expect(new Set(options.map((o) => `${o.color}-${o.shape}`)).size).toBe(4);
      options.forEach((o, i) => {
        const sameCue = o[cue] === card[cue];
        const sameOther = o[other(cue)] === card[other(cue)];
        expect(sameCue && sameOther).toBe(false);
        expect(sameCue).toBe(i === answer);
        expect(sameOther).toBe(i === lure);
      });
    }
  });
});

describe('buildTrials', () => {
  it('has the asked share of conflicts and balanced cues', () => {
    for (const trials of TRIAL_COUNTS)
      for (const conflictPct of CONFLICT_RATES) {
        const t = buildTrials({ trials, conflictPct, limitS: 3 }, seededRng(trials + conflictPct));
        expect(t).toHaveLength(trials);
        expect(t.filter((x) => x.conflict)).toHaveLength(Math.round((trials * conflictPct) / 100));
        expect(t.filter((x) => x.cue === 'color')).toHaveLength(trials / 2);
        for (const x of t) expect(x.printed === x.cue).toBe(!x.conflict);
        for (let i = 1; i < t.length; i++) expect(t[i].card).not.toEqual(t[i - 1].card);
      }
  });
});

describe('respond and summarize', () => {
  it('splits accuracy by conflict', () => {
    const t = buildTrials({ trials: 20, conflictPct: 50, limitS: 3 }, seededRng(2));
    const rs = t.map((x) => (x.conflict ? respond(x, x.lure, 900) : respond(x, x.answer, 500)));
    rs[0] = respond(t[0], null, null);
    const s = summarize(t, rs);
    expect(s.timeouts).toBe(1);
    expect(s.conflictAccuracy).toBe(t[0].conflict ? 0 : 0);
    expect(s.sameAccuracy).toBe(t[0].conflict ? 100 : 90);
    expect(s.lurePicks).toBe(t[0].conflict ? 9 : 10);
    expect(s.medianRtMs).toBe(500);
  });
  it('normalizes settings', () => {
    expect(normalizeSettings({ trials: 40, conflictPct: 75, limitS: 2 })).toEqual({ trials: 40, conflictPct: 75, limitS: 2 });
    expect(describeSettings(normalizeSettings({ conflictPct: 33 }))).toBe('30 cards · 50% conflict · 3 s');
  });
});
