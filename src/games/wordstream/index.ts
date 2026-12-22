import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, chunkLabel, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WordStreamGame').then((m) => m.WordStreamGame));

export const wordstream = defineGame({
  id: 'wordstream',
  name: 'Word Stream',
  description: 'A short passage plays one word (or a few) at a time in the same spot, at a set speed. Then answer questions about it; good answers raise the speed. Trains reading fast without losing the meaning.',
  icon: '🌊',
  category: 'language',
  tags: ['reading', 'speed reading', 'comprehension', 'attention'],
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
      { keys: ['Enter', 'Space'], action: 'Start the passage / next question' },
      { keys: ['1', '2', '3', '4'], action: 'Pick an answer' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'passage_started':
        return `Passage ${d.n}/${d.of}: “${d.title}” · ${d.words} words in ${d.chunks} frames · ${d.wpm} wpm · ${chunkLabel(Number(d.chunk))} at a time`;
      case 'passage_read':
        return `Passage ${d.n} played in ${(Number(d.ms) / 1000).toFixed(1)} s at ${d.wpm} wpm`;
      case 'answer':
        return d.correct
          ? `✓ ${d.n}.${d.q} ${d.question} · ${d.picked} · ${d.rtMs} ms`
          : `✗ ${d.n}.${d.q} ${d.question} · picked ${d.picked} · right: ${d.right} · ${d.rtMs} ms`;
      case 'speed_change':
        return `${d.right}/${d.of} right · speed ${Number(d.to) > Number(d.from) ? 'up' : 'down'}: ${d.from} → ${d.to} wpm`;
      case 'game_over':
        return `Done · ${d.wpm} wpm average · ${d.right}/${d.questions} right${d.topGoodWpm ? ` · fastest with good understanding ${d.topGoodWpm} wpm` : ''}`;
      default:
        return null;
    }
  },
});
