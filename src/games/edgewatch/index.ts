import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./EdgeWatchGame').then((m) => m.EdgeWatchGame));

const at = (ms: unknown) => `${(Number(ms) / 1000).toFixed(1)} s`;

export const edgewatch = defineGame({
  id: 'edgewatch',
  name: 'Edge Watch',
  description: 'Keep a simple task going in the middle while faint lights come on near the edges at unpredictable moments; press when you notice one. Trains staying aware of what is around you.',
  icon: '🔆',
  category: 'attention',
  tags: ['peripheral', 'vigilance', 'divided-attention', 'awareness', 'fast-reading'],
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
      { keys: ['Space'], action: 'The middle disc turned orange' },
      { keys: ['L'], action: 'I noticed an edge light' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'watch_started':
        return `${d.brightness} lights · ${d.distance} · ${d.durationSec} s · ${d.center} middle task`;
      case 'light_seen':
        return `✦ Light ${d.light} at ${at(d.at)} (${d.angle}°) noticed in ${d.rtMs} ms`;
      case 'light_missed':
        return `· Light ${d.light} at ${at(d.at)} (${d.angle}°) missed`;
      case 'false_alarm':
        return `✗ Light press at ${at(d.at)} with no light`;
      case 'center_hit':
        return `● Orange at ${at(d.at)}: pressed in ${d.rtMs} ms`;
      case 'center_missed':
        return `○ Orange at ${at(d.at)}: missed`;
      case 'center_lure':
        return `✗ Purple at ${at(d.at)}: pressed (should be left)`;
      case 'center_held':
        return `● Purple at ${at(d.at)}: rightly left`;
      case 'center_stray':
        return `✗ Middle press at ${at(d.at)} with no change`;
      case 'watch_over':
        return `Watch over · ${d.seen}/${d.lights} lights · median ${d.medianRtMs ?? '–'} ms · ${d.falseAlarms} false alarms · middle task ${d.centerShare}%`;
      default:
        return null;
    }
  },
});
