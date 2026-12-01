import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SequenceGame').then((m) => m.SequenceGame));

const lives = (n: unknown) => `${n} ${Number(n) === 1 ? 'life' : 'lives'} left`;

export const sequence = defineGame({
  id: 'sequence',
  name: 'Sequence Recall',
  description: 'Watch squares light up or digits flash by, then repeat them. Each success adds one more. Trains memory span.',
  icon: '🔢',
  category: 'memory',
  tags: ['memory-span', 'sequence', 'short-term-memory', 'digits', 'grid', 'working-memory'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `#${d.round} · ${d.length} items · ${lives(d.livesLeft)}`;
      case 'recalled':
        return `✓ #${d.round} ${d.length} items: ${d.sequence} · ${d.timeMs} ms`;
      case 'wrong':
        return `✗ #${d.round} ${d.length} items: ${d.sequence}, entered ${d.entered} (wrong at item ${d.at}) · ${lives(d.livesLeft)}`;
      case 'game_over':
        return d.reason === 'max'
          ? `Perfect run: recalled the longest sequence (${d.maxLength})`
          : `Out of lives · best span ${d.bestSpan} · ${d.recalled} recalled`;
      default:
        return null;
    }
  },
});
