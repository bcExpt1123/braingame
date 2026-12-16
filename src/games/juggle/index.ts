import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./JuggleGame').then((m) => m.JuggleGame));

export const juggle = defineGame({
  id: 'juggle',
  name: 'Juggle Numbers',
  description: 'Numbers appear on a row of balls, then the balls are juggled about. When they land, type the numbers in their first order (or backwards). Trains working memory under distraction.',
  icon: '🤹',
  category: 'memory',
  tags: ['working-memory', 'digit-span', 'distraction', 'numbers', 'order', 'motion'],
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
      { keys: ['0–9'], action: 'Type a number' },
      { keys: ['Backspace'], action: 'Delete the last number' },
      { keys: ['Enter'], action: 'Done' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.round}: ${d.balls} balls`;
      case 'round_result':
        return `${d.perfect ? '✓' : '✗'} Round ${d.round}: ${d.correct}/${d.of} in place · shown ${d.shown} · wanted ${d.expected} · typed ${d.answer} · ${d.throws} trades`;
      case 'game_summary':
        return `Right by place: ${d.byPlace}`;
      default:
        return null;
    }
  },
});
