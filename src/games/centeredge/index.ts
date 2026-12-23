import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./CenterEdgeGame').then((m) => m.CenterEdgeGame));

export const centeredge = defineGame({
  id: 'centeredge',
  name: 'Center & Edge',
  description: 'A vehicle flashes in the middle while a sign flashes near the edge: say which vehicle and where the sign was. The flash gets shorter as you improve.',
  icon: '🚗',
  category: 'speed',
  tags: ['useful-field-of-view', 'peripheral-vision', 'processing-speed', 'divided-attention', 'adaptive'],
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
      { keys: ['1', '←'], action: 'Sedan' },
      { keys: ['2', '→'], action: 'Hatchback' },
      { keys: ['1–8'], action: 'Sign spot, clockwise from the top left' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trial_started':
        return `Trial ${d.n} · flash ${d.flashMs} ms${Number(d.distractors) ? ` · ${d.distractors} distractors` : ''}`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} Trial ${d.n} (${d.flashMs} ms): ${d.saidVehicle ?? '—'}${d.saidVehicle === d.vehicle ? '' : ` (was ${d.vehicle})`}, spot ${d.saidSpot}${d.saidSpot === d.spot ? '' : ` (was ${d.spot})`}`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.trials} fully right · final flash ${d.finalMs} ms · threshold ${d.thresholdMs} ms`;
      default:
        return null;
    }
  },
});
