import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./CollisionGame').then((m) => m.CollisionGame));

export const collision = defineGame({
  id: 'collision',
  name: 'Collision Course',
  description: 'Walkers cross the board on paths that meet. Tap one to stop it for a moment so no two collide. More walkers join over time. Trains divided attention.',
  icon: '🚶',
  category: 'attention',
  tags: ['divided-attention', 'tracking', 'timing', 'timed'],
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
        return `${d.start} walkers to start · ${d.speed} · ${d.lengthSec} s`;
      case 'exit':
        return `✓ Walker ${d.walker} out at ${d.atSec} s`;
      case 'collision':
        return `✗ Walkers ${d.a} and ${d.b} bumped at ${d.atSec} s`;
      case 'round_done':
        return `Time up · ${d.exits} out safely · ${d.collisions} bumps · ${d.holds} stops`;
      default:
        return null;
    }
  },
});
