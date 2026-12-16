import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./DriveSpotGame').then((m) => m.DriveSpotGame));

const look = (d: Record<string, unknown>) => `${d.color} ${d.shape}`;

export const drivespot = defineGame({
  id: 'drivespot',
  name: 'Drive & Spot',
  description: 'Steer along a winding road while signs pop up at its edges. Tap every sign that matches the target before it goes by. Trains attention while moving.',
  icon: '🚗',
  category: 'attention',
  tags: ['divided-attention', 'visual-search', 'driving', 'steering', 'attention', 'focus'],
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
      { keys: ['←', '→'], action: 'Steer (also A / D)' },
      { keys: ['Space'], action: 'Tap the nearest sign on screen' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'drive_started':
        return `${d.lengthSec} s · ${d.speed} · ${d.frequency} signs · target ${look(d.target as Record<string, unknown>)}${d.capped ? ' · speed capped (reduced motion)' : ''}`;
      case 'sign':
        switch (d.result) {
          case 'caught':
            return `✓ Caught ${look(d)} (${d.side}) after ${d.afterMs} ms`;
          case 'wrong':
            return `✗ Wrong tap: ${look(d)} (${d.side})`;
          case 'missed':
            return `✗ Missed ${look(d)} (${d.side})`;
          default:
            return null;
        }
      case 'off_road':
        return `⚠ Off the road for ${(Number(d.offMs) / 1000).toFixed(1)} s`;
      default:
        return null;
    }
  },
});
