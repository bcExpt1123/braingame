import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./OddsOnGame').then((m) => m.OddsOnGame));

export const oddson = defineGame({
  id: 'oddson',
  name: 'Odds On',
  description: 'Two bags of colored marbles, two spinners or two piles of cards. Pick the one that gives the better chance of a given color. Trains probability intuition.',
  icon: '🎲',
  category: 'math',
  tags: ['probability', 'chance', 'fractions', 'comparison', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '1'], action: 'Pick A' }, { keys: ['→', '2'], action: 'Pick B' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.display} · ${d.closeness} · ${d.rounds} rounds`;
      case 'round_shown':
        return `Round ${d.n} (${d.display}): better chance of ${d.target}?`;
      case 'answer': {
        const head = `#${d.n} ${d.target} ${d.odds}${d.trap ? ' (trap)' : ''}`;
        if (d.given == null) return `⏱ ${head}: time ran out (it was ${d.expected})`;
        return d.correct ? `✓ ${head} → ${d.given} · ${d.rtMs} ms · +${d.speedBonus} speed` : `✗ ${head} → picked ${d.given}, it was ${d.expected} · ${d.rtMs} ms`;
      }
      case 'finished':
        return `Done · ${d.correct} right, ${d.wrong} wrong, ${d.timeouts} timed out · traps ${d.trapRight}/${d.trapTotal}`;
      default:
        return null;
    }
  },
});
