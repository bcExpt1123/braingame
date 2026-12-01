import { describe, expect, it } from 'vitest';
import {
  backspace,
  clearEntry,
  createGame,
  entryText,
  isValidAnswer,
  lengthFor,
  maxHints,
  pickWord,
  placeTile,
  reshuffle,
  scramble,
  skip,
  summarize,
  takeHint,
  typeLetter,
  type AnagramState,
  type PlaceResult,
} from './engine';
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, POINTS_BY_LENGTH, SOLVED_PER_STEP } from './rules';
import { normalizeSettings } from './settings';
import { DICTIONARY, WORDS } from './words';

/** Deterministic RNG (mulberry32) so puzzles are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A state whose puzzle is a known word with known tiles. */
function withPuzzle(word: string, tiles: string, startLength = word.length): AnagramState {
  return { startLength, puzzle: { word, tiles: [...tiles] }, entry: [], hints: 0, wrongTries: 0, seen: [word], results: [] };
}

function typeWord(state: AnagramState, text: string, rng = seeded(9)) {
  let r: PlaceResult = { state, outcome: 'ignored' };
  for (const ch of text) r = typeLetter(r.state, ch, 1000, rng);
  return r;
}

describe('word list', () => {
  it('has lowercase words of the right length in every list, with no repeats', () => {
    const all: string[] = [];
    for (let len = MIN_WORD_LENGTH; len <= MAX_WORD_LENGTH; len++) {
      const list = WORDS[len];
      expect(list.length).toBeGreaterThanOrEqual(150);
      for (const w of list) {
        expect(w).toMatch(/^[a-z]+$/);
        expect(w.length, w).toBe(len);
      }
      all.push(...list);
    }
    expect(new Set(all).size).toBe(all.length);
    expect(DICTIONARY.size).toBe(all.length);
  });
});

describe('scramble', () => {
  it('keeps the letters and never shows an accepted word', () => {
    const rng = seeded(1);
    for (let len = MIN_WORD_LENGTH; len <= MAX_WORD_LENGTH; len++) {
      for (const word of WORDS[len].slice(0, 40)) {
        const tiles = scramble(word, rng);
        expect([...tiles].sort().join('')).toBe([...word].sort().join(''));
        expect(isValidAnswer(word, tiles.join(''))).toBe(false);
      }
    }
  });
});

describe('isValidAnswer', () => {
  it('accepts the word and other list words with the same letters', () => {
    expect(isValidAnswer('stop', 'stop')).toBe(true);
    expect(isValidAnswer('stop', 'pots')).toBe(true);
    expect(isValidAnswer('stop', 'tops')).toBe(true);
    expect(isValidAnswer('stop', 'spot')).toBe(true);
    expect(isValidAnswer('stop', 'opts')).toBe(false); // not in the list
    expect(isValidAnswer('stop', 'stoop')).toBe(false); // other letters
  });
});

describe('length ramp and word picking', () => {
  it('adds a letter every few solved words, up to the maximum', () => {
    expect(lengthFor(4, 0)).toBe(4);
    expect(lengthFor(4, SOLVED_PER_STEP - 1)).toBe(4);
    expect(lengthFor(4, SOLVED_PER_STEP)).toBe(5);
    expect(lengthFor(6, 100)).toBe(MAX_WORD_LENGTH);
  });
  it('does not repeat a word while fresh ones are left', () => {
    const rng = seeded(3);
    const seen: string[] = [];
    for (let i = 0; i < 100; i++) seen.push(pickWord(5, seen, rng));
    expect(new Set(seen).size).toBe(100);
  });
  it('starts at the chosen length', () => {
    const s = createGame(normalizeSettings({ startLength: 6 }), seeded(4));
    expect(s.puzzle.word).toHaveLength(6);
    expect(s.seen).toEqual([s.puzzle.word]);
  });
});

describe('placing letters', () => {
  it('solves the word when the last tile is placed and moves on', () => {
    const r = typeWord(withPuzzle('lamp', 'pmla'), 'lamp');
    expect(r.outcome).toBe('solved');
    expect(r.state.results).toEqual([{ word: 'lamp', answer: 'lamp', solved: true, hints: 0, wrongTries: 0, timeMs: 1000 }]);
    expect(r.state.puzzle.word).not.toBe('lamp');
    expect(r.state.entry).toEqual([]);
  });
  it('accepts another word with the same letters', () => {
    const r = typeWord(withPuzzle('stop', 'ostp'), 'pots');
    expect(r.outcome).toBe('solved');
    expect(r.state.results[0]).toMatchObject({ word: 'stop', answer: 'pots' });
  });
  it('counts a wrong full word and clears the entry', () => {
    const r = typeWord(withPuzzle('lamp', 'pmla'), 'palm'.split('').reverse().join(''));
    expect(r.outcome).toBe('wrong');
    expect(r.attempt).toBe('mlap');
    expect(r.state.wrongTries).toBe(1);
    expect(r.state.entry).toEqual([]);
    expect(r.state.puzzle.word).toBe('lamp');
  });
  it('ignores letters that are not free and tiles already used', () => {
    const s = withPuzzle('lamp', 'pmla');
    expect(typeLetter(s, 'z', 0).outcome).toBe('ignored');
    const one = typeLetter(s, 'l', 0).state;
    expect(typeLetter(one, 'l', 0).outcome).toBe('ignored');
    expect(placeTile(one, one.entry[0], 0).outcome).toBe('ignored');
    expect(placeTile(one, 99, 0).outcome).toBe('ignored');
  });
  it('handles repeated letters', () => {
    const r = typeWord(withPuzzle('noon', 'onon'), 'noon');
    expect(r.outcome).toBe('solved');
  });
  it('makes words longer after enough solves', () => {
    let s = withPuzzle('lamp', 'pmla', 4);
    s = { ...s, results: Array.from({ length: SOLVED_PER_STEP - 1 }, () => ({ word: 'xxxx', answer: 'xxxx', solved: true, hints: 0, wrongTries: 0, timeMs: 1 })) };
    const r = placeTile(typeWord(s, 'lam').state, 0, 0);
    expect(r.outcome).toBe('solved');
    expect(r.lengthUp).toBe(true);
    expect(r.state.puzzle.word).toHaveLength(5);
  });
});

describe('editing, hints, shuffle and skip', () => {
  it('backspace and clear never remove hinted letters', () => {
    let s = takeHint(withPuzzle('lamp', 'pmla'))!;
    expect(entryText(s)).toBe('l');
    s = typeLetter(s, 'm', 0).state;
    expect(entryText(s)).toBe('lm');
    expect(entryText(backspace(s))).toBe('l');
    expect(entryText(backspace(backspace(s)))).toBe('l');
    expect(entryText(clearEntry(s))).toBe('l');
  });
  it('reveals letters in order, up to all but the last', () => {
    let s: AnagramState | null = typeLetter(withPuzzle('lamp', 'pmla'), 'p', 0).state;
    for (let i = 1; i <= maxHints(s!); i++) {
      s = takeHint(s!);
      expect(entryText(s!)).toBe('lamp'.slice(0, i));
    }
    expect(s!.hints).toBe(3);
    expect(takeHint(s!)).toBeNull();
    const r = typeLetter(s!, 'p', 500);
    expect(r.outcome).toBe('solved');
    expect(r.state.results[0].hints).toBe(3);
  });
  it('a wrong word keeps the hinted letters', () => {
    const s = takeHint(withPuzzle('lamp', 'pmla'))!;
    const r = typeWord(s, 'pma');
    expect(r.outcome).toBe('wrong');
    expect(entryText(r.state)).toBe('l');
  });
  it('reshuffle keeps the same letters placed', () => {
    const s = typeWord(withPuzzle('planet', 'tenpla'), 'pla').state;
    const r = reshuffle(s, seeded(5));
    expect([...r.puzzle.tiles].sort()).toEqual([...s.puzzle.tiles].sort());
    expect(entryText(r)).toBe('pla');
  });
  it('skip records an unsolved word and shows a new one', () => {
    const s = takeHint(withPuzzle('lamp', 'pmla'))!;
    const r = skip(s, 4200, seeded(6));
    expect(r.result).toEqual({ word: 'lamp', answer: null, solved: false, hints: 1, wrongTries: 0, timeMs: 4200 });
    expect(r.state.puzzle.word).not.toBe('lamp');
    expect(r.state.puzzle.word).toHaveLength(4);
    expect(r.state.hints).toBe(0);
  });
});

describe('summarize', () => {
  it('adds up solved words, skips, hints and length points', () => {
    let s = withPuzzle('lamp', 'pmla');
    s = typeWord(s, 'mlap').state; // wrong
    s = takeHint(s)!;
    s = typeWord(s, 'amp').state; // solved, 1 hint, 1 wrong try
    s = skip(s, 3000, seeded(7)).state;
    s = takeHint(s)!; // hint on the word still on screen
    const sum = summarize(s, 60);
    expect(sum).toMatchObject({ solved: 1, skipped: 1, hints: 2, wrongTries: 1, longest: 4, meanSolveMs: 1000, perMinute: 1 });
    expect(sum.lengthPoints).toBe(POINTS_BY_LENGTH[4]);
  });
});
