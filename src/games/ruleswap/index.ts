import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./RuleSwapGame').then((m) => m.RuleSwapGame));

export const ruleswap = defineGame({
  id: 'ruleswap',
  name: 'Rule Swap Tiles',
  description: 'Match a tile to one of two choices, by shape or by color, depending on a cue that changes from trial to trial. Trains cognitive flexibility.',
  icon: '🔀',
  category: 'attention',
  tags: ['task-switching', 'flexibility', 'shapes', 'colors', 'switch-cost'],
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
      { keys: ['←'], action: 'Left tile' },
      { keys: ['→'], action: 'Right tile' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.trials} trials · ${d.switchRate} switches · cue ${d.cue}`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} #${d.n} ${d.rule}${d.switched ? ' (switch)' : ''} · ${d.target} · ${d.rtMs} ms`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.trials} right · switch cost ${d.switchCostMs} ms`;
      default:
        return null;
    }
  },
});
