import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, widthLabel } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ColumnReaderGame').then((m) => m.ColumnReaderGame));

export const columnreader = defineGame({
  id: 'columnreader',
  name: 'Column Reader',
  description: 'A passage appears line by line in a narrow column with a dot above the middle of each line. Look only at the dots and take in each whole line, then answer questions; the column widens as you improve. Trains reading with fewer eye stops.',
  icon: '🏛️',
  category: 'language',
  tags: ['reading', 'speed reading', 'comprehension', 'visual span', 'eye movements'],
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
        return `Passage ${d.n}/${d.of}: “${d.title}” · ${d.words} words on ${d.lines} lines · ${widthLabel(Number(d.width))} a line · ${(Number(d.lineMs) / 1000).toFixed(1)} s a line (≈ ${d.wpm} wpm)`;
      case 'passage_read':
        return `Passage ${d.n} shown in ${(Number(d.ms) / 1000).toFixed(1)} s`;
      case 'answer':
        return d.correct
          ? `✓ ${d.n}.${d.q} ${d.question} · ${d.picked} · ${d.rtMs} ms`
          : `✗ ${d.n}.${d.q} ${d.question} · picked ${d.picked} · right: ${d.right} · ${d.rtMs} ms`;
      case 'width_change':
        return `${d.right}/${d.of} right · column ${Number(d.to) > Number(d.from) ? 'wider' : 'narrower'}: ${d.from} → ${d.to} words`;
      case 'game_over':
        return `Done · ${d.width} words per line on average · ${d.right}/${d.questions} right${d.topGoodWidth ? ` · widest with good understanding ${d.topGoodWidth}` : ''}`;
      default:
        return null;
    }
  },
});
