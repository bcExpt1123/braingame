import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { createGame, currentRound, isOver, pick as pickFace, summarize, type FeelingMatchState, type Pick } from './engine';
import type { FeelingMatchSettings } from './settings';
import './feelingmatch.css';

const LEAD_MS = 600;
/** Blank moment between the face and the choices, so the match is made from memory. */
const BLANK_MS = 400;
const FEEDBACK_OK_MS = 800;
const FEEDBACK_WRONG_MS = 1800;
const TICK_MS = 25;

export function FeelingMatchGame({ settings, status, log, setStats, finish }: GameProps<FeelingMatchSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [last, setLast] = useState<Pick | null>(null);
  const stateRef = useRef<FeelingMatchState>(state);
  const phaseRef = useRef<Phase>('lead');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Start of the current phase on the pausable clock (null before Start). */
  const phaseStart = useRef<number | null>(null);
  const feedbackMs = useRef(FEEDBACK_OK_MS);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) phaseStart.current = now();
  }, [status, now]);

  const endGame = useCallback(() => {
    const s = summarize(stateRef.current.picks);
    log('game_over', { correct: s.correct, rounds: s.rounds, accuracy: s.accuracy, mixUp: s.mixUp ?? '' });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        rounds: s.rounds,
        accuracy: s.accuracy,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        bestStreak: s.bestStreak,
        bonus: s.bonus,
        topMixUp: s.mixUp ?? '—',
      },
    });
  }, [finish, log]);

  // lead → show → blank → pick → feedback → show …, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseStart.current == null) return;
      const t = now();
      const elapsed = t - phaseStart.current;
      switch (phaseRef.current) {
        case 'lead':
          if (elapsed >= LEAD_MS) goTo('show', t);
          break;
        case 'show':
          if (elapsed >= settings.showMs) goTo('blank', t);
          break;
        case 'blank':
          if (elapsed >= BLANK_MS) goTo('pick', t);
          break;
        case 'feedback':
          if (elapsed < feedbackMs.current) break;
          if (isOver(stateRef.current)) {
            goTo('done', t);
            endGame();
          } else {
            setLast(null);
            goTo('lead', t);
          }
          break;
        default:
          break;
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, endGame, settings.showMs]);

  useEffect(() => {
    const s = summarize(state.picks);
    setStats([
      // While a round's answer is shown, that round is the one on screen.
      { key: 'round', label: 'Round', value: `${last ? last.round : Math.min(state.picks.length + 1, state.rounds.length)}/${state.rounds.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'streak', label: 'Best streak', value: s.bestStreak },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, last, setStats]);

  const onPick = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'pick' || phaseStart.current == null) return;
      const t = now();
      const r = pickFace(stateRef.current, index, t - phaseStart.current);
      if (!r.pick) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.pick);
      const { round, expected, said, correct, rtMs, bonus } = r.pick;
      log('pick', { round, expected, said, correct, rtMs, bonus });
      feedbackMs.current = correct ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
    },
    [goTo, log, now],
  );

  // Number keys pick a face.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-6]$/.test(e.key)) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      e.preventDefault();
      onPick(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  return (
    <Board
      state={state}
      round={last ? state.rounds[last.round - 1] : currentRound(state)}
      last={last}
      phase={phase}
      started={status !== 'idle' && status !== 'stopped'}
      won={status === 'finished'}
      onPick={onPick}
    />
  );
}
