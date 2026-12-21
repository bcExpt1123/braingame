import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings, SWITCH_RATES } from './settings';

// The board is code-split: it is only downloaded when the game is opened (or its card hovered).
const Game = lazyWithPreload(() => import('./CardShiftGame').then((m) => m.CardShiftGame));

const pct = (v: unknown) => (v == null ? '—' : `${v}%`);

export const cardshift = defineGame({
  id: 'cardshift',
  name: 'Card Shift',
  description: 'Sort each card onto a pile by the cue above it: shape, color or count. The cue changes often, and sometimes it reverses: then the card goes on the opposite pile. Trains cognitive flexibility.',
  icon: '🔃',
  category: 'logic',
  tags: ['card-sorting', 'task-switching', 'flexibility', 'set-shifting', 'reversal', 'speed'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['1', '2', '3', '4'], action: 'Put the card on that pile' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'game_started':
        return `${d.cards} cards · cue changes ${SWITCH_RATES.find((r) => r.id === d.switchRate)?.label.toLowerCase() ?? d.switchRate}${d.reversals ? ' · with reversals' : ''}`;
      case 'trial': {
        const cue = `${d.reversed ? '⇄ ' : ''}${d.rule}${d.switched ? ' (switch)' : ''}`;
        switch (d.result) {
          case 'correct':
            return `✓ #${d.n} ${cue} · ${d.card} → pile ${d.pile} · ${d.rtMs} ms`;
          case 'wrong':
            return `✗ #${d.n} ${cue} · ${d.card} → pile ${d.pile}, was ${d.target} · ${d.rtMs} ms`;
          case 'miss':
            return `✗ #${d.n} ${cue} · ${d.card} → too slow (pile ${d.target})`;
          default:
            return null;
        }
      }
      case 'game_summary': {
        const cost = d.switchCostMs == null ? '—' : `${Number(d.switchCostMs) > 0 ? '+' : ''}${d.switchCostMs} ms`;
        const rev = d.reversedAccuracy == null ? '' : ` · reversed ${pct(d.reversedAccuracy)} vs normal ${pct(d.normalAccuracy)} (${d.forgotReverse} forgot to reverse)`;
        return `Switch ${pct(d.switchAccuracy)} vs repeat ${pct(d.repeatAccuracy)} right · switch cost ${cost}${rev}`;
      }
      default:
        return null;
    }
  },
});
