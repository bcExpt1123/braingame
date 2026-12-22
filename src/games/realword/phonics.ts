import { WORDS } from '../anagram/words';

const VOWELS = 'aeiou';
const CONSONANTS = 'bcdfghjklmnpqrstvwxyz';

/** The letters that may take the place of `letter`: vowels for a vowel, consonants for a consonant. */
export function sameKind(letter: string): string {
  return VOWELS.includes(letter) ? VOWELS : CONSONANTS;
}

/** Every run of three letters in a word, with ^ and $ marking its start and end. */
function trigrams(word: string): string[] {
  const p = `^${word}$`;
  return Array.from({ length: p.length - 2 }, (_, i) => p.slice(i, i + 3));
}

const KNOWN = new Set(Object.values(WORDS).flat().flatMap(trigrams));

/** Can it be pronounced? True when every three-letter run also occurs in a listed word, at the same edge if at an edge. */
export function isPronounceable(text: string): boolean {
  return trigrams(text).every((t) => KNOWN.has(t));
}
