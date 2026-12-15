import {
  CHINESE_CHARS,
  CHINESE_SENTENCES,
  CHINESE_WORDS,
  ENGLISH_SENTENCES,
  ENGLISH_WORDS,
  JAPANESE_KANA,
  JAPANESE_SENTENCES,
  JAPANESE_WORDS,
} from './content';
import { kanaSegments } from './kana';
import type { Lang, Mode, TypingSettings } from './settings';
import type { Item, Segment } from './types';

export type { Item, Segment } from './types';

type Rand = () => number;

/** Items kept ready: the current one and the ones shown as "next". */
export const QUEUE_SIZE = 6;
/** Texts not picked again while they are this recent. */
const RECENT = 12;

// ---------- Items ----------

/** Plain text: every character is typed as itself. */
export function latinItem(text: string): Item {
  const segments: Segment[] = [...text].map((c) => ({ text: c, spellings: [c], hint: c, keys: 1 }));
  return { text, segments, keys: segments.length, caseless: false, hinted: false };
}

const CN_MARKS: Record<string, string[]> = { '，': [','], '。': ['.'], '？': ['?'], '！': ['!'], '、': [',', '\\'], '：': [':'], '；': [';'] };

/** Hanzi with their pinyin (one syllable per hanzi, punctuation has none). ü is typed v or u. */
export function chineseItem(hanzi: string, pinyin: string): Item {
  const syllables = pinyin.trim().split(/\s+/);
  let k = 0;
  const segments: Segment[] = [...hanzi].map((c) => {
    if (CN_MARKS[c]) return { text: c, spellings: [...CN_MARKS[c], c], hint: CN_MARKS[c][0], keys: 1 };
    const p = syllables[k++];
    if (p == null) throw new Error(`Missing pinyin for ${c} in ${hanzi}`);
    const typed = [...new Set([p.replace(/ü/g, 'v'), p.replace(/ü/g, 'u')])];
    return { text: c, spellings: [...typed, c], hint: p, keys: typed[0].length };
  });
  if (k !== syllables.length) throw new Error(`Extra pinyin in ${hanzi}`);
  return { text: hanzi, segments, keys: sumKeys(segments), caseless: true, hinted: true };
}

export function japaneseItem(kana: string, label?: string): Item {
  const segments = kanaSegments(kana);
  return { text: kana, label: label && label !== kana ? label : undefined, segments, keys: sumKeys(segments), caseless: true, hinted: true };
}

const sumKeys = (segs: Segment[]) => segs.reduce((n, s) => n + s.keys, 0);

const pairs = (block: string, sep: RegExp) =>
  block
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.search(/[ |]/);
      return [s.slice(0, i), s.slice(i + 1)] as const;
    });

export const CN_CHARS = pairs(CHINESE_CHARS, /\|/);
export const CN_WORDS = pairs(CHINESE_WORDS, /\|/);
export const CN_SENTENCES = pairs(CHINESE_SENTENCES, /\n/);
export const JA_WORDS = pairs(JAPANESE_WORDS, /\s+/);
export const JA_SENTENCES = pairs(JAPANESE_SENTENCES, /\n/);

const pick = <T>(list: readonly T[], rand: Rand): T => list[Math.floor(rand() * list.length)];
const int = (min: number, max: number, rand: Rand) => min + Math.floor(rand() * (max - min + 1));

/** A number as people write it: whole, decimal, negative, with thousands commas, a time or a percent. */
export function numberToken(rand: Rand): string {
  const r = rand();
  if (r < 0.35) return String(int(10, 99999, rand));
  if (r < 0.55) return `${int(0, 999, rand)}.${String(int(1, 99, rand)).padStart(2, '0')}`;
  if (r < 0.65) return `-${int(1, 999, rand)}`;
  if (r < 0.8) return int(1000, 999999, rand).toLocaleString('en-US');
  if (r < 0.92) return `${String(int(0, 23, rand)).padStart(2, '0')}:${String(int(0, 59, rand)).padStart(2, '0')}`;
  return `${int(1, 100, rand)}%`;
}

/** A run of 6–10 random digits, with no symbols or spaces. */
export function digitSequence(rand: Rand): string {
  return Array.from({ length: int(6, 10, rand) }, () => String(int(0, 9, rand))).join('');
}

/** One new item for a language and mode. */
export function makeItem(lang: Lang, mode: Mode, rand: Rand): Item {
  switch (lang) {
    case 'numbers':
      if (mode === 'keys') return latinItem(String(int(0, 9, rand)));
      if (mode === 'sequences') return latinItem(digitSequence(rand));
      if (mode === 'words') return latinItem(numberToken(rand));
      return latinItem(Array.from({ length: 6 }, () => numberToken(rand)).join(' '));
    case 'english':
      if (mode === 'keys') return latinItem(String.fromCharCode(97 + int(0, 25, rand)));
      if (mode === 'words') return latinItem(pick(ENGLISH_WORDS, rand));
      return latinItem(pick(ENGLISH_SENTENCES, rand));
    case 'chinese': {
      const [h, p] = pick(mode === 'keys' ? CN_CHARS : mode === 'words' ? CN_WORDS : CN_SENTENCES, rand);
      return chineseItem(h, p);
    }
    case 'japanese': {
      if (mode === 'keys') return japaneseItem(pick(JAPANESE_KANA, rand));
      const [kana, label] = pick(mode === 'words' ? JA_WORDS : JA_SENTENCES, rand);
      return japaneseItem(kana, label);
    }
  }
}

/** A new item whose text was not used recently (keys modes only avoid a straight repeat). */
function freshItem(lang: Lang, mode: Mode, recent: string[], rand: Rand): Item {
  const avoid = mode === 'keys' ? recent.slice(-1) : recent;
  let item = makeItem(lang, mode, rand);
  for (let tries = 0; tries < 20 && avoid.includes(item.text); tries++) item = makeItem(lang, mode, rand);
  return item;
}

// ---------- State ----------

/** Where the typist is inside the current item. */
export interface Cursor {
  seg: number;
  /** Keys typed toward the current segment, e.g. "sh" of "shi". */
  buf: string;
  /** Mistakes in the current item. */
  mistakes: number;
}

export interface Totals {
  /** Keystrokes of finished segments (hint lengths), for WPM and the score. */
  keys: number;
  /** Characters of finished segments, for characters per minute. */
  chars: number;
  /** Accepted key presses. */
  hits: number;
  /** Rejected key presses. */
  misses: number;
  items: number;
  /** Items finished with no mistake, and their keystrokes. */
  cleanItems: number;
  cleanKeys: number;
}

export interface TypingState {
  lang: Lang;
  mode: Mode;
  /** queue[0] is being typed. */
  queue: Item[];
  cursor: Cursor;
  totals: Totals;
  recent: string[];
  /** A race: the queue is a fixed list that is not refilled; it is finished when empty. */
  fixed?: boolean;
}

const EMPTY_TOTALS: Totals = { keys: 0, chars: 0, hits: 0, misses: 0, items: 0, cleanItems: 0, cleanKeys: 0 };
const START: Cursor = { seg: 0, buf: '', mistakes: 0 };

export function createGame(settings: Pick<TypingSettings, 'lang' | 'mode'>, rand: Rand = Math.random): TypingState {
  const queue: Item[] = [];
  const recent: string[] = [];
  while (queue.length < QUEUE_SIZE) {
    const item = freshItem(settings.lang, settings.mode, recent, rand);
    queue.push(item);
    recent.push(item.text);
  }
  return { lang: settings.lang, mode: settings.mode, queue, cursor: START, totals: EMPTY_TOTALS, recent: recent.slice(-RECENT) };
}

export const currentItem = (s: TypingState): Item | undefined => s.queue[0];

/** Every item of a race is typed. Never true outside a race. */
export const isFinished = (s: TypingState) => !!s.fixed && s.queue.length === 0;

/**
 * A race: `count` items dealt by `rand` (a seeded generator gives every player the same list),
 * typed in order and not refilled.
 */
export function createRace(settings: Pick<TypingSettings, 'lang' | 'mode'>, count: number, rand: Rand): TypingState {
  const queue: Item[] = [];
  const recent: string[] = [];
  for (let i = 0; i < count; i++) {
    const item = freshItem(settings.lang, settings.mode, recent, rand);
    queue.push(item);
    recent.push(item.text);
    if (recent.length > RECENT) recent.shift();
  }
  return { lang: settings.lang, mode: settings.mode, queue, cursor: START, totals: EMPTY_TOTALS, recent: [], fixed: true };
}

// ---------- Typing ----------

export interface ItemDone {
  item: Item;
  mistakes: number;
}

export interface TypeResult {
  state: TypingState;
  kind: 'hit' | 'miss' | 'ignored';
  /** Set when the key finished an item. */
  done?: ItemDone;
}

/** Full-width forms and curly quotes → plain ASCII, so any keyboard or IME matches. */
export function normalizeChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0);
  if (ch === '　' || ch === ' ') return ' ';
  if (ch === '‘' || ch === '’') return "'";
  if (ch === '“' || ch === '”') return '"';
  return ch;
}

function finishSegment(s: TypingState, rand: Rand): { state: TypingState; done?: ItemDone } {
  const item = s.queue[0];
  const seg = item.segments[s.cursor.seg];
  let totals: Totals = { ...s.totals, keys: s.totals.keys + seg.keys, chars: s.totals.chars + [...seg.text].length };
  if (s.cursor.seg + 1 < item.segments.length) {
    return { state: { ...s, totals, cursor: { ...s.cursor, seg: s.cursor.seg + 1, buf: '' } } };
  }
  const clean = s.cursor.mistakes === 0;
  totals = {
    ...totals,
    items: totals.items + 1,
    cleanItems: totals.cleanItems + (clean ? 1 : 0),
    cleanKeys: totals.cleanKeys + (clean ? item.keys : 0),
  };
  if (s.fixed) {
    return { state: { ...s, queue: s.queue.slice(1), cursor: START, totals }, done: { item, mistakes: s.cursor.mistakes } };
  }
  const next = freshItem(s.lang, s.mode, s.recent, rand);
  const state: TypingState = {
    ...s,
    queue: [...s.queue.slice(1), next],
    cursor: START,
    totals,
    recent: [...s.recent, next.text].slice(-RECENT),
  };
  return { state, done: { item, mistakes: s.cursor.mistakes } };
}

function step(s: TypingState, ch: string, rand: Rand, carry: boolean): TypeResult {
  const item = s.queue[0];
  const seg = item.segments[s.cursor.seg];
  const isLast = s.cursor.seg === item.segments.length - 1;
  const typed = s.cursor.buf + ch;
  const options = seg.spellings.filter((sp) => sp.startsWith(typed));
  if (options.length) {
    const hit: TypingState = { ...s, totals: { ...s.totals, hits: s.totals.hits + 1 } };
    // Complete when nothing longer could follow, e.g. "n" for ん waits to see whether "nn" comes.
    const complete = options.includes(typed) && (options.length === 1 || isLast);
    if (!complete) return { state: { ...hit, cursor: { ...hit.cursor, buf: typed } }, kind: 'hit' };
    const r = finishSegment(hit, rand);
    return { state: r.state, kind: 'hit', done: r.done };
  }
  // The keys so far already spell the segment ("n" for ん before a consonant): finish it, go on.
  if (carry && s.cursor.buf && seg.spellings.includes(s.cursor.buf)) {
    const r = finishSegment(s, rand);
    const next = step(r.state, ch, rand, false);
    return { ...next, done: r.done ?? next.done };
  }
  return {
    state: { ...s, cursor: { ...s.cursor, mistakes: s.cursor.mistakes + 1 }, totals: { ...s.totals, misses: s.totals.misses + 1 } },
    kind: 'miss',
  };
}

/** One typed character. Wrong keys are counted but not taken: fix it by typing the right one. */
export function typeChar(s: TypingState, raw: string, rand: Rand = Math.random): TypeResult {
  let ch = normalizeChar(raw);
  const item = s.queue[0];
  if (!item) return { state: s, kind: 'ignored' };
  if (item.caseless && /^[A-Z]$/.test(ch)) ch = ch.toLowerCase();
  if (ch === '\n' || ch === '\r' || ch === '\t') return { state: s, kind: 'ignored' };
  // A habit space between words or after a sentence is not a mistake.
  if (ch === ' ' && s.cursor.seg === 0 && s.cursor.buf === '' && item.segments[0].text !== ' ') return { state: s, kind: 'ignored' };
  return step(s, ch, rand, true);
}

/** Several characters (an IME commit or a fast burst); results in order. */
export function typeText(s: TypingState, text: string, rand: Rand = Math.random): { state: TypingState; results: TypeResult[] } {
  const results: TypeResult[] = [];
  let state = s;
  for (const ch of text) {
    const r = typeChar(state, ch, rand);
    results.push(r);
    state = r.state;
  }
  return { state, results };
}

/** Drops half-typed keys of the current segment (before an IME commit replaces them). */
export function clearBuffer(s: TypingState): TypingState {
  return s.cursor.buf ? { ...s, cursor: { ...s.cursor, buf: '' } } : s;
}

/** What is left to type of the current segment, following the spelling the typist has started. */
export function liveHint(seg: Segment, buf: string): { typed: string; rest: string } {
  if (!buf) return { typed: '', rest: seg.hint };
  const sp = seg.spellings.find((x) => x.startsWith(buf)) ?? seg.hint;
  return { typed: buf, rest: sp.slice(buf.length) };
}

// ---------- Rates ----------

export interface Rates {
  /** Words per minute: keystrokes ÷ 5 per minute. */
  wpm: number;
  /** Characters per minute (a hanzi or kana counts as one). */
  cpm: number;
  /** Accepted ÷ all key presses, in percent. */
  accuracy: number;
}

export function rates(t: Totals, elapsedMs: number): Rates {
  const min = Math.max(elapsedMs, 1000) / 60000;
  const presses = t.hits + t.misses;
  return {
    wpm: Math.round(t.keys / 5 / min),
    cpm: Math.round(t.chars / min),
    accuracy: presses ? Math.round((100 * t.hits) / presses) : 100,
  };
}
