import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./PitchSweepsGame').then((m) => m.PitchSweepsGame));

const SAY: Record<string, string> = { 'up-up': 'up, up', 'up-down': 'up, down', 'down-up': 'down, up', 'down-down': 'down, down' };

export const pitchsweeps = defineGame({
  id: 'pitchsweeps',
  name: 'Pitch Sweeps',
  description: 'Hear two quick tone sweeps, each rising or falling in pitch. Tap the pattern you heard. The sweeps get shorter as you improve. Trains auditory processing speed. Sound on.',
  icon: '〰️',
  category: 'speed',
  tags: ['auditory', 'processing-speed', 'sound', 'sweeps', 'adaptive'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Up-up, up-down, down-up, down-down' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'round_started':
        return `Start ${d.startMs} ms · ${d.band} pitch · ${d.trials} trials${d.sound === false ? ' · no sound available' : ''}`;
      case 'answer':
        if (d.given == null) return `⏱ #${d.n} at ${d.sweepMs} ms: time ran out (${SAY[String(d.pattern)]})`;
        return d.correct ? `✓ #${d.n} at ${d.sweepMs} ms: ${SAY[String(d.pattern)]} · ${d.rtMs} ms · +${d.points}` : `✗ #${d.n} at ${d.sweepMs} ms: said ${SAY[String(d.given)]}, it was ${SAY[String(d.pattern)]}`;
      case 'finished':
        return `Done · ${d.correct} of ${d.trials} right · sweeps ended at ${d.finalMs} ms${d.bestMs ? ` · best ${d.bestMs} ms` : ''}`;
      default:
        return null;
    }
  },
});
