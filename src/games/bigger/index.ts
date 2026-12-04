import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, opSetName, type OpSet } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./BiggerGame').then((m) => m.BiggerGame));

const CHOICE_TEXT: Record<string, string> = { left: 'left', right: 'right', equal: 'equal' };

export const bigger = defineGame({
  id: 'bigger',
  name: 'Which Is Bigger',
  description: 'Two sums side by side, such as 7 × 8 and 9 × 6. Tap the bigger one, or Equal, as fast as you can. Trains quick arithmetic reasoning.',
  icon: '⚖️',
  category: 'math',
  tags: ['arithmetic', 'comparison', 'mental-math', 'estimation', 'speed', 'timed'],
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
        return `${opSetName(d.ops as OpSet)} · ${d.range} numbers · ${d.durationSec} s · Equal ${d.allowEqual ? 'on' : 'off'} · first: ${d.first}`;
      case 'answer':
        return d.correct
          ? `✓ #${d.n} ${d.pair} → ${CHOICE_TEXT[String(d.given)]} (${d.values}) · ${d.rtMs} ms`
          : `✗ #${d.n} ${d.pair} → said ${CHOICE_TEXT[String(d.given)]}, it was ${CHOICE_TEXT[String(d.expected)]} (${d.values}) · ${d.rtMs} ms`;
      case 'time_up':
        return `Time up · ${d.correct} right, ${d.wrong} wrong of ${d.answered}`;
      default:
        return null;
    }
  },
});
