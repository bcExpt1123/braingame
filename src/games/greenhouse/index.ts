import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./GreenhouseGame').then((m) => m.GreenhouseGame));

export const greenhouse = defineGame({
  id: 'greenhouse',
  name: 'Greenhouse Rush',
  description: 'Keep a row of plant pots going: tap to start watering, tap again to stop inside each pot’s target band. Overfill and it drowns; leave it waiting and it wilts. Trains multitasking and planning.',
  icon: '🪴',
  category: 'attention',
  tags: ['multitasking', 'planning', 'timing', 'divided-attention', 'real-time'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1–5'], action: 'Start / stop that pot’s tap' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.pots} pots · ${d.durationSec} s · ${d.speed} · ${d.band} band · ${d.taps} tap${d.taps === 1 ? '' : 's'} at once`;
      case 'bloom':
        return `🌸 Pot ${d.pot} at ${d.at} s: stopped at ${d.level} in ${d.band} · +${d.points}`;
      case 'drown':
        return `💧 Pot ${d.pot} drowned at ${d.at} s (band ${d.band})`;
      case 'wilt':
        return `🥀 Pot ${d.pot} wilted at ${d.at} s, left at ${d.level} after ${d.waitedSec} s`;
      case 'busy':
        return `Pot ${d.pot}: all taps busy`;
      case 'time_up':
        return `Time up · ${d.blooms} blooms, ${d.drowned} drowned, ${d.wilted} wilted · best streak ${d.bestStreak}`;
      default:
        return null;
    }
  },
});
