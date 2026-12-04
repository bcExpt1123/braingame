import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SameLastGame').then((m) => m.SameLastGame));

const yesNo = (v: unknown) => (v ? 'same' : 'different');

export const samelast = defineGame({
  id: 'samelast',
  name: 'Same as Last?',
  description: 'Symbols appear one at a time. Is each one the same as the one just before? Answer as fast as you can. Trains processing speed.',
  icon: '🔁',
  category: 'speed',
  tags: ['speed-match', 'processing-speed', 'reaction-time', '1-back', 'symbols', 'timed'],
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
        return `${d.durationSec} s · ${d.symbols} symbols · ${d.matchPct}% same · first: ${d.first}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.prev} → ${d.symbol}: ${yesNo(d.said)} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${d.prev} → ${d.symbol}: said ${yesNo(d.said)}, it was ${yesNo(d.same)} · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered}`;
      default:
        return null;
    }
  },
});
