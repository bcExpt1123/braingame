import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { pct } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FaintFindGame').then((m) => m.FaintFindGame));

const SPOT: Record<string, string> = { up: 'top', down: 'bottom', left: 'left', right: 'right' };

export const faintfind = defineGame({
  id: 'faintfind',
  name: 'Faint Find',
  description: 'A faint striped patch fades in and out in one of four spots on a grey field. Tap where it was. Every right answer makes the next one fainter. Trains contrast sensitivity.',
  icon: '🌫️',
  category: 'attention',
  tags: ['contrast-sensitivity', 'perception', 'vision', 'attention', 'staircase', 'focus'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '↑', '→', '↓'], action: 'The spot where the patch was' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trials_created':
        return `${d.stripe} stripes · ${d.flashMs} ms flash · ends after ${d.reversals} reversals · starts at ${pct(Number(d.startContrast))}`;
      case 'trial': {
        const head = `#${d.trial} ${pct(Number(d.contrast))}`;
        const tail = `${d.reversal ? ' · reversal' : ''} → next ${pct(Number(d.nextContrast))}`;
        switch (d.result) {
          case 'correct':
            return `✓ ${head} · ${SPOT[String(d.spot)]} · ${d.rtMs} ms${tail}`;
          case 'wrong':
            return `✗ ${head} · was ${SPOT[String(d.spot)]}, said ${SPOT[String(d.answer)]}${tail}`;
          case 'timeout':
            return `✗ ${head} · no answer (was ${SPOT[String(d.spot)]})${tail}`;
          default:
            return null;
        }
      }
      case 'threshold':
        return d.thresholdPct == null ? 'No threshold' : `Threshold ${pct(Number(d.thresholdPct))} after ${d.trials} trials, ${d.reversals} reversals`;
      default:
        return null;
    }
  },
});
