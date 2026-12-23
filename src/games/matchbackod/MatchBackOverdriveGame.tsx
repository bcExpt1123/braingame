import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { ANSWERS, Board, type Flash, type Phase } from './Board';
import { cardName } from './cards';
import { answer, BACK, createGame, currentIndex, currentStreak, multiplierFor, summarize, type Kind, type OverdriveState } from './engine';
import { GAP_MS, INTRO_MS, type MatchBackOverdriveSettings } from './settings';
import '../matchback/matchback.css';
import './matchbackod.css';

const TICK_MS = 10;
const KEY_KINDS: Record<string, Kind> = Object.fromEntries(ANSWERS.map((a) => [a.key, a.kind]));

export function MatchBackOverdriveGame({ settings, status, log, setStats, finish }: GameProps<MatchBackOverdriveSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('intro');
  const [shown, setShown] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<OverdriveState>(state);
  const phaseRef = useRef<Phase>('intro');
  const shownRef = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  /** The round clock runs from the first card to answer, so the intro cards cost no time. */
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
      log('round_started', { durationSec: settings.durationSec, pictures: settings.pictures, colors: settings.colors, first: cardName(c[0]), second: cardName(c[1]) });
    }
  }, [status, now, log, settings.durationSec, settings.pictures, settings.colors]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    setRemainingMs(0);
    const s = summarize(stateRef.current.answers, settings.durationSec);
    log('time_up', { answered: s.answered, correct: s.correct, wrong: s.wrong, lureErrors: s.lureErrors });
    const k = (x: Kind) => `${s.byKind[x].right}/${s.byKind[x].total}`;
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        accuracy: s.accuracy,
        perMinute: s.perMinute,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        picture: k('picture'),
        color: k('color'),
        both: k('both'),
        neither: k('neither'),
        lureErrors: s.lureErrors,
        bestStreak: s.bestStreak,
        topMultiplier: s.topMultiplier,
        points: s.points,
      },
    });
  }, [finish, log, settings.durationSec]);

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
    (said: Kind) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim') return;
      const t = now();
      if (clockStart.current != null && t - clockStart.current >= durationMs) return endRound();
      const prev = stateRef.current;
      const i = currentIndex(prev);
      const r = answer(prev, said, t - phaseStart.current);
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        n: r.state.answers.length,
        twoBack: cardName(prev.cards[i - BACK]),
        card: cardName(prev.cards[i]),
        kind: r.answer.kind,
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
