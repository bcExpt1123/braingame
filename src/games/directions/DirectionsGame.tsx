import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import {
  answer,
  createGame,
  currentRoute,
  rerollRoute,
  stepText,
  summarize,
  type DirectionsState,
  type Point,
  type Route,
  type RouteAnswer,
} from './engine';
import type { DirectionsSettings } from './settings';
import { canSpeak, speak } from './speech';
import './directions.css';

/** How long the start is shown before the first direction. */
export const STUDY_MS = 2200;
/** How long a written direction stays up: longer moves get a little more time to count. */
export const writtenStepMs = (blocks: number) => 1600 + 400 * blocks;
/** Pause after a spoken direction ends, before the next one. */
const SPOKEN_GAP_MS = 600;
/** Gives up waiting for speech to end after this long. */
const SPEECH_FALLBACK_MS = 6000;
/** How long the real route stays drawn before the next one. Enter or Space skips ahead. */
const FEEDBACK_MS = 2600;

const ARROWS: Record<string, Point> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };

export function DirectionsGame({ settings, status, log, setStats, finish }: GameProps<DirectionsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [stepIndex, setStepIndex] = useState(0);
  const [cursor, setCursorState] = useState<Point | null>(null);
  const cursorRef = useRef<Point | null>(null);
  const setCursor = useCallback((p: Point | null) => {
    cursorRef.current = p;
    setCursorState(p);
  }, []);
  const [last, setLast] = useState<{ route: Route; answer: RouteAnswer } | null>(null);
  const stateRef = useRef<DirectionsState>(state);
  const phaseRef = useRef<Phase>('hold');
  const statusRef = useRef(status);
  statusRef.current = status;
  /** performance.now() when the map came up for the answer. */
  const answerFrom = useRef(0);
  const logged = useRef(false);
  /** Spoken directions were picked and this browser can speak. Turns false for good if speech fails. */
  const [spoken, setSpoken] = useState(() => settings.voice === 'spoken' && canSpeak());

  const commit = (next: DirectionsState) => {
    stateRef.current = next;
    setState(next);
  };
  const goTo = useCallback((p: Phase, step = 0) => {
    phaseRef.current = p;
    setPhase(p);
    setStepIndex(step);
  }, []);

  // Start, pause and resume. A pause before the answer swaps in a new route: its directions may have been seen.
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('trials_created', { ...settings, spoken });
        if (settings.voice === 'spoken' && !spoken) log('speech_unavailable');
      }
      if (phaseRef.current === 'hold') goTo('study');
    } else if (status === 'paused') {
      const p = phaseRef.current;
      if (p === 'study' || p === 'directions' || p === 'answer') commit(rerollRoute(stateRef.current, settings));
      if (p !== 'hold' && p !== 'done') goTo('hold');
    }
  }, [status, log, settings, spoken, goTo]);

  // Phase timers. They only run while the game runs; pausing clears them.
  useEffect(() => {
    if (status !== 'running') return;
    const route = currentRoute(stateRef.current);
    if (phase === 'study') {
      const t = setTimeout(() => goTo('directions', 0), STUDY_MS);
      return () => clearTimeout(t);
    }
    if (phase === 'directions' && route) {
      const step = route.steps[stepIndex];
      const next = () => (stepIndex + 1 < route.steps.length ? goTo('directions', stepIndex + 1) : goTo('answer'));
      if (spoken) {
        let gap: ReturnType<typeof setTimeout> | undefined;
        const stop = speak(
          `${stepText(step)}.`,
          (ok) => {
            if (ok) {
              gap = setTimeout(next, SPOKEN_GAP_MS);
              return;
            }
            // Not heard: write this direction and the rest of the round instead.
            log('speech_unavailable', { step: stepIndex + 1 });
            setSpoken(false);
          },
          SPEECH_FALLBACK_MS,
        );
        return () => {
          stop();
          clearTimeout(gap);
        };
      }
      const t = setTimeout(next, writtenStepMs(step.blocks));
      return () => clearTimeout(t);
    }
    if (phase === 'answer' && route) {
      answerFrom.current = performance.now();
      setCursor(route.start);
    }
    if (phase === 'feedback') {
      const t = setTimeout(() => goTo('study'), FEEDBACK_MS);
      return () => clearTimeout(t);
    }
  }, [status, phase, stepIndex, spoken, goTo, setCursor, log]);

  useEffect(() => {
    const s = summarize(state.answers);
    setStats([
      { key: 'route', label: 'Route', value: `${Math.min(s.answered + 1, state.routes.length)}/${state.routes.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'missed', label: 'Missed', value: s.answered - s.correct },
    ]);
  }, [state, setStats]);

  const onPick = useCallback(
    (p: Point) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'answer') return;
      const route = currentRoute(stateRef.current);
      if (!route) return;
      const r = answer(stateRef.current, p, performance.now() - answerFrom.current);
      if (!r.answer) return;
      commit(r.state);
      setLast({ route, answer: r.answer });
      log('route', {
        route: r.state.answers.length,
        steps: route.steps.map(stepText),
        start: route.start,
        facing: route.facing,
        end: route.end,
        picked: p,
        correct: r.answer.correct,
        off: r.answer.off,
        timeMs: r.answer.timeMs,
      });
      if (!r.done) {
        goTo('feedback');
        return;
      }
      goTo('done');
      const s = summarize(r.state.answers);
      finish({
        result: 'won',
        stats: {
          correct: s.correct,
          routes: s.answered,
          accuracy: s.accuracy,
          meanOff: s.meanOff,
          meanTimeMs: s.meanTimeMs,
          ...(settings.voice === 'spoken' ? { spoken: spoken ? 'yes' : 'no' } : {}),
        },
      });
    },
    [finish, log, goTo, settings.voice, spoken],
  );

  // Arrow keys move the marker, Enter or Space picks it. During feedback, Enter or Space goes on.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const pick = e.key === 'Enter' || e.key === ' ';
      if (phaseRef.current === 'feedback' && pick) {
        e.preventDefault();
        goTo('study');
        return;
      }
      if (phaseRef.current !== 'answer') return;
      const move = ARROWS[e.key];
      if (move) {
        e.preventDefault();
        const from = cursorRef.current ?? currentRoute(stateRef.current)?.start ?? { x: 0, y: 0 };
        const clamp = (v: number) => Math.min(settings.grid - 1, Math.max(0, v));
        setCursor({ x: clamp(from.x + move.x), y: clamp(from.y + move.y) });
      } else if (pick && cursorRef.current) {
        e.preventDefault();
        onPick(cursorRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick, goTo, setCursor, settings.grid]);

  return (
    <Board
      size={settings.grid}
      route={currentRoute(state)}
      phase={phase}
      stepIndex={stepIndex}
      spoken={spoken}
      showMap={settings.showMap}
      cursor={cursor}
      last={last}
      started={status !== 'idle'}
      progress={state.answers.length / state.routes.length}
      onPick={onPick}
    />
  );
}
