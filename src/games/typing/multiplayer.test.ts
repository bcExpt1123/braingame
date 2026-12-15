import { describe, expect, it } from 'vitest';
import { isFinished, typeChar, typeText } from './engine';
import { createRaceState, describeRace, RACE_ITEMS, raceTotalKeys, readProgress, readRaceConfig } from './multiplayer';
import { LANGS, modesFor, normalizeSettings } from './settings';

const config = (seed: number, raw: object = {}) => ({ seed, settings: normalizeSettings(raw) });
const texts = (s: ReturnType<typeof createRaceState>) => s.queue.map((i) => i.text);

describe('typing race', () => {
  it('deals the same text to everyone on the same seed, in every language and mode', () => {
    for (const lang of LANGS) {
      for (const mode of modesFor(lang)) {
        const a = createRaceState(config(1234, { lang, mode }));
        const b = createRaceState(config(1234, { lang, mode }));
        expect(texts(a)).toEqual(texts(b));
        expect(a.queue).toHaveLength(RACE_ITEMS[mode]);
        expect(a.fixed).toBe(true);
      }
    }
    expect(texts(createRaceState(config(1)))).not.toEqual(texts(createRaceState(config(2))));
  });
  it('is finished when every item is typed, and then takes no more keys', () => {
    let s = createRaceState(config(7, { lang: 'english', mode: 'words' }));
    const total = raceTotalKeys(s);
    const all = s.queue.map((i) => i.text).join('');
    expect(isFinished(s)).toBe(false);
    s = typeText(s, all).state;
    expect(isFinished(s)).toBe(true);
    expect(s.totals.keys).toBe(total);
    expect(s.totals.items).toBe(RACE_ITEMS.words);
    expect(typeChar(s, 'a').kind).toBe('ignored');
  });
  it('counts race keys by the romaji spelling for Japanese', () => {
    const s = createRaceState(config(3, { lang: 'japanese', mode: 'words' }));
    expect(raceTotalKeys(s)).toBe(s.queue.reduce((n, i) => n + i.segments.reduce((m, seg) => m + seg.hint.length, 0), 0));
  });
  it('reads configs from the host without trusting them', () => {
    expect(readRaceConfig({ seed: -1, settings: { lang: 'japanese', mode: 'text' } })).toEqual({
      seed: 4294967295,
      settings: { lang: 'japanese', mode: 'text', durationSec: 60 },
    });
    expect(readRaceConfig('junk')).toEqual({ seed: 0, settings: normalizeSettings({}) });
    expect(readRaceConfig({ seed: 5, settings: { lang: 'english', mode: 'sequences' } }).settings.mode).toBe('words');
  });
  it('reads progress messages, clamping keys and only taking a finish at the full count', () => {
    expect(readProgress({ round: 2, keys: 50, errors: 3 }, 2, 120)).toEqual({ round: 2, keys: 50, errors: 3 });
    expect(readProgress({ round: 1, keys: 50, errors: 3 }, 2, 120)).toBeNull();
    expect(readProgress({ round: 2, keys: 'x', errors: 3 }, 2, 120)).toBeNull();
    expect(readProgress({ round: 2, keys: Infinity, errors: 0 }, 2, 120)).toBeNull();
    expect(readProgress({ round: 2, keys: 999, errors: -4 }, 2, 120)).toEqual({ round: 2, keys: 120, errors: 0 });
    // A claimed finish with keys missing is not a finish.
    expect(readProgress({ round: 2, keys: 60, errors: 0, finishedMs: 9000 }, 2, 120)).toEqual({ round: 2, keys: 60, errors: 0 });
    expect(readProgress({ round: 2, keys: 120, errors: 1, finishedMs: 30500 }, 2, 120)).toEqual({ round: 2, keys: 120, errors: 1, finishedMs: 30500 });
  });
  it('describes the race', () => {
    expect(describeRace(normalizeSettings({ lang: 'chinese', mode: 'text' }))).toBe('Chinese · 3 sentences');
    expect(describeRace(normalizeSettings({ lang: 'numbers', mode: 'sequences' }))).toBe('Numbers · 8 sequences');
  });
});
