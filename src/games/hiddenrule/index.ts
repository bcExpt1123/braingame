import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./HiddenRuleGame').then((m) => m.HiddenRuleGame));

export const hiddenrule = defineGame({
  id: 'hiddenrule',
  name: 'Hidden Rule',
  description: 'Sort cards under four key cards. You are only told right or wrong: work out whether the rule is color, shape or count. Then it changes. Trains rule finding and flexibility.',
  icon: '🃏',
  category: 'logic',
  tags: ['card-sorting', 'rule-finding', 'flexibility', 'set-shifting', 'reasoning', 'feedback'],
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
      case 'game_started':
        return `${d.cards} cards · rule changes after about ${d.switchAfter} right · ${d.attributes === 3 ? 'color, shape or count' : 'color or shape'}`;
      // Sorts don't say which rule was in force: the log is on screen during play.
      case 'sort':
        return `${d.correct ? '✓' : '✗'} #${d.n} ${d.card} → key ${d.key} · ${d.rtMs} ms`;
      case 'rules_revealed':
        return `Rules: ${d.rules} · ${d.categories} worked out · ${d.perseverative} sorted by the old rule`;
      default:
        return null;
    }
  },
});
