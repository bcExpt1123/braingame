import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { answer, cardText, createGame, currentStreak, currentTrial, summarize, timeout, type Response, type TwoRulesState } from './engine';
import { GAP_MS, isTimed, lengthOf, RESPONSE_MS, type TwoRulesSettings } from './settings';
import './tworules.css';

/** Extra wait before the very first card. */
const LEAD_MS = 600;
const TICK_MS = 10;

type Phase = 'gap' | 'stim';

export function TwoRulesGame({ settings, status, log, setStats, finish }: GameProps<TwoRulesSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('gap');
  const [flash, setFlash] = useState<Flash | null>(null);
  const timed = isTimed(settings);
  const durationMs = lengthOf(settings.length).sec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<TwoRulesState>(state);
  const phaseRef = useRef<Phase>('gap');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** Start of the current gap or card, on the pausable clock. */
  const phaseStart = useRef(0);
  const gapMs = useRef(0);
  const over = useRef(false);

  const commit = (next: TwoRulesState) => {
    stateRef.current = next;
    setState(next);
  };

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
      const s = stateRef.current;
      log('round_started', {
        length: lengthOf(settings.length).label,
        switchPct: settings.switchPct,
        cards: s.fixedLength ? s.trials.length : null,
        switches: s.fixedLength ? s.trials.filter((t) => t.switched).length : null,
      });
    }
  }, [status, now, log, settings.length, settings.switchPct]);

  const end = useCallback(
    (reason: 'done' | 'time_up') => {
      if (over.current) return;
      over.current = true;
      if (timed) setRemainingMs(0);
      const s = summarize(stateRef.current);
      if (reason === 'time_up') log('time_up', { answered: s.answered, correct: s.correct });
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          wrong: s.wrong,
          misses: s.misses,
          accuracy: s.accuracy,
          medianRtMs: s.correct ? s.medianRtMs : '—',
          switchRtMs: s.switchRtMs || '—',
          repeatRtMs: s.repeatRtMs || '—',
          switchCostMs: s.switchRtMs && s.repeatRtMs ? s.switchCostMs : '—',
          switchAccuracy: s.switchAccuracy,
          repeatAccuracy: s.repeatAccuracy,
          bestStreak: s.bestStreak,
          streakBonuses: s.streakBonuses,
        },
      });
    },
    [finish, log, timed],
  );

  /** Logs a finished card, then moves to the next gap or ends the round. */
  const afterTrial = useCallback(
    (prev: TwoRulesState, next: TwoRulesState, response: Response, done: boolean, at: number) => {
      const trial = currentTrial(prev)!;
      commit(next);
      log('trial', {
        trial: next.responses.length,
        card: cardText(trial),
        switched: trial.switched,
        congruent: trial.congruent,
        answer: trial.answer,
        result: response.result,
        said: response.said,
        rtMs: response.rtMs,
      });
      setFlash({ kind: response.result, key: performance.now() });
      if (done) return end('done');
      gapMs.current = GAP_MS;
      goTo('gap', at);
    },
    [end, goTo, log],
  );

  // Countdown (timed rounds) and gap → card → gap …, all on the pausable clock so pausing freezes them.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      if (timed) {
        const left = Math.max(0, durationMs - (t - startedAt.current));
        setRemainingMs(left);
        if (left <= 0) return end('time_up');
      }
      const elapsed = t - phaseStart.current;
      if (phaseRef.current === 'gap') {
        if (elapsed >= gapMs.current) goTo('stim', t);
        return;
      }
      if (elapsed >= RESPONSE_MS) {
        const prev = stateRef.current;
        const r = timeout(prev);
        if (r.response) afterTrial(prev, r.state, r.response, r.done, phaseStart.current + RESPONSE_MS);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, timed, durationMs, end, goTo, afterTrial]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      {
        key: 'card',
        label: 'Card',
        value: state.fixedLength ? `${Math.min(state.responses.length + 1, state.trials.length)}/${state.trials.length}` : state.responses.length + 1,
      },
      { key: 'correct', label: 'Right', value: s.correct },
      // Not 'wrong': that key holds wrong answers alone in the finish stats.
      { key: 'errors', label: 'Wrong', value: s.wrong + s.misses },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onAnswer = useCallback(
    (said: boolean) => {
      // Answers in the blank gap are ignored: there is nothing to answer yet.
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim' || startedAt.current == null) return;
      const t = now();
      if (timed && t - startedAt.current >= durationMs) return end('time_up');
      const prev = stateRef.current;
      // The tick may be late (a busy main thread): an answer after the window is still a timeout.
      const late = t - phaseStart.current >= RESPONSE_MS;
      const r = late ? timeout(prev) : answer(prev, said, t - phaseStart.current);
      // A late answer is the timeout the tick should have made: start the next gap where it would have.
      if (r.response) afterTrial(prev, r.state, r.response, r.done, late ? phaseStart.current + RESPONSE_MS : t);
    },
    [afterTrial, durationMs, end, now, timed],
  );

  // ← no, → yes.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('input, select, textarea')) return;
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
      won={won}
      trial={phase === 'stim' && trial && !won ? trial : null}
      flash={flash}
      streak={currentStreak(state.responses)}
      timeLeft={timed ? remainingMs / durationMs : null}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      summary={won ? summarize(state) : null}
      onAnswer={onAnswer}
    />
  );
}
