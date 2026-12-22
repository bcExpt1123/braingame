import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SamePlaceGame').then((m) => m.SamePlaceGame));

const spot = (v: unknown) => (v ? 'same spot' : 'different spot');

export const sameplace = defineGame({
  id: 'sameplace',
  name: 'Same Place?',
  description: 'Shapes flash on a grid. Is each one in the same spot as the one just before, whatever its shape? Trains spatial processing speed.',
  icon: '📍',
  category: 'speed',
  tags: ['processing-speed', 'reaction-time', '1-back', 'spatial', 'grid', 'timed'],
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
      { keys: ['←'], action: 'No, a different spot' },
      { keys: ['→'], action: 'Yes, the same spot' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.grid}×${d.grid} · ${d.distractors ? 'changing shapes' : 'one shape'} · first: ${d.first}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.shape} at ${d.place}: ${spot(d.said)} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${d.shape} at ${d.place}: said ${spot(d.said)}, last was ${d.prevShape} at ${d.prevPlace} · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered}`;
      default:
        return null;
    }
  },
});
