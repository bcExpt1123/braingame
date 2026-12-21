import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./DirectionsGame').then((m) => m.DirectionsGame));

const seconds = (ms: unknown) => `${(Number(ms) / 1000).toFixed(1)} s`;

export const directions = defineGame({
  id: 'directions',
  name: 'Directions',
  description: 'Start at a crossing on a street map, facing one way. Follow turns and moves ("turn left, go 2 blocks…") in your head, then tap where you end up. Trains navigation.',
  icon: '🧭',
  category: 'spatial',
  tags: ['navigation', 'spatial', 'directions', 'working-memory', 'map'],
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
      { keys: ['←', '↑', '→', '↓'], action: 'Move the marker on the map' },
      { keys: ['Enter', 'Space'], action: 'Pick the crossing / next route' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.routes} routes · ${d.steps} steps · ${d.grid}×${d.grid} streets · ${d.spoken ? 'spoken' : 'written'} · map ${d.showMap ? 'shown' : 'hidden'}`;
      case 'speech_unavailable':
        return 'This browser cannot speak: directions are written';
      case 'route': {
        const steps = Array.isArray(d.steps) ? (d.steps as string[]).join(' → ') : '';
        return d.correct
          ? `✓ Route ${d.route}: ${steps} · ${seconds(d.timeMs)}`
          : `✗ Route ${d.route}: ${steps} · ${d.off} block${d.off === 1 ? '' : 's'} off · ${seconds(d.timeMs)}`;
      }
      default:
        return null;
    }
  },
});
