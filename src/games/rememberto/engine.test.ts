import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { formatClock, pauseClock, readClock, resumeClock, startClock } from './clock';
import {
  ACTION_KEYS,
  CARD_GRACE_MS,
  CARD_OCCASIONS,
  cardAt,
  createGame,
  GAP_MS,
  itemById,
  openClock,
  pressAction,
  QUIET_START_MS,
  reminderKinds,
  reminderText,
  resolve,
  sortCard,
  summarize,
  TIGHT_SPACING_MS,
  TIME_EARLY_MS,
  TIME_LATE_MS,
  type RtState,
} from './engine';
import { DEFAULT_SETTINGS, type RememberToSettings } from './settings';

const make = (over: Partial<RememberToSettings>, seed = 1) => createGame({ ...DEFAULT_SETTINGS, ...over }, seededRng(seed));
const firstOcc = (g: RtState, kind: 'card' | 'time') => g.occasions.find((o) => g.reminders[o.reminder].kind === kind)!;

describe('reminder schedule', () => {
  it('builds every setting combination with occasions in range, spaced and keyed apart', () => {
    for (const reminders of [1, 2, 3, 4])
      for (const type of ['card', 'time', 'mixed'] as const)
        for (const minutes of [2, 3, 4, 5])
          for (const speed of ['slow', 'normal', 'fast'] as const)
            for (let seed = 1; seed <= 4; seed++) {
              const g = make({ reminders, type, minutes, speed }, seed);
              expect(g.reminders).toHaveLength(reminders);
              expect(new Set(g.reminders.map((r) => r.key)).size).toBe(reminders);
              const cardRems = g.reminders.filter((r) => r.kind === 'card').length;
              expect(g.occasions).toHaveLength(cardRems * CARD_OCCASIONS + (reminders - cardRems));
              for (let i = 0; i < g.occasions.length; i++) {
                const o = g.occasions[i];
                expect(o.cueMs).toBeGreaterThanOrEqual(QUIET_START_MS);
                expect(o.closeMs).toBeLessThanOrEqual(g.durationMs);
                if (i) expect(o.cueMs - g.occasions[i - 1].cueMs).toBeGreaterThanOrEqual(TIGHT_SPACING_MS);
              }
            }
  });
  it('shows a card reminder’s item only at its occasions', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = make({ reminders: 3, type: 'card' }, seed);
      for (const r of g.reminders) {
        const shown = g.cards.filter((c) => c.item === r.item).map((c) => c.startMs);
        expect(shown).toEqual(g.occasions.filter((o) => o.reminder === r.id).map((o) => o.cueMs));
      }
      for (let i = 1; i < g.cards.length; i++) expect(g.cards[i].item).not.toBe(g.cards[i - 1].item);
    }
  });
  it('puts time reminders on quarter minutes with an early and late margin', () => {
    const g = make({ reminders: 2, type: 'time' }, 5);
    for (const o of g.occasions) {
      expect(o.cueMs % 15000).toBe(0);
      expect(o.cueMs - o.openMs).toBe(TIME_EARLY_MS);
      expect(o.closeMs - o.cueMs).toBe(TIME_LATE_MS);
    }
  });
  it('alternates kinds when mixed', () => {
    const k = reminderKinds(4, 'mixed', seededRng(2));
    expect(k.filter((x) => x === 'card')).toHaveLength(2);
    expect(k[0]).not.toBe(k[1]);
    expect(reminderKinds(3, 'time', seededRng(2))).toEqual(['time', 'time', 'time']);
  });
  it('words reminders plainly', () => {
    expect(reminderText({ id: 0, key: 'E', kind: 'time', atMs: 90000 })).toBe('At 1:30 on the clock, press E.');
    expect(reminderText({ id: 0, key: 'W', kind: 'card', item: 'boat' })).toBe('When you see the boat ⛵, press W.');
  });
});

describe('cards', () => {
  it('shows one card per slot with a blank gap', () => {
    const g = make({ speed: 'normal' });
    expect(cardAt(g, 0)?.index).toBe(0);
    expect(cardAt(g, g.slotMs - GAP_MS)).toBeNull();
    expect(cardAt(g, g.slotMs)?.index).toBe(1);
  });
  it('sorts each card once and closes unsorted ones as missed', () => {
    let g = make({});
    const kind = itemById(g.cards[0].item).kind;
    const r = sortCard(g, 100, kind);
    expect(r.result).toBe('right');
    expect(sortCard(r.state, 200, kind).result).toBe('none');
    expect(sortCard(g, 100, kind === 'animal' ? 'thing' : 'animal').result).toBe('wrong');
    g = resolve(r.state, g.slotMs * 3).state;
    expect(g.cards.slice(0, 3).map((c) => c.status)).toEqual(['right', 'missed', 'missed']);
  });
});

describe('on-time windows', () => {
  it('accepts a card reminder while its card shows and briefly after, not before', () => {
    const g = make({ reminders: 1, type: 'card' });
    const o = g.occasions[0];
    const key = g.reminders[0].key;
    expect(pressAction(g, o.cueMs - 1, key).result.kind).toBe('false');
    expect(pressAction(g, o.cueMs + 300, key).result.kind).toBe('on-time');
    expect(pressAction(g, o.cueMs + g.slotMs - GAP_MS + CARD_GRACE_MS, key).result.kind).toBe('on-time');
    expect(pressAction(g, o.closeMs + 1, key).result.kind).toBe('false');
  });
  it('accepts a time reminder from 5 s early to 10 s late', () => {
    const g = make({ reminders: 1, type: 'time' });
    const o = firstOcc(g, 'time');
    const key = g.reminders[0].key;
    expect(pressAction(g, o.cueMs - TIME_EARLY_MS - 1, key).result.kind).toBe('false');
    expect(pressAction(g, o.cueMs - TIME_EARLY_MS, key).result.kind).toBe('on-time');
    expect(pressAction(g, o.cueMs + TIME_LATE_MS, key).result.kind).toBe('on-time');
  });
  it('counts a repeat, the wrong key, or an unused key as a false alarm', () => {
    const g = make({ reminders: 1, type: 'time' });
    const o = g.occasions[0];
    const key = g.reminders[0].key;
    const once = pressAction(g, o.cueMs, key).state;
    const twice = pressAction(once, o.cueMs + 100, key);
    expect(twice.result.kind).toBe('false');
    const other = ACTION_KEYS.find((k) => k !== key)!;
    const wrong = pressAction(twice.state, o.cueMs + 200, other);
    expect(wrong.result).toEqual({ kind: 'false', reminder: null });
    expect(wrong.state.falseAlarms).toBe(2);
  });
  it('closes a window as missed once it has passed', () => {
    const g = make({ reminders: 2, type: 'mixed' });
    const o = g.occasions[0];
    expect(resolve(g, o.closeMs).state.occasions[0].status).toBe('pending');
    const r = resolve(g, o.closeMs + 1);
    expect(r.state.occasions[0].status).toBe('missed');
    expect(r.events.some((e) => e.kind === 'occasion_missed')).toBe(true);
  });
});

describe('pause handling', () => {
  it('freezes game time while paused and carries on after', () => {
    let c = startClock(1000);
    expect(readClock(c, 31000)).toBe(30000);
    c = pauseClock(c, 31000);
    expect(readClock(c, 91000)).toBe(30000);
    c = resumeClock(c, 91000);
    expect(readClock(c, 92000)).toBe(31000);
    expect(pauseClock(pauseClock(c, 95000), 99000).pausedAt).toBe(95000);
    expect(resumeClock(c, 99000)).toBe(c);
    expect(formatClock(90500)).toBe('1:30');
  });
  it('keeps a time reminder due by game time, so a pause cannot make it early or late', () => {
    const g = make({ reminders: 1, type: 'time' });
    const o = g.occasions[0];
    const key = g.reminders[0].key;
    // Paused for two minutes just before the time: wall time has gone well past the window, game time has not.
    let c = startClock(0);
    c = pauseClock(c, o.cueMs - 1000);
    c = resumeClock(c, o.cueMs - 1000 + 120000);
    const wall = o.cueMs + 120000;
    const t = readClock(c, wall);
    expect(t).toBe(o.cueMs);
    expect(resolve(g, t).state.occasions[0].status).toBe('pending');
    expect(pressAction(g, t, key).result.kind).toBe('on-time');
  });
});

describe('summary', () => {
  it('counts everything', () => {
    let g = make({ reminders: 1, type: 'time' });
    const o = g.occasions[0];
    g = pressAction(g, o.cueMs, g.reminders[0].key).state;
    g = pressAction(g, 1000, 'Q' === g.reminders[0].key ? 'W' : 'Q').state;
    g = sortCard(g, 10, itemById(g.cards[0].item).kind).state;
    g = openClock(openClock(g));
    g = resolve(g, g.durationMs).state;
    const s = summarize(g);
    expect(s).toMatchObject({ occasions: 1, onTime: 1, missed: 0, falseAlarms: 1, cardsRight: 1, cardsWrong: 0, clockOpens: 2 });
    expect(s.cardsMissed).toBe(g.cards.length - 1);
  });
});
