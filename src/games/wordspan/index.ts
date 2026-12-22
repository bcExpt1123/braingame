import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./WordSpanGame').then((m) => m.WordSpanGame));

export const wordspan = defineGame({
  id: 'wordspan',
  name: 'Word Span',
  description: 'Keep your eyes on a dot. Two short words flash at once, one on each side; say whether they were the same, or pick the two you saw. The gap widens as you improve. Trains a wider reading span.',
  icon: '↔️',
  category: 'attention',
  tags: ['reading', 'visual span', 'peripheral vision', 'speed reading', 'words'],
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
      { keys: ['S', '←'], action: 'Same' },
      { keys: ['D', '→'], action: 'Different' },
      { keys: ['1', '2', '3', '4', '5', '6'], action: 'Pick a word (which words)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'trial_started':
        return `Flash ${d.n} · gap ${d.gap}`;
      case 'answer': {
        const words = d.left === d.right ? `“${d.left}” twice` : `“${d.left}” · “${d.right}”`;
        const said = d.picked !== undefined ? `picked ${d.picked} (${d.found}/2)` : d.saidSame ? 'said same' : 'said different';
        return `${d.correct ? '✓' : '✗'} ${d.n}: ${words} at gap ${d.gap} · ${said}${d.nextGap !== undefined ? ` · gap → ${d.nextGap}` : ''}`;
      }
      case 'game_over':
        return `Done · ${d.right}/${d.trials} right · widest gap read reliably ${d.reliableGap || '—'} · widest right ${d.widestRight || '—'}`;
      default:
        return null;
    }
  },
});
