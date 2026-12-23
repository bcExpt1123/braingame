import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SameLastOverdriveGame').then((m) => m.SameLastOverdriveGame));

const KIND: Record<string, string> = { last: 'last', before: 'two back', neither: 'neither' };
const said = (v: unknown) => (v == null ? 'no answer' : KIND[String(v)] ?? String(v));

export const samelastod = defineGame({
  id: 'samelastod',
  name: 'Same as Last? Overdrive',
  description: 'A faster Same as Last? with three answers: is each symbol the same as the last one, the one before that, or neither? 2 s per symbol. Trains processing speed and updating.',
  icon: '⏩',
  category: 'speed',
  tags: ['speed-match', 'processing-speed', 'updating', '2-back', 'symbols', 'timed'],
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
      { keys: ['←', '1'], action: 'Same as the last one' },
      { keys: ['↓', '2'], action: 'Same as the one two back' },
      { keys: ['→', '3'], action: 'Neither' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.symbols} symbols · first: ${d.first}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.symbols}: ${said(d.said)} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${d.symbols}: ${said(d.said)}, it was ${said(d.kind)}${d.said == null ? '' : ` · ${d.rtMs} ms`}`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong, ${d.missed} missed of ${d.answered}`;
      default:
        return null;
    }
  },
});
