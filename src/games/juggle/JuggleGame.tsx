import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { checkAnswer, dealNumbers, planJuggle, summarize, type JugglePlan, type RoundResult } from './engine';
import { REVEAL_MS, ROUNDS, studyMs, type JuggleSettings } from './settings';
import './juggle.css';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

interface Round {
  numbers: number[];
  plan: JugglePlan;
}

function deal(settings: JuggleSettings): Round {
  return { numbers: dealNumbers(settings.balls), plan: planJuggle(settings.balls, settings.juggleSec * 1000) };
}

export function JuggleGame({ settings, status, log, setStats, finish }: GameProps<JuggleSettings>) {
  const [round, setRound] = useState<Round>(() => deal(settings));
  const [results, setResults] = useState<RoundResult[]>([]);
  const [phase, setPhase] = useState<Phase>('show');
  const [juggleT, setJuggleT] = useState(0);
  const [phaseLeft, setPhaseLeft] = useState(1);
  const [entry, setEntry] = useState<number[]>([]);
  const [last, setLast] = useState<RoundResult | null>(null);
  const [calm] = useState(reducedMotion);
  const roundRef = useRef(round);
  const resultsRef = useRef<RoundResult[]>([]);
  const phaseRef = useRef<Phase>('show');
  const entryRef = useRef<number[]>([]);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  const over = useRef(false);
  const showMs = studyMs(settings.balls);
  const juggleMs = settings.juggleSec * 1000;

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
    setPhaseLeft(1);
    setJuggleT(0);
  }, []);

  const startRound = useCallback(
    (at: number) => {
      // The numbers are not logged until the round is answered: the log is on screen while you play.
      log('round_started', { round: resultsRef.current.length + 1, balls: settings.balls });
      goTo('show', at);
    },
    [goTo, log, settings.balls],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) startRound(now());
  }, [status, now, startRound]);

  // Before Start the board is a preview: deal again when the ball count changes.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const r = deal(settings);
    roundRef.current = r;
    setRound(r);
    // Only the counts change what the preview shows.
  }, [idle, settings.balls, settings.juggleSec]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(resultsRef.current);
    log('game_summary', { byPlace: s.byPlace.map((p) => `${p}%`).join(' · ') });
    finish({ result: 'won', stats: { rounds: s.rounds, correct: s.correct, total: s.total, accuracy: s.accuracy, perfect: s.perfect } });
  }, [finish, log]);

  // Every frame: show → juggle → (recall) → reveal → next round, on the pausable clock so pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || phaseStart.current == null) return;
      const t = now();
      const elapsed = t - phaseStart.current;
      const p = phaseRef.current;
      if (p === 'show') {
        setPhaseLeft(Math.max(0, 1 - elapsed / showMs));
        if (elapsed >= showMs) goTo('juggle', t);
      } else if (p === 'juggle') {
        setJuggleT(Math.min(elapsed, juggleMs));
        setPhaseLeft(Math.max(0, 1 - elapsed / juggleMs));
        if (elapsed >= juggleMs) goTo('recall', t);
      } else if (p === 'reveal' && elapsed >= REVEAL_MS) {
        if (resultsRef.current.length >= ROUNDS) return end();
        const r = deal(settings);
        roundRef.current = r;
        setRound(r);
        entryRef.current = [];
        setEntry([]);
        setLast(null);
        startRound(t);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, goTo, showMs, juggleMs, end, startRound, settings]);

  const revealing = phase === 'reveal' && last != null;
  const shownRound = Math.min(results.length + (revealing ? 0 : 1), ROUNDS);
  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.max(1, shownRound)}/${ROUNDS}` },
      { key: 'correct', label: 'In place', value: `${s.correct}/${s.total}` },
      { key: 'perfect', label: 'Perfect', value: s.perfect },
    ]);
  }, [results, setStats, shownRound]);

  const canType = () => statusRef.current === 'running' && !over.current && phaseRef.current === 'recall';

  const onDigit = useCallback((d: number) => {
    if (!canType() || entryRef.current.length >= roundRef.current.numbers.length) return;
    entryRef.current = [...entryRef.current, d];
    setEntry(entryRef.current);
  }, []);

  const onBack = useCallback(() => {
    if (!canType() || entryRef.current.length === 0) return;
    entryRef.current = entryRef.current.slice(0, -1);
    setEntry(entryRef.current);
  }, []);

  const onSubmit = useCallback(() => {
    const r = roundRef.current;
    if (!canType() || entryRef.current.length < r.numbers.length) return;
    const result = checkAnswer(r.numbers, entryRef.current, settings.order);
    resultsRef.current = [...resultsRef.current, result];
    setResults(resultsRef.current);
    setLast(result);
    log('round_result', {
      round: resultsRef.current.length,
      shown: result.numbers.join(' '),
      expected: result.expected.join(' '),
      answer: result.answer.join(' '),
      correct: result.correct,
      of: result.expected.length,
      perfect: result.perfect,
      throws: r.plan.throws.length / 2,
    });
    goTo('reveal', now());
  }, [goTo, log, now, settings.order]);

  // Number keys type, Backspace deletes, Enter submits.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('input, select, textarea')) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        onDigit(Number(e.key));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onBack();
      } else if (e.key === 'Enter') {
        // Always ours while playing: keeps Enter from clicking a focused button (Restart, Pause, or the last keypad digit again).
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onDigit, onBack, onSubmit]);

  const won = status === 'finished';
  return (
    <Board
      numbers={round.numbers}
      plan={round.plan}
      phase={phase}
      juggleT={juggleT}
      phaseLeft={phaseLeft}
      entry={entry}
      last={last}
      round={shownRound}
      order={settings.order}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      reducedMotion={calm}
      summary={won ? summarize(results) : null}
      onDigit={onDigit}
      onBack={onBack}
      onSubmit={onSubmit}
    />
  );
}
