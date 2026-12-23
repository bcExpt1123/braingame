import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { formatClock } from './clock';
import { itemById } from './engine';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./RememberToGame').then((m) => m.RememberToGame));

const clock = (ms: unknown) => formatClock(Number(ms) || 0);
const what = (d: Record<string, unknown>) => (d.kind === 'card' && d.item ? `${itemById(String(d.item)).emoji} card` : 'time');

export const rememberto = defineGame({
  id: 'rememberto',
  name: 'Remember To',
  description: 'Sort a steady stream of cards while holding a few things to do later, like “press W when you see the boat” or “press E at 1:30”. Nothing reminds you. Trains remembering to do things later.',
  icon: '📌',
  category: 'memory',
  tags: ['prospective-memory', 'dual-task', 'time', 'monitoring'],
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
      { keys: ['F', '←'], action: 'Sort as an animal' },
      { keys: ['J', '→'], action: 'Sort as a thing' },
      { keys: ['Q', 'W', 'E', 'R'], action: 'Reminder keys' },
      { keys: ['C'], action: 'Open the clock' },
    ],
  },
  formatEvent: (e) => {
    const d = (e.data ?? {}) as Record<string, unknown>;
    switch (e.type) {
      case 'reminders_shown': {
        const rs = (d.reminders as { key: string; kind: string; item?: string; at?: number }[]) ?? [];
        return `Reminders: ${rs.map((x) => (x.kind === 'card' ? `${x.key} on ${itemById(x.item!).emoji}` : `${x.key} at ${clock(x.at)}`)).join(', ')}`;
      }
      case 'round_started':
        return `Cards start after ${d.studySec} s of study · ${d.minutes} min · ${d.speed} cards`;
      case 'reminder_done':
        return `✓ ${d.key} (${what(d)}) due ${clock(d.due)}, pressed at ${clock(d.at)}`;
      case 'reminder_missed':
        return `✗ ${d.key} (${what(d)}) due ${clock(d.due)}: missed`;
      case 'false_alarm':
        return `✗ ${d.key} pressed at ${clock(d.at)}: not due`;
      case 'clock_opened':
        return `🕒 Clock opened at ${d.shows}`;
      case 'sort_wrong':
        return `Card ${d.card} ${itemById(String(d.item)).emoji} sorted as ${d.said}`;
      case 'card_missed':
        return null;
      case 'round_over':
        return `Round over · ${d.onTime}/${d.occasions} reminders on time · ${d.falseAlarms} false alarms · ${d.cardsRight} cards right · clock opened ${d.clockOpens}×`;
      default:
        return null;
    }
  },
});
