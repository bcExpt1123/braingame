import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, angleModeName, describeSettings, normalizeSettings, type AngleMode } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RotationGame').then((m) => m.RotationGame));

const kind = (mirrored: unknown) => (mirrored ? 'mirror' : 'same');

export const rotation = defineGame({
  id: 'rotation',
  name: 'Mental Rotation',
  description: 'Two shapes, one turned. Is it the same shape rotated, or its mirror image? Trains spatial reasoning.',
  icon: '🔄',
  category: 'spatial',
  tags: ['mental-rotation', 'spatial', 'shapes', 'mirror', 'reaction-time'],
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
        return `${d.trials} trials · ${d.cells} squares · ${angleModeName(d.angles as AngleMode)} · ${d.mirrored} mirrored`;
      case 'answer':
        return d.correct
          ? `✓ #${d.trial} ${kind(d.mirrored)}, turned ${d.angle}° · ${d.rtMs} ms`
          : `✗ #${d.trial} said ${d.choice}, was ${kind(d.mirrored)}, turned ${d.angle}° · ${d.rtMs} ms`;
      default:
        return null;
    }
  },
});
