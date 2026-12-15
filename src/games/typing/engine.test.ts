import { describe, expect, it } from 'vitest';
import { ENGLISH_SENTENCES, ENGLISH_WORDS, JAPANESE_KANA } from './content';
import {
  CN_CHARS,
  CN_SENTENCES,
  CN_WORDS,
  JA_SENTENCES,
  JA_WORDS,
  QUEUE_SIZE,
  chineseItem,
  clearBuffer,
  createGame,
  digitSequence,
  japaneseItem,
  latinItem,
  liveHint,
  makeItem,
  numberToken,
  rates,
  typeChar,
  typeText,
  type Item,
  type TypingState,
} from './engine';
import { kanaSegments, kanaUnits, toHiragana } from './kana';
import { LANGS, modesFor, normalizeSettings } from './settings';

/** A seeded generator so runs repeat. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A game whose current item is `item`. */
function withItem(item: Item, lang: TypingState['lang'] = 'japanese'): TypingState {
  const s = createGame({ lang, mode: 'words' }, seeded(1));
  return { ...s, queue: [item, ...s.queue.slice(1)] };
}

/** Types `keys` into one item; true when it is finished with no miss. */
function typesClean(item: Item, keys: string): boolean {
  const { results } = typeText(withItem(item), keys, seeded(2));
  return results.every((r) => r.kind === 'hit') && results[results.length - 1].done?.item === item;
}

const hints = (kana: string) => kanaSegments(kana).map((s) => s.hint);

describe('kana', () => {
  it('splits kana into typing units and reads katakana as hiragana', () => {
    expect(kanaUnits('きょうはしゃしん')).toEqual(['きょ', 'う', 'は', 'しゃ', 'し', 'ん']);
    expect(kanaUnits('パーティー')).toEqual(['パ', 'ー', 'ティ', 'ー']);
    expect(toHiragana('カタカナー')).toBe('かたかなー');
  });
  it('joins っ to the next kana and picks n or nn for ん', () => {
    expect(hints('がっこう')).toEqual(['ga', 'kko', 'u']);
    expect(hints('ちょっと')).toEqual(['cho', 'tto']);
    expect(hints('しんぶん')).toEqual(['shi', 'n', 'bu', 'nn']);
    expect(hints('きんようび')).toEqual(['ki', 'nn', 'yo', 'u', 'bi']);
    expect(hints('こんにちは')).toEqual(['ko', 'nn', 'ni', 'chi', 'ha']);
    expect(hints('コーヒー')).toEqual(['ko', '-', 'hi', '-']);
  });
  it('takes the usual alternative spellings', () => {
    const word = (kana: string) => japaneseItem(kana);
    expect(typesClean(word('しゃしん'), 'shashinn')).toBe(true);
    expect(typesClean(word('しゃしん'), 'syasinn')).toBe(true);
    expect(typesClean(word('しゃしん'), 'sixyasixn')).toBe(true);
    expect(typesClean(word('つくえ'), 'tukue')).toBe(true);
    expect(typesClean(word('ちず'), 'tizu')).toBe(true);
    expect(typesClean(word('ふじ'), 'huzi')).toBe(true);
    expect(typesClean(word('じゃま'), 'jyama')).toBe(true);
    expect(typesClean(word('じゃま'), 'zyama')).toBe(true);
    expect(typesClean(word('きって'), 'kitte')).toBe(true);
    expect(typesClean(word('きって'), 'kixtute')).toBe(true);
    expect(typesClean(word('まっちゃ'), 'maccha')).toBe(true);
    expect(typesClean(word('まっちゃ'), 'matcha')).toBe(true);
    expect(typesClean(word('ファイル'), 'fairu')).toBe(true);
  });
  it('handles ん with n, nn, n\' and before vowels', () => {
    const word = (kana: string) => japaneseItem(kana);
    expect(typesClean(word('ほんだな'), 'hondana')).toBe(true);
    expect(typesClean(word('ほんだな'), 'honndana')).toBe(true);
    expect(typesClean(word('きんえん'), "kin'enn")).toBe(true);
    expect(typesClean(word('きんえん'), 'kinnenn')).toBe(true);
    // A single n before a vowel would be な-row: the vowel is a miss.
    const r = typeText(withItem(word('きんえん')), 'kine', seeded(3)).results;
    expect(r.map((x) => x.kind)).toEqual(['hit', 'hit', 'hit', 'miss']);
    // At the end a single n is not enough.
    const end = typeText(withItem(word('ほん')), 'hon', seeded(3));
    expect(end.results.some((x) => x.done)).toBe(false);
    expect(typeChar(end.state, 'n').done).toBeDefined();
  });
  it('accepts kana typed with an IME', () => {
    expect(typesClean(japaneseItem('がっこう'), 'がっこう')).toBe(true);
    expect(typesClean(japaneseItem('コーヒー'), 'コーヒー')).toBe(true);
    expect(typesClean(japaneseItem('コーヒー'), 'こーひー')).toBe(true);
  });
  it('can type every Japanese item by its hints', () => {
    const all = [...JAPANESE_KANA.map((k) => japaneseItem(k)), ...JA_WORDS.map(([k, l]) => japaneseItem(k, l)), ...JA_SENTENCES.map(([k, l]) => japaneseItem(k, l))];
    for (const item of all) {
      expect(item.segments.every((s) => /^[\x21-\x7e]+$/.test(s.hint)), item.text).toBe(true);
      expect(typesClean(item, item.segments.map((s) => s.hint).join('')), item.text).toBe(true);
    }
  });
});

describe('chinese', () => {
  it('lines up one pinyin syllable per hanzi in every list', () => {
    for (const [h, p] of [...CN_CHARS, ...CN_WORDS, ...CN_SENTENCES]) {
      const item = chineseItem(h, p);
      expect(item.segments.length).toBe([...h].length);
      expect(item.segments.every((s) => /^[a-zü,.?!]+$/.test(s.hint)), h).toBe(true);
    }
  });
  it('takes pinyin in either case, v or u for ü, punctuation, or the characters', () => {
    const item = chineseItem('我喜欢喝绿茶。', 'wo xi huan he lü cha');
    expect(typesClean(item, 'woxihuanhelvcha.')).toBe(true);
    expect(typesClean(item, 'WoXiHuanHeLuCha.')).toBe(true);
    expect(typesClean(item, '我喜欢喝绿茶。')).toBe(true);
    expect(item.segments[4].hint).toBe('lü');
    expect(item.keys).toBe('woxihuanhelvcha.'.length);
  });
  it('rejects a bad pinyin list', () => {
    expect(() => chineseItem('中国', 'zhong')).toThrow();
    expect(() => chineseItem('中', 'zhong guo')).toThrow();
  });
});

describe('typing', () => {
  it('needs the exact case and punctuation for English', () => {
    const item = latinItem('Hi, you.');
    expect(typesClean(item, 'Hi, you.')).toBe(true);
    const r = typeText(withItem(item, 'english'), 'hi', seeded(1));
    expect(r.results.map((x) => x.kind)).toEqual(['miss', 'miss']);
    expect(r.state.cursor).toEqual({ seg: 0, buf: '', mistakes: 2 });
  });
  it('treats curly quotes and full-width forms as plain keys', () => {
    expect(typesClean(latinItem("it's"), 'it\u2019s')).toBe(true);
    expect(typesClean(latinItem('42'), '\uff14\uff12')).toBe(true);
  });
  it('ignores a space before an item but not inside one', () => {
    const s = withItem(latinItem('ab'), 'english');
    expect(typeChar(s, ' ').kind).toBe('ignored');
    const a = typeChar(s, 'a').state;
    expect(typeChar(a, ' ').kind).toBe('miss');
  });
  it('moves the queue on, counting keys, characters and clean items', () => {
    const rand = seeded(7);
    let s = createGame({ lang: 'english', mode: 'words' }, rand);
    const first = s.queue[0];
    const second = s.queue[1];
    s = typeText(s, first.text, rand).state;
    expect(s.queue[0]).toBe(second);
    expect(s.queue).toHaveLength(QUEUE_SIZE);
    expect(s.totals).toMatchObject({ keys: first.keys, chars: first.text.length, items: 1, cleanItems: 1, cleanKeys: first.keys, misses: 0 });
    s = typeChar(s, '#', rand).state;
    s = typeText(s, second.text, rand).state;
    expect(s.totals).toMatchObject({ items: 2, cleanItems: 1, misses: 1, keys: first.keys + second.keys });
  });
  it('drops a half-typed segment for an IME commit', () => {
    const s = typeChar(withItem(japaneseItem('かな')), 'k').state;
    expect(s.cursor.buf).toBe('k');
    const r = typeText(clearBuffer(s), 'かな', seeded(1));
    expect(r.results.every((x) => x.kind === 'hit')).toBe(true);
    expect(r.results[1].done).toBeDefined();
  });
  it('shows the rest of the spelling being typed', () => {
    const seg = kanaSegments('し')[0];
    expect(liveHint(seg, '')).toEqual({ typed: '', rest: 'shi' });
    expect(liveHint(seg, 's')).toEqual({ typed: 's', rest: 'hi' });
    const tsu = kanaSegments('つ')[0];
    expect(liveHint(tsu, 'tu')).toEqual({ typed: 'tu', rest: '' });
  });
  it('makes items for every language and mode, without recent repeats', () => {
    const rand = seeded(11);
    for (const lang of LANGS) {
      for (const mode of modesFor(lang)) {
        const s = createGame({ lang, mode }, rand);
        expect(s.queue).toHaveLength(QUEUE_SIZE);
        if (mode !== 'keys') expect(new Set(s.queue.map((i) => i.text)).size).toBe(QUEUE_SIZE);
        for (let i = 0; i < 30; i++) expect(makeItem(lang, mode, rand).segments.length).toBeGreaterThan(0);
      }
    }
    expect(ENGLISH_WORDS.length).toBeGreaterThan(200);
    expect(ENGLISH_SENTENCES.length).toBeGreaterThanOrEqual(30);
  });
  it('makes digit sequences with no symbols, for numbers only', () => {
    const rand = seeded(9);
    for (let i = 0; i < 500; i++) expect(digitSequence(rand)).toMatch(/^\d{6,10}$/);
    const s = createGame({ lang: 'numbers', mode: 'sequences' }, rand);
    expect(s.queue.every((item) => /^\d{6,10}$/.test(item.text))).toBe(true);
    expect(typesClean(s.queue[0], s.queue[0].text)).toBe(true);
    expect(modesFor('numbers')).toEqual(['keys', 'sequences', 'words', 'text']);
    expect(modesFor('english')).toEqual(['keys', 'words', 'text']);
    expect(normalizeSettings({ lang: 'english', mode: 'sequences' }).mode).toBe('words');
    expect(normalizeSettings({ lang: 'numbers', mode: 'sequences' }).mode).toBe('sequences');
  });
  it('writes numbers in everyday formats', () => {
    const rand = seeded(5);
    for (let i = 0; i < 500; i++) expect(numberToken(rand)).toMatch(/^(-?\d+|\d+\.\d\d|\d{1,3}(,\d{3})+|\d\d:\d\d|\d+%)$/);
  });
  it('works out WPM, characters per minute and accuracy', () => {
    const t = { keys: 300, chars: 120, hits: 300, misses: 20, items: 10, cleanItems: 8, cleanKeys: 200 };
    expect(rates(t, 60000)).toEqual({ wpm: 60, cpm: 120, accuracy: 94 });
    expect(rates(t, 30000).wpm).toBe(120);
    expect(rates({ ...t, hits: 0, misses: 0 }, 0).accuracy).toBe(100);
  });
});
