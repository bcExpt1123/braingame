import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { createGame, currentRound, differences, FEATURE_LABEL, pick as pickFace, summarize, viewText, type FaceRecallState, type Pick } from './engine';
import { STUDY_MS, type FaceRecallSettings } from './settings';
import './facerecall.css';

const LEAD_MS = 700;
const FEEDBACK_OK_MS = 900;
const FEEDBACK_WRONG_MS = 1800;
const TICK_MS = 25;

export function FaceRecallGame({ settings, status, log, setStats, finish }: GameProps<FaceRecallSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [last, setLast] = useState<Pick | null>(null);
  const [waitLeft, setWaitLeft] = useState(1);
  const stateRef = useRef<FaceRecallState>(state);
  const phaseRef = useRef<Phase>('lead');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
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

  const endGame = useCallback(
    (s: FaceRecallState) => {
      const sum = summarize(s.picks);
      log('game_over', { correct: sum.correct, rounds: sum.rounds, accuracy: sum.accuracy });
      finish({
        result: 'won',
        stats: {
          correct: sum.correct,
          rounds: sum.rounds,
          accuracy: sum.accuracy,
          medianRtMs: sum.correct ? sum.medianRtMs : '—',
          bestStreak: sum.bestStreak,
          sameView: sum.byVariation.none,
          turned: sum.byVariation.turn,
          detailChanged: sum.byVariation.detail,
        },
      });
    },
    [finish, log],
  );

  // lead → study → delay → pick → feedback → study …, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      switch (phaseRef.current) {
        case 'lead':
          if (elapsed >= LEAD_MS) goTo('study', phaseStart.current + LEAD_MS);
          break;
        case 'study':
          if (elapsed >= STUDY_MS) {
            setWaitLeft(1);
            goTo('delay', phaseStart.current + STUDY_MS);
          }
          break;
        case 'delay':
          setWaitLeft(Math.max(0, 1 - elapsed / settings.delayMs));
          if (elapsed >= settings.delayMs) goTo('pick', phaseStart.current + settings.delayMs);
          break;
        case 'feedback':
          if (elapsed < feedbackMs.current) break;
          if (stateRef.current.over) {
            goTo('done', phaseStart.current + feedbackMs.current);
            endGame(stateRef.current);
          } else {
            setLast(null);
            goTo('study', phaseStart.current + feedbackMs.current);
          }
          break;
        default:
          break;
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, endGame, settings.delayMs]);

  useEffect(() => {
    const s = summarize(state.picks);
    setStats([
      // While a round's answer is shown, that round is the one on screen.
      { key: 'round', label: 'Round', value: `${last ? last.round : Math.min(state.picks.length + 1, state.rounds.length)}/${state.rounds.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'streak', label: 'Best streak', value: s.bestStreak },
    ]);
  }, [state, last, setStats]);

  const onPick = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'pick' || phaseStart.current == null) return;
      const prev = stateRef.current;
      const round = currentRound(prev);
      if (!round) return;
      const t = now();
      const r = pickFace(prev, index, t - phaseStart.current);
      if (!r.pick) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.pick);
      log('pick', {
        round: r.pick.round,
        picked: index + 1,
        answer: round.answer + 1,
        correct: r.pick.correct,
        variation: round.variation,
        view: viewText(round.lineupView),
        // Which features the wrong face had changed: tells the player what they missed.
        missed: r.pick.correct ? '' : differences(round.target, round.lineup[index]).map((k) => FEATURE_LABEL[k]).join(', '),
        rtMs: r.pick.rtMs,
      });
      feedbackMs.current = r.pick.correct ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
    },
    [goTo, log, now],
  );

  // Number keys 1–9 pick a face.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      if (!/^[1-9]$/.test(e.key)) return;
      e.preventDefault();
      onPick(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  const won = status === 'finished';
  // During feedback and at the end the round just answered stays on screen.
  const shownRound = last ? state.rounds[last.round - 1] : currentRound(state);
  return (
    <Board
      state={state}
      round={shownRound}
      last={last}
      phase={phase}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      waitLeft={waitLeft}
      onPick={onPick}
    />
  );
}
