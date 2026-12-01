import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board and the word list are code-split: they are only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./AnagramGame').then((m) => m.AnagramGame));

export const anagram = defineGame({
  id: 'anagram',
  name: 'Anagram Rush',
  description: 'Unscramble as many words as you can before time runs out. Hints help, but they cost points.',
  icon: '🔀',
  category: 'language',
  tags: ['words', 'anagram', 'vocabulary', 'spelling', 'timed'],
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
    const upper = (v: unknown) => String(v ?? '').toUpperCase();
    const hints = Number(d.hints) > 0 ? ` · ${d.hints} hint${Number(d.hints) === 1 ? '' : 's'}` : '';
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · from ${d.startLength} letters`;
      case 'word_shown':
        return `#${d.n} ${upper(d.tiles)} (${String(d.tiles ?? '').length} letters)`;
      case 'solved':
        return `✓ #${d.n} ${upper(d.answer)}${d.answer !== d.word ? ` (the list word was ${upper(d.word)})` : ''} · ${d.timeMs} ms${hints}`;
      case 'wrong':
        return `✗ #${d.n} ${upper(d.attempt)} is not a word`;
      case 'hint':
        return `Hint ${d.hints} on #${d.n}: ${upper(d.revealed)}…`;
      case 'skipped':
        return `↷ #${d.n} skipped, was ${upper(d.word)}${hints}`;
      case 'length_up':
        return `Longer words → ${d.length} letters`;
      case 'time_up':
        return `Time! ${d.solved} solved, ${d.skipped} skipped, ${d.hints} hints · ${d.perMinute}/min`;
      default:
        return null;
    }
  },
});
