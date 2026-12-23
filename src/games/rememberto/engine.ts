import { seededRng, shuffle, type Rng } from '../../core/utils/random';
import type { CardSpeed, RememberToSettings } from './settings';

/*
 * A steady stream of cards, one per fixed slot: sort each as an animal or a thing. Before the run
 * the player is given 1–4 reminders, each tied to its own action key: "when you see the boat,
 * press W" (a card reminder, with two occasions) or "at 1:30 on the clock, press E" (a time
 * reminder, one occasion). Nothing on screen reminds them. All functions are pure and take game
 * time (ms since the run started, pauses excluded).
 */

export type Kind = 'animal' | 'thing';
export interface Item {
  id: string;
  emoji: string;
  name: string;
  kind: Kind;
}

export const ITEMS: readonly Item[] = [
  { id: 'cat', emoji: '🐱', name: 'cat', kind: 'animal' },
  { id: 'dog', emoji: '🐶', name: 'dog', kind: 'animal' },
  { id: 'fish', emoji: '🐟', name: 'fish', kind: 'animal' },
  { id: 'bird', emoji: '🐦', name: 'bird', kind: 'animal' },
  { id: 'frog', emoji: '🐸', name: 'frog', kind: 'animal' },
  { id: 'rabbit', emoji: '🐰', name: 'rabbit', kind: 'animal' },
  { id: 'horse', emoji: '🐴', name: 'horse', kind: 'animal' },
  { id: 'bee', emoji: '🐝', name: 'bee', kind: 'animal' },
  { id: 'car', emoji: '🚗', name: 'car', kind: 'thing' },
  { id: 'boat', emoji: '⛵', name: 'boat', kind: 'thing' },
  { id: 'key', emoji: '🔑', name: 'key', kind: 'thing' },
  { id: 'cup', emoji: '☕', name: 'cup', kind: 'thing' },
  { id: 'lamp', emoji: '💡', name: 'lamp', kind: 'thing' },
  { id: 'chair', emoji: '🪑', name: 'chair', kind: 'thing' },
  { id: 'plane', emoji: '✈️', name: 'plane', kind: 'thing' },
  { id: 'hat', emoji: '🎩', name: 'hat', kind: 'thing' },
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;

/** The four action keys. All four always have buttons, so the buttons give nothing away. */
export const ACTION_KEYS = ['Q', 'W', 'E', 'R'] as const;
export type ActionKey = (typeof ACTION_KEYS)[number];

/** One card slot: the card shows for SLOT − GAP, then a short blank. */
export const SLOT_MS: Record<CardSpeed, number> = { slow: 3000, normal: 2200, fast: 1600 };
export const GAP_MS = 250;
/** No occasion falls in the first stretch, so the reminders have to be held a while. */
export const QUIET_START_MS = 20000;
/** Nor in the last few seconds, so each can still be acted on. */
export const QUIET_END_MS = 12000;
/** A card reminder can be acted on while its card shows and for this long after. */
export const CARD_GRACE_MS = 1500;
/** A time reminder counts from this long before its time to this long after. */
export const TIME_EARLY_MS = 5000;
export const TIME_LATE_MS = 10000;
/** Occasions are spread this far apart when the round has room… */
export const MIN_SPACING_MS = 15000;
/** …and never closer than this, which keeps a card occasion's window clear of the next. */
export const TIGHT_SPACING_MS = 6000;
/** Card reminders come up this many times. */
export const CARD_OCCASIONS = 2;

export interface Reminder {
  id: number;
  key: ActionKey;
  kind: 'card' | 'time';
  /** Card reminders: the item to watch for. */
  item?: string;
  /** Time reminders: the clock time to act at. */
  atMs?: number;
}

export type OccasionStatus = 'pending' | 'done' | 'missed';
export interface Occasion {
  id: number;
  reminder: number;
  /** When the cue happens: the card's onset or the clock time. */
  cueMs: number;
  openMs: number;
  closeMs: number;
  status: OccasionStatus;
  pressMs: number | null;
}

export type SortStatus = 'pending' | 'right' | 'wrong' | 'missed';
export interface Card {
  index: number;
  item: string;
  startMs: number;
  status: SortStatus;
}

export interface RtState {
  durationMs: number;
  slotMs: number;
  cards: Card[];
  reminders: Reminder[];
  occasions: Occasion[];
  falseAlarms: number;
  clockOpens: number;
}

/** Which kinds the reminders are, in order. Mixed alternates, starting with a random one. */
export function reminderKinds(count: number, type: RememberToSettings['type'], rng: Rng): ('card' | 'time')[] {
  if (type !== 'mixed') return Array(count).fill(type);
  const first = rng() < 0.5 ? 'card' : 'time';
  return Array.from({ length: count }, (_, i) => ((i % 2 === 0) === (first === 'card') ? 'card' : 'time'));
}

/** How far apart occasions sit: the full spacing when it fits, tighter for many reminders in a short round. */
export function spacingFor(settings: RememberToSettings, kinds: ('card' | 'time')[]): number {
  const total = kinds.reduce((n, k) => n + (k === 'card' ? CARD_OCCASIONS : 1), 0);
  const span = settings.minutes * 60000 - QUIET_START_MS - QUIET_END_MS;
  return Math.max(TIGHT_SPACING_MS, Math.min(MIN_SPACING_MS, Math.floor(span / (2 * total))));
}

/** Picks `count` times from `candidates`, each at least `spacing` from the others and from `taken`. */
function spacedPick(candidates: number[], count: number, taken: number[], spacing: number, rng: Rng): number[] | null {
  const out: number[] = [];
  for (const c of shuffle(candidates, rng)) {
    if ([...taken, ...out].every((t) => Math.abs(t - c) >= spacing)) out.push(c);
    if (out.length === count) return out.sort((a, b) => a - b);
  }
  return null;
}

export function createGame(settings: RememberToSettings, rng: Rng = seededRng(Date.now())): RtState {
  for (let attempt = 0; ; attempt++) {
    const g = tryCreate(settings, rng);
    if (g) return g;
    if (attempt > 200) throw new Error('Could not schedule reminders');
  }
}

function tryCreate(settings: RememberToSettings, rng: Rng): RtState | null {
  const durationMs = settings.minutes * 60000;
  const slotMs = SLOT_MS[settings.speed];
  const slots = Math.floor(durationMs / slotMs);
  const kinds = reminderKinds(settings.reminders, settings.type, rng);
  const spacing = spacingFor(settings, kinds);
  const keys = shuffle([...ACTION_KEYS], rng);
  const targets = shuffle(ITEMS.map((i) => i.id), rng);
  const reminders: Reminder[] = [];
  const occasions: Omit<Occasion, 'id'>[] = [];
  const taken: number[] = [];
  const targetSlots = new Map<number, string>();
  const slotTimes = Array.from({ length: slots }, (_, i) => i * slotMs).filter((t) => t >= QUIET_START_MS && t + CARD_GRACE_MS <= durationMs - QUIET_END_MS);
  // Time reminders sit on whole quarter minutes, which read cleanly on the clock.
  const quarterTimes: number[] = [];
  for (let t = 30000; t + TIME_LATE_MS <= durationMs - 2000; t += 15000) quarterTimes.push(t);

  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] === 'card') {
      const item = targets.pop()!;
      const picked = spacedPick(slotTimes, CARD_OCCASIONS, taken, spacing, rng);
      if (!picked) return null;
      reminders.push({ id: i, key: keys[i], kind: 'card', item });
      for (const t of picked) {
        taken.push(t);
        targetSlots.set(t / slotMs, item);
        occasions.push({ reminder: i, cueMs: t, openMs: t, closeMs: t + slotMs - GAP_MS + CARD_GRACE_MS, status: 'pending', pressMs: null });
      }
    } else {
      const picked = spacedPick(quarterTimes, 1, taken, spacing, rng);
      if (!picked) return null;
      const at = picked[0];
      taken.push(at);
      reminders.push({ id: i, key: keys[i], kind: 'time', atMs: at });
      occasions.push({ reminder: i, cueMs: at, openMs: at - TIME_EARLY_MS, closeMs: at + TIME_LATE_MS, status: 'pending', pressMs: null });
    }
  }

  // Everything else is a stream of ordinary cards: never a target item, never the same item twice running.
  const targetIds = new Set(reminders.flatMap((r) => (r.item ? [r.item] : [])));
  const pool = ITEMS.filter((it) => !targetIds.has(it.id)).map((it) => it.id);
  const cards: Card[] = [];
  for (let i = 0; i < slots; i++) {
    let item = targetSlots.get(i);
    if (!item) {
      const prev = cards[i - 1]?.item;
      const choices = pool.filter((p) => p !== prev);
      item = choices[Math.floor(rng() * choices.length)];
    }
    cards.push({ index: i, item, startMs: i * slotMs, status: 'pending' });
  }
  occasions.sort((a, b) => a.cueMs - b.cueMs);
  return { durationMs, slotMs, cards, reminders, occasions: occasions.map((o, id) => ({ ...o, id })), falseAlarms: 0, clockOpens: 0 };
}

/** The card on screen at game time t (the blank between cards shows none). */
export function cardAt(state: RtState, t: number): Card | null {
  const i = Math.floor(t / state.slotMs);
  const card = state.cards[i];
  if (!card || t - card.startMs >= state.slotMs - GAP_MS) return null;
  return card;
}

export type SortResult = 'right' | 'wrong' | 'none';

/** Sorts the card showing at t, once. */
export function sortCard(state: RtState, t: number, kind: Kind): { state: RtState; result: SortResult; card: Card | null } {
  const card = cardAt(state, t);
  if (!card || card.status !== 'pending') return { state, result: 'none', card };
  const result: SortResult = itemById(card.item).kind === kind ? 'right' : 'wrong';
  const cards = state.cards.slice();
  cards[card.index] = { ...card, status: result };
  return { state: { ...state, cards }, result, card: cards[card.index] };
}

export type ActionResult = { kind: 'on-time'; occasion: Occasion; reminder: Reminder } | { kind: 'false'; reminder: Reminder | null };

/**
 * An action key press: on time if one of that key's occasions is open and not yet done;
 * otherwise (wrong time, unused key, or a repeat) a false alarm.
 */
export function pressAction(state: RtState, t: number, key: ActionKey): { state: RtState; result: ActionResult } {
  const reminder = state.reminders.find((r) => r.key === key) ?? null;
  const occ = reminder ? state.occasions.find((o) => o.reminder === reminder.id && o.status === 'pending' && t >= o.openMs && t <= o.closeMs) : undefined;
  if (!reminder || !occ) return { state: { ...state, falseAlarms: state.falseAlarms + 1 }, result: { kind: 'false', reminder } };
  const occasion: Occasion = { ...occ, status: 'done', pressMs: Math.round(t) };
  const occasions = state.occasions.map((o) => (o.id === occ.id ? occasion : o));
  return { state: { ...state, occasions }, result: { kind: 'on-time', occasion, reminder } };
}

export const openClock = (state: RtState): RtState => ({ ...state, clockOpens: state.clockOpens + 1 });

export type ResolveEvent = { kind: 'occasion_missed'; occasion: Occasion; reminder: Reminder } | { kind: 'card_missed'; card: Card };

/** Closes occasions whose window has passed and cards whose time is up, by game time t. */
export function resolve(state: RtState, t: number): { state: RtState; events: ResolveEvent[] } {
  const events: ResolveEvent[] = [];
  let occasions = state.occasions;
  let cards = state.cards;
  state.occasions.forEach((o, i) => {
    if (o.status === 'pending' && t > o.closeMs) {
      if (occasions === state.occasions) occasions = occasions.slice();
      occasions[i] = { ...o, status: 'missed' };
      events.push({ kind: 'occasion_missed', occasion: occasions[i], reminder: state.reminders[o.reminder] });
    }
  });
  for (let i = 0; i < state.cards.length; i++) {
    const c = state.cards[i];
    if (c.startMs + state.slotMs - GAP_MS > t) break;
    if (c.status === 'pending') {
      if (cards === state.cards) cards = cards.slice();
      cards[i] = { ...c, status: 'missed' };
      events.push({ kind: 'card_missed', card: cards[i] });
    }
  }
  return events.length ? { state: { ...state, occasions, cards }, events } : { state, events };
}

export const isOver = (state: RtState, t: number) => t >= state.durationMs;

/** The text the player is given for a reminder. */
export function reminderText(r: Reminder): string {
  if (r.kind === 'card') {
    const it = itemById(r.item!);
    return `When you see the ${it.name} ${it.emoji}, press ${r.key}.`;
  }
  const s = Math.round(r.atMs! / 1000);
  return `At ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} on the clock, press ${r.key}.`;
}

export interface Summary {
  occasions: number;
  onTime: number;
  missed: number;
  falseAlarms: number;
  cardsRight: number;
  cardsWrong: number;
  cardsMissed: number;
  clockOpens: number;
}

export function summarize(state: RtState): Summary {
  return {
    occasions: state.occasions.length,
    onTime: state.occasions.filter((o) => o.status === 'done').length,
    missed: state.occasions.filter((o) => o.status === 'missed').length,
    falseAlarms: state.falseAlarms,
    cardsRight: state.cards.filter((c) => c.status === 'right').length,
    cardsWrong: state.cards.filter((c) => c.status === 'wrong').length,
    cardsMissed: state.cards.filter((c) => c.status === 'missed').length,
    clockOpens: state.clockOpens,
  };
}
