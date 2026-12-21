import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./ListenBackGame').then((m) => m.ListenBackGame));

const RESULT_TEXT: Record<string, string> = {
  hit: '✓ match',
  miss: '✗ missed match',
  false_alarm: '✗ false alarm',
};
const CHANGE_TEXT: Record<string, string> = { up: '↑', down: '↓', same: '=' };

export const listenback = defineGame({
  id: 'listenback',
  name: 'Listen Back',
  description: 'Listen to a stream of spoken cards and press Match when one is the same as the card N steps back. An audio-only N-Back that trains working memory.',
  icon: '👂',
  category: 'memory',
  tags: ['n-back', 'audio', 'listening', 'working-memory', 'memory', 'adaptive', 'sequence'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'M', 'J'], action: 'Match: same card as N steps back' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'block_started':
        return `Block ${d.block} · ${d.n}-back · ${d.items} cards, ${d.targets} matches`;
      case 'trial': {
        // Correct rejections are the bulk of a block; keep them short.
        const where = `B${d.block} #${d.trial} "${d.word}"`;
        if (d.result === 'correct_rejection') return `· ${where}`;
        const rt = d.rtMs != null ? ` · ${d.rtMs} ms` : '';
        return `${RESULT_TEXT[String(d.result)] ?? d.result} ${where} (${d.n}-back)${rt}`;
      }
      case 'block_done': {
        const fa = Number(d.falseAlarms);
        const head = `Block ${d.block} (${d.n}-back): ${d.hits}/${Number(d.hits) + Number(d.misses)} matches, ${fa} false alarm${fa === 1 ? '' : 's'}`;
        return d.last ? head : `${head} → ${d.nextN}-back ${CHANGE_TEXT[String(d.change)] ?? ''}`;
      }
      case 'no_voice':
        return 'No speech voice is available in this browser: the cards cannot be spoken';
      default:
        return null;
    }
  },
});
