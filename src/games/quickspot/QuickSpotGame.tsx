import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { ANSWER_LIMIT_MS, answer, createGame, currentRound, isDone, itemName, redeal, scrollMs, summarize, VIEW_W, type QuickSpotState, type RoundRecord } from './engine';
import { speedOf, type QuickSpotSettings } from './settings';
import './quickspot.css';

const READY_MS = 900;
const FEEDBACK_MS = 1000;
const FEEDBACK_MISS_MS = 1700;

export function QuickSpotGame({ settings, status, log, setStats, finish }: GameProps<QuickSpotSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [last, setLast] = useState<RoundRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<QuickSpotState>(state);
  const phaseRef = useRef<Phase>('idle');
  const lastRef = useRef<RoundRecord | null>(null);
  const trackRef = useRef<SVGGElement | null>(null);
  const logged = useRef(false);
  const now = usePausableClock(status);
  const phaseAt = useRef(0);
  const speed = speedOf(settings.speed).unitsPerSec;

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseAt.current = now();
      setPhase(p);
    },
    [now],
  );

  // A pause replays the round from the start with a new strip (the same one would be seen twice).
  useEffect(() => {
    if (status === 'running') {
      if (!logged.current) {
        logged.current = true;
        log('round_started', { speed: settings.speed, length: settings.length, questions: settings.questions, rounds: settings.rounds });
      }
      if (phaseRef.current === 'idle' || phaseRef.current === 'hold') goTo('ready');
    } else if (status === 'paused' && (phaseRef.current === 'ready' || phaseRef.current === 'scroll')) {
      const next = redeal(stateRef.current);
      stateRef.current = next;
      setState(next);
      goTo('hold');
    }
  }, [status, log, goTo, settings.speed, settings.length, settings.questions, settings.rounds]);

  const submit = useCallback(
    (given: boolean | number | null) => {
      if (phaseRef.current !== 'question') return;
      const r = answer(stateRef.current, given, Math.min(ANSWER_LIMIT_MS, now() - phaseAt.current));
      if (!r) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      lastRef.current = r.record;
      const q = r.round.question;
      log('answer', {
        n: r.state.records.length,
        kind: q.kind,
        about: q.kind === 'seen' ? itemName(q.probe) : q.value,
        by: q.kind === 'count' ? q.by : null,
        expected: q.answer,
        given,
        correct: r.record.correct,
        rtMs: r.record.rtMs,
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  useEffect(() => {
    if (status !== 'running') return;
    let raf = 0;
    const tick = () => {
      const t = now();
      const elapsed = t - phaseAt.current;
      const p = phaseRef.current;
      const s = stateRef.current;
      const round = currentRound(s);
      if (p === 'ready' && elapsed >= READY_MS) goTo('scroll');
      else if (p === 'scroll' && round) {
        const x = VIEW_W + 30 - (elapsed / 1000) * speed;
        trackRef.current?.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
        if (elapsed >= scrollMs(round, s.settings)) {
          setTimeLeft(1);
          goTo('question');
        }
      } else if (p === 'question') {
        setTimeLeft(Math.max(0, 1 - elapsed / ANSWER_LIMIT_MS));
        if (elapsed >= ANSWER_LIMIT_MS) submit(null);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        if (isDone(s)) {
          goTo('done');
          const sum = summarize(s);
          log('finished', { correct: sum.correct, rounds: s.records.length });
          finish({
            result: 'won',
            stats: {
              correct: sum.correct,
              wrong: sum.wrong,
              timeouts: sum.timeouts,
              accuracy: sum.accuracy,
              ...(sum.seenTotal ? { seenIt: `${sum.seenRight}/${sum.seenTotal}` } : {}),
              ...(sum.countTotal ? { howMany: `${sum.countRight}/${sum.countTotal}` } : {}),
              medianRtMs: sum.correct ? sum.medianRtMs : '—',
            },
          });
        } else {
          setLast(null);
          goTo('ready');
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, now, goTo, submit, log, finish, speed]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (phaseRef.current !== 'question') return;
      const q = currentRound(stateRef.current)?.question;
      if (!q) return;
      const k = e.key.toLowerCase();
      if (q.kind === 'seen' && (k === 'y' || k === 'arrowleft')) submit(true);
      else if (q.kind === 'seen' && (k === 'n' || k === 'arrowright')) submit(false);
      else if (q.kind === 'count' && /^[1-4]$/.test(k)) submit(q.options[Number(k) - 1]);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, submit]);

  useEffect(() => {
    const sum = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(state.records.length + 1, state.rounds.length)}/${state.rounds.length}` },
      { key: 'correct', label: 'Right', value: sum.correct },
    ]);
  }, [state, setStats]);

  const index = phase === 'feedback' || phase === 'done' ? state.records.length - 1 : state.records.length;
  const round = state.rounds[Math.max(0, Math.min(index, state.rounds.length - 1))];
  return <Board state={state} phase={phase} round={round} index={Math.max(0, index)} timeLeft={timeLeft} last={last} trackRef={trackRef} onAnswer={(v) => status === 'running' && submit(v)} />;
}
