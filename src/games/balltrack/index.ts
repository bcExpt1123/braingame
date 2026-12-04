import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, ROUNDS } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./BallTrackGame').then((m) => m.BallTrackGame));

export const balltrack = defineGame({
  id: 'balltrack',
  name: 'Ball Tracker',
  description: 'Some balls light up, then all of them move around. When they stop, tap the ones that lit up. Trains tracking several moving things at once.',
  icon: '🔵',
  category: 'attention',
  tags: ['multiple-object-tracking', 'divided-attention', 'visual-tracking', 'adaptive', 'motion'],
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
        return `Round ${d.round}: ${d.targets} targets among ${d.balls} balls`;
      case 'round_result': {
        const change = d.nextTargets !== d.targets && Number(d.round) < ROUNDS ? ` · next round ${d.nextTargets} targets` : '';
        return `${d.perfect ? '✓' : '✗'} Round ${d.round}: ${d.found}/${d.targets} found${d.perfect ? ' · perfect' : ''}${change}`;
      }
      default:
        return null;
    }
  },
});
