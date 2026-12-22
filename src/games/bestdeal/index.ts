import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./BestDealGame').then((m) => m.BestDealGame));

export const bestdeal = defineGame({
  id: 'bestdeal',
  name: 'Best Deal',
  description: 'Two or three groups of coins or price tags appear. Pick the one worth the most, as fast as you can. Trains quick estimation and comparison.',
  icon: '🪙',
  category: 'math',
  tags: ['estimation', 'addition', 'money', 'comparison', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3'], action: 'Pick group A, B or C' }, { keys: ['←', '↓', '→'], action: 'Pick the left, middle or right group' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.kind} · ${d.groups} groups of ${d.items} · ${d.closeness} · ${d.rounds} rounds`;
      case 'round_shown':
        return `Round ${d.n} (${d.kind}): ${d.groups}`;
      case 'answer':
        if (d.given == null) return `⏱ #${d.n} ${d.totals}: time ran out (it was ${d.expected})`;
        return d.correct
          ? `✓ #${d.n} ${d.totals} → ${d.given} · ${d.rtMs} ms · +${d.speedBonus} speed`
          : `✗ #${d.n} ${d.totals} → picked ${d.given}, it was ${d.expected} · ${d.rtMs} ms`;
      case 'finished':
        return `Done · ${d.correct} right, ${d.wrong} wrong, ${d.timeouts} timed out`;
      default:
        return null;
    }
  },
});
