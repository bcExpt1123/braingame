import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, modeName, normalizeSettings, type MathMode } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./QuickMathGame').then((m) => m.QuickMathGame));

export const quickmath = defineGame({
  id: 'quickmath',
  name: 'Quick Math',
  description: 'Solve as many arithmetic problems as you can before time runs out. They get harder as you go.',
  icon: '🧮',
  category: 'math',
  tags: ['arithmetic', 'mental-math', 'numbers', 'timed', 'speed'],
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
        return `${modeName(d.mode as MathMode)} · ${d.durationSec} s · from level ${d.startLevel}`;
      case 'answer': {
        const solved = String(d.problem).replace('?', String(d.expected));
        return d.correct
          ? `✓ #${d.n} ${solved} · ${d.rtMs} ms · L${d.level}${Number(d.streak) >= 3 ? ` · streak ${d.streak}` : ''}`
          : `✗ #${d.n} ${d.problem}, answered ${d.given} (is ${d.expected}) · ${d.rtMs} ms · L${d.level}`;
      }
      case 'level_up':
        return `Level up → ${d.level}`;
      case 'time_up':
        return `Time! ${d.correct} correct, ${d.errors} wrong · ${d.perMinute}/min`;
      default:
        return null;
    }
  },
});
