import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { capacityLabel, DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./PickupRouteGame').then((m) => m.PickupRouteGame));

const list = (v: unknown) => (Array.isArray(v) ? v.join(', ') : String(v));

export const pickuproute = defineGame({
  id: 'pickuproute',
  name: 'Pickup Route',
  description: 'Drive a van with limited fuel around a road map, collect every crate and bring them home. A small van means extra trips, so plan the order before you set off. Trains planning.',
  icon: '🚚',
  category: 'logic',
  tags: ['planning', 'routing', 'puzzle', 'working-memory'],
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
      { keys: ['←', '↑', '→', '↓'], action: 'Drive along a road' },
      { keys: ['U', 'Backspace'], action: 'Undo a move' },
      { keys: ['R'], action: 'Restart the map' },
      { keys: ['Enter'], action: 'Next map' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'map_started':
        return `Map ${d.map}: ${d.items} crates · ${capacityLabel(Number(d.capacity))} · ${d.budget} fuel (shortest ${d.optimal})`;
      case 'loaded':
        return `Loaded crate ${list(d.crates)} · ${d.fuelLeft} fuel left`;
      case 'unloaded':
        return `Home with crate ${list(d.crates)} · ${d.fuelLeft} fuel left`;
      case 'map_cleared':
        return `✓ Map ${d.map} cleared with ${d.used}/${d.budget} fuel (shortest ${d.optimal}) · ${d.fuelLeft} left`;
      case 'out_of_fuel':
        return `✗ Map ${d.map}: out of fuel with ${d.home}/${d.items} crates home`;
      case 'map_restarted':
        return `↺ Map ${d.map} restarted after ${d.fuelUsed} moves`;
      case 'all_cleared':
        return `All maps cleared · ${d.fuelLeft} fuel saved · ${d.resets} restarts`;
      default:
        return null;
    }
  },
});
