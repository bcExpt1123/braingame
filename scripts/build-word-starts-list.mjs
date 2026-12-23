// Writes src/games/wordstarts/wordList.ts: the prefixes "Word Starts" deals and every word it
// accepts for them. Run it again whenever src/games/anagram/words.ts changes:
//
//   node scripts/build-word-starts-list.mjs <word list> [<word list> …]
//
// Each list is a text file with one word per line. The committed file was built from Debian's
// wamerican and wbritish (SCOWL): /usr/share/dict/american-english and british-english.
// Prefixes are the ones with the most words in the Anagram Rush list; the accepted words are those
// lists' lowercase words of 3–10 letters with each prefix, plus the Anagram Rush words.
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (specifier, context, next) => next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});
const { WORDS } = await import('../src/games/anagram/words.ts');

const files = process.argv.slice(2);
if (files.length === 0) throw new Error('Give at least one word list file.');

const PREFIX_COUNT = { 2: 16, 3: 30 };
const anagram = [...new Set(Object.values(WORDS).flat())];
// Rude words and slurs are left out, so they never score (or show up in the game).
const RUDE_ANYWHERE = /shit|fuck|fuk|cunt|cock|dick|piss|slut|whore|nigg|faggot|porn|wank|twat|nazi|bitch|bastard|dyke|kike|retard|tranny|boob|jizz|negro|gook|chink|wetback|honky|pussy|vagina|penis|scrot|testic|orgasm/;
// Only at the start, so words like "grape" and "document" stay.
const RUDE_START = /^(cum|sex|homo|anus|arse|crap|turd|tits|coon|spic|rape|damn|paki)/;
const rude = (w) => RUDE_ANYWHERE.test(w) || RUDE_START.test(w);
// Lowercase only: capitalized entries are names.
const wide = new Set(
  files.flatMap((f) => readFileSync(f, 'utf8').split(/\r?\n/)).filter((w) => /^[a-z]{3,10}$/.test(w) && !rude(w)),
);
for (const w of anagram) wide.add(w);

const prefixes = {};
const byPrefix = {};
for (const len of [2, 3]) {
  const counts = new Map();
  for (const w of anagram) counts.set(w.slice(0, len), (counts.get(w.slice(0, len)) ?? 0) + 1);
  prefixes[len] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, PREFIX_COUNT[len]).map(([p]) => p).sort();
  for (const p of prefixes[len]) byPrefix[p] = [...wide].filter((w) => w.startsWith(p) && w.length > p.length).sort();
}

let checksum = 0;
for (const c of anagram.join(' ')) checksum = (Math.imul(checksum, 31) + c.charCodeAt(0)) >>> 0;

const out = [
  '// Built by scripts/build-word-starts-list.mjs from SCOWL (Debian wamerican and wbritish) and the',
  '// Anagram Rush list. Do not edit by hand.',
  '',
  '/** The Anagram Rush list this was built from (a test checks it is still current). */',
  `export const BUILT_FROM = { words: ${anagram.length}, checksum: ${checksum} };`,
  '',
  '/** Prefixes dealt, by length: those with the most Anagram Rush words. */',
  `export const PREFIXES: Record<2 | 3, readonly string[]> = ${JSON.stringify(prefixes)};`,
  '',
  '/** Accepted words for each prefix, space-separated. */',
  'const RAW: Record<string, string> = {',
  ...Object.entries(byPrefix).map(([p, ws]) => `  ${p}: '${ws.join(' ')}',`),
  '};',
  '',
  'export const WORDS_FOR: Record<string, ReadonlySet<string>> = Object.fromEntries(Object.entries(RAW).map(([p, s]) => [p, new Set(s.split(\' \'))]));',
  '',
];
writeFileSync(new URL('../src/games/wordstarts/wordList.ts', import.meta.url), out.join('\n'));
console.log(Object.entries(byPrefix).map(([p, ws]) => `${p}:${ws.length}`).join(' '));
