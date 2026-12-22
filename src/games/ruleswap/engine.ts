import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { HIDDEN_RUN, SWITCH_CHANCE, type RuleSwapSettings } from './settings';

export const SHAPES = ['circle', 'square', 'triangle', 'star'] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type Color = (typeof COLORS)[number];
export type Rule = 'shape' | 'color';

export interface Tile {
  shape: Shape;
  color: Color;
}

export interface Trial {
  rule: Rule;
  target: Tile;
  /** [left, right]. One shares the target's shape, the other its color. */
  choices: [Tile, Tile];
  /** Index of the choice that follows the rule. */
  answer: 0 | 1;
  /** Did the rule change from the trial before? (false for the first trial) */
  switched: boolean;
}

function other<T>(list: readonly T[], not: T, rng: Rng): T {
  const rest = list.filter((x) => x !== not);
  return rest[randomInt(rest.length, rng)];
}

export function makeTrial(rule: Rule, switched: boolean, rng: Rng = Math.random): Trial {
  const target: Tile = { shape: SHAPES[randomInt(SHAPES.length, rng)], color: COLORS[randomInt(COLORS.length, rng)] };
  const byShape: Tile = { shape: target.shape, color: other(COLORS, target.color, rng) };
  const byColor: Tile = { shape: other(SHAPES, target.shape, rng), color: target.color };
  const shapeLeft = rng() < 0.5;
  const choices: [Tile, Tile] = shapeLeft ? [byShape, byColor] : [byColor, byShape];
  const answer = ((rule === 'shape') === shapeLeft ? 0 : 1) as 0 | 1;
  return { rule, target, choices, answer, switched };
}

/**
 * The rule for every trial. With the cue shown the rule changes at random with the set chance (but
 * never more than 4 trials in a row stay put when switching is "often", so switches keep coming).
 * Hidden: the rule holds for a run of trials and then changes.
 */
export function makeRules(settings: RuleSwapSettings, rng: Rng = Math.random): Rule[] {
  const rules: Rule[] = [rng() < 0.5 ? 'shape' : 'color'];
  const flip = (r: Rule): Rule => (r === 'shape' ? 'color' : 'shape');
  if (settings.cue === 'hidden') {
    const [lo, hi] = HIDDEN_RUN[settings.switchRate];
    let left = lo + randomInt(hi - lo + 1, rng) - 1;
    while (rules.length < settings.trials) {
      const prev = rules[rules.length - 1];
      if (left <= 0) {
        rules.push(flip(prev));
        left = lo + randomInt(hi - lo + 1, rng) - 1;
      } else {
        rules.push(prev);
        left--;
      }
    }
    return rules;
  }
  const p = SWITCH_CHANCE[settings.switchRate];
  let same = 1;
  while (rules.length < settings.trials) {
    const prev = rules[rules.length - 1];
    const sw = rng() < p || (settings.switchRate === 'often' && same >= 4);
    rules.push(sw ? flip(prev) : prev);
    same = sw ? 1 : same + 1;
  }
  return rules;
}

export function makeTrials(settings: RuleSwapSettings, rng: Rng = Math.random): Trial[] {
  return makeRules(settings, rng).map((rule, i, all) => makeTrial(rule, i > 0 && all[i - 1] !== rule, rng));
}

export interface Answer {
  n: number;
  rule: Rule;
  switched: boolean;
  picked: 0 | 1;
  correct: boolean;
  rtMs: number;
}

export interface RuleSwapSummary {
  trials: number;
  correct: number;
  errors: number;
  accuracy: number;
  medianMs: number;
  medianSwitchMs: number;
  medianRepeatMs: number;
  /** Median switch time − median repeat time, right answers only (0 when either is missing). */
  switchCostMs: number;
  switchErrors: number;
  repeatErrors: number;
}

export function summarize(answers: readonly Answer[]): RuleSwapSummary {
  const right = answers.filter((a) => a.correct);
  const med = (xs: Answer[]) => Math.round(median(xs.map((a) => a.rtMs)));
  const sw = right.filter((a) => a.switched);
  const rep = right.filter((a) => !a.switched && a.n > 1);
  const medianSwitchMs = med(sw);
  const medianRepeatMs = med(rep);
  return {
    trials: answers.length,
    correct: right.length,
    errors: answers.length - right.length,
    accuracy: answers.length ? Math.round((right.length / answers.length) * 100) : 0,
    medianMs: med(right),
    medianSwitchMs,
    medianRepeatMs,
    switchCostMs: sw.length && rep.length ? medianSwitchMs - medianRepeatMs : 0,
    switchErrors: answers.filter((a) => !a.correct && a.switched).length,
    repeatErrors: answers.filter((a) => !a.correct && !a.switched).length,
  };
}
