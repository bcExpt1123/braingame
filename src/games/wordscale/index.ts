import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, limitText, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WordScaleGame').then((m) => m.WordScaleGame));

export const wordscale = defineGame({
  id: 'wordscale',
  name: 'Word Scale',
  description: 'Arrange a few words in order of intensity, like cold → mild → hot → boiling. Trains semantic precision.',
  icon: '🌡️',
  category: 'language',
  tags: ['vocabulary', 'meaning', 'ordering', 'nuance', 'words'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4', '5'], action: 'Place a word from the pool' }, { keys: ['Backspace'], action: 'Take back the last word' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.words} words · ${d.puzzles} puzzles · ${limitText(Number(d.limitSec))}`;
      case 'puzzle_shown':
        return `Puzzle ${d.n} (${d.topic}): ${d.pool}`;
      case 'checked':
        return d.perfect
          ? `✓ ${d.topic}: ${d.order} · ${(Number(d.rtMs) / 1000).toFixed(1)} s · +${d.points}`
          : `${d.timedOut ? '⏱' : '✗'} ${d.topic}: ${d.given} (right: ${d.order}) · ${d.rightPlaces} in place · +${d.points}`;
      case 'finished':
        return `Done · ${d.perfect} of ${d.puzzles} perfect · ${d.rightPlaces}/${d.totalPlaces} words in place`;
      default:
        return null;
    }
  },
});
