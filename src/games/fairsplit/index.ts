import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FairSplitGame').then((m) => m.FairSplitGame));

export const fairsplit = defineGame({
  id: 'fairsplit',
  name: 'Fair Split',
  description: 'Dots are scattered on a board with a line through it. Decide quickly which side has more dots, or whether the split is even. Trains numerical estimation.',
  icon: '⚪',
  category: 'math',
  tags: ['estimation', 'numerosity', 'comparison', 'speed', 'dots'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '→'], action: 'Left or right side has more' }, { keys: ['↓', '='], action: 'Even' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.dots} dots · ${d.closeness} split · ${d.rounds} boards · ${d.itemSec} s each`;
      case 'board_shown':
        return `Board ${d.n} · ${d.dots} dots · line tilted ${d.tiltDeg}°, ${d.offset} off center`;
      case 'answer':
        if (d.given == null) return `⏱ #${d.n} ${d.left} | ${d.right}: time ran out (it was ${d.expected})`;
        return d.correct
          ? `✓ #${d.n} ${d.left} | ${d.right} → ${d.given} · ${d.rtMs} ms · +${d.speedBonus} speed`
          : `✗ #${d.n} ${d.left} | ${d.right} → said ${d.given}, it was ${d.expected} · ${d.rtMs} ms`;
      case 'finished':
        return `Done · ${d.correct} right, ${d.wrong} wrong, ${d.timeouts} timed out · even boards ${d.evenRight}/${d.evenTotal}`;
      default:
        return null;
    }
  },
});
