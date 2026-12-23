// Writes src/games/rootbuilder/wordList.ts: for each root in "Root Builder", every real word built
// from it with the game's prefixes and suffixes, and the affixes it uses. Run it again whenever the
// roots or affixes change:
//
//   node scripts/build-root-builder-list.mjs <word list> [<word list> …]
//
// Each list is a text file with one word per line. The committed file was built from Debian's
// wamerican and wbritish (SCOWL): /usr/share/dict/american-english and british-english.
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (specifier, context, next) => next(/^\.\.?\//.test(specifier) && !specifier.endsWith('.ts') ? `${specifier}.ts` : specifier, context),
});
const { parse } = await import('../src/games/rootbuilder/affixes.ts');
const { ROOTS } = await import('../src/games/rootbuilder/roots.ts');

const files = process.argv.slice(2);
if (files.length === 0) throw new Error('Give at least one word list file.');

/** Real words that happen to split into a root and affixes but aren't built from it. */
const NOT_FROM_ROOT = new Set(['career', 'careers', 'former', 'formers', 'formerly', 'disport', 'disports', 'disported', 'disporting', 'reformer', 'reformers', 'armer', 'harmer', 'restive', 'restively', 'restiveness', 'portion', 'portions', 'portal', 'portals', 'portly', 'portliness', 'formal', 'formally', 'formalness', 'formless', 'formion', 'motion', 'docile', 'doer', 'doers', 'lighter', 'lighters', 'lightly', 'counter', 'counters', 'countered', 'countering', 'turner', 'turners', 'setter', 'setters', 'react', 'reacts', 'reacted', 'reacting', 'reaction', 'reactions', 'active', 'actively', 'action', 'actions', 'actor', 'pater', 'liker', 'likers', 'movers', 'rester', 'restion', 'unset']);
const RUDE_ANYWHERE = /shit|fuck|cunt|cock|dick|piss|slut|whore|nigg|porn|wank|twat|bitch|bastard/;

const wide = new Set(files.flatMap((f) => readFileSync(f, 'utf8').split(/\r?\n/)).filter((w) => /^[a-z]{3,16}$/.test(w) && !RUDE_ANYWHERE.test(w) && !NOT_FROM_ROOT.has(w)));

const lines = [];
for (const root of ROOTS) {
  const found = [];
  for (const w of wide) {
    const p = parse(w, root, 'all');
    if (p) found.push(`${w}:${[...p.prefixes.map((x) => `${x}-`), ...p.suffixes.map((x) => `-${x}`)].join('')}`);
  }
  found.sort();
  lines.push(`  ${root}: '${found.join(' ')}',`);
}

const out = [
  '// Built by scripts/build-root-builder-list.mjs from SCOWL (Debian wamerican and wbritish). Do not edit by hand.',
  '',
  '/** For each root: "word:affixes" pairs, e.g. "unhelpful:un--ful". */',
  'export const RAW: Record<string, string> = {',
  ...lines,
  '};',
  '',
];
writeFileSync(new URL('../src/games/rootbuilder/wordList.ts', import.meta.url), out.join('\n'));
console.log(lines.length, 'roots');
