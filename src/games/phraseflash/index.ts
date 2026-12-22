import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./PhraseFlashGame').then((m) => m.PhraseFlashGame));

export const phraseflash = defineGame({
  id: 'phraseflash',
  name: 'Phrase Flash',
  description: 'A phrase flashes for a moment and is covered by a mask. Pick the phrase you saw from four similar ones, or type it. Phrases get longer and the flash shorter as you improve. Trains taking in several words at a glance.',
  icon: '⚡',
  category: 'speed',
  tags: ['reading', 'speed reading', 'visual span', 'flash', 'words'],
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
      { keys: ['1', '2', '3', '4'], action: 'Pick a phrase (pick mode)' },
      { keys: ['Enter'], action: 'Send the typed phrase (type mode)' },
    ],
  },
  formatEvent: (e) => {
    const words = (n: unknown) => `${n} word${Number(n) === 1 ? '' : 's'}`;
    const d = e.data ?? {};
    switch (e.type) {
      case 'trial': {
        const next = d.next as { words: number; flashMs: number } | null;
        const head = `${d.n}. “${d.phrase}” · ${words(d.words)} · ${d.flashMs} ms (shown ${d.shownMs} ms)`;
        const tail = next ? ` · next ${words(next.words)}, ${next.flashMs} ms` : '';
        return d.correct
          ? `✓ ${head} · +${d.points} · ${d.rtMs} ms${tail}`
          : `✗ ${head} · answered “${d.response}” · ${d.wordsRight}/${d.words} words${Number(d.points) ? ` · +${d.points}` : ''}${tail}`;
      }
      case 'game_over':
        return `Done · ${d.correct}/${d.trials} right · ${d.points} points · longest ${words(d.longest)}${Number(d.fastestMs) ? ` · fastest ${d.fastestMs} ms` : ''}`;
      default:
        return null;
    }
  },
});
