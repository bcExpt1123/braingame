import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { STATION_MARKS } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RailSwitcherGame').then((m) => m.RailSwitcherGame));

const mark = (c: unknown) => STATION_MARKS[Number(c)] ?? '?';

export const railswitcher = defineGame({
  id: 'railswitcher',
  name: 'Rail Switcher',
  description: 'Colored trains roll into a branching rail network. Flip the switches so each one reaches the station of its color, while trains come quicker and more stations open. Trains divided attention and planning.',
  icon: '🚂',
  category: 'attention',
  tags: ['divided-attention', 'planning', 'real-time', 'multitasking'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1–7'], action: 'Flip that switch' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.stations} stations (${d.open} open) · ${d.durationSec} s · ${d.speed} trains`;
      case 'train_in':
        return `Train ${d.train} ${mark(d.color)} in at ${d.at} s`;
      case 'delivered':
        return `✓ Train ${d.train} ${mark(d.color)} home at ${d.at} s`;
      case 'wrong_station':
        return `✗ Train ${d.train} ${mark(d.color)} reached ${mark(d.station)} at ${d.at} s`;
      case 'station_open':
        return `Station ${mark(d.color)} opened at ${d.at} s`;
      case 'time_up':
        return `Time up · ${d.delivered} home, ${d.wrong} wrong, ${d.running} still running · ${d.flips} flips`;
      default:
        return null;
    }
  },
});
