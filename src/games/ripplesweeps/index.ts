import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RippleSweepsGame').then((m) => m.RippleSweepsGame));

const SAY: Record<string, string> = { 'out-out': 'out, out', 'out-in': 'out, in', 'in-out': 'in, out', 'in-in': 'in, in' };

export const ripplesweeps = defineGame({
  id: 'ripplesweeps',
  name: 'Ripple Sweeps',
  description: 'Two ring patterns flash in a row, each moving outward or inward. Tap the pattern you saw. It gets faster as you improve. Trains visual processing speed.',
  icon: '💫',
  category: 'speed',
  tags: ['visual-processing', 'motion', 'processing-speed', 'adaptive', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Out-out, out-in, in-out, in-in' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Start ${d.startMs} ms · ${d.contrast} contrast · ${d.trials} trials`;
      case 'answer':
        if (d.given == null) return `⏱ #${d.n} at ${d.durationMs} ms: time ran out (${SAY[String(d.pattern)]})`;
        return d.correct ? `✓ #${d.n} at ${d.durationMs} ms: ${SAY[String(d.pattern)]} · ${d.rtMs} ms · +${d.points}` : `✗ #${d.n} at ${d.durationMs} ms: said ${SAY[String(d.given)]}, it was ${SAY[String(d.pattern)]}`;
      case 'finished':
        return `Done · ${d.correct} of ${d.trials} right · patterns ended at ${d.finalMs} ms${d.bestMs ? ` · best ${d.bestMs} ms` : ''}`;
      default:
        return null;
    }
  },
});
