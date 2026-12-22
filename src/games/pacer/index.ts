import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, guideLabel, normalizeSettings, type Guide } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./PacerGame').then((m) => m.PacerGame));

export const pacer = defineGame({
  id: 'pacer',
  name: 'Reading Pacer',
  description: 'A whole passage is on the page and a guide moves through it line by line at a set speed. Keep up, then answer questions; the speed adapts to your answers. Trains steady reading with fewer backward glances.',
  icon: '📖',
  category: 'language',
  tags: ['reading', 'speed reading', 'comprehension', 'pacing', 'eye movements'],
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
      { keys: ['Enter', 'Space'], action: 'Start reading / Done (free) / next question' },
      { keys: ['1', '2', '3', '4'], action: 'Pick an answer' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'passage_started':
        return `Passage ${d.n}/${d.of}: “${d.title}” · ${d.words} words on ${d.lines} lines · ${d.wpm ? `${d.wpm} wpm · ` : ''}${guideLabel(d.guide as Guide).toLowerCase()}`;
      case 'passage_read':
        return `Read passage ${d.n} in ${(Number(d.ms) / 1000).toFixed(1)} s · ${d.wpm} wpm`;
      case 'answer':
        return d.correct
          ? `✓ ${d.n}.${d.q} ${d.question} · ${d.picked} · ${d.rtMs} ms`
          : `✗ ${d.n}.${d.q} ${d.question} · picked “${d.picked}”, right: “${d.right}” · ${d.rtMs} ms`;
      case 'speed_change':
        return `${Number(d.to) > Number(d.from) ? '▲ Faster' : '▼ Slower'}: ${d.from} → ${d.to} wpm (${d.right}/${d.of} right)`;
      case 'game_over':
        return `Done · ${d.wpm} wpm · ${d.right}/${d.questions} right`;
      default:
        return null;
    }
  },
});
