import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./NBackGame').then((m) => m.NBackGame));

const RESULT_TEXT: Record<string, string> = {
  hit: '✓ match',
  miss: '✗ missed match',
  false_alarm: '✗ false alarm',
};
const CHANGE_TEXT: Record<string, string> = { up: '↑', down: '↓', same: '=' };

export const nback = defineGame({
  id: 'nback',
  name: 'N-Back',
  description: 'Does the current item match the one N steps back? N rises as you improve. Trains working memory.',
  icon: '🔁',
  category: 'memory',
  tags: ['n-back', 'working-memory', 'memory', 'focus', 'adaptive', 'sequence'],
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
      case 'block_started':
        return `Block ${d.block} · ${d.n}-back · ${d.items} items, ${d.targets} matches`;
      case 'trial': {
        // Correct rejections are the bulk of a block; keep them short.
        const where = `B${d.block} #${d.trial} ${d.item}`;
        if (d.result === 'correct_rejection') return `· ${where}`;
        const rt = d.rtMs != null ? ` · ${d.rtMs} ms` : '';
        return `${RESULT_TEXT[String(d.result)] ?? d.result} ${where} (${d.n}-back)${rt}`;
      }
      case 'block_done': {
        const fa = Number(d.falseAlarms);
        const head = `Block ${d.block} (${d.n}-back): ${d.hits}/${Number(d.hits) + Number(d.misses)} matches, ${fa} false alarm${fa === 1 ? '' : 's'}`;
        return d.last ? head : `${head} → ${d.nextN}-back ${CHANGE_TEXT[String(d.change)] ?? ''}`;
      }
      default:
        return null;
    }
  },
});
