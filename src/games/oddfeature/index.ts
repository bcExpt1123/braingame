import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./OddFeatureGame').then((m) => m.OddFeatureGame));

export const oddfeature = defineGame({
  id: 'oddfeature',
  name: 'Odd Feature',
  description: 'Objects that differ in shape, color and pattern. Every one has a twin except one: find it. Trains visual search.',
  icon: '🔎',
  category: 'attention',
  tags: ['visual-search', 'conjunction', 'shapes', 'colors', 'timed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to an object and pick it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_shown':
        return `Board ${d.n} · ${d.count} objects · odd one: ${d.odd}`;
      case 'wrong_tap':
        return `✗ Board ${d.n}: ${d.obj} has a twin`;
      case 'found':
        return `✓ Board ${d.n} found in ${((Number(d.ms) || 0) / 1000).toFixed(1)} s${d.wrongTaps ? ` · ${d.wrongTaps} wrong taps` : ''}`;
      case 'time_up':
        return `⏱ Board ${d.n}: time ran out`;
      case 'game_over':
        return `Done · ${d.found} of ${d.boards} found · ${d.wrongTaps} wrong taps`;
      default:
        return null;
    }
  },
});
