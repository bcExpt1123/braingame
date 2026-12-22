/** The sound vocabulary. Every sound is synthesized at play time; there are no recordings. */

/** Pentatonic notes, Hz (C5 D5 E5 G5 A5). */
export const NOTES = [523.25, 587.33, 659.25, 783.99, 880];
export const NOTE_NAMES = ['C', 'D', 'E', 'G', 'A'];
export type Contour = 'flat' | 'up' | 'down';
export const CONTOURS: Contour[] = ['flat', 'up', 'down'];

export interface ToneSound {
  kind: 'tone';
  note: number;
  contour: Contour;
}

/** Simple syllables: a noise burst for the consonant, then a vowel shaped by two formant filters. */
export const CONSONANTS = ['s', 'sh', 'h'] as const;
export type Consonant = (typeof CONSONANTS)[number];
export const VOWELS = {
  a: [800, 1200],
  e: [500, 1900],
  i: [300, 2300],
  o: [500, 900],
  u: [330, 800],
} as const;
export type Vowel = keyof typeof VOWELS;

export interface SyllableSound {
  kind: 'syllable';
  consonant: Consonant;
  vowel: Vowel;
}

export type Sound = ToneSound | SyllableSound;

export const TONE_SOUNDS: ToneSound[] = NOTES.flatMap((_, note) => CONTOURS.map((contour) => ({ kind: 'tone' as const, note, contour })));
export const SYLLABLE_SOUNDS: SyllableSound[] = CONSONANTS.flatMap((consonant) => (Object.keys(VOWELS) as Vowel[]).map((vowel) => ({ kind: 'syllable' as const, consonant, vowel })));

const ARROW: Record<Contour, string> = { flat: '→', up: '↗', down: '↘' };

/** Short label shown on a card once its pair is found. */
export function soundLabel(s: Sound): string {
  return s.kind === 'tone' ? `${NOTE_NAMES[s.note]}${ARROW[s.contour]}` : `${s.consonant}${s.vowel}`;
}
