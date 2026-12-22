import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TextHunterGame').then((m) => m.TextHunterGame));

export const texthunter = defineGame({
  id: 'texthunter',
  name: 'Text Hunter',
  description: 'You get a question or a target, like a name, a date or a number, and then a full page of text. Tap the word or phrase that answers it as fast as you can. Trains scanning and skimming.',
  icon: '🔎',
  category: 'speed',
  tags: ['reading', 'scanning', 'skimming', 'visual search', 'comprehension'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: {
    keys: [{ keys: ['Enter', 'Space'], action: 'Show the page' }],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.n}/${d.of}: ${d.prompt} · “${d.passage}”, ${d.words} words · par ${(Number(d.parMs) / 1000).toFixed(1)} s`;
      case 'wrong_tap':
        return `✗ Tapped “${d.word}” at ${(Number(d.ms) / 1000).toFixed(1)} s`;
      case 'found':
        return `✓ Found “${d.word}” in ${(Number(d.ms) / 1000).toFixed(1)} s (par ${(Number(d.parMs) / 1000).toFixed(1)} s) · bonus ${d.bonus}${Number(d.wrongTaps) ? ` · ${d.wrongTaps} wrong` : ''}`;
      case 'timeout':
        return `⏱ Time’s up: the answer was “${d.answer}”`;
      case 'game_over':
        return `Done · found ${d.finds}/${d.rounds} · bonus ${d.bonus} · ${d.wrongTaps} wrong taps`;
      default:
        return null;
    }
  },
});
