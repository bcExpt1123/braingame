import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./RootBuilderGame').then((m) => m.RootBuilderGame));

export const rootbuilder = defineGame({
  id: 'rootbuilder',
  name: 'Root Builder',
  description: 'Combine a word root with prefixes and suffixes (re-, un-, -able, -ment …) to build as many real words as you can. Trains morphology and vocabulary.',
  icon: '🌱',
  category: 'language',
  tags: ['words', 'morphology', 'vocabulary', 'affixes', 'timed'],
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
      case 'root_started':
        return `Root ${d.n}: ${d.root} · ${d.possible} words possible`;
      case 'word':
        return `✓ ${d.word} (${d.affixes}) · +${d.points}`;
      case 'rejected':
        return `✗ ${d.word} · ${d.why === 'repeat' ? 'already built' : d.why === 'root' ? 'no affix' : 'not built from this root and set'}`;
      case 'root_done':
        return `${d.root}: ${d.found} of ${d.possible} · ${d.points} points`;
      case 'game_over':
        return `Done · ${d.words} of ${d.possible} words · ${d.points} points`;
      default:
        return null;
    }
  },
});
