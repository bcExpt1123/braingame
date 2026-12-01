import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./GoNoGoGame').then((m) => m.GoNoGoGame));

export const gonogo = defineGame({
  id: 'gonogo',
  name: 'Go / No-Go',
  description: 'Tap fast when the target appears, and hold back for everything else. Trains impulse control.',
  icon: '🚦',
  category: 'speed',
  tags: ['go-no-go', 'impulse-control', 'inhibition', 'reaction-time', 'focus', 'speed'],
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
      case 'trials_created':
        return `${d.trials} trials · ${d.go} targets · ${d.set} · ${d.windowMs} ms to tap`;
      case 'trial': {
        const what = `#${d.trial} ${d.stimulus}`;
        switch (d.result) {
          case 'hit':
            return `✓ ${what} tapped · ${d.rtMs} ms`;
          case 'correct_rejection':
            return `✓ ${what} held back`;
          case 'false_alarm':
            return `✗ ${what} tapped, should have held back · ${d.rtMs} ms`;
          case 'miss':
            return `✗ ${what} missed`;
          default:
            return null;
        }
      }
      case 'early':
        return `Tap in the gap before #${d.before} (too early)`;
      default:
        return null;
    }
  },
});
