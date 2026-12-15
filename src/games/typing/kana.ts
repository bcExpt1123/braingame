import type { Segment } from './types';

/**
 * Kana → romaji, with every common way to type each kana (Hepburn, kunrei and the
 * x-/l- forms for small kana). The first spelling is the one shown as the hint.
 */
const BASE: Record<string, string[]> = {
  あ: ['a'], い: ['i', 'yi'], う: ['u', 'wu', 'whu'], え: ['e'], お: ['o'],
  か: ['ka', 'ca'], き: ['ki'], く: ['ku', 'cu', 'qu'], け: ['ke'], こ: ['ko', 'co'],
  さ: ['sa'], し: ['shi', 'si', 'ci'], す: ['su'], せ: ['se', 'ce'], そ: ['so'],
  た: ['ta'], ち: ['chi', 'ti'], つ: ['tsu', 'tu'], て: ['te'], と: ['to'],
  な: ['na'], に: ['ni'], ぬ: ['nu'], ね: ['ne'], の: ['no'],
  は: ['ha'], ひ: ['hi'], ふ: ['fu', 'hu'], へ: ['he'], ほ: ['ho'],
  ま: ['ma'], み: ['mi'], む: ['mu'], め: ['me'], も: ['mo'],
  や: ['ya'], ゆ: ['yu'], よ: ['yo'],
  ら: ['ra'], り: ['ri'], る: ['ru'], れ: ['re'], ろ: ['ro'],
  わ: ['wa'], を: ['wo'],
  が: ['ga'], ぎ: ['gi'], ぐ: ['gu'], げ: ['ge'], ご: ['go'],
  ざ: ['za'], じ: ['ji', 'zi'], ず: ['zu'], ぜ: ['ze'], ぞ: ['zo'],
  だ: ['da'], ぢ: ['di'], づ: ['du'], で: ['de'], ど: ['do'],
  ば: ['ba'], び: ['bi'], ぶ: ['bu'], べ: ['be'], ぼ: ['bo'],
  ぱ: ['pa'], ぴ: ['pi'], ぷ: ['pu'], ぺ: ['pe'], ぽ: ['po'],
  ゔ: ['vu'],
  ぁ: ['xa', 'la'], ぃ: ['xi', 'li'], ぅ: ['xu', 'lu'], ぇ: ['xe', 'le'], ぉ: ['xo', 'lo'],
  ゃ: ['xya', 'lya'], ゅ: ['xyu', 'lyu'], ょ: ['xyo', 'lyo'], ゎ: ['xwa', 'lwa'],
  っ: ['xtu', 'ltu', 'xtsu', 'ltsu'],
};

/** Two-kana sounds with their own spellings; the letter-by-letter forms (ki + xya) are added too. */
const COMBO: Record<string, string[]> = {
  きゃ: ['kya'], きゅ: ['kyu'], きょ: ['kyo'],
  しゃ: ['sha', 'sya'], しゅ: ['shu', 'syu'], しょ: ['sho', 'syo'], しぇ: ['she', 'sye'],
  ちゃ: ['cha', 'tya', 'cya'], ちゅ: ['chu', 'tyu', 'cyu'], ちょ: ['cho', 'tyo', 'cyo'], ちぇ: ['che', 'tye', 'cye'],
  にゃ: ['nya'], にゅ: ['nyu'], にょ: ['nyo'],
  ひゃ: ['hya'], ひゅ: ['hyu'], ひょ: ['hyo'],
  みゃ: ['mya'], みゅ: ['myu'], みょ: ['myo'],
  りゃ: ['rya'], りゅ: ['ryu'], りょ: ['ryo'],
  ぎゃ: ['gya'], ぎゅ: ['gyu'], ぎょ: ['gyo'],
  じゃ: ['ja', 'zya', 'jya'], じゅ: ['ju', 'zyu', 'jyu'], じょ: ['jo', 'zyo', 'jyo'], じぇ: ['je', 'zye', 'jye'],
  ぢゃ: ['dya'], ぢゅ: ['dyu'], ぢょ: ['dyo'],
  びゃ: ['bya'], びゅ: ['byu'], びょ: ['byo'],
  ぴゃ: ['pya'], ぴゅ: ['pyu'], ぴょ: ['pyo'],
  ふぁ: ['fa'], ふぃ: ['fi'], ふぇ: ['fe'], ふぉ: ['fo'],
  てぃ: ['thi'], でぃ: ['dhi'], でゅ: ['dhu'],
  うぃ: ['wi'], うぇ: ['we'], うぉ: ['who'],
  ゔぁ: ['va'], ゔぃ: ['vi'], ゔぇ: ['ve'], ゔぉ: ['vo'],
};

/** Punctuation and marks, typed with the ASCII key an IME turns into them. */
const MARKS: Record<string, string[]> = {
  ー: ['-'], '、': [','], '。': ['.'], '？': ['?'], '！': ['!'], '「': ['['], '」': [']'], ' ': [' '], '　': [' '],
};

const SMALL = new Set('ぁぃぅぇぉゃゅょゎ');
const SOKUON = new Set('っッ');
const SOKUON_ALONE = BASE['っ'];

/** Katakana → hiragana (ー and punctuation pass through). */
export function toHiragana(text: string): string {
  return text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** Splits kana into typing units: one kana, or a kana with the small kana after it (きゃ, ティ). */
export function kanaUnits(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    const prev = out[out.length - 1];
    if (prev && SMALL.has(toHiragana(ch)) && !SMALL.has(toHiragana(prev).slice(-1)) && !SOKUON.has(prev) && (BASE[toHiragana(prev)] || COMBO[toHiragana(prev + ch)])) {
      out[out.length - 1] = prev + ch;
    } else out.push(ch);
  }
  return out;
}

function product(a: string[], b: string[]): string[] {
  return a.flatMap((x) => b.map((y) => x + y));
}

const unique = (list: string[]) => [...new Set(list)];

/** Romaji spellings of one unit (no ん or っ rules), or [] if it is not kana. */
export function unitSpellings(unit: string): string[] {
  const h = toHiragana(unit);
  if (MARKS[unit]) return MARKS[unit];
  if (h.length === 1) return BASE[h] ?? [];
  const [a, b] = [...h];
  const parts = BASE[a] && BASE[b] ? product(BASE[a], BASE[b]) : [];
  return unique([...(COMBO[h] ?? []), ...parts]);
}

/** Spellings of っ + the unit after it: the consonant doubled (kka, tchi), or xtu + the unit. */
export function sokuonSpellings(next: string[]): string[] {
  const doubled = next.filter((s) => /^[bcdfghjklmpqrstvwxyz]/.test(s)).flatMap((s) => (s.startsWith('ch') ? [s[0] + s, 't' + s] : [s[0] + s]));
  return unique([...doubled, ...product(SOKUON_ALONE, next)]);
}

/**
 * ん spellings. A single n is fine before a consonant or punctuation, but not before a vowel,
 * y or n (n + a would be な), nor at the end, where nn is needed.
 */
export function nSpellings(next: string[] | null): string[] {
  const single = next != null && next.length > 0 && next.every((s) => !/^[aiueoyn]/.test(s));
  return single ? ['n', 'nn', "n'", 'xn'] : ['nn', "n'", 'xn'];
}

const isAscii = (s: string) => /^[\x20-\x7e]+$/.test(s);

/** Typing segments for a kana text: romaji spellings first, then the kana itself (for IME users). */
export function kanaSegments(text: string): Segment[] {
  const units = kanaUnits(text);
  const raw = units.map(unitSpellings);
  const segs: Segment[] = [];
  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const h = toHiragana(unit);
    let shown = unit;
    let romaji: string[];
    if (SOKUON.has(unit) && i + 1 < units.length && raw[i + 1].length && /^[a-z]/.test(raw[i + 1][0])) {
      // っ joins the kana after it: っか → kka.
      const nextUnit = units[i + 1];
      const nextRomaji = toHiragana(nextUnit) === 'ん' ? nSpellings(i + 2 < units.length ? raw[i + 2] : null) : raw[i + 1];
      romaji = sokuonSpellings(nextRomaji);
      shown = unit + nextUnit;
      i++;
    } else if (h === 'ん') {
      const next = i + 1 < units.length ? (SOKUON.has(units[i + 1]) ? ['kka'] : raw[i + 1]) : null;
      romaji = nSpellings(next);
    } else {
      romaji = raw[i];
    }
    if (!romaji.length) romaji = [unit];
    const native = unique([shown, toHiragana(shown)]).filter((s) => !isAscii(s));
    const spellings = unique([...romaji, ...native]);
    segs.push({ text: shown, spellings, hint: romaji[0], keys: romaji[0].length });
  }
  return segs;
}
