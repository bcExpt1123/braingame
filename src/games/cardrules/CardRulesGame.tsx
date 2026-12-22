import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { cardName, createGame, currentTrial, earlyPress, press, ruleText, summarize, timeout, type CardRulesState, type Response } from './engine';
import { RULE_MS, speedOf, type CardRulesSettings } from './settings';
import './cardrules.css';

const TICK_MS = 10;
type Phase = 'gap' | 'card';

export function CardRulesGame({ settings, status, log, setStats, finish }: GameProps<CardRulesSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('gap');
  const [flash, setFlash] = useState<Flash | null>(null);
  const windowMs = speedOf(settings.speed).windowMs;
  const stateRef = useRef<CardRulesState>(state);
  const phaseRef = useRef<Phase>('gap');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  const gapMs = useRef(0);
  const over = useRef(false);

  const commit = (next: CardRulesState) => {
    stateRef.current = next;
    setState(next);
  };
  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  /** Wait before a trial: a new rule gets a longer pause so it can be read. */
  const waitFor = (s: CardRulesState) => {
    const t = currentTrial(s);
    return t ? (t.newRule ? RULE_MS : 0) + t.gapMs : 0;
  };

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      const s = stateRef.current;
      gapMs.current = waitFor(s);
      phaseStart.current = now();
      log('cards_created', { cards: s.trials.length, matches: s.trials.filter((t) => t.match).length, rules: s.trials.filter((t) => t.newRule).length, windowMs });
      log('rule', { rule: ruleText(s.trials[0].rule), before: 1 });
    }
  }, [status, now, log, windowMs]);

  const afterTrial = useCallback(
    (prev: CardRulesState, next: CardRulesState, response: Response, done: boolean, at: number) => {
      const trial = currentTrial(prev)!;
      commit(next);
      log('card', { n: next.responses.length, card: cardName(trial.card), rule: ruleText(trial.rule), result: response.result, rtMs: response.rtMs, lure: trial.lure });
      setFlash({ kind: response.result, key: performance.now() });
      if (done) {
        over.current = true;
        const s = summarize(next);
        finish({
          result: 'won',
          stats: {
            hits: s.hits,
            misses: s.misses,
            falseAlarms: s.falseAlarms,
            correctRejections: s.correctRejections,
            accuracy: s.accuracy,
            oldRulePresses: s.oldRulePresses,
            rules: s.rules,
            medianRtMs: s.hits ? s.medianRtMs : '—',
            early: s.early,
          },
        });
        return;
      }
      const upcoming = currentTrial(next)!;
      if (upcoming.newRule) log('rule', { rule: ruleText(upcoming.rule), before: next.responses.length + 1 });
      gapMs.current = waitFor(next);
      goTo('gap', at);
    },
    [finish, goTo, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      if (phaseRef.current === 'gap') {
        if (elapsed >= gapMs.current) {
          setFlash(null);
          goTo('card', phaseStart.current + gapMs.current);
        }
        return;
      }
      if (elapsed >= windowMs) {
        const prev = stateRef.current;
        const r = timeout(prev);
        if (r.response) afterTrial(prev, r.state, r.response, r.done, phaseStart.current + windowMs);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, windowMs, goTo, afterTrial]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'card', label: 'Card', value: `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'accuracy', label: 'Right', value: state.responses.length ? `${s.accuracy}%` : '—' },
      { key: 'falseAlarms', label: 'False presses', value: s.falseAlarms },
      { key: 'misses', label: 'Missed', value: s.misses },
    ]);
  }, [state, setStats]);

  const onPress = useCallback(() => {
    if (statusRef.current !== 'running' || over.current || phaseStart.current == null) return;
    const t = now();
    const prev = stateRef.current;
    if (phaseRef.current === 'gap') {
      commit(earlyPress(prev));
      log('early', { before: prev.responses.length + 1 });
      setFlash({ kind: 'early', key: performance.now() });
      return;
    }
    const r = press(prev, t - phaseStart.current);
    if (r.response) afterTrial(prev, r.state, r.response, r.done, t);
  }, [afterTrial, log, now]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      e.preventDefault();
      onPress();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPress]);

  const trial = currentTrial(state);
  const elapsedInGap = phase === 'gap' && trial?.newRule;
  return (
    <Board
      state={state}
      started={status !== 'idle'}
      won={status === 'finished'}
      item={phase === 'card' && trial ? trial : null}
      rule={trial?.rule ?? state.trials[state.trials.length - 1]?.rule ?? null}
      announcing={!!elapsedInGap && status !== 'finished'}
      flash={flash}
      onPress={onPress}
    />
  );
}
