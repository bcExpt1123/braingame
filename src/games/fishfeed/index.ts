import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./FishFeedGame').then((m) => m.FishFeedGame));

const faster = (n: unknown) => (Number(n) > 0 ? ` · faster ×${(1 + 0.1 * Number(n)).toFixed(1)}` : '');

export const fishfeed = defineGame({
  id: 'fishfeed',
  name: 'Fish Feeding',
  description: 'Fish swim around a pond. Feed each one exactly once, though fed fish look just like hungry ones. Trains working memory while things move.',
  icon: '🐟',
  category: 'memory',
  tags: ['working-memory', 'divided-attention', 'tracking', 'moving-targets', 'adaptive'],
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
        return `Round ${d.round}/${d.rounds} · ${d.fish} fish${faster(d.speedUps)}`;
      case 'fed':
        return `Fed a fish · ${d.fed}/${d.of}`;
      case 'double_feed':
        return `✗ That fish had already eaten · ${d.fed}/${d.of}`;
      case 'round_cleared':
        return `${d.doubleFeeds ? '✓' : '★'} Round ${d.round}: ${d.fish} fish fed · ${d.doubleFeeds} double ${d.doubleFeeds === 1 ? 'feed' : 'feeds'} · ${(Number(d.timeMs) / 1000).toFixed(1)} s`;
      case 'game_over':
        return `${d.cleanRounds} of ${d.rounds} rounds clean · up to ${d.maxFish} fish`;
      default:
        return null;
    }
  },
});
