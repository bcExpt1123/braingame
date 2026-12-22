import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WhereWasItGame').then((m) => m.WhereWasItGame));

export const wherewasit = defineGame({
  id: 'wherewasit',
  name: 'Where Was It?',
  description: 'Different objects sit around a board. After a short look they move to a tray; put each one back where it was. Trains memory for what was where.',
  icon: '📍',
  category: 'memory',
  tags: ['memory', 'spatial memory', 'object location', 'visual memory'],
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
      { keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'], action: 'Pick an object from the tray' },
      { keys: ['←', '↑', '→', '↓'], action: 'Move the marker on the board' },
      { keys: ['Enter'], action: 'Place the object at the marker / check / next round' },
      { keys: ['Backspace'], action: 'Take back the object under the marker' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.n}/${d.of} · ${d.objects} objects · ${(Number(d.studyMs) / 1000).toFixed(1)} s to look`;
      case 'round_checked':
        return `${Number(d.right) === Number(d.objects) ? '✓' : '✗'} Round ${d.n}: ${d.right}/${d.objects} in the right place · +${d.points}${d.wrong ? ` · missed: ${d.wrong}` : ''}`;
      case 'count_change':
        return `Objects ${Number(d.to) > Number(d.from) ? 'up' : 'down'}: ${d.from} → ${d.to}`;
      case 'game_over':
        return `Done · ${d.right}/${d.placed} objects put back · ${d.points} points${Number(d.bestPerfect) ? ` · most in a perfect round ${d.bestPerfect}` : ''}`;
      default:
        return null;
    }
  },
});
