import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./BothSidesGame').then((m) => m.BothSidesGame));

export const bothsides = defineGame({
  id: 'bothsides',
  name: 'Both Sides',
  description: 'Eyes on the middle dot while two shapes change on either side. Press when they match. Each catch pushes them further apart. Trains your wide field of view.',
  icon: '↔️',
  category: 'attention',
  tags: ['peripheral', 'vision', 'attention', 'matching', 'staircase'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [{ keys: ['Space', 'J'], action: 'The two shapes match' }],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round started · gap ${d.gap}% · match on ${d.feature} · every ${d.changeMs} ms`;
      case 'hit':
        return `✓ Caught at ${d.gap}% · ${d.rtMs} ms · +${d.points} → gap ${d.nextGap}%`;
      case 'miss':
        return `✗ Missed a match at ${d.gap}% → gap ${d.nextGap}%`;
      case 'false_alarm':
        return `✗ Pressed with no match at ${d.gap}%`;
      case 'game_over':
        return `${d.hits} caught · ${d.misses} missed · ${d.falseAlarms} false · widest ${d.widest}%`;
      default:
        return null;
    }
  },
});
