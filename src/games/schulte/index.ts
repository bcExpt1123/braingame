import { defineGame } from '../../core/games/types';
import { SchulteGame } from './SchulteGame';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

export const schulte = defineGame({
  id: 'schulte',
  name: 'Schulte Table',
  description: 'Find the numbers or letters in order as fast as you can. Trains focus, visual search and peripheral vision.',
  icon: '🔢',
  category: 'attention',
  tags: ['focus', 'visual-search', 'peripheral-vision', 'speed', 'grid', 'numbers'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game: SchulteGame,
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'board_created':
        return `Board ${d.size}×${d.size}`;
      case 'hit':
        return `✓ ${d.value} at r${d.row} c${d.col} · ${d.rtMs} ms`;
      case 'miss':
        return `✗ Tapped ${d.tapped}, wanted ${d.wanted}`;
      case 'reshuffle':
        return '↻ Grid reshuffled';
      default:
        return null;
    }
  },
});
