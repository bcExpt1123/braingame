import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MeaningInkGame').then((m) => m.MeaningInkGame));

const yesNo = (v: unknown) => (v ? 'yes' : 'no');

export const meaningink = defineGame({
  id: 'meaningink',
  name: 'Meaning vs Ink',
  description: 'Two words appear. Does the meaning of the left word match the ink color of the right word? Answer yes or no as fast as you can. Trains response inhibition.',
  icon: '🖋️',
  category: 'attention',
  tags: ['color-match', 'stroop', 'inhibition', 'reaction-time', 'colors', 'words', 'timed'],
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
        return `${d.durationSec} s · ${d.colors} colors · ${d.conflictPct}% conflict`;
      case 'answer': {
        const card = `${d.left} vs ${String(d.word).toUpperCase()} in ${d.ink}${d.conflict ? ' (conflict)' : ''}`;
        return d.correct
          ? `✓ #${d.n} ${card}: ${yesNo(d.said)} · ${d.rtMs} ms · ×${d.multiplier}`
          : `✗ #${d.n} ${card}: said ${yesNo(d.said)}, it was ${yesNo(d.match)} · ${d.rtMs} ms`;
      }
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered}${d.conflictCostMs != null ? ` · conflict cost ${d.conflictCostMs} ms` : ''}`;
      default:
        return null;
    }
  },
});
