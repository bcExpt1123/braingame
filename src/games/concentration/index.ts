import { defineGame } from '../../core/games/types';
import { ConcentrationGame } from './ConcentrationGame';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

export const concentration = defineGame({
  id: 'concentration',
  name: 'Concentration',
  description: 'Uncover two squares at a time. Identical pairs stay face up. Find every pair in as few moves as you can.',
  icon: '🃏',
  category: 'memory',
  tags: ['pairs', 'matching', 'cards', 'short-term-memory', 'visual', 'grid'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game: ConcentrationGame,
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_created':
        return `Board ${d.size}×${d.size} with ${d.pairs} pairs`;
      case 'flip':
        return `Click #${d.click}: r${d.row} c${d.col} → ${d.value}`;
      case 'match':
        return `✓ Match "${d.value}" (move ${d.moves})`;
      case 'mismatch':
        return `✗ Miss ${(d.values as string[]).join(' ≠ ')} (move ${d.moves})`;
      default:
        return null;
    }
  },
});
