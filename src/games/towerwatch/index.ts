import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TowerWatchGame').then((m) => m.TowerWatchGame));

export const towerwatch = defineGame({
  id: 'towerwatch',
  name: 'Tower Watch',
  description: 'A tower full of windows is shown, then briefly blanked and shown again with one window changed. Tap the changed window. Trains change detection.',
  icon: '🏢',
  category: 'attention',
  tags: ['change-detection', 'visual-memory', 'attention', 'flicker'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '↑', '→', '↓'], action: 'Move between windows' }, { keys: ['Enter', 'Space'], action: 'Tap the window' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.windows} windows · blank ${d.blankMs} ms · ${d.rounds} rounds · ${d.limitSec} s to find`;
      case 'wrong_tap':
        return `✗ Round ${d.n}: not ${d.window}`;
      case 'round':
        return d.found
          ? `✓ Round ${d.n}: ${d.window} (${d.from} → ${d.to}) · ${(Number(d.rtMs) / 1000).toFixed(2)} s · +${d.speedBonus} speed`
          : `⏱ Round ${d.n}: missed ${d.window} (${d.from} → ${d.to})`;
      case 'finished':
        return `Done · ${d.found} of ${d.rounds} found · ${d.wrongTaps} wrong taps`;
      default:
        return null;
    }
  },
});
