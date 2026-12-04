import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type Phase } from './Board';
import { FACES } from './cards';
import { answer, BACK, createGame, currentIndex, currentStreak, multiplierFor, summarize, type MatchBackState } from './engine';
import { GAP_MS, INTRO_MS, type MatchBackSettings } from './settings';
import './matchback.css';

const TICK_MS = 10;

export function MatchBackGame({ settings, status, log, setStats, finish }: GameProps<MatchBackSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('intro');
  /** Index of the card on screen (or just gone, during a gap). */
  const [shown, setShown] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<MatchBackState>(state);
  const phaseRef = useRef<Phase>('intro');
  const shownRef = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** When the first card to answer came up: the round clock only runs from there, so the intro cards cost no time. */
  const clockStart = useRef<number | null>(null);
  const phaseStart = useRef(0);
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
      const c = stateRef.current.cards;
      log('round_started', { durationSec: settings.durationSec, setSize: settings.setSize, first: FACES[c[0]].name, second: FACES[c[1]].name });
    }
  }, [status, now, log, settings.durationSec, settings.setSize]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, hits: s.hits, matches: s.matches, lureErrors: s.lureErrors });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        matchesCaught: `${s.hits}/${s.matches}`,
        lureErrors: s.lureErrors,
        bestStreak: s.bestStreak,
        topMultiplier: s.topMultiplier,
        points: s.points,
      },
    });
  }, [finish, log, settings.durationSec]);

  // The two intro cards, the gaps and the countdown (from the first card to answer), on the pausable clock so pausing freezes them.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      if (clockStart.current != null) {
        const left = Math.max(0, durationMs - (t - clockStart.current));
        setRemainingMs(left);
        if (left <= 0) return endRound();
      }
      const elapsed = t - phaseStart.current;
      if (phaseRef.current === 'intro' && elapsed >= INTRO_MS) goTo('gap', t);
      else if (phaseRef.current === 'gap' && elapsed >= GAP_MS) {
        const next = shownRef.current + 1;
        shownRef.current = next;
        setShown(next);
        if (next === BACK) clockStart.current = t;
        goTo(next < BACK ? 'intro' : 'stim', t);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound, goTo]);

  useEffect(() => {
    const s = summarize(state.answers, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'streak', label: 'Streak', value: currentStreak(state.answers) },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (saidMatch: boolean) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim') return;
      const t = now();
      if (clockStart.current != null && t - clockStart.current >= durationMs) return endRound();
      const prev = stateRef.current;
      const i = currentIndex(prev);
      const r = answer(prev, saidMatch, t - phaseStart.current);
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        n: r.state.answers.length,
        twoBack: FACES[prev.cards[i - BACK]].name,
        card: FACES[prev.cards[i]].name,
        match: r.answer.match,
        lure: r.answer.lure,
        said: r.answer.said,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        multiplier: r.answer.multiplier,
      });
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      goTo('gap', t);
    },
    [durationMs, endRound, goTo, log, now],
  );

  // ← no, → match.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      onAnswer(e.key === 'ArrowRight');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  const started = status !== 'idle' && status !== 'stopped';
  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={phase}
      shown={shown}
      started={started}
      won={won}
      flash={flash}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      multiplier={multiplierFor(currentStreak(state.answers))}
      summary={won ? summarize(state.answers, settings.durationSec) : null}
      onAnswer={onAnswer}
    />
  );
}
