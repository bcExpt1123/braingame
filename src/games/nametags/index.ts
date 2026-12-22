import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./NameTagsGame').then((m) => m.NameTagsGame));

export const nametags = defineGame({
  id: 'nametags',
  name: 'Name Tags',
  description: 'Meet a series of people, each with a name (and optionally a job). Later they come back in a different order: pick the right name for each. Trains associative memory.',
  icon: '🏷️',
  category: 'memory',
  tags: ['face-name', 'associative-memory', 'names', 'faces', 'recall'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Tab', 'Enter'], action: 'Move to a name or job and pick it' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${d.people} people per round · ${d.study} study · ${d.details === 'job' ? 'name + job' : 'names'}`;
      case 'match': {
        const who = d.job ? `${d.name} the ${d.job}` : `${d.name}`;
        if (d.nameRight && d.jobRight !== false) return `✓ Round ${d.round}: ${who} · ${d.rtMs} ms · +${d.points}`;
        const wrong = [!d.nameRight && `called ${d.givenName}`, d.jobRight === false && `said ${d.givenJob}`].filter(Boolean).join(', ');
        return `✗ Round ${d.round}: ${who} (${wrong}) · ${d.points}`;
      }
      case 'finished':
        return `Done · ${d.names} of ${d.tests} names right${d.jobs != null ? ` · ${d.jobs} jobs right` : ''} · ${d.wrong} wrong`;
      default:
        return null;
    }
  },
});
