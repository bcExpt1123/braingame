import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board and the word list are code-split: only downloaded when the game is opened.
const Game = lazyWithPreload(() => import('./WordStartsGame').then((m) => m.WordStartsGame));

export const wordstarts = defineGame({
  id: 'wordstarts',
  name: 'Word Starts',
  description: 'You get the first letters of a word, like “PRE”. Type as many real words starting with them as you can before time runs out. Trains verbal fluency.',
  icon: '🔠',
  category: 'language',
  tags: ['words', 'verbal-fluency', 'vocabulary', 'typing', 'timed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Start: ${String(d.prefix).toUpperCase()} · ${d.durationSec} s · ${d.minLength}+ letters · ${d.available} words in the list`;
      case 'word':
        return `✓ ${d.word} · +${d.points}`;
      case 'rejected':
        return `✗ ${d.word} · ${d.why === 'repeat' ? 'already found' : d.why === 'short' ? 'too short' : 'not in the list'}`;
      case 'time_up':
        return `Time up · ${d.words} words · ${d.points} points · longest ${d.longest || '—'}`;
      default:
        return null;
    }
  },
});
