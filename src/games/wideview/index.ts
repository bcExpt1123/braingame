import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./WideViewGame').then((m) => m.WideViewGame));

export const wideview = defineGame({
  id: 'wideview',
  name: 'Wide View',
  description: 'A symbol flashes in the center while a star flashes near the edge. Say which symbol it was and where the star was. The flash gets shorter as you improve. Trains your useful field of view.',
  icon: '🔭',
  category: 'attention',
  tags: ['useful-field-of-view', 'peripheral', 'divided-attention', 'speed', 'adaptive'],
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
      { keys: ['1', '2', '3', '4'], action: 'Center symbol' },
      { keys: ['1', '…', '8'], action: 'Star spot, clockwise from the top' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trial_started':
        return `Trial ${d.n} · ${d.flashMs} ms`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} #${d.n} (${d.flashMs} ms): ${d.symbol}${d.saidSymbol === d.symbol ? '' : ` (said ${d.saidSymbol})`}, spot ${d.spot}${d.saidSpot === d.spot ? '' : ` (said ${d.saidSpot})`}`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.trials} fully right · final ${d.finalMs} ms · settled near ${d.thresholdMs} ms`;
      default:
        return null;
    }
  },
});
