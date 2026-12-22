import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./EdgeFlashGame').then((m) => m.EdgeFlashGame));

export const edgeflash = defineGame({
  id: 'edgeflash',
  name: 'Edge Flash',
  description: 'Cards flash briefly around the edge of the screen. Tap the two spots that held matching cards. The flash gets shorter as you improve.',
  icon: '🎴',
  category: 'speed',
  tags: ['peripheral-vision', 'processing-speed', 'visual-search', 'adaptive'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1–8'], action: 'Pick a card, numbered clockwise from the top left' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    const list = (v: unknown) => (Array.isArray(v) ? v.join(' & ') : '');
    switch (e.type) {
      case 'trial_started':
        return `Trial ${d.n} · ${d.cards} cards · flash ${d.flashMs} ms · pair: ${d.symbol}`;
      case 'answer':
        return `${d.correct ? '✓' : '✗'} Trial ${d.n} (${d.flashMs} ms): picked ${list(d.picked)}${d.correct ? '' : `, pair was ${list(d.pair)}`}`;
      case 'game_over':
        return `Done · ${d.correct} of ${d.trials} pairs · final flash ${d.finalMs} ms · settled near ${d.thresholdMs} ms`;
      default:
        return null;
    }
  },
});
