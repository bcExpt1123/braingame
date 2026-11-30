import { describe, expect, it } from 'vitest';
import type { SessionLog } from '../logging/types';
import { bestScores } from './bestScores';
import { buildScore } from './types';

const s = (id: string, gameId: string, status: SessionLog['status'], score?: number): SessionLog => ({
  id, gameId, status, startedAt: Number(id), settings: {}, events: [],
  summary: score == null ? undefined : { durationMs: 1, score },
});

describe('bestScores', () => {
  it('keeps finished scored sessions of one game, best first', () => {
    const list = [s('1', 'a', 'finished', 50), s('2', 'a', 'stopped', 999), s('3', 'b', 'finished', 80), s('4', 'a', 'finished', 70), s('5', 'a', 'finished')];
    expect(bestScores(list, 'a').map((x) => x.session.id)).toEqual(['4', '1']);
  });
});

describe('buildScore', () => {
  it('never goes below zero and applies the multiplier', () => {
    expect(buildScore([{ label: 'a', points: 100 }, { label: 'b', points: -300 }]).total).toBe(0);
    expect(buildScore([{ label: 'a', points: 100 }], { label: 'x', value: 1.25 }).total).toBe(125);
  });
});
