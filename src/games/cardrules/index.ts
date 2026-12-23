import { defineGame } from '../../core/games/types';
import { lazyWithPreload } from '../../core/utils/lazyWithPreload';
import { score, scoringRules } from './score';
import { SettingsForm } from './SettingsForm';
import { DEFAULT_SETTINGS, describeSettings, normalizeSettings } from './settings';

const Game = lazyWithPreload(() => import('./CardRulesGame').then((m) => m.CardRulesGame));

const RESULT: Record<string, string> = {
  hit: '✓ pressed',
  correct_rejection: '✓ let pass',
  false_alarm: "✗ pressed, doesn't fit",
  miss: '✗ missed, it fit',
};

export const cardrules = defineGame({
  id: 'cardrules',
  name: 'Card Rules',
  description: 'Cards appear one by one: press only when a card fits the rule ("red", "circles"), and hold back otherwise. The rule changes every few cards.',
  icon: '🃏',
  category: 'attention',
  tags: ['selective-attention', 'rule-switching', 'go-no-go', 'flexibility', 'reaction-time'],
  defaultSettings: DEFAULT_SETTINGS,
  normalizeSettings,
  describeSettings,
  score,
  scoringRules,
  SettingsForm,
  Game,
  preload: Game.preload,
  keyboard: { keys: [{ keys: ['Space', 'J'], action: 'Press for the card on screen' }] },
  formatEvent: (e) => {
    const d = e.data ?? {};
    switch (e.type) {
      case 'cards_created':
        return `${d.cards} cards · ${d.matches} fit their rule · ${d.rules} rules · ${d.windowMs} ms per card`;
      case 'rule':
        return `New rule before card ${d.before}: press for ${d.rule}`;
      case 'card': {
        const r = RESULT[String(d.result)];
        if (!r) return null;
        return `${r} · #${d.n} ${d.card} (rule: ${d.rule})${d.rtMs != null ? ` · ${d.rtMs} ms` : ''}${d.lure && d.result === 'false_alarm' ? ' · fit the old rule' : ''}`;
      }
      case 'early':
        return `Press in the gap before card ${d.before} (too early)`;
      default:
        return null;
    }
  },
});
