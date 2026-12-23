import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./PointDriftGame').then((m) => m.PointDriftGame));

export const pointdrift = defineGame({
  id: 'pointdrift',
  name: 'Point or Drift',
  description: 'Leaves float across the screen. Orange: answer the way they point. Green: answer the way they move. Trains task switching.',
  icon: '🍂',
  category: 'attention',
  tags: ['task-switching', 'flexibility', 'motion', 'reaction-time', 'switch-cost'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['←', '↑', '→', '↓'], action: 'Answer a direction (W A S D too)' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.trials} trials · ${d.switchRate} switches · ${d.speed}`;
      case 'answer': {
        const mark = d.result === 'correct' ? '✓' : '✗';
        return `${mark} #${d.n} ${d.task === 'point' ? 'orange (point)' : 'green (move)'}${d.switched ? ' · switch' : ''} · point ${d.point}, move ${d.move} · ${d.result === 'miss' ? 'no answer' : `said ${d.said} · ${d.rtMs} ms`}`;
      }
      case 'game_over':
        return `Done · ${d.correct} of ${d.trials} right · switch cost ${d.switchCostMs} ms`;
      default:
        return null;
    }
  },
});
