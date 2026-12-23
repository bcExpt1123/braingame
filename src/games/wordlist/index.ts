import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WordListGame').then((m) => m.WordListGame));

export const wordlist = defineGame({
  id: 'wordlist',
  name: 'Word List',
  description: 'Read a list of words one at a time, do a few quick sums, then type every word you remember, in any order. The same list comes back for another try, so you can see it stick. Trains learning and recalling long lists.',
  icon: '📝',
  category: 'memory',
  tags: ['verbal-memory', 'free-recall', 'list-learning', 'words', 'delay'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [
      { keys: ['←', '→'], action: 'Sum is wrong / right (delay)' },
      { keys: ['Enter'], action: 'Add a word / next try' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'list':
        return `${d.length} ${d.kind} words · ${Number(d.wordMs) / 1000} s each${d.delay ? ' · 20 s delay' : ''}: ${d.words}`;
      case 'recall':
        if (d.kind === 'hit') return `✓ try ${d.try}: ${d.typed}${d.typo ? ` (→ ${d.word})` : ''}`;
        if (d.kind === 'repeat') return `↺ try ${d.try}: ${d.typed} again`;
        return `✗ try ${d.try}: ${d.typed} (not on the list)`;
      case 'try_done':
        return `Try ${d.try}: ${d.recalled}/${d.length}${d.intrusions ? ` · ${d.intrusions} not on the list` : ''}${d.missed ? ` · missed ${d.missed}` : ''}`;
      case 'results':
        return `Words per try ${d.perTry} · ${d.parts}`;
      default:
        return null;
    }
  },
});
