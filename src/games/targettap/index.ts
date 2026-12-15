import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TargetTapGame').then((m) => m.TargetTapGame));

export const targettap = defineGame({
  id: 'targettap',
  name: 'Target Tap',
  description: 'Tap targets before they shrink away. They get smaller, quicker and farther apart as you improve. Trains hand-eye coordination and aiming speed.',
  icon: '🎯',
  category: 'speed',
  tags: ['aiming', 'hand-eye', 'reaction-time', 'fine-motor', 'speed', 'accuracy'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  // Played with the mouse, touch or a pen; the shell's keys (New, Pause, Stop, …) still work.
  keyboard: { keys: [] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.size} targets${d.decoys ? ' · decoys' : ''}`;
      case 'hit':
        return `✓ Hit #${d.n} · ${d.rtMs} ms · ${d.center}% on center · ${d.distance} away, ${d.width} wide`;
      case 'decoy':
        return '✗ Hit a decoy';
      case 'empty_tap':
        return '✗ Tapped empty space';
      case 'expired':
        return '✗ A target shrank away';
      case 'level':
        return d.up ? `▲ Level ${d.level}` : `▼ Level ${d.level}`;
      default:
        return null;
    }
  },
});
