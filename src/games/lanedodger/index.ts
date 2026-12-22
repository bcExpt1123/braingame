import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./LaneDodgerGame').then((m) => m.LaneDodgerGame));

export const lanedodger = defineGame({
  id: 'lanedodger',
  name: 'Lane Dodger',
  description: 'Run along a track that keeps getting faster and switch lanes to dodge what comes at you. Trains reaction speed.',
  icon: '🏃',
  category: 'speed',
  tags: ['reaction-time', 'dodging', 'lanes', 'runner', 'timed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '→'], action: 'Switch lane (also A / D)' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'run_started':
        return `${d.lanes} lanes · ${d.lengthSec} s · ${d.startSpeed} start${d.capped ? ' · steady slow speed (reduced motion)' : ''}`;
      case 'hit':
        return `✗ Hit in lane ${d.lane} at ${d.meters} m`;
      case 'near_miss':
        return `✓ Near miss at ${d.meters} m · ${d.spareMs} ms to spare`;
      case 'run_done':
        return `Done · ${d.meters} m · ${d.hits} hit${d.hits === 1 ? '' : 's'} · ${d.nearMisses} near miss${d.nearMisses === 1 ? '' : 'es'}`;
      default:
        return null;
    }
  },
});
