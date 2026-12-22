import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { CONVERSATIONS, LEVELS, conversationsFor } from './conversations';
import { answer, createGame, currentPosition, deal, positionAt, summarize, totalQuestions } from './engine';
import { normalizeSettings } from './settings';

describe('conversation content', () => {
  it('has enough conversations at every level for the longest game', () => {
    for (const level of LEVELS) expect(conversationsFor(level).length).toBeGreaterThanOrEqual(8);
    expect(conversationsFor('mixed')).toHaveLength(CONVERSATIONS.length);
  });

  it('is well formed', () => {
    const ids = new Set<string>();
    for (const c of CONVERSATIONS) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(c.lines.length).toBeGreaterThanOrEqual(4);
      expect(new Set(c.lines.map((l) => l.who))).toEqual(new Set([0, 1]));
      expect(c.questions).toHaveLength(3);
      for (const q of c.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.options.length).toBeLessThanOrEqual(4);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.why.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('conversation quiz engine', () => {
  it('shuffles options but keeps track of the right one', () => {
    const c = CONVERSATIONS[0];
    for (let seed = 0; seed < 20; seed++) {
      const d = deal(c, seededRng(seed));
      d.questions.forEach((q, i) => {
        expect(q.options[q.answer]).toBe(c.questions[i].options[0]);
        expect([...q.options].sort()).toEqual([...c.questions[i].options].sort());
      });
    }
  });

  it('deals distinct conversations of the chosen level', () => {
    const s = createGame(normalizeSettings({ level: 'hard', conversations: 8 }), seededRng(1));
    expect(s.conversations).toHaveLength(8);
    expect(new Set(s.conversations.map((c) => c.id)).size).toBe(8);
    expect(s.conversations.every((c) => c.level === 'hard')).toBe(true);
  });

  it('orders mixed games from easy to hard', () => {
    const s = createGame(normalizeSettings({ level: 'mixed', conversations: 8 }), seededRng(2));
    const rank = { easy: 0, medium: 1, hard: 2 };
    const levels = s.conversations.map((c) => rank[c.level]);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  it('walks through every question of every conversation', () => {
    const s = createGame(normalizeSettings({ conversations: 3 }), seededRng(3));
    expect(totalQuestions(s)).toBe(9);
    expect(positionAt(s, 0)).toEqual({ conversation: 0, question: 0 });
    expect(positionAt(s, 4)).toEqual({ conversation: 1, question: 1 });
    expect(positionAt(s, 9)).toBeNull();
  });

  it('scores answers by level and ends after the last question', () => {
    let s = createGame(normalizeSettings({ level: 'medium', conversations: 3 }), seededRng(4));
    for (let i = 0; i < 9; i++) {
      const pos = currentPosition(s)!;
      const q = s.conversations[pos.conversation].questions[pos.question];
      // Miss question 2 of conversation 2 only.
      const pick = i === 4 ? (q.answer + 1) % q.options.length : q.answer;
      const r = answer(s, pick, 1000 + i * 100);
      expect(r.answer?.correct).toBe(i !== 4);
      s = r.state;
    }
    expect(s.over).toBe(true);
    expect(answer(s, 0, 10).answer).toBeUndefined();
    const sum = summarize(s);
    expect(sum).toMatchObject({ questions: 9, correct: 8, accuracy: 89, points: 480, perfect: 2 });
  });

  it('ignores out-of-range options', () => {
    const s = createGame(normalizeSettings({}), seededRng(5));
    expect(answer(s, 9, 10).answer).toBeUndefined();
    expect(answer(s, -1, 10).answer).toBeUndefined();
  });

  it('normalizes bad settings', () => {
    expect(normalizeSettings({ level: 'expert', conversations: 4, show: 'video' })).toEqual(normalizeSettings({}));
  });
});
