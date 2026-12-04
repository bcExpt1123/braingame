import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { createGame, placeBalls, scoreRound, step, summarize, type Ball, type BallTrackState, type RoundResult } from './engine';
import { REVEAL_MS, ROUNDS, SHOW_MS, speedPerSec, type BallTrackSettings } from './settings';
import './balltrack.css';

/**
 * Longest step taken in one frame (step cuts it into short sub-steps). A longer stall is not
 * moved through all at once; the move phase is extended by the time left out instead, so the
 * balls always move for the full setting.
 */
const MAX_FRAME_SEC = 1;

export function BallTrackGame({ settings, status, log, setStats, finish }: GameProps<BallTrackSettings>) {
  const speed = speedPerSec(settings.speed);
  const [state, setState] = useState(() => createGame(settings));
  const [balls, setBalls] = useState<Ball[]>(() => placeBalls(settings.balls, speed));
  const [phase, setPhase] = useState<Phase>('show');
  const [picks, setPicks] = useState<number[]>([]);
  const [last, setLast] = useState<RoundResult | null>(null);
  /** 1 → 0 through the current timed phase. */
  const [phaseLeft, setPhaseLeft] = useState(1);
  const stateRef = useRef<BallTrackState>(state);
  const ballsRef = useRef(balls);
  const phaseRef = useRef<Phase>('show');
  const picksRef = useRef<number[]>([]);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  const lastFrame = useRef(0);
  const over = useRef(false);
  const moveMs = settings.moveSec * 1000;

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    lastFrame.current = at;
    setPhase(p);
    setPhaseLeft(1);
  }, []);

  const startRound = useCallback(
    (s: BallTrackState, at: number) => {
      log('round_started', { round: s.results.length + 1, targets: s.targets, balls: settings.balls });
      goTo('show', at);
    },
    [goTo, log, settings.balls],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) startRound(stateRef.current, now());
  }, [status, now, startRound]);

  // Before Start the board is a preview: deal it again when the ball or target count is changed.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
    ballsRef.current = placeBalls(settings.balls, speed);
    setBalls(ballsRef.current);
    // Only the counts change what the preview shows; speed is set again on every step.
  }, [idle, settings.balls, settings.targets]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current.results);
    finish({
      result: 'won',
      stats: {
        rounds: s.rounds,
        perfect: s.perfect,
        found: s.found,
        totalTargets: s.totalTargets,
        accuracy: s.accuracy,
        maxTargets: s.maxTargets,
        meanTargets: s.meanTargets,
        weightedFound: s.weightedFound,
        weightedPerfect: s.weightedPerfect,
      },
    });
  }, [finish]);

  // Every frame: show → move → (pick) → reveal → next round, all on the pausable clock so pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || phaseStart.current == null) return;
      const t = now();
      const elapsed = t - phaseStart.current;
      const p = phaseRef.current;
      if (p === 'show') {
        setPhaseLeft(Math.max(0, 1 - elapsed / SHOW_MS));
        if (elapsed >= SHOW_MS) goTo('move', t);
      } else if (p === 'move') {
        const raw = Math.max(0, t - lastFrame.current) / 1000;
        const dt = Math.min(MAX_FRAME_SEC, raw);
        lastFrame.current = t;
        if (raw > dt) phaseStart.current += (raw - dt) * 1000;
        if (dt > 0) {
          ballsRef.current = step(ballsRef.current, dt, speed);
          setBalls(ballsRef.current);
        }
        const moved = t - phaseStart.current;
        setPhaseLeft(Math.max(0, 1 - moved / moveMs));
        if (moved >= moveMs) goTo('pick', t);
      } else if (p === 'reveal' && elapsed >= REVEAL_MS) {
        if (stateRef.current.results.length >= ROUNDS) return end();
        picksRef.current = [];
        setPicks([]);
        setLast(null);
        startRound(stateRef.current, t);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, goTo, speed, moveMs, end, startRound]);

  // During the reveal, show the round just played (not the next one) so the bar matches the board.
  const revealing = phase === 'reveal' && last != null;
  const shownRound = Math.min(state.results.length + (revealing ? 0 : 1), ROUNDS);
  const shownTargets = revealing ? last.targets : state.targets;
  useEffect(() => {
    const s = summarize(state.results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.max(1, shownRound)}/${ROUNDS}` },
      { key: 'targets', label: 'Targets', value: shownTargets },
      { key: 'found', label: 'Found', value: `${s.found}/${s.totalTargets}` },
      { key: 'perfect', label: 'Perfect', value: s.perfect },
    ]);
  }, [state, setStats, shownRound, shownTargets]);

  const onPick = useCallback(
    (id: number) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'pick') return;
      const cur = picksRef.current;
      // Tapping a picked ball takes it back.
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      picksRef.current = next;
      setPicks(next);
      const s = stateRef.current;
      if (next.length < s.targets) return;
      const r = scoreRound(s, next, settings);
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.result);
      log('round_result', { round: r.state.results.length, targets: r.result.targets, found: r.result.found, perfect: r.result.perfect, nextTargets: r.state.targets });
      goTo('reveal', now());
    },
    [goTo, log, now, settings],
  );

  return (
    <Board
      balls={balls}
      targetIds={last ? last.targetIds : state.targetIds}
      targets={shownTargets}
      phase={phase}
      phaseLeft={phaseLeft}
      picks={picks}
      last={last}
      round={shownRound}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={status === 'finished'}
      summary={status === 'finished' ? summarize(state.results) : null}
      onPick={onPick}
    />
  );
}
