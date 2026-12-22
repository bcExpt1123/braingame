import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./UniquePicksGame').then((m) => m.UniquePicksGame));

export const uniquepicks = defineGame({
  id: 'uniquepicks',
  name: 'Unique Picks',
  description: 'Tap an item you haven’t picked before. The tray reshuffles after every pick and sometimes gains a new item; a repeat ends the round. Trains self-ordered working memory.',
  icon: '🧺',
  category: 'memory',
  tags: ['working-memory', 'self-ordered', 'shapes', 'no-timer'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to an item and pick it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Round ${d.round} · ${d.tray} items`;
      case 'pick':
        return `✓ #${d.n} ${d.item} · ${d.tray} in tray · +${d.points}${d.added ? ` · new: ${d.added}` : ''}`;
      case 'repeat':
        return `✗ Round ${d.round}: ${d.item} again (first picked #${d.firstAt}) · ${d.picks} unique`;
      case 'round_cleared':
        return `★ Round ${d.round} cleared · ${d.picks} unique`;
      case 'game_over':
        return `Done · ${d.picks} unique picks · ${d.cleared} cleared · best round ${d.bestRound}`;
      default:
        return null;
    }
  },
});

