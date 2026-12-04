import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Hopper, type Phase, type TapFlash } from './Board';
import { createGame, pathText, summarize, tap, type PathRecord, type SteppingState } from './engine';
import { pathPoints } from './score';
import { HOP_SHARE, speedOf, type SteppingSettings } from './settings';
import './stepping.css';

/** Stones settle in before the hopper starts. */
const LEAD_MS = 900;
/** The hopper sits on the last stone this long before it leaves and taps open. */
const TAIL_MS = 350;
/** Pause after a path before the next one; longer after a mistake so the path can be read. */
const FEEDBACK_OK_MS = 900;
const FEEDBACK_WRONG_MS = 2200;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Where the hopper is `elapsed` ms into the playback. It sits on landing 0 first, then each step starts with a hop
 * (HOP_SHARE of the step) to the next landing. With reduced motion it jumps straight to the next stone.
 */
export function hopperAt(state: Pick<SteppingState, 'stones' | 'path'>, elapsed: number, stepMs: number, still: boolean): Hopper {
  const { stones, path } = state;
  const i = Math.min(path.length - 1, Math.max(0, Math.floor(elapsed / stepMs)));
  const f = (elapsed - i * stepMs) / stepMs;
  const to = stones[path[i]];
  if (i === 0 || still || f >= HOP_SHARE) return { x: to.x, y: to.y, lift: 0, landing: i };
  const from = stones[path[i - 1]];
  const t = f / HOP_SHARE;
  const e = ease(t);
  return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, lift: Math.sin(Math.PI * t), landing: i - 1 };
}

export function SteppingGame({ settings, status, log, setStats, finish }: GameProps<SteppingSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [hopper, setHopper] = useState<Hopper | null>(null);
  const [flash, setFlash] = useState<TapFlash | null>(null);
  const [feedback, setFeedback] = useState<PathRecord | null>(null);
  const stepMs = speedOf(settings.speed).stepMs;
  const stateRef = useRef<SteppingState>(state);
  const phaseRef = useRef<Phase>('lead');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  const feedbackMs = useRef(FEEDBACK_OK_MS);
  const endAfterFeedback = useRef(false);
  const over = useRef(false);
  const still = useRef(reducedMotion());

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const logPathStart = useCallback(
    (s: SteppingState) => {
      // Length only: the session log is on screen, so it must not give the path away.
      log('path_started', { path: s.records.length + 1, paths: s.totalPaths, length: s.length });
    },
    [log],
  );

  // Before Start the board is a preview: deal it again when the settings change.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
    // Speed only changes the playback, which is read from the settings when it runs.
  }, [idle, settings.startLength, settings.stones, settings.paths, settings.order]);

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      phaseStart.current = now();
      logPathStart(stateRef.current);
    }
  }, [status, now, logPathStart]);

  const endGame = useCallback(
    (s: SteppingState) => {
      if (over.current) return;
      over.current = true;
      const sum = summarize(s.records);
      log('game_over', { completed: sum.completed, paths: sum.paths, longest: sum.longest });
      const done = s.records.filter((r) => r.correct);
      finish({
        result: 'won',
        stats: {
          completed: sum.completed,
          paths: sum.paths,
          mistakes: sum.mistakes,
          longest: sum.longest,
          hopsRecalled: sum.hopsRecalled,
          completedHops: sum.hopsRecalled - sum.partialHops,
          partialHops: sum.partialHops,
          pathPoints: sum.completedLengths.reduce((t, l) => t + pathPoints(l), 0),
          msPerHop: done.length ? Math.round(done.reduce((t, r) => t + r.timeMs / r.length, 0) / done.length) : '—',
        },
      });
    },
    [finish, log],
  );

  // Every frame, on the pausable clock: lead-in → hops → (taps) → feedback → lead-in …
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current) return;
      if (phaseStart.current != null) {
        const t = now();
        const elapsed = t - phaseStart.current;
        const s = stateRef.current;
        switch (phaseRef.current) {
          case 'lead':
            if (elapsed >= LEAD_MS) goTo('show', phaseStart.current + LEAD_MS);
            break;
          case 'show': {
            const total = s.path.length * stepMs + TAIL_MS;
            if (elapsed >= total) {
              setHopper(null);
              goTo('input', phaseStart.current + total);
            } else {
              setHopper(hopperAt(s, elapsed, stepMs, still.current));
            }
            break;
          }
          case 'feedback':
            if (elapsed >= feedbackMs.current) {
              if (endAfterFeedback.current) {
                goTo('done', phaseStart.current + feedbackMs.current);
                endGame(s);
                return;
              }
              setFeedback(null);
              setFlash(null);
              goTo('lead', phaseStart.current + feedbackMs.current);
              logPathStart(s);
            }
            break;
          default:
            break;
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, stepMs, goTo, logPathStart, endGame]);

  const shownPath = Math.min(state.records.length + (phase === 'feedback' || phase === 'done' ? 0 : 1), state.totalPaths);
  useEffect(() => {
    const sum = summarize(state.records);
    setStats([
      { key: 'path', label: 'Path', value: `${Math.max(1, shownPath)}/${state.totalPaths}` },
      { key: 'length', label: 'Hops', value: feedback ? feedback.length : state.length },
      { key: 'longest', label: 'Longest', value: sum.longest },
      { key: 'completed', label: 'Retraced', value: sum.completed },
    ]);
  }, [state, setStats, shownPath, feedback]);

  const onPick = useCallback(
    (stone: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'input' || phaseStart.current == null) return;
      const t = now();
      const r = tap(stateRef.current, stone, t - phaseStart.current);
      if (r.outcome === 'ignored') return;
      stateRef.current = r.state;
      setState(r.state);
      setFlash({ stone, kind: r.outcome === 'wrong' ? 'bad' : 'ok', key: performance.now() });
      if (!r.record) return;

      const rec = r.record;
      const path = r.state.records.length;
      if (rec.correct) {
        log('path_done', { path, length: rec.length, stones: pathText(rec.path), timeMs: rec.timeMs });
      } else {
        log('path_wrong', { path, length: rec.length, stones: pathText(rec.path), entered: pathText(rec.entered), at: rec.entered.length });
      }
      setFeedback(rec);
      endAfterFeedback.current = r.state.over;
      feedbackMs.current = rec.correct ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
    },
    [goTo, log, now],
  );

  return (
    <Board
      state={state}
      phase={phase}
      hopper={hopper}
      flash={flash}
      feedback={feedback}
      pathNumber={Math.max(1, shownPath)}
      started={status !== 'idle'}
      won={status === 'finished'}
      onPick={onPick}
    />
  );
}
