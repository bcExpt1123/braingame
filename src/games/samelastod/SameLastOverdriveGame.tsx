import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { SYMBOLS } from '../samelast/symbols';
import { ANSWERS, Board, type Flash, type Phase } from './Board';
import { answer, createGame, currentIndex, currentStreak, multiplierFor, summarize, type Kind, type OverdriveState } from './engine';
import { ANSWER_MS, GAP_MS, INTRO_MS, type SameLastOverdriveSettings } from './settings';
import '../samelast/samelast.css';
import './samelastod.css';

const TICK_MS = 10;
const KEY_KINDS: Record<string, Kind> = { '1': 'last', '2': 'before', '3': 'neither' };
for (const a of ANSWERS) KEY_KINDS[a.key] = a.kind;

export function SameLastOverdriveGame({ settings, status, log, setStats, finish }: GameProps<SameLastOverdriveSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('intro0');
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<OverdriveState>(state);
  const phaseRef = useRef<Phase>('intro0');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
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
      const s = stateRef.current.symbols;
      log('round_started', { durationSec: settings.durationSec, symbols: settings.symbols, first: `${SYMBOLS[s[0]].name}, ${SYMBOLS[s[1]].name}` });
    }
  }, [status, now, log, settings.durationSec, settings.symbols]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, missed: s.missed });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        missed: s.missed,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        bestStreak: s.bestStreak,
        topMultiplier: s.topMultiplier,
        points: s.points,
        last: `${s.byKind.last.right}/${s.byKind.last.total}`,
        twoBack: `${s.byKind.before.right}/${s.byKind.before.total}`,
        neither: `${s.byKind.neither.right}/${s.byKind.neither.total}`,
      },
    });
  }, [finish, log, settings.durationSec]);

  const record = useCallback(
    (said: Kind | null, t: number) => {
      const prev = stateRef.current;
      const i = currentIndex(prev);
      const r = answer(prev, said, t - phaseStart.current);
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        n: r.state.answers.length,
        symbols: [prev.symbols[i - 2], prev.symbols[i - 1], prev.symbols[i]].map((x) => SYMBOLS[x].name).join(' → '),
        kind: r.answer.kind,
        said: r.answer.said,
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
        multiplier: r.answer.multiplier,
      });
      setFlash({ kind: r.answer.correct ? 'correct' : 'wrong', key: performance.now() });
      goTo('gap', t);
    },
    [goTo, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const t = now();
      const left = Math.max(0, durationMs - (t - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) return endRound();
      const elapsed = t - phaseStart.current;
      const p = phaseRef.current;
      if (p === 'intro0' && elapsed >= INTRO_MS) goTo('intro1', t);
      else if (p === 'intro1' && elapsed >= INTRO_MS) goTo('gap', t);
      else if (p === 'gap' && elapsed >= GAP_MS) goTo('stim', t);
      else if (p === 'stim' && elapsed >= ANSWER_MS) record(null, phaseStart.current + ANSWER_MS);
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound, goTo, record]);

  useEffect(() => {
    const s = summarize(state.answers, settings.durationSec);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong + s.missed },
      { key: 'streak', label: 'Streak', value: currentStreak(state.answers) },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats, settings.durationSec]);

  const onAnswer = useCallback(
    (kind: Kind) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim') return;
      const t = now();
      if (startedAt.current != null && t - startedAt.current >= durationMs) return endRound();
      record(kind, t);
    },
    [durationMs, endRound, now, record],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const kind = KEY_KINDS[e.key];
      if (!kind) return;
      e.preventDefault();
      onAnswer(kind);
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
      started={started}
      paused={status === 'paused'}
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
