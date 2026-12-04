import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board (and the word list) is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./LetterGrabGame').then((m) => m.LetterGrabGame));

const RESULT_TEXT: Record<string, string> = {
  repeat: 'already found',
  short: 'too short',
  unknown: 'not in the word list',
  not_in_grid: "can't be traced in the grid",
};

export const lettergrab = defineGame({
  id: 'lettergrab',
  name: 'Letter Grab',
  description: 'A grid of letters. Drag through neighboring letters to spell as many words as you can before time runs out. Trains word finding.',
  icon: '🔠',
  category: 'language',
  tags: ['word-search', 'letter-grid', 'vocabulary', 'words', 'timed'],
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
        return `${d.size}×${d.size} · ${d.durationSec} s · ${d.minLength}+ letters · ${d.words} words in the grid · ${d.letters}`;
      case 'word':
        return d.result === 'found' ? `✓ ${d.word} +${d.points}` : `✗ ${d.word}: ${RESULT_TEXT[String(d.result)] ?? d.result}`;
      case 'time_up':
      case 'all_found': {
        const head = e.type === 'all_found' ? 'Every word found' : 'Time up';
        return `${head} · ${d.found}/${d.total} words · ${d.points} points${d.missed ? ` · missed: ${d.missed}` : ''}`;
      }
      default:
        return null;
    }
  },
});
