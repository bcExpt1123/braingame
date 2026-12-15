import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./CatchPointGame').then((m) => m.CatchPointGame));

export const catchpoint = defineGame({
  id: 'catchpoint',
  name: 'Catch Point',
  description: 'A ball rolls toward a line and slides behind a cover. Press the moment you think it crosses. Trains timing and predicting motion.',
  icon: '⏱️',
  category: 'speed',
  tags: ['timing', 'prediction', 'motion', 'anticipation', 'speed', 'focus'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'J'], action: 'Press when the ball crosses the line' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.trials} trials · ${d.cover} cover${d.speedChanges ? ' · speed changes' : ''}`;
      case 'trial': {
        const change = Number(d.speedChangePct) ? ` · speed ${Number(d.speedChangePct) > 0 ? '+' : ''}${d.speedChangePct}%` : '';
        const err = Number(d.errorMs);
        const when = err === 0 ? 'dead on' : `${Math.abs(err)} ms ${err < 0 ? 'early' : 'late'}`;
        switch (d.kind) {
          case 'hit':
            return `✓ #${d.trial} · ${when} · +${d.points}${change}`;
          case 'off':
            return `✗ #${d.trial} · ${when} (too far off)${change}`;
          case 'miss':
            return `✗ #${d.trial} · no press${change}`;
          default:
            return null;
        }
      }
      default:
        return null;
    }
  },
});
