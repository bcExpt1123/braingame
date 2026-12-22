import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./SweepOrderGame').then((m) => m.SweepOrderGame));

export const sweeporder = defineGame({
  id: 'sweeporder',
  name: 'Sweep Order',
  description: 'Ring patterns ripple in and out one after another. Then put them in the order you saw them. Trains visual working memory.',
  icon: '🌀',
  category: 'memory',
  tags: ['visual-working-memory', 'sequence', 'order', 'ripples', 'adaptive'],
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
      { keys: ['1–8'], action: 'Place a pattern' },
      { keys: ['Backspace'], action: 'Take the last one back' },
      { keys: ['Enter'], action: 'Check, then next round' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.n} · ${d.length} patterns: ${Array.isArray(d.sequence) ? d.sequence.join(' → ') : ''}`;
      case 'answer':
        return `${d.right === d.length ? '✓' : '✗'} Round ${d.n}: ${d.right} of ${d.length} in place · order given ${Array.isArray(d.order) ? d.order.join(' ') : ''}`;
      case 'game_over':
        return `Done · ${d.placedRight} of ${d.placed} placed right · ${d.perfect} perfect rounds · longest ${d.longest || '—'}`;
      default:
        return null;
    }
  },
});
