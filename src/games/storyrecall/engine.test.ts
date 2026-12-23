import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { checkTyped, dealStories, distractors, makeQuestions, makeSum, nearNumbers, normalizeAnswer, orderQuestion, storyText, summarize } from './engine';
import { DEFAULT_SETTINGS, QUESTIONS_FOR, normalizeSettings } from './settings';
import { buildStory, LENGTHS, PARTS_FOR, POOLS, shown, TEMPLATES } from './stories';

describe('stories', () => {
  it('builds every template at every length, with its values in the text', () => {
    for (const t of TEMPLATES)
      for (const len of LENGTHS)
        for (let seed = 1; seed <= 10; seed++) {
          const s = buildStory(t, len, seededRng(seed));
          expect(s.parts).toHaveLength(PARTS_FOR[len].length);
          const text = storyText(s);
          expect(text).not.toMatch(/undefined|NaN|\$\{/);
          for (const p of s.parts) for (const f of p.facts) expect(text).toContain(f.answer);
          // No value is used twice from the same pool.
          for (const vs of Object.values(s.used)) expect(new Set(vs).size).toBe(vs.length);
        }
  });

  it('changes names and numbers between games', () => {
    const a = storyText(buildStory(TEMPLATES[0], 'long', seededRng(1)));
    const b = storyText(buildStory(TEMPLATES[0], 'long', seededRng(2)));
    expect(a).not.toBe(b);
  });
});

describe('questions', () => {
  it('asks the length’s number of questions with four distinct options holding the answer', () => {
    for (const len of LENGTHS)
      for (let seed = 1; seed <= 15; seed++) {
        const rounds = dealStories(3, len, seededRng(seed));
        expect(new Set(rounds.map((r) => r.story.template)).size).toBe(3);
        for (const { questions } of rounds) {
          expect(questions).toHaveLength(QUESTIONS_FOR[len]);
          for (const q of questions) {
            expect(q.options).toContain(q.answer);
            expect(new Set(q.options).size).toBe(q.options.length);
            expect(q.options.length).toBeGreaterThanOrEqual(q.kind === 'order' ? 2 : 4);
          }
          expect(questions.some((q) => q.kind === 'order')).toBe(len !== 'short');
          expect(new Set(questions.map((q) => q.q)).size).toBe(questions.length);
        }
      }
  });

  it('spreads questions over kinds of detail', () => {
    const story = buildStory(TEMPLATES[1], 'long', seededRng(4));
    const kinds = new Set(makeQuestions(story, 'long', seededRng(4)).map((q) => q.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(4);
  });

  it('asks what came right after an event, in story order', () => {
    const story = buildStory(TEMPLATES[2], 'long', seededRng(3));
    const events = story.parts.map((p) => p.event).filter(Boolean) as string[];
    const q = orderQuestion(story, seededRng(5))!;
    const cue = q.q.match(/“(.*)”/)![1];
    expect(q.answer).toBe(events[events.indexOf(cue) + 1]);
    expect(q.options).not.toContain(cue);
    expect(q.pickOnly).toBe(true);
  });

  it('takes wrong options from the same story first, wrapped like the answer', () => {
    const story = buildStory(TEMPLATES[2], 'long', seededRng(6));
    const fact = story.parts[3].facts.find((f) => f.kind === 'who')!;
    const ds = distractors(fact, story, 3, seededRng(1));
    const others = story.used.name.filter((n) => n !== fact.answer);
    for (const o of others) expect(ds).toContain(o);
    const gift = story.parts[1].facts.find((f) => f.cat === 'gift')!;
    expect(shown(gift, 'kite')).toBe('a kite');
    expect(POOLS.gift).toContain(gift.answer);
  });

  it('offers numbers near a number', () => {
    const ns = nearNumbers(3, 3, seededRng(1));
    expect(ns).toHaveLength(3);
    for (const n of ns) expect(n).toBeGreaterThan(0);
    expect(ns).not.toContain(3);
  });
});

describe('typed answers', () => {
  it('normalizes words, articles, times and number words', () => {
    expect(normalizeAnswer('The Bakery')).toBe('bakery');
    expect(normalizeAnswer('7 o’clock')).toBe('7');
    expect(normalizeAnswer('seven')).toBe('7');
    expect(normalizeAnswer('by the fountain')).toBe('fountain');
  });

  it('accepts small typos in longer words, but not in numbers', () => {
    expect(checkTyped('seven', '7')).toBe(true);
    expect(checkTyped('7', '7 o’clock')).toBe(true);
    expect(checkTyped('8', '7')).toBe(false);
    expect(checkTyped('Carmn', 'Carmen')).toBe(true);
    expect(checkTyped('Ida', 'Ada')).toBe(false);
    expect(checkTyped('kite', 'kite')).toBe(true);
    expect(checkTyped('', 'kite')).toBe(false);
  });
});

describe('sums and summary', () => {
  it('makes easy sums with three options holding the answer', () => {
    for (let i = 0; i < 50; i++) {
      const s = makeSum(seededRng(i));
      expect(s.options).toContain(s.a + s.b);
      expect(new Set(s.options).size).toBe(3);
    }
  });

  it('counts right answers by kind', () => {
    const s = summarize([
      { kind: 'who', correct: true },
      { kind: 'who', correct: false },
      { kind: 'order', correct: true },
    ]);
    expect(s).toEqual({ right: 2, questions: 3, byKind: { who: { right: 1, of: 2 }, order: { right: 1, of: 1 } } });
  });
});

describe('settings', () => {
  it('falls back to defaults for unknown values', () => {
    expect(normalizeSettings({ length: 'huge', delayS: 10, answer: 'say', stories: 9 })).toEqual(DEFAULT_SETTINGS);
  });
});
