import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./RecipeScalerGame').then((m) => m.RecipeScalerGame));

export const recipescaler = defineGame({
  id: 'recipescaler',
  name: 'Recipe Scaler',
  description: 'A recipe for some servings: work out each amount for a new number of servings (halve, double, ×1½, ×¾ …). Trains fractions and proportional reasoning.',
  icon: '🧁',
  category: 'math',
  tags: ['fractions', 'ratios', 'proportions', 'everyday-math', 'no-timer'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab'], action: 'Next amount' }, { keys: ['Enter'], action: 'Check, then next recipe' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'recipe_shown':
        return `Recipe ${d.n}: ${d.name} · ${d.from} → ${d.to} servings (${d.factor})`;
      case 'recipe_checked':
        return `${d.wrong === 0 ? '✓' : '·'} ${d.name} ${d.factor}: ${d.correct} right, ${d.wrong} wrong · ${d.lines}`;
      case 'game_over':
        return `Done · ${d.correct} amounts right, ${d.wrong} wrong · ${d.perfect} perfect recipes`;
      default:
        return null;
    }
  },
});
