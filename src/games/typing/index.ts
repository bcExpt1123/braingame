import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, LANG_NAME, modeName, normalizeSettings, type Lang, type Mode } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./TypingGame').then((m) => m.TypingGame));
// The online race is split out the same way, so solo players never download it.
const OnlineRace = lazyWithPreload(() => import('./OnlineRace').then((m) => m.OnlineRace));

const sec = (ms: unknown) => `${(Number(ms) / 1000).toFixed(1)} s`;

export const typing = defineGame({
  id: 'typing',
  name: 'Typing',
  description: 'Type numbers, English, Chinese (pinyin) or Japanese (romaji) as fast and as accurately as you can: single keys, words or whole sentences.',
  icon: '⌨️',
  category: 'speed',
  tags: ['typing', 'keyboard', 'wpm', 'timed', 'english', 'chinese', 'japanese', 'pinyin', 'romaji', 'numbers'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  // Online only: two people typing on one keyboard doesn't work.
  multiplayer: {
    online: OnlineRace,
    preload: () => OnlineRace.preload(),
  },
  // N starts a round from the keyboard. While a round runs, every key goes to the text instead.
  keyboard: {
    keys: [
      { keys: ['Any key'], action: 'Type (also brings the typing field back if it lost focus)' },
      { keys: ['Esc', 'Esc'], action: 'Leave the typing field, then pause' },
    ],
  },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `${LANG_NAME[d.lang as Lang]} · ${modeName(d.lang as Lang, d.mode as Mode).toLowerCase()} · ${d.durationSec} s`;
      case 'item': {
        const m = Number(d.mistakes);
        return `${m ? '✗' : '✓'} #${d.n} ${d.text} · ${sec(d.ms)}${m ? ` · ${m} ${m === 1 ? 'mistake' : 'mistakes'}` : ''}`;
      }
      case 'time_up':
        return `Time! ${d.wpm} WPM · ${d.keysPerMin ?? '—'} keys/min (${d.keysPerSec ?? '—'}/s) · ${d.cpm} characters/min · ${d.accuracy}% accuracy · ${d.items} done`;
      default:
        return null;
    }
  },
});
