import { ENGLISH_WORDS } from '../typing/content';

/**
 * Concrete nouns from the Typing list, grouped by what they are. Two words of the same group are
 * treated as related (apple – cherry, guitar – violin) and are never paired.
 */
export const WORD_GROUPS: Record<string, string[]> = {
  food: 'apple banana bread butter cheese cherry coffee cream honey jelly lemon orange pepper salad sugar tomato walnut yogurt dinner picnic'.split(' '),
  animal: 'bird dolphin dragon lizard monkey rabbit spider tiger turtle zebra feather'.split(' '),
  land: 'beach coast desert forest island jungle meadow mountain ocean river valley harbor field garden earth planet horizon stone fossil'.split(' '),
  plant: 'flower bloom branch timber'.split(' '),
  sky: 'breeze cloud rainbow snow thunder sunset shadow'.split(' '),
  time: 'autumn spring summer winter evening morning night season april minute'.split(' '),
  person: 'actor artist baker brother cousin doctor farmer friend sister teacher family people giant'.split(' '),
  home: 'blanket carpet chair drawer kitchen ladder lantern mirror pillow table window candle bottle kettle bucket basket cabin castle'.split(' '),
  wear: 'jacket helmet sandal pocket button umbrella velvet cotton saddle'.split(' '),
  tool: 'hammer magnet needle paddle socket engine clock glass board'.split(' '),
  travel: 'rocket wagon bicycle ticket bridge'.split(' '),
  music: 'guitar violin music dance parade album'.split(' '),
  desk: 'crayon pencil paper chalk letter badge brush canvas camera globe puzzle'.split(' '),
  place: 'library market office city country'.split(' '),
  shape: 'circle square angle arrow'.split(' '),
};

const groupOf = new Map<string, string>();
for (const [g, ws] of Object.entries(WORD_GROUPS)) for (const w of ws) groupOf.set(w, g);

/** The pair words, in the order of the Typing list (only words that list has). */
export const PAIR_WORDS = ENGLISH_WORDS.filter((w) => groupOf.has(w));

/** Related: the same group, or the same first three letters (butter – button). */
export function related(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.slice(0, 3) === b.slice(0, 3)) return true;
  const ga = groupOf.get(a);
  return ga !== undefined && ga === groupOf.get(b);
}
