import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./SteadyTraceGame').then((m) => m.SteadyTraceGame));

export const steadytrace = defineGame({
  id: 'steadytrace',
  name: 'Steady Trace',
  description: 'Keep your pointer inside a ring that wanders around the board. It speeds up, shrinks and turns less predictably as you go. Trains smooth eye tracking and a steady hand.',
  icon: '🌀',
  category: 'attention',
  tags: ['tracking', 'pursuit', 'hand-eye', 'steadiness', 'fine-motor', 'focus'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '↑', '→', '↓'], action: 'Arrow-key mode: steer the dot' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.durationSec} s · ${d.size} ring · ${d.speed}${d.control === 'keys' ? ' · arrow keys' : ''}${d.capped ? ' · speed capped (reduced motion)' : ''}`;
      case 'stage':
        return `▲ Stage ${d.stage}: faster, smaller ring`;
      case 'streak':
        return `Streak ${d.sec} s inside${Number(d.blocks) > 0 ? ` (+${d.blocks} bonus)` : ''}`;
      default:
        return null;
    }
  },
});
