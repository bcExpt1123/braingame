import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./NumSeqGame').then((m) => m.NumSeqGame));

export const numseq = defineGame({
  id: 'numseq',
  name: 'Number Sequences',
  description: 'Spot the rule and type the next number: steps, multiples, two sequences woven together and more. Trains pattern reasoning.',
  icon: '📈',
  category: 'logic',
  tags: ['sequences', 'patterns', 'numbers', 'reasoning', 'logic', 'math'],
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
      case 'puzzle_shown':
        return `#${d.n} (level ${d.level}): ${d.terms}, ?`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.expected} · ${(Number(d.rtMs) / 1000).toFixed(1)} s · ${d.rule}`
          : `✗ #${d.n} said ${d.given}, was ${d.expected} · ${(Number(d.rtMs) / 1000).toFixed(1)} s · ${d.rule}`;
      default:
        return null;
    }
  },
});
