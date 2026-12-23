/** Affix sets, from the core derivations to everything including inflections. */
export const AFFIX_SETS = ['core', 'extended', 'all'] as const;
export type AffixSet = (typeof AFFIX_SETS)[number];

export const PREFIXES: Record<AffixSet, readonly string[]> = {
  core: ['un', 're', 'dis'],
  extended: ['un', 're', 'dis', 'pre', 'mis', 'over', 'out'],
  all: ['un', 're', 'dis', 'pre', 'mis', 'over', 'out'],
};

export const SUFFIXES: Record<AffixSet, readonly string[]> = {
  core: ['able', 'ment', 'ful', 'less', 'ness', 'er'],
  extended: ['able', 'ment', 'ful', 'less', 'ness', 'er', 'ly', 'ive', 'ion', 'al'],
  all: ['able', 'ment', 'ful', 'less', 'ness', 'er', 'ly', 'ive', 'ion', 'al', 's', 'ed', 'ing'],
};

/** Suffix spellings that join two suffixes: "able" + "ly" is "ably", "ful" + "ly" is "fully". */
const JOINED: Record<string, readonly string[]> = { ably: ['able', 'ly'], fully: ['ful', 'ly'], ers: ['er', 's'], ments: ['ment', 's'], ions: ['ion', 's'] };

/** Ways the root can be spelled before a suffix: as is, without a final e, y → i, or with its last consonant doubled. */
export function stems(root: string): string[] {
  const out = [root];
  if (root.endsWith('e')) out.push(root.slice(0, -1));
  if (root.endsWith('y')) out.push(`${root.slice(0, -1)}i`);
  if (/[^aeiou][aeiou][bdgklmnprt]$/.test(root)) out.push(root + root[root.length - 1]);
  return out;
}

function suffixTokens(set: AffixSet): { text: string; parts: readonly string[] }[] {
  const s = SUFFIXES[set];
  const single = s.map((x) => ({ text: x, parts: [x] as readonly string[] }));
  const joined = Object.entries(JOINED)
    .filter(([, parts]) => parts.every((p) => s.includes(p)))
    .map(([text, parts]) => ({ text, parts }));
  return [...joined, ...single];
}

/** Splits `rest` into suffixes from the set (at most 3). */
function parseSuffixes(rest: string, set: AffixSet, depth = 0): string[] | null {
  if (rest === '') return [];
  if (depth >= 3) return null;
  for (const t of suffixTokens(set)) {
    if (!rest.startsWith(t.text)) continue;
    const more = parseSuffixes(rest.slice(t.text.length), set, depth + t.parts.length);
    if (more) return [...t.parts, ...more];
  }
  return null;
}

/**
 * Splits a word into prefixes + root + suffixes from the set, e.g. "unhelpful" → un + help + ful.
 * Returns the affixes used (at least one), or null when the word isn't built that way.
 */
export function parse(word: string, root: string, set: AffixSet): { prefixes: string[]; suffixes: string[] } | null {
  const tryFrom = (w: string, prefixes: string[]): { prefixes: string[]; suffixes: string[] } | null => {
    for (const stem of stems(root)) {
      if (!w.startsWith(stem)) continue;
      // A changed stem needs a suffix after it ("usable", not "us").
      if (stem !== root && w.length === stem.length) continue;
      const suffixes = parseSuffixes(w.slice(stem.length), set);
      if (suffixes && prefixes.length + suffixes.length > 0) return { prefixes, suffixes };
    }
    if (prefixes.length >= 2) return null;
    for (const p of PREFIXES[set]) {
      if (w.startsWith(p)) {
        const r = tryFrom(w.slice(p.length), [...prefixes, p]);
        if (r) return r;
      }
    }
    return null;
  };
  return tryFrom(word, []);
}
