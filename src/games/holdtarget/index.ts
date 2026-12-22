import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./HoldTargetGame').then((m) => m.HoldTargetGame));

export const holdtarget = defineGame({
  id: 'holdtarget',
  name: 'Hold the Target',
  description: 'Remember one target image. Images then appear one at a time at uneven speeds. Press for every image except the target. Trains sustained attention.',
  icon: '✋',
  category: 'attention',
  tags: ['sustained-attention', 'inhibition', 'vigilance', 'focus', 'reaction-time'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'J'], action: 'Press for an image that is not the target' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} images · ${d.targets} targets · ${d.variability} timing`;
      case 'trial': {
        const what = `#${d.n} ${d.item}`;
        switch (d.result) {
          case 'hit':
            return `✓ ${what} pressed · ${d.rtMs} ms`;
          case 'held':
            return `✓ ${what} (target) held back`;
          case 'slip':
            return `✗ ${what} (target) pressed · ${d.rtMs} ms`;
          case 'miss':
            return `✗ ${what} not pressed`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
