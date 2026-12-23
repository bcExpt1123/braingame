import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, cardText, createGame, currentStreak, currentTrial, QUADRANTS, RULES, summarize, timeout, type OverdriveState, type Response } from './engine';
import { GAP_MS, RESPONSE_MS, type TwoRulesOverdriveSettings } from './settings';
import '../tworules/tworules.css';
import './tworulesod.css';

const LEAD_MS = 600;
const TICK_MS = 10;

type Phase = 'gap' | 'stim';

export function TwoRulesOverdriveGame({ settings, status, log, setStats, finish }: GameProps<TwoRulesOverdriveSettings>) {
  const [state, setState] = useState(() => createGame());
  const [phase, setPhase] = useState<Phase>('gap');
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<OverdriveState>(state);
  const phaseRef = useRef<Phase>('gap');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  const phaseStart = useRef(0);
  const gapMs = useRef(0);
  const over = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      phaseStart.current = startedAt.current;
      gapMs.current = LEAD_MS + GAP_MS;
      log('round_started', { durationSec: settings.durationSec, showRules: settings.showRules, rules: QUADRANTS.map((q) => RULES[q].short).join(' · ') });
    }
  }, [status, now, log, settings.durationSec, settings.showRules]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current);
    log('time_up', { answered: s.answered, correct: s.correct });
    const q = (x: keyof typeof s.byQuadrant) => `${s.byQuadrant[x].right}/${s.byQuadrant[x].total}`;
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        misses: s.misses,
        accuracy: s.accuracy,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        switchCostMs: s.switchRtMs && s.repeatRtMs ? s.switchCostMs : '—',
        even: q('tl'),
        vowel: q('tr'),
        overFive: q('bl'),
        capital: q('br'),
        bestStreak: s.bestStreak,
        streakBonuses: s.streakBonuses,
      },
    });
  }, [finish, log]);

  const afterTrial = useCallback(
    (prev: OverdriveState, next: OverdriveState, response: Response, at: number) => {
      const trial = currentTrial(prev)!;
      stateRef.current = next;
      setState(next);
      log('trial', {
        trial: next.responses.length,
        card: cardText(trial),
        rule: RULES[trial.quadrant].short,
        switched: trial.switched,
        answer: trial.answer,
        result: response.result,
        said: response.said,
        rtMs: response.rtMs,
      });
      setFlash({ kind: response.result, key: performance.now() });
      // The deck is far longer than anyone can answer in 90 s; run out anyway and the round ends.
      if (!currentTrial(next)) return end();
      gapMs.current = GAP_MS;
      goTo('gap', at);
    },
    [end, goTo, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      const left = Math.max(0, durationMs - (t - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) return end();
      const elapsed = t - phaseStart.current;
      if (phaseRef.current === 'gap') {
        if (elapsed >= gapMs.current) goTo('stim', t);
        return;
      }
      if (elapsed >= RESPONSE_MS) {
        const prev = stateRef.current;
        afterTrial(prev, timeout(prev).state, { result: 'miss', said: null, rtMs: null }, phaseStart.current + RESPONSE_MS);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, end, goTo, afterTrial]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'errors', label: 'Wrong', value: s.wrong + s.misses },
      { key: 'bestStreak', label: 'Best streak', value: s.bestStreak },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onAnswer = useCallback(
    (said: boolean) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim' || startedAt.current == null) return;
      const t = now();
      if (t - startedAt.current >= durationMs) return end();
      const prev = stateRef.current;
      const late = t - phaseStart.current >= RESPONSE_MS;
      const r = late ? timeout(prev) : answer(prev, said, t - phaseStart.current);
      afterTrial(prev, r.state, r.response, late ? phaseStart.current + RESPONSE_MS : t);
    },
    [afterTrial, durationMs, end, now],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.('input, select, textarea')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      onAnswer(e.key === 'ArrowRight');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  const trial = currentTrial(state);
  const won = status === 'finished';
  return (
    <Board
      state={state}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      showRules={settings.showRules}
      trial={phase === 'stim' && trial && !won ? trial : null}
      flash={flash}
      streak={currentStreak(state.responses)}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      summary={won ? summarize(state) : null}
      onAnswer={onAnswer}
    />
  );
}
