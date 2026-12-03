import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FlockGame').then((m) => m.FlockGame));

export const flock = defineGame({
  id: 'flock',
  name: 'Flock Arrows',
  description: 'A group of arrows appears: answer the way the middle one points and ignore the rest. Trains selective attention.',
  icon: '🏹',
  category: 'attention',
  tags: ['flanker', 'selective-attention', 'focus', 'reaction-time', 'inhibition', 'arrows'],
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
        return `${d.trials} trials · ${d.incongruent} mixed · ${d.directions} directions · ${d.motion}`;
      case 'trial': {
        const what = `#${d.trial} ${d.flock}${d.drift ? ` drifting ${d.drift}` : ''}`;
        switch (d.result) {
          case 'correct':
            return `✓ ${what} → ${d.answer} · ${d.rtMs} ms`;
          case 'wrong':
            return `✗ ${what} → answered ${d.answer}, it was ${d.target} · ${d.rtMs} ms`;
          case 'miss':
            return `✗ ${what} → no answer (it was ${d.target})`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
