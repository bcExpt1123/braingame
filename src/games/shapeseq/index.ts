import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ShapeSeqGame').then((m) => m.ShapeSeqGame));

const sec = (ms: unknown) => `${(Number(ms) / 1000).toFixed(1)} s`;

export const shapeseq = defineGame({
  id: 'shapeseq',
  name: 'Shape Sequences',
  description: 'A row of shapes changes by a rule in size, color, rotation or count. Pick the shape that comes next. Trains inductive reasoning.',
  icon: '🔷',
  category: 'logic',
  tags: ['patterns', 'sequences', 'reasoning', 'inductive-reasoning', 'shapes', 'visual'],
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
      case 'puzzle_shown':
        return `#${d.n}: ${d.terms}, ?`;
      case 'answer':
        if (d.timedOut) return `⏱ #${d.n} out of time · was ${d.expected} · ${d.rules}`;
        return d.correct ? `✓ #${d.n} ${d.expected} · ${sec(d.rtMs)} · ${d.rules}` : `✗ #${d.n} picked ${d.given}, was ${d.expected} · ${sec(d.rtMs)} · ${d.rules}`;
      default:
        return null;
    }
  },
});
