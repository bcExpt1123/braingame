import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./MemoryWalkGame').then((m) => m.MemoryWalkGame));

const VERDICT = { right: '✓', elsewhere: '≈', wrong: '✗' } as Record<string, string>;

export const memorywalk = defineGame({
  id: 'memorywalk',
  name: 'Memory Walk',
  description: 'Walk through a small house, room by room, and picture an item at each stop. Then walk the route again and say what was at each one. Teaches the memory palace technique.',
  icon: '🏠',
  category: 'memory',
  tags: ['memory-palace', 'method-of-loci', 'visualization', 'technique', 'spatial-memory'],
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
      { keys: ['1–6'], action: 'Pick a choice' },
      { keys: ['Enter'], action: 'Answer (typing)' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'walk':
        return `${d.stops} stops · ${Number(d.stopMs) / 1000} s each · ${d.order} · ${d.answer}: ${d.items}`;
      case 'answer':
        return `${VERDICT[String(d.verdict)] ?? ''} #${d.n} ${d.stop}: ${d.said ?? 'don’t know'}${d.verdict === 'right' ? '' : ` (it was ${d.item})`} · ${(Number(d.rtMs) / 1000).toFixed(1)} s`;
      case 'results':
        return `${d.right} of ${d.stops} right${d.elsewhere ? `, ${d.elsewhere} at another stop` : ''} · ${d.rooms}`;
      default:
        return null;
    }
  },
});
